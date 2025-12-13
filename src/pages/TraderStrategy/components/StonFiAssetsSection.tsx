import React, { useState, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { Position } from '@/api/trustApi';
import { ORACLE_API } from '@/api/oracleApi';
import { useQuery } from '@tanstack/react-query';
import { AssetCard } from './AssetCard';
import { useNavigate } from 'react-router-dom';
import { TokenSearchSelector } from './TokenSearchSelector';
import { Token } from '@/components/SpotChart/types';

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

  const uniqueAssets = useMemo(() => {
    const assetMap = new Map<string, Position>();
    positions.forEach(position => {
      if (!assetMap.has(position.asset) || Number(position.entry_price) > 0) {
        assetMap.set(position.asset, position);
      }
    });
    return Array.from(assetMap.values());
  }, [positions]);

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

  const calculateAssetData = (position: Position) => {
    const amount = position.sync_amount ? Number(position.sync_amount) / 1e9 : 0;
    const realizedPnl = position.sync_pnl ? Number(position.sync_pnl) / 1e9 : 0;
    const initialMargin = position.sync_margin ? Number(position.sync_margin) / 1e9 : 0;
    const entryPrice = Number(position.entry_price) / 1e9 || 0;
    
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

  const mockAsset: Position = {
    amount: '1000000000',
    asset: 'TON',
    closed_at: null,
    direction: 'long',
    id: 1,
    idx: null,
    leverage: 1,
    limit_price: 0,
    opened_at: new Date().toISOString(),
    participants: '1',
    profit_or_loss: 0.5,
    stop_trigger_price: 0,
    strategy_id: 1,
    el_price: 2500000000,
    entry_price: 2500000000,
    margin: 1000000000,
    sync_amount: '1000000000',
    sync_pnl: '50000000',
    sync_margin: '1000000000',
    sync_amount_ton: '1000000000',
    icon_first: 'https://static.storm.tg/ton.png',
    icon_second: 'https://static.storm.tg/ton.png',
  };

  const displayedAsset = uniqueAssets.length > 0 ? uniqueAssets[0] : mockAsset;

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
        Assets <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500, marginLeft: '4px' }}>({uniqueAssets.length || 1})</span>
      </Typography>

        <AssetCard
          asset={displayedAsset}
          assetData={calculateAssetData(displayedAsset)}
          tonPrice={tonPrice}
          strategyId={strategyId}
        />
    </Box>
  );
};

