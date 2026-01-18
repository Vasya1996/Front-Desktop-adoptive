import React, { useState, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { Position, TRUST_API } from '@/api/trustApi';
import { ORACLE_API } from '@/api/oracleApi';
import { useQuery } from '@tanstack/react-query';
import { AssetCard } from './AssetCard';
import { useNavigate } from 'react-router-dom';
import { TokenSearchSelector } from './TokenSearchSelector';
import { Token } from '@/components/SpotChart/types';
import { testTrustApiClient } from '@/api/apiClient';
import { trustApiEndpoints } from '@/api/endpoints';
import { API } from '@/api/api';

interface AssetCardWithPriceProps {
  isFirst: boolean;
  position: Position;
  aggregated: AggregatedPosition | null;
  tonPrice: number;
  strategyId: string | null;
  calculateAssetData: (agg: AggregatedPosition, currentTokenPrice?: number, tonPriceValue?: number, poolsPrice?: number | null) => any;
  stonFiAssetsMap: Map<string, { dex_usd_price: number; contract_address: string; decimals: number }>;
  getTokenContractAddress: (tokenSymbol: string) => string | null;
  getTokenPriceFromPools: (tokenAddress: string, tokenDecimals: number) => Promise<number | null>;
  getTokenDecimalsFromData: (tokenSymbol: string) => number;
  isCreator: boolean;
  tonAddress: string;
}

const AssetCardWithPrice: React.FC<AssetCardWithPriceProps> = ({
  isFirst,
  position,
  aggregated,
  tonPrice,
  strategyId,
  calculateAssetData,
  stonFiAssetsMap,
  getTokenContractAddress,
  getTokenPriceFromPools,
  getTokenDecimalsFromData,
  isCreator,
  tonAddress,
}) => {
  const tokenSymbol = aggregated?.token?.toUpperCase() || position.asset?.toUpperCase() || '';
  const tokenContractAddressForOracle = getTokenContractAddress(tokenSymbol) || tonAddress;
  
  const { data: tokenPrice } = useQuery<number>({
    queryKey: ['oraclePrice', tokenContractAddressForOracle],
    queryFn: () => ORACLE_API.getAssetPrice(tokenContractAddressForOracle),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    enabled: !!tokenContractAddressForOracle,
  });
  const stonFiAsset = stonFiAssetsMap.get(tokenSymbol);
  const tokenContractAddress = getTokenContractAddress(tokenSymbol);
  const needsPoolsPrice = !stonFiAsset && tokenContractAddress;

  const tokenDecimals = stonFiAsset?.decimals ?? getTokenDecimalsFromData(tokenSymbol);

  const { data: stonFiPrice } = useQuery<number | null>({
    queryKey: ['stonfi-asset-price', tokenContractAddress],
    queryFn: async () => {
      if (!tokenContractAddress) return null;
      try {
        const response = await fetch(`https://api.ston.fi/v1/assets/${tokenContractAddress}`);
        if (!response.ok) {
          return null;
        }
        const data = await response.json();
        const price = data.asset?.dex_usd_price 
          ? parseFloat(data.asset.dex_usd_price) 
          : (data.asset?.third_party_usd_price 
            ? parseFloat(data.asset.third_party_usd_price) 
            : (data.dex_usd_price ? parseFloat(data.dex_usd_price) : null));
        return price || null;
      } catch (error) {
        console.error('Error fetching token price from StonFi:', error);
        return null;
      }
    },
    enabled: !!tokenContractAddress,
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
  });

  const { data: poolsPrice } = useQuery<number | null>({
    queryKey: ['stonfi-pools-price', tokenContractAddress, tokenDecimals],
    queryFn: () => getTokenPriceFromPools(tokenContractAddress!, tokenDecimals),
    enabled: !!needsPoolsPrice && !!tokenContractAddress && !stonFiPrice,
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
  });

  const currentTokenPrice = stonFiPrice ?? stonFiAsset?.dex_usd_price ?? poolsPrice ?? tokenPrice ?? 0;

  const assetData = aggregated
    ? calculateAssetData(aggregated, currentTokenPrice, tonPrice, poolsPrice ?? null)
    : calculateAssetData({
        entry_price: Number(position.entry_price) / 1e9 || 0,
        realized_pnl: position.sync_pnl || '0',
        token: position.asset,
        token_icon: '',
        total_token_amount: position.sync_amount || '0',
        total_ton_amount: position.sync_margin || '0',
        initial_purchase_ton: Number(position.sync_margin) || 0,
      }, currentTokenPrice, tonPrice, poolsPrice ?? null);

  return (
    <AssetCard
      isFirst={isFirst}
      asset={position}
      assetData={assetData}
      tokenIcon={aggregated?.token_icon}
      tonPrice={tonPrice}
      strategyId={strategyId}
      isCreator={isCreator}
      contractAddress={tokenContractAddressForOracle}
    />
  );
};

interface AggregatedPosition {
  entry_price: number;
  realized_pnl: string;
  token: string;
  token_icon: string;
  total_token_amount: string;
  total_ton_amount: string;
  initial_purchase_ton: number;
}

interface StonFiAssetsSectionProps {
  positions: Position[];
  strategyId: string | null;
  isCreator: boolean;
}

export const StonFiAssetsSection: React.FC<StonFiAssetsSectionProps> = ({ positions, strategyId, isCreator }) => {
  const navigate = useNavigate();
  const [inputDisplayValue, setInputDisplayValue] = useState('');
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);

  const TON_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';

  const { data: tonPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', TON_ADDRESS],
    queryFn: () => ORACLE_API.getAssetPrice(TON_ADDRESS),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const tonPrice = tonPriceData ?? 2.5;

  const { data: stonFiAssetsData } = useQuery({
    queryKey: ['stonFiAssets'],
    queryFn: () => API.getStonfiAssets(100, 0),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
  });

  const stonFiAssetsMap = useMemo(() => {
    if (!stonFiAssetsData?.asset_list) return new Map<string, { dex_usd_price: number; contract_address: string; decimals: number }>();
    
    const map = new Map<string, { dex_usd_price: number; contract_address: string; decimals: number }>();
    stonFiAssetsData.asset_list.forEach((asset: any) => {
      if (asset.symbol && asset.dex_usd_price) {
        const price = parseFloat(asset.dex_usd_price) || 0;
        const decimals = asset.decimals || 9;
        map.set(asset.symbol.toUpperCase(), {
          dex_usd_price: price,
          contract_address: asset.contract_address,
          decimals: decimals
        });
        if (asset.contract_address) {
          map.set(asset.contract_address, {
            dex_usd_price: price,
            contract_address: asset.contract_address,
            decimals: decimals
          });
        }
      }
    });
    return map;
  }, [stonFiAssetsData]);

  const getTokenPriceFromPools = async (tokenAddress: string, tokenDecimals: number = 9): Promise<number | null> => {
    if (!tokenAddress || tokenAddress === TON_ADDRESS) return null;
    
    try {
      const poolsData = await TRUST_API.getStonfiPools(TON_ADDRESS, tokenAddress);
      if (poolsData.pool_list && poolsData.pool_list.length > 0) {
        const pool = poolsData.pool_list[0];
        const reserve0Ton = parseFloat(pool.reserve0) / 1e9 || 0;
        const reserve1Token = parseFloat(pool.reserve1) / Math.pow(10, tokenDecimals) || 0;
        if (reserve0Ton > 0 && reserve1Token > 0) {
          const priceInTon = reserve0Ton / reserve1Token;
          const tonPriceUsd = tonPrice;
          return priceInTon * tonPriceUsd;
        }
      }
    } catch (error) {
      try {
        const poolsData = await TRUST_API.getStonfiPools(tokenAddress, TON_ADDRESS);
        if (poolsData.pool_list && poolsData.pool_list.length > 0) {
          const pool = poolsData.pool_list[0];
          const reserve0Token = parseFloat(pool.reserve0) / Math.pow(10, tokenDecimals) || 0;
          const reserve1Ton = parseFloat(pool.reserve1) / 1e9 || 0;
          if (reserve0Token > 0 && reserve1Ton > 0) {
            const priceInTon = reserve1Ton / reserve0Token;
            const tonPriceUsd = tonPrice;
            return priceInTon * tonPriceUsd;
          }
        }
      } catch (reverseError) {
        console.error('Error getting token price from pools:', reverseError);
        return null;
      }
    }
    return null;
  };

  const { data: aggregatedPositionsData } = useQuery<AggregatedPosition[]>({
    queryKey: ['aggregatedPositions', strategyId],
    queryFn: async () => {
      const response = await testTrustApiClient.get(
        trustApiEndpoints.getAggregatedPositions(strategyId as string)
      );
      return response.data;
    },
    enabled: !!strategyId,
    refetchInterval: 30000,
  });

  const aggregatedAssetsMap = useMemo(() => {
    if (aggregatedPositionsData && aggregatedPositionsData.length > 0) {
      const map = new Map<string, AggregatedPosition>();
      aggregatedPositionsData.forEach(agg => {
        if (agg.token) {
          map.set(agg.token, agg);
        }
      });
      return map;
    }
    return null;
  }, [aggregatedPositionsData]);

  const uniquePositions = useMemo(() => {
    if (!aggregatedAssetsMap) {
      const assetMap = new Map<string, Position>();
      positions.forEach(position => {
        if (!assetMap.has(position.asset) || Number(position.entry_price) > 0) {
          assetMap.set(position.asset, position);
        }
      });
      return Array.from(assetMap.values());
    }
    return [];
  }, [positions, aggregatedAssetsMap]);

  const handleSearchChange = (value: string) => {
    setInputDisplayValue(value);
  };

  const handleTokenSelect = (token: Token) => {
    setSelectedToken(token);
    setInputDisplayValue(token.symbol.toUpperCase());
    
    if (strategyId) {
      sessionStorage.setItem('currentStrategyId', strategyId);
    }
    
    navigate(`/spot?token=${token.symbol.toLowerCase()}`, {
      state: { strategyId: strategyId || undefined }
    });
  };

  const getTokenContractAddress = (tokenSymbol: string): string | null => {
    if (!stonFiAssetsData?.asset_list) return null;
    const asset = stonFiAssetsData.asset_list.find((a: any) => 
      a.symbol?.toUpperCase() === tokenSymbol.toUpperCase()
    );
    return asset?.contract_address || null;
  };

  const getTokenDecimalsFromData = (tokenSymbol: string): number => {
    if (!stonFiAssetsData?.asset_list) return 9;
    const asset = stonFiAssetsData.asset_list.find((a: any) => 
      a.symbol?.toUpperCase() === tokenSymbol.toUpperCase()
    );
    return asset?.decimals || 9;
  };

  const calculateAssetData = (agg: AggregatedPosition, currentTokenPrice: number = 0, tonPriceValue: number = tonPrice, poolsPrice?: number | null) => {
    const amount = Number(agg.total_token_amount) / 1e9;
    const realizedPnl = Number(agg.realized_pnl) / 1e9;
    const entryPrice = agg.entry_price || 0;
    const initialPurchaseTon = Number(agg.initial_purchase_ton) / 1e9;
    
    const tokenSymbol = agg.token?.toUpperCase() || '';
    const stonFiAsset = stonFiAssetsMap.get(tokenSymbol);
    let currentTokenPriceUsd = stonFiAsset?.dex_usd_price;
    
    if (!currentTokenPriceUsd && poolsPrice !== undefined && poolsPrice !== null) {
      currentTokenPriceUsd = poolsPrice;
    } else if (!currentTokenPriceUsd) {
      currentTokenPriceUsd = currentTokenPrice;
    }
    
    const currentTokenPriceInTon = currentTokenPriceUsd / tonPriceValue;
    const currentValue = amount * currentTokenPriceInTon;
    const unrealizedPnl = amount * (currentTokenPriceInTon - entryPrice);
    
    const profitInTon = realizedPnl + unrealizedPnl;
    const profitPercentage = initialPurchaseTon > 0 ? (profitInTon / initialPurchaseTon) * 100 : 0;
    
    return {
      amount,
      realizedPnl,
      unrealizedPnl,
      initialMargin: initialPurchaseTon,
      entryPrice,
      profitPercentage,
      currentValue,
      currentValueUSD: currentValue * tonPriceValue,
      totalPnl: profitInTon,
      positionSizeInTon: currentValue,
      totalTonAmount: currentValue,
      profitInTon,
    };
  };

  const createMinimalPosition = (agg: AggregatedPosition): Position => {
    return {
      amount: agg.total_token_amount || '0',
      asset: agg.token || '',
      closed_at: null,
      direction: 'long',
      id: 0,
      idx: null,
      leverage: 1,
      limit_price: 0,
      opened_at: new Date().toISOString(),
      participants: '1',
      profit_or_loss: Number(agg.realized_pnl) || 0,
      stop_trigger_price: 0,
      strategy_id: strategyId ? Number(strategyId) : 0,
      el_price: 0,
      entry_price: 0,
      margin: 0,
      sync_amount: agg.total_token_amount || '0',
      sync_pnl: agg.realized_pnl || '0',
      sync_margin: agg.total_ton_amount || '0',
      sync_amount_ton: agg.total_ton_amount || '0',
      icon_first: '',
      icon_second: '',
    };
  };

  const assetsToDisplay = useMemo(() => {
    if (aggregatedAssetsMap) {
      return Array.from(aggregatedAssetsMap.values())
        .filter(agg => agg.token)
        .map(agg => ({
          aggregated: agg,
          position: createMinimalPosition(agg)
        }))
        .filter(item => item.position.asset);
    } else if (uniquePositions.length > 0) {
      return uniquePositions
        .filter(pos => pos.asset)
        .map(pos => ({
          aggregated: null,
          position: pos
        }));
    }
    return [];
  }, [aggregatedAssetsMap, uniquePositions]);

  return (
    <Box>
      {isCreator && <TokenSearchSelector
        selectedToken={selectedToken}
        inputDisplayValue={inputDisplayValue}
        onTokenSelect={handleTokenSelect}
        onSearchChange={handleSearchChange}
        onInputDisplayChange={setInputDisplayValue}
        placeholder="Search by token name or address"
      />}

      <Typography sx={{ color: '#fff', fontSize: '26px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', lineHeight: '22px' }}>
        Assets <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500, marginLeft: '4px' }}>({assetsToDisplay.length})</span>
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '350px', gap: '16px' }}>
        {assetsToDisplay.length > 0 ? (
          assetsToDisplay.map(({ aggregated, position }, index) => (
            <AssetCardWithPrice
              isFirst={index === 0}
              key={position.asset}
              position={position}
              aggregated={aggregated}
              tonPrice={tonPrice}
              strategyId={strategyId}
              calculateAssetData={calculateAssetData}
              stonFiAssetsMap={stonFiAssetsMap}
              getTokenContractAddress={getTokenContractAddress}
              getTokenPriceFromPools={getTokenPriceFromPools}
              getTokenDecimalsFromData={getTokenDecimalsFromData}
              isCreator={isCreator}
              tonAddress={TON_ADDRESS}
            />
          ))
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '350px' }}>
            <Typography sx={{ textAlign: 'center', color: '#fff', opacity: 0.7 }}>
              No tokens purchased yet.
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

