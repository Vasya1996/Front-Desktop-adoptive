import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { Position } from '@/api/trustApi';
import { formatNumber } from '@/utils';
import tonIcon from '@/assets/images/ton.png';

const Card = styled(Box)({
  background: '#222222',
  borderRadius: '10px',
  padding: '16px',
  border: 'none',
  marginTop: '20px',
});

const AssetRow = styled(Box)({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
});

const BuyButton = styled(Button)({
  flex: 1,
  height: '43px',
  backgroundColor: '#E0E0E0',
  color: '#101010',
  borderRadius: '15px',
  textTransform: 'none',
  fontSize: '16px',
  marginRight: '12px',
  '&:hover': {
    backgroundColor: '#E0E0E0',
  },
});

const SellButton = styled(Button)({
  flex: 1,
  height: '43px',
  backgroundColor: '#454545',
  color: '#fff',
  borderRadius: '15px',
  textTransform: 'none',
  fontSize: '16px',
  marginLeft: '12px',
  '&:hover': {
    backgroundColor: '#555555',
  },
});

interface AssetData {
  amount: number;
  realizedPnl: number;
  unrealizedPnl: number;
  initialMargin: number;
  entryPrice: number;
  profitPercentage: number;
  currentValue: number;
  currentValueUSD: number;
  totalPnl: number;
  positionSizeInTon: number;
}

interface AssetCardProps {
  asset: Position;
  assetData: AssetData;
  tokenIcon?: string;
  tonPrice: number;
  strategyId?: string | null;
  isFirst: boolean;
}

export const AssetCard: React.FC<AssetCardProps> = ({ asset, assetData, tokenIcon, tonPrice, strategyId, isFirst }) => {
  const navigate = useNavigate();
  const isProfit = assetData.totalPnl >= 0;
  
  const iconSrc = tokenIcon && tokenIcon.trim() !== '' ? tokenIcon : tonIcon;

  const getRoundedDownValue = (value: number) => {
    if (value <= 0) return 0;
    const decimals = Math.abs(value) < 1 ? 6 : 4;
    const multiplier = Math.pow(10, decimals);
    const floored = Math.floor(value * multiplier) / multiplier;
    return floored;
  };

  const handleBuyClick = () => {
    if (strategyId) {
      sessionStorage.setItem('currentStrategyId', strategyId);
    }
    navigate(`/spot/${(asset.asset || '').toLowerCase()}`, { 
      state: { 
        tradeType: 'buy',
        strategyId: strategyId || undefined
      } 
    });
  };

  const handleSellClick = () => {
    if (strategyId) {
      sessionStorage.setItem('currentStrategyId', strategyId);
    }
    navigate(`/spot/${(asset.asset || '').toLowerCase()}`, { 
      state: { 
        tradeType: 'sell',
        strategyId: strategyId || undefined
      } 
    });
  };

  return (
    <Card sx={{ marginTop: isFirst ? 0 : '20px' }}>
      <AssetRow sx={{ marginBottom: '10px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500 }}>Profit:</Typography>
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ color: isProfit ? '#00B92D' : '#FF3333', fontSize: '15px', fontWeight: 400 }}>
            {isProfit ? '+' : ''}{formatNumber(getRoundedDownValue(assetData.profitPercentage))}% ({formatNumber(getRoundedDownValue(assetData.totalPnl))} TON)
          </Typography>
        </Box>
      </AssetRow>
      <AssetRow sx={{ marginBottom: '8px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Position size:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>
          {formatNumber(getRoundedDownValue(assetData.positionSizeInTon))} TON <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>(${formatNumber(getRoundedDownValue(assetData.positionSizeInTon * tonPrice), false)})</span>
        </Typography>
      </AssetRow>
      <AssetRow sx={{ marginBottom: '24px', height: '36px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          
        <img
          src={iconSrc}
          width={24}
          height={24}
          alt={asset.asset}
          style={{ borderRadius: '50%', marginRight: '5px' }}
          onError={(e) => {
            (e.target as HTMLImageElement).src = tonIcon;
          }}
        />
        <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 600 }}>
          {formatNumber(getRoundedDownValue(assetData.amount))} {(asset.asset || '').toUpperCase()}
        </Typography>
        </Box>
      </AssetRow>



      <AssetRow sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Realized PnL:</Typography>
        <Typography sx={{ color: assetData.realizedPnl >= 0 ? '#00B92D' : '#FF3333', fontSize: '15px' }}>
          {formatNumber(getRoundedDownValue(assetData.realizedPnl))} TON (${formatNumber(getRoundedDownValue(assetData.realizedPnl * tonPrice), false)})
        </Typography>
      </AssetRow>

      <AssetRow sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Unrealized PnL:</Typography>
        <Typography sx={{ color: assetData.unrealizedPnl >= 0 ? '#00B92D' : '#FF3333', fontSize: '15px' }}>
          {formatNumber(getRoundedDownValue(assetData.unrealizedPnl))} TON <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>(${formatNumber(getRoundedDownValue(assetData.unrealizedPnl * tonPrice), false)})</span>
        </Typography>
      </AssetRow>

      <AssetRow sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Initial position:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>
          {formatNumber(getRoundedDownValue(assetData.initialMargin))} TON <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>(${formatNumber(getRoundedDownValue(assetData.initialMargin * tonPrice), false)})</span> 
        </Typography>
      </AssetRow>

      <AssetRow sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Entry price:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>
          {formatNumber(getRoundedDownValue(assetData.entryPrice))} TON
        </Typography>
      </AssetRow>

      <Box sx={{ display: 'flex', marginTop: '20px' }}>
        <BuyButton onClick={handleBuyClick}>Buy</BuyButton>
        <SellButton onClick={handleSellClick}>Sell</SellButton>
      </Box>
    </Card>
  );
};

