import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { Position } from '@/api/trustApi';
import { formatNumber, formatPosition } from '@/utils';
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
  totalTonAmount: number;
  profitInTon: number;
}

interface AssetCardProps {
  asset: Position;
  assetData: AssetData;
  tokenIcon?: string;
  tonPrice?: number;
  strategyId?: string | null;
  isFirst: boolean;
  isCreator: boolean;
  contractAddress: string | null;
}

export const AssetCard: React.FC<AssetCardProps> = ({ asset, assetData, tokenIcon, tonPrice, strategyId, isFirst, isCreator, contractAddress }) => {
  const navigate = useNavigate();
  const isProfit = assetData.profitInTon >= 0;
  const isRealizedPnlProfit = assetData.realizedPnl >= 0;
  const isUnrealizedPnlProfit = assetData.unrealizedPnl >= 0;
  
  const iconSrc = tokenIcon && tokenIcon.trim() !== '' ? tokenIcon : tonIcon;

  const preselectedToken = {
    address: contractAddress || '',
    symbol: asset.asset || '',
    name: asset.asset || '',
    icon: iconSrc,
  };

  const handleBuyClick = () => {
    if (strategyId) {
      sessionStorage.setItem('currentStrategyId', strategyId);
    }
    navigate(`/spot?token=${contractAddress || (asset.asset || '').toLowerCase()}`, {
      state: {
        tradeType: 'buy',
        strategyId: strategyId || undefined,
        preselectedToken,
      }
    });
  };

  const handleSellClick = () => {
    if (strategyId) {
      sessionStorage.setItem('currentStrategyId', strategyId);
    }
    navigate(`/spot?token=${contractAddress || (asset.asset || '').toLowerCase()}`, {
      state: {
        tradeType: 'sell',
        strategyId: strategyId || undefined,
        preselectedToken,
      }
    });
  };

  return (
    <Card sx={{ marginTop: isFirst ? 0 : '20px' }}>
      <AssetRow sx={{ marginBottom: '10px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500 }}>Profit:</Typography>
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ color: isProfit ? '#00B92D' : '#FF3333', fontSize: '15px', fontWeight: 400 }}>
            {isProfit ? '+' : ''}{Number(assetData.profitPercentage).toFixed(2)}% ({formatPosition(assetData.profitInTon)} TON)
          </Typography>
        </Box>
      </AssetRow>
      <AssetRow sx={{ marginBottom: '16px', height: '36px' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', height: 24 }}>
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
                {formatPosition(assetData.amount)} {(asset.asset || '').toUpperCase()}
              </Typography>
            </Box>
            <Box className="flex flex-col items-end justify-center h-[36px]">
              <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 500, lineHeight: '18px' }}>
                {formatPosition(assetData.totalTonAmount ?? assetData.positionSizeInTon)} TON
              </Typography>
            </Box>
          </Box>
          <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400, lineHeight: '18px', alignSelf: 'flex-end'}}>(${formatNumber((assetData.totalTonAmount ?? assetData.positionSizeInTon) * (tonPrice || 0), false)})</span>
        </Box>
      </AssetRow>



      <AssetRow sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Realized PnL:</Typography>
        <Typography sx={{ color: isRealizedPnlProfit ? '#00B92D' : '#FF3333', fontSize: '15px' }}>
          {formatPosition(assetData.realizedPnl)} TON
        </Typography>
      </AssetRow>

      <AssetRow sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Unrealized PnL:</Typography>
        <Typography sx={{ color: isUnrealizedPnlProfit ? '#00B92D' : '#FF3333', fontSize: '15px' }}>
          {formatPosition(assetData.unrealizedPnl)} TON
        </Typography>
      </AssetRow>

      <AssetRow sx={{ marginBottom: '16px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Initial position:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>
          {formatPosition(assetData.initialMargin)} TON <span style={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>(${formatNumber(assetData.initialMargin * (tonPrice || 0), false)})</span> 
        </Typography>
      </AssetRow>

      <AssetRow sx={{ marginBottom: isCreator ? '16px' : '0px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 400 }}>Entry price:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>
          {formatPosition(assetData.entryPrice)} TON
        </Typography>
      </AssetRow>

      {isCreator && <Box sx={{ display: 'flex', marginTop: '20px' }}>
        <BuyButton onClick={handleBuyClick}>Buy</BuyButton>
        <SellButton onClick={handleSellClick}>Sell</SellButton>
      </Box>}
    </Card>
  );
};

