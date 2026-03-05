import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { Position } from '@/api/trustApi';
import { formatNumber, formatPosition } from '@/utils';
import tonIcon from '@/assets/images/ton.png';
import { useIsDesktop } from '@/hooks/useIsDesktop';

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
  const isDesktop = useIsDesktop();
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

  if (isDesktop) {
    return (
      <Card sx={{ marginTop: isFirst ? 0 : '10px', padding: '12px 14px', border: '1px solid #2a2a2a' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: isCreator ? '1.6fr 1fr 1fr 1fr 1fr auto' : '1.8fr 1fr 1fr 1fr 1fr', gap: '10px', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
            <img src={iconSrc} width={22} height={22} alt={asset.asset} style={{ borderRadius: '50%', marginRight: 8 }} onError={(e) => { (e.target as HTMLImageElement).src = tonIcon; }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ color: '#fff', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {formatPosition(assetData.amount)} {(asset.asset || '').toUpperCase()}
              </Typography>
              <Typography sx={{ color: '#8f8f8f', fontSize: 12 }}>
                {formatPosition(assetData.entryPrice)} TON entry
              </Typography>
            </Box>
          </Box>

          <Box>
            <Typography sx={{ color: '#8f8f8f', fontSize: 11 }}>Value</Typography>
            <Typography sx={{ color: '#fff', fontSize: 13 }}>{formatPosition(assetData.totalTonAmount ?? assetData.positionSizeInTon)} TON</Typography>
          </Box>

          <Box>
            <Typography sx={{ color: '#8f8f8f', fontSize: 11 }}>Realized</Typography>
            <Typography sx={{ color: isRealizedPnlProfit ? '#00B92D' : '#FF3333', fontSize: 13 }}>{formatPosition(assetData.realizedPnl)} TON</Typography>
          </Box>

          <Box>
            <Typography sx={{ color: '#8f8f8f', fontSize: 11 }}>Unrealized</Typography>
            <Typography sx={{ color: isUnrealizedPnlProfit ? '#00B92D' : '#FF3333', fontSize: 13 }}>{formatPosition(assetData.unrealizedPnl)} TON</Typography>
          </Box>

          <Box sx={{ textAlign: 'right' }}>
            <Typography sx={{ color: '#8f8f8f', fontSize: 11 }}>P/L</Typography>
            <Typography sx={{ color: isProfit ? '#00B92D' : '#FF3333', fontSize: 13, fontWeight: 600 }}>
              {isProfit ? '+' : ''}{Number(assetData.profitPercentage).toFixed(2)}%
            </Typography>
            <Typography sx={{ color: isProfit ? '#00B92D' : '#FF3333', fontSize: 12 }}>
              {formatPosition(assetData.profitInTon)} TON
            </Typography>
          </Box>

          {isCreator && (
            <Box sx={{ display: 'flex', gap: '6px' }}>
              <Button onClick={handleBuyClick} sx={{ minWidth: '64px', height: '30px', borderRadius: '8px', textTransform: 'none', background: '#E0E0E0', color: '#111', '&:hover': { background: '#E0E0E0' } }}>Buy</Button>
              <Button onClick={handleSellClick} sx={{ minWidth: '64px', height: '30px', borderRadius: '8px', textTransform: 'none', background: '#454545', color: '#fff', '&:hover': { background: '#555' } }}>Sell</Button>
            </Box>
          )}
        </Box>
      </Card>
    );
  }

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

