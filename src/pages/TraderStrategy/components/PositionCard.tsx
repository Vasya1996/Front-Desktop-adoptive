import { Box, Button, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { LongPositionArrow } from '@/components/icons';
// import { LongPositionArrow, PlusInSquare } from '@/components/icons';
// import { LargeMinus } from '@/components/icons/LargeMinus';

const Card = styled(Box)({
    background: '#222222',
    borderRadius: '10px',
    padding: '10px',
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
  // onAddMargin,
  // onRemoveMargin,
  isCreator
}) => {
  console.log('--pair:', pair);

  return (
    <Card>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', marginTop: '10px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {type === 'Long' ? (
            <LongPositionArrow size={14} />
          ) : (
            <LongPositionArrow 
              size={14} 
              fill="#00B92D" 
              style={{ transform: 'rotate(90deg)' }} 
            />
          )}
          <Typography sx={{ color: '#00B92D', fontSize: '15px', marginLeft: '6px', fontWeight: 600, fontFamily: 'Roboto'}}>{type.toUpperCase()} {leverage}</Typography>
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
            <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 600, fontFamily: 'Roboto'}}>{amount}</Typography>
          </Box>
        <Typography sx={{ color: profit.amount > 0  ? '#00B92D' : '#FF3333', fontSize: '15px', fontWeight: 500 }}>{profit.amount} USDT ({Number.isFinite(profit.percentage) ? Number(profit.percentage).toFixed(2) : '0'}%)</Typography>
        </Box>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>Entry price:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>{Number(entryPrice).toFixed(6)} USD</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>Est.Liq. Price</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>{Number(estLiqPrice).toFixed(6)} USD</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontWeight: 500}}>Unrealized PnL:</Typography>
        <Typography sx={{ fontSize: '15px', color: unrealizedPnL.amount < 0 ? '#00B92D' : '#FF3333'}}>
          {unrealizedPnL.amount} USDT ({unrealizedPnL.percentage ? Number(unrealizedPnL.percentage).toFixed(2) : '0'}%)
        </Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>Realized PnL:</Typography>
        <Typography sx={{ fontSize: '15px', color: realizedPnL.amount < 0 ? '#A81E35' : '#1C8842'}}>
          {realizedPnL.amount} USDT ({realizedPnL.percentage ? Number(realizedPnL.percentage).toFixed(2) : '0'}%)
        </Typography>
      </OrderRow>

      {isCreator && (
        <Box sx={{ display: 'flex', justifyContent: 'center', marginTop: '36px', marginBottom: '32px' }}>
          <Button 
            fullWidth 
            variant="outlined"
            onClick={onClosePosition}
            sx={{
              mt: 2,
              color: '#AFAFAF',
              fontSize: '15px',
              height: 30,
              width: 130,
              borderColor: '#AFAFAF',
              borderRadius: '5px',
              textTransform: 'none',
              whiteSpace: 'nowrap',
          }}
        >
          Close position
        </Button>
      </Box>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', margin: '10px 0px' }}>
        <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 600, opacity: 0.5 }}>Margin</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 600, opacity: 0.5 }}>Leverage</Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', margin: '10px 0px' }}>
        <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 600 }}>{margin}</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 600 }}>{leverage}</Typography>
      </Box>
      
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