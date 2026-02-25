import React, { useState, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { Position } from '@/api/trustApi';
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
  tonPrice?: number;
  strategyId: string | null;
  calculateAssetData: (agg: AggregatedPosition, currentTokenPrice?: number, tonPriceValue?: number, poolsPrice?: number | null) => any;
  stonFiAssetsMap: Map<string, { dex_usd_price: number; contract_address: string; decimals: number }>;
  getTokenContractAddress: (tokenSymbol: string) => string | null;
  getTokenPriceFromPools: (tokenAddress: string) => Promise<number | null>;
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
  isCreator,
  tonAddress,
}) => {
  const tokenSymbol = aggregated?.token?.toUpperCase() || position.asset?.toUpperCase() || '';
  const tokenContractAddressForOracle = aggregated?.token_address || getTokenContractAddress(tokenSymbol) || tonAddress;
  
  const { data: tokenPrice } = useQuery<number | undefined>({
    queryKey: ['stonfiPoolPrice', tokenContractAddressForOracle, tonAddress],
    queryFn: async () => {
      if (!tokenContractAddressForOracle || tokenContractAddressForOracle === tonAddress) return undefined;
      try {
        const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${tokenContractAddressForOracle}/${tonAddress}`);
        if (!response.ok) {
          const reverseResponse = await fetch(`https://api.ston.fi/v1/pools/by_market/${tonAddress}/${tokenContractAddressForOracle}`);
          if (!reverseResponse.ok) return undefined;
          const reverseData = await reverseResponse.json();
          const price = reverseData.pool_list?.[0]?.lp_price_usd ? parseFloat(reverseData.pool_list[0].lp_price_usd) : undefined;
          return price && price > 0 ? price : undefined;
        }
        const data = await response.json();
        const price = data.pool_list?.[0]?.lp_price_usd ? parseFloat(data.pool_list[0].lp_price_usd) : undefined;
        return price && price > 0 ? price : undefined;
      } catch (error) {
        console.error('Error fetching asset price from pools:', error);
        return undefined;
      }
    },
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    enabled: !!tokenContractAddressForOracle && tokenContractAddressForOracle !== tonAddress,
  });
  const tokenContractAddress = aggregated?.token_address || getTokenContractAddress(tokenSymbol);
  const stonFiAsset = stonFiAssetsMap.get(tokenContractAddress || '') || stonFiAssetsMap.get(tokenSymbol);
  const needsPoolsPrice = !stonFiAsset && tokenContractAddress;

  const { data: stonFiPrice } = useQuery<number | null>({
    queryKey: ['stonfi-pool-price', tokenContractAddress, tonAddress],
    queryFn: async () => {
      if (!tokenContractAddress || tokenContractAddress === tonAddress) return null;
      try {
        const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${tokenContractAddress}/${tonAddress}`);
        if (!response.ok) {
          const reverseResponse = await fetch(`https://api.ston.fi/v1/pools/by_market/${tonAddress}/${tokenContractAddress}`);
          if (!reverseResponse.ok) return null;
          const reverseData = await reverseResponse.json();
          const price = reverseData.pool_list?.[0]?.lp_price_usd ? parseFloat(reverseData.pool_list[0].lp_price_usd) : null;
          return price && price > 0 ? price : null;
        }
        const data = await response.json();
        const price = data.pool_list?.[0]?.lp_price_usd ? parseFloat(data.pool_list[0].lp_price_usd) : null;
        return price && price > 0 ? price : null;
      } catch (error) {
        console.error('Error fetching token price from pools:', error);
        return null;
      }
    },
    enabled: !!tokenContractAddress && tokenContractAddress !== tonAddress,
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
  });

  const { data: poolsPrice } = useQuery<number | null>({
    queryKey: ['stonfi-pools-price', tokenContractAddress, tonAddress],
    queryFn: async () => {
      const price = await getTokenPriceFromPools(tokenContractAddress!);
      return price;
    },
    enabled: !!needsPoolsPrice && !!tokenContractAddress && !stonFiPrice,
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
  });

  const { data: backendSearchPrice } = useQuery<number | undefined>({
    queryKey: ['backendSearchPrice', tokenContractAddressForOracle],
    queryFn: async () => {
      try {
        const response = await testTrustApiClient.get(
          trustApiEndpoints.searchStonfiAssets(tokenContractAddressForOracle, 1)
        );
        const assets = response.data?.asset_list;
        if (Array.isArray(assets) && assets.length > 0) {
          const price = parseFloat(assets[0].dex_usd_price || '0');
          return price > 0 ? price : undefined;
        }
        return undefined;
      } catch (error) {
        console.error('Error fetching token price from backend search:', error);
        return undefined;
      }
    },
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    enabled: !!tokenContractAddressForOracle && tokenContractAddressForOracle !== tonAddress,
  });

  const currentTokenPrice =
    (stonFiPrice && stonFiPrice > 0) ? stonFiPrice :
    (stonFiAsset?.dex_usd_price && stonFiAsset.dex_usd_price > 0) ? stonFiAsset.dex_usd_price :
    (backendSearchPrice && backendSearchPrice > 0) ? backendSearchPrice :
    (poolsPrice && poolsPrice > 0) ? poolsPrice :
    (tokenPrice && tokenPrice > 0) ? tokenPrice : undefined;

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
      contractAddress={aggregated?.token_address || getTokenContractAddress(tokenSymbol) || null}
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
  token_address?: string;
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

  const { data: tonPriceData } = useQuery<number | undefined>({
    queryKey: ['stonfiAssetPrice', TON_ADDRESS],
    queryFn: async () => {
      try {
        const response = await fetch(`https://api.ston.fi/v1/assets/${TON_ADDRESS}`);
        if (!response.ok) return undefined;
        const data = await response.json();
        const price = parseFloat(data.asset?.dex_price_usd || data.asset?.dex_usd_price || '0');
        return price > 0 ? price : undefined;
      } catch (error) {
        console.error('Error fetching TON price:', error);
        return undefined;
      }
    },
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const tonPrice = tonPriceData;

  const { data: stonFiAssetsData } = useQuery({
    queryKey: ['stonFiAssets'],
    queryFn: () => API.getStonfiAssets(1000, 0),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
  });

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

  const { data: aggregatedTokensData } = useQuery({
    queryKey: ['stonfi-aggregated-tokens', aggregatedPositionsData?.map(p => p.token_address).join(',')],
    queryFn: async () => {
      if (!aggregatedPositionsData || aggregatedPositionsData.length === 0) return [];
      
      const tokenAddresses = aggregatedPositionsData
        .map(p => p.token_address)
        .filter((addr): addr is string => !!addr);
      
      const results = await Promise.allSettled(
        tokenAddresses.map(async (address) => {
          try {
            const response = await fetch(`https://api.ston.fi/v1/assets/${address}`);
            if (!response.ok) return null;
            const data = await response.json();
            return data.asset || null;
          } catch (error) {
            console.error(`Error fetching token ${address}:`, error);
            return null;
          }
        })
      );
      
      return results
        .map((result) => result.status === 'fulfilled' ? result.value : null)
        .filter((asset): asset is any => asset !== null);
    },
    enabled: !!aggregatedPositionsData && aggregatedPositionsData.length > 0,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  const stonFiAssetsMap = useMemo(() => {
    const map = new Map<string, { dex_usd_price: number; contract_address: string; decimals: number }>();
    
    if (stonFiAssetsData?.asset_list) {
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
    }
    
    if (aggregatedTokensData) {
      aggregatedTokensData.forEach((asset: any) => {
        if (asset && asset.contract_address) {
          const price = parseFloat(asset.dex_usd_price || asset.third_party_usd_price) || 0;
          const decimals = asset.decimals || 9;
          const symbol = asset.symbol?.toUpperCase();
          
          if (symbol) {
            map.set(symbol, {
              dex_usd_price: price,
              contract_address: asset.contract_address,
              decimals: decimals
            });
          }
          
          map.set(asset.contract_address, {
            dex_usd_price: price,
            contract_address: asset.contract_address,
            decimals: decimals
          });
        }
      });
    }
    
    return map;
  }, [stonFiAssetsData, aggregatedTokensData]);

  const getTokenPriceFromPools = async (tokenAddress: string): Promise<number | null> => {
    if (!tokenAddress || tokenAddress === TON_ADDRESS) {
      return null;
    }
    
    try {
      const response = await fetch(`https://api.ston.fi/v1/pools/by_market/${tokenAddress}/${TON_ADDRESS}`);
      if (!response.ok) {
        const reverseResponse = await fetch(`https://api.ston.fi/v1/pools/by_market/${TON_ADDRESS}/${tokenAddress}`);
        if (!reverseResponse.ok) {
          return null;
        }
        const reverseData = await reverseResponse.json();
        const price = reverseData.pool_list?.[0]?.lp_price_usd ? parseFloat(reverseData.pool_list[0].lp_price_usd) : null;
        return price && price > 0 ? price : null;
      }
      
      const data = await response.json();
      const price = data.pool_list?.[0]?.lp_price_usd ? parseFloat(data.pool_list[0].lp_price_usd) : null;
      return price && price > 0 ? price : null;
    } catch (error) {
      console.error('Error getting token price from pools:', error);
      return null;
    }
  };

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
    
    navigate(`/spot?token=${token.address}`, {
      state: {
        strategyId: strategyId || undefined,
        preselectedToken: {
          address: token.address,
          symbol: token.symbol,
          name: token.name || token.symbol,
          icon: token.icon,
        },
      }
    });
  };

  const getTokenContractAddress = (tokenSymbol: string): string | null => {
    if (!stonFiAssetsData?.asset_list) return null;
    const asset = stonFiAssetsData.asset_list.find((a: any) => 
      a.symbol?.toUpperCase() === tokenSymbol.toUpperCase()
    );
    return asset?.contract_address || null;
  };

  const calculateAssetData = (agg: AggregatedPosition, currentTokenPrice?: number, tonPriceValue?: number, poolsPrice?: number | null) => {
    const amount = Number(agg.total_token_amount) / 1e9;
    const realizedPnl = Number(agg.realized_pnl) / 1e9;
    const entryPrice = agg.entry_price || 0;
    const initialPurchaseTon = Number(agg.initial_purchase_ton) / 1e9;
    
    const tokenSymbol = agg.token?.toUpperCase() || '';
    const stonFiAsset = stonFiAssetsMap.get(tokenSymbol);
    
    let currentTokenPriceUsd = 
      (stonFiAsset?.dex_usd_price && stonFiAsset.dex_usd_price > 0) ? stonFiAsset.dex_usd_price :
      (poolsPrice && poolsPrice > 0) ? poolsPrice :
      (currentTokenPrice && currentTokenPrice > 0) ? currentTokenPrice : undefined;
    
    if (!currentTokenPriceUsd || !tonPriceValue) {
      return {
        amount,
        realizedPnl,
        unrealizedPnl: 0,
        initialMargin: initialPurchaseTon,
        entryPrice,
        profitPercentage: 0,
        currentValue: 0,
        currentValueUSD: 0,
        totalPnl: realizedPnl,
        positionSizeInTon: 0,
        totalTonAmount: 0,
        profitInTon: realizedPnl,
      };
    }
    
    const currentTokenPriceInTon = currentTokenPriceUsd / tonPriceValue;
    const currentValue = amount * currentTokenPriceInTon;
    const unrealizedPnl = amount * (currentTokenPriceInTon - entryPrice);
    
    const profitInTon = realizedPnl + unrealizedPnl;
    
    const initialValueInTon = initialPurchaseTon > 0 ? initialPurchaseTon : (amount * entryPrice);
    const profitPercentage = initialValueInTon > 0 ? (profitInTon / initialValueInTon) * 100 : 0;
    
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

