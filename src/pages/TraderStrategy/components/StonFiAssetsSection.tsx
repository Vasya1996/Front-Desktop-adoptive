import React, { useState, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { Position } from '@/api/trustApi';
import { ORACLE_API } from '@/api/oracleApi';
import { useQuery } from '@tanstack/react-query';
import { AssetCard } from './AssetCard';
import { useNavigate } from 'react-router-dom';
import { TokenSearchSelector } from './TokenSearchSelector';
import { Token } from '@/components/SpotChart/types';
import { testTrustApiClient } from '@/api/apiClient';
import { trustApiEndpoints } from '@/api/endpoints';

interface AssetCardWithPriceProps {
  isFirst: boolean;
  position: Position;
  aggregated: AggregatedPosition | null;
  tonPrice: number;
  strategyId: string | null;
  calculateAssetData: (agg: AggregatedPosition, currentTokenPrice?: number, tonPriceValue?: number) => any;
}

const AssetCardWithPrice: React.FC<AssetCardWithPriceProps> = ({
  isFirst,
  position,
  aggregated,
  tonPrice,
  strategyId,
  calculateAssetData,
}) => {
  const { data: tokenPrice } = useQuery<number>({
    queryKey: ['oraclePrice', position.asset],
    queryFn: () => ORACLE_API.getAssetPrice(position.asset || 'TON'),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    enabled: !!position.asset,
  });

  const currentTokenPrice = tokenPrice ?? 0;
  const assetData = aggregated
    ? calculateAssetData(aggregated, currentTokenPrice, tonPrice)
    : calculateAssetData({
        entry_price: Number(position.entry_price) / 1e9 || 0,
        realized_pnl: position.sync_pnl ? (Number(position.sync_pnl) / 1e9).toString() : '0',
        token: position.asset,
        token_icon: '',
        total_token_amount: position.sync_amount || '0',
        total_ton_amount: position.sync_margin ? (Number(position.sync_margin) / 1e9).toString() : '0',
      }, currentTokenPrice, tonPrice);

  return (
    <AssetCard
      isFirst={isFirst}
      asset={position}
      assetData={assetData}
      tokenIcon={aggregated?.token_icon}
      tonPrice={tonPrice}
      strategyId={strategyId}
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
}

interface StonFiAssetsSectionProps {
  positions: Position[];
  strategyId: string | null;
}

export const StonFiAssetsSection: React.FC<StonFiAssetsSectionProps> = ({ positions, strategyId }) => {
  const navigate = useNavigate();
  const [inputDisplayValue, setInputDisplayValue] = useState('');
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);

  const { data: tonPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', 'TON'],
    queryFn: () => ORACLE_API.getAssetPrice('TON'),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const tonPrice = tonPriceData ?? 2.5;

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
    
    navigate(`/spot/${token.symbol.toLowerCase()}`, {
      state: { strategyId: strategyId || undefined }
    });
  };

  const calculateAssetData = (agg: AggregatedPosition, currentTokenPrice: number = 0, tonPriceValue: number = tonPrice) => {
    const totalTokenAmountRaw = Number(agg.total_token_amount) || 0;
    const realizedPnlRaw = Number(agg.realized_pnl) || 0;
    const totalTonAmountRaw = Number(agg.total_ton_amount) || 0;
    
    const amount = totalTokenAmountRaw < 1000 ? totalTokenAmountRaw : totalTokenAmountRaw / 1e9;
    const realizedPnl = realizedPnlRaw < 1000 ? realizedPnlRaw : realizedPnlRaw / 1e9;
    const initialMargin = totalTonAmountRaw < 1000 ? totalTonAmountRaw : totalTonAmountRaw / 1e9;
    const entryPrice = agg.entry_price || 0;
    
    const positionSizeInTon = amount * currentTokenPrice;
    const unrealizedPnl = positionSizeInTon - initialMargin;
    const totalPnl = realizedPnl + unrealizedPnl;
    const profitPercentage = initialMargin > 0 ? (totalPnl / initialMargin) * 100 : 0;
    
    const currentValue = positionSizeInTon;
    const currentValueUSD = currentValue * tonPriceValue;
    
    return {
      amount,
      realizedPnl,
      unrealizedPnl,
      initialMargin,
      entryPrice,
      profitPercentage,
      currentValue,
      currentValueUSD,
      totalPnl,
      positionSizeInTon,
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
      <TokenSearchSelector
        selectedToken={selectedToken}
        inputDisplayValue={inputDisplayValue}
        onTokenSelect={handleTokenSelect}
        onSearchChange={handleSearchChange}
        onInputDisplayChange={setInputDisplayValue}
        placeholder="Search by token name or address"
      />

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

