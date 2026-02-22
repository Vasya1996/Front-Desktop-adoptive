import { Box, Button, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { LongPositionArrow } from '@/components/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreateOrderDrawer } from './CreateOrderDrawer';
import { formatPosition } from '@/utils';
// import { LongPositionArrow, PlusInSquare } from '@/components/icons';
// import { LargeMinus } from '@/components/icons/LargeMinus';

const Card = styled(Box)({
    background: '#222222',
    borderRadius: '10px',
    padding: '16px',
    border: 'none',
    marginTop: '20px',
});
  
const OrderRow = styled(Box)({
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    color: 'rgba(255,255,255,0.7)'
});



interface PositionCardProps {
  type: 'Long' | 'Short';
  profit: {
    amount: number;
    percentage: string | number;
  };
  pair: {
    name: string;
    icons: {
      first: string;
      second: string;
    }
  };
  amount: string;
  entryPrice: string;
  estLiqPrice: string;
  unrealizedPnL: {
    amount: number;
    percentage: number;
  };
  realizedPnL: {
    amount: number;
    percentage: number;
  };
  margin: string | number;
  leverage: string;
  onClosePosition: () => void;
  onAddMargin: () => void;
  onRemoveMargin: () => void;
  isCreator: boolean;
  createdAt: Date;
  protocol?: string;
  assetSymbol?: string;
  contractAddress?: string | null;
  strategyId?: string | null;
}

export const PositionCard: React.FC<PositionCardProps> = ({
  type,
  profit,
  pair,
  amount,
  entryPrice,
  estLiqPrice,
  unrealizedPnL,
  realizedPnL,
  margin,
  leverage,
  onClosePosition,
  createdAt,
  isCreator,
  protocol = 'storm',
  assetSymbol,
  contractAddress,
  strategyId
}) => {
  const navigate = useNavigate();
  const [createOrderDrawerOpen, setCreateOrderDrawerOpen] = useState(false);
  
  const handleCreateOrderClick = () => {
    setCreateOrderDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    setCreateOrderDrawerOpen(false);
  };

  const handleBuyClick = () => {
    if (strategyId && assetSymbol) {
      sessionStorage.setItem('currentStrategyId', strategyId);
      const tokenParam = contractAddress || assetSymbol.toLowerCase();
      navigate(`/spot?token=${tokenParam}`, {
        state: {
          tradeType: 'buy',
          strategyId: strategyId
        }
      });
    }
  };

  const handleSellClick = () => {
    if (strategyId && assetSymbol) {
      sessionStorage.setItem('currentStrategyId', strategyId);
      const tokenParam = contractAddress || assetSymbol.toLowerCase();
      navigate(`/spot?token=${tokenParam}`, {
        state: {
          tradeType: 'sell',
          strategyId: strategyId
        }
      });
    }
  };

  return (
    <Card>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', marginTop: '10px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {type === 'Long' ? (
            <LongPositionArrow fill="#00B92D" size={14} />
          ) : (
            <LongPositionArrow 
              size={14} 
              fill="#FF3333" 
              style={{ transform: 'rotate(90deg)' }} 
            />
          )}
          <Typography sx={{ color: type === 'Long' ? '#00B92D' : '#FF3333', fontSize: '15px', marginLeft: '6px', fontWeight: 600}}>{type.toUpperCase()} {leverage}</Typography>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0px 5px'}}>
          <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500 }}>Profit</Typography>
        
        </Box>
      </Box>

      <OrderRow>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: 1, }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <img src={pair.icons.first} width={18} height={18} alt={pair.name} style={{ borderRadius: '50%' }} />
            <img src={pair.icons.second} width={18} height={18} alt={pair.name} style={{ marginRight: 4, borderRadius: '50%', marginLeft: -4 }} />
            <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 600}}>{amount}</Typography>
          </Box>
        <Typography sx={{ color: profit.amount >= 0  ? '#00B92D' : '#FF3333', fontSize: '15px', fontWeight: 500 }}>{Number(profit.amount).toFixed(2)} USDT ({Number.isFinite(profit.percentage) ? Number(profit.percentage).toFixed(2) : '0'}%)</Typography>
        </Box>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Margin</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px'}}>{Number(margin).toFixed(2)} TON</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Entry price</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px'}}>{formatPosition(entryPrice)} USD</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Est.Liq. Price</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px'}}>{formatPosition(estLiqPrice)} USD</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Unrealized PnL</Typography>
        <Typography sx={{ fontSize: '15px', color: unrealizedPnL.amount >= 0 ? '#00B92D' : '#FF3333'}}>
          {Number(unrealizedPnL.amount).toFixed(2)} USDT ({unrealizedPnL.percentage ? Number(unrealizedPnL.percentage).toFixed(2) : '0'}%)
        </Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Realized PnL</Typography>
        <Typography sx={{ fontSize: '15px', color: realizedPnL.amount >= 0 ? '#00B92D' : '#FF3333'}}>
          {Number(realizedPnL.amount).toFixed(2)} USDT ({realizedPnL.percentage ? Number(realizedPnL.percentage).toFixed(2) : '0'}%)
        </Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Opening Date</Typography>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>
            {`${new Date(createdAt).toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            })} - ${new Date(createdAt).toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            })}`}
        </Typography>
      </OrderRow>

      {isCreator && (
        <Box sx={{ display: 'flex', justifyContent: 'center', marginTop: '24px', gap: '24px' }}>
          {protocol === 'stonfi' ? (
            <>
              <Button 
                fullWidth 
                variant="outlined"
                onClick={handleBuyClick}
                sx={{
                  color: '#101010',
                  fontSize: '16px',
                  height: 43,
                  backgroundColor: '#E0E0E0',
                  borderWidth: 0,
                  borderRadius: '15px',
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Buy
              </Button>
              <Button 
                fullWidth 
                variant="outlined"
                onClick={handleSellClick}
                sx={{
                  color: '#fff',
                  fontSize: '16px',
                  height: 43,
                  backgroundColor: '#454545',
                  borderWidth: 0,
                  borderRadius: '15px',
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Sell
              </Button>
            </>
          ) : (
            <>
          <Button 
            fullWidth 
            variant="outlined"
            onClick={onClosePosition}
            sx={{
              color: '#fff',
              fontSize: '16px',
              height: 43,
              backgroundColor: '#454545',
              borderWidth: 0,
              borderRadius: '15px',
              textTransform: 'none',
              whiteSpace: 'nowrap',
          }}
        >
          Close position
        </Button>
        <Button 
            fullWidth 
            variant="outlined"
            onClick={handleCreateOrderClick}
            sx={{
              color: '#101010',
              fontSize: '16px',
              height: 43,
              backgroundColor: '#E0E0E0',
              borderWidth: 0,
              borderRadius: '15px',
              textTransform: 'none',
              whiteSpace: 'nowrap',
          }}
        >
          Create order
        </Button>
            </>
          )}
      </Box>
      )}

      <CreateOrderDrawer 
        open={createOrderDrawerOpen}
        onClose={handleDrawerClose}
        initialType={type}
        userBalance={Number(margin)}
      />
      
     {/* {isCreator && (
        <Box sx={{ display: 'flex', flex: 1, justifyContent: 'center', alignItems: 'center', margin: '20px 0px 10px', gap: '10px' }}>
          <Button 
                fullWidth 
                variant="outlined"
                sx={{ 
                  mt: 2,
                  color: '#1C8842',
                  borderColor: '#1C8842',
                  fontSize: '15px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: '0px',
                  width: 130,
                  height: 30,
                  textTransform: 'none'
                }}
                onClick={onAddMargin}
              >
                Add <PlusInSquare size={13} className='ml-[11px]' />
          </Button>
          <Button 
                fullWidth 
                variant="outlined"
                sx={{ 
                  mt: 2,
                  borderColor: '#E01B3C',
                  color: '#E01B3C',
                  fontSize: '15px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: '0px',
                  width: 130,
                  height: 30,
                  textTransform: 'none'
                }}
                onClick={onRemoveMargin}
              >
                <LargeMinus size={13} className='mr-[11px]' />Remove
          </Button>
        </Box>
      )} */}
    </Card>
  );
}; 