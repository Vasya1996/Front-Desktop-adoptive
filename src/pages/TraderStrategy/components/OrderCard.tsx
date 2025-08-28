import { Box, Button, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { LongPositionArrow } from '@/components/icons';
import { formatOrderDate } from '@/utils/formatDate';
import { useMemo } from 'react';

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

interface OrderCardProps {
  type: 'Long' | 'Short';
  orderType: 'take' | 'stop' | 'limit' | 'market' | 'liquidation';
  status: 'ACTIVE' | 'PENDING';
  statusColor?: string;
  pair: {
    name: string;
    collateral: string;
    baseAsset: string;
    icons: {
      first: string;
      second: string;
    }
  };
  amount: string | number;
  triggerPrice: string | number;
  marginIn: string;
  date: string;
  isCreator: boolean;
}

const getOrderTypeLabel = (type: string): string => {
  switch (type) {
    case 'take':
      return 'Take profit';
    case 'stop':
      return 'Stop loss';
    case 'limit':
      return 'Limit';
    case 'market':
      return 'Market';
    case 'liquidation':
      return 'Liquidation';
    default:
      return type;
  }
};

export const OrderCard: React.FC<OrderCardProps> = ({
  type,
  orderType,
  status,
  statusColor = '#16A34A',
  pair,
  amount,
  triggerPrice,
  marginIn,
  date,
  isCreator
}) => {
  const formattedDate = useMemo(() => formatOrderDate(date), [date]);

  return (
    <Card>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '22px', marginTop: '10px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {type === 'Long' ? (
            <LongPositionArrow size={14} />
          ) : (
            <LongPositionArrow 
              size={14} 
              fill="#EF4444" 
              style={{ transform: 'rotate(90deg)' }} 
            />
          )}
          <Typography sx={{ color: '#fff', fontSize: '14px', marginLeft: '6px'}}>{type.toUpperCase()}</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center',  padding: '0px 5px', height: 17}}>
          <Typography sx={{ color: statusColor, fontWeight: 500, fontSize: '15px' }}>{status}</Typography>
        </Box>
      </Box>

      <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 700, margin: '10px 0px' }}>
        {getOrderTypeLabel(orderType)}
      </Typography>

      <OrderRow>
          <Box sx={{ display: 'flex', alignItems: 'flex-start'}}>
            <img src={pair.icons.first} width={29} height={29} alt={pair.name} style={{ borderRadius: '50%' }} />
            <img src={pair.icons.second} width={29} height={29} alt={pair.name} style={{ marginRight: 8, borderRadius: '50%', marginLeft: -8 }} />
          <Box>
            <Typography sx={{ color: '#fff', fontSize: '15px', lineHeight: '18px'}}>{pair.name}</Typography>
            <Typography sx={{ color: '#A3A3A3', fontSize: '15px', lineHeight: '14px'}}>{pair.collateral}</Typography>
          </Box>
        </Box>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>{amount} {pair.baseAsset}</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Trigger price:</Typography>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>{triggerPrice}</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Margin in:</Typography>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>{marginIn}</Typography>
      </OrderRow>

      <OrderRow sx={{ marginBottom: '0px'}}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Date:</Typography>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>{formattedDate}</Typography>
      </OrderRow>

      {isCreator && (
        <>
      
      <Button 
            fullWidth
            variant="outlined"
            onClick={() => {}}
            sx={{
              color: '#fff',
              fontSize: '16px',
              height: 43,
              backgroundColor: '#454545',
              borderWidth: 0,
              borderRadius: '15px',
              textTransform: 'none',
              whiteSpace: 'nowrap',
              marginTop: '8px',
          }}
        >
          Cancel
        </Button>
          </>
      )}
    </Card>
  );
}; 