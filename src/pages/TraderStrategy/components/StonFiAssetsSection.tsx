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

interface AggregatedPosition {
  entry_price: number;
  realized_pnl: string;
  token: string;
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

  const uniqueAggregatedAssets = useMemo(() => {
    if (aggregatedPositionsData && aggregatedPositionsData.length > 0) {
      return aggregatedPositionsData;
    }
    return null;
  }, [aggregatedPositionsData]);

  const uniquePositions = useMemo(() => {
    if (!uniqueAggregatedAssets) {
      const assetMap = new Map<string, Position>();
      positions.forEach(position => {
        if (!assetMap.has(position.asset) || Number(position.entry_price) > 0) {
          assetMap.set(position.asset, position);
        }
      });
      return Array.from(assetMap.values());
    }
    return [];
  }, [positions, uniqueAggregatedAssets]);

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

  const calculateAssetData = (agg: AggregatedPosition) => {
    const amount = Number(agg.total_token_amount) || 0;
    const realizedPnl = Number(agg.realized_pnl) || 0;
    const initialMargin = Number(agg.total_ton_amount) || 0;
    const entryPrice = agg.entry_price || 0;
    
    const unrealizedPnl = 0;
    const totalPnl = realizedPnl;
    const profitPercentage = initialMargin > 0 ? (totalPnl / initialMargin) * 100 : 0;
    
    const currentValue = amount * entryPrice;
    const currentValueUSD = currentValue * tonPrice;
    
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
    };
  };

  const createMinimalPosition = (agg: AggregatedPosition): Position => {
    return {
      amount: agg.total_token_amount || '0',
      asset: agg.token,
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

  const displayedAsset = uniqueAggregatedAssets && uniqueAggregatedAssets.length > 0
    ? createMinimalPosition(uniqueAggregatedAssets[0])
    : uniquePositions.length > 0
    ? uniquePositions[0]
    : null;

  const displayedAggregated = uniqueAggregatedAssets && uniqueAggregatedAssets.length > 0
    ? uniqueAggregatedAssets[0]
    : null;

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

      <Typography sx={{ color: '#fff', fontSize: '26px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
        Assets <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500, marginLeft: '4px' }}>({(uniqueAggregatedAssets?.length || uniquePositions.length) || 0})</span>
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '350px'}}>
        {displayedAsset && (
          <AssetCard
            asset={displayedAsset}
            assetData={
              displayedAggregated
                ? calculateAssetData(displayedAggregated)
                : calculateAssetData({
                    entry_price: Number(displayedAsset.entry_price) / 1e9 || 0,
                    realized_pnl: displayedAsset.sync_pnl ? (Number(displayedAsset.sync_pnl) / 1e9).toString() : '0',
                    token: displayedAsset.asset,
                    total_token_amount: displayedAsset.sync_amount || '0',
                    total_ton_amount: displayedAsset.sync_margin ? (Number(displayedAsset.sync_margin) / 1e9).toString() : '0',
                  })
            }
            tonPrice={tonPrice}
            strategyId={strategyId}
          />
        )}
      </Box>
    </Box>
  );
};

