import { Box, Typography } from '@mui/material';
// import { Box, Button, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
// import { CloseIcon } from '@/components/icons';
import { LongPositionArrow } from '@/components/icons';
import { Divider } from '@mui/material';
import { formatOrderDate } from '@/utils/formatDate';

const Card = styled(Box)({
    background: 'linear-gradient(60deg, #494433 15%,rgb(43, 40, 37) 100%)',
    borderRadius: '10px',
    padding: '10px',
    border: 'none',
    marginTop: '20px',
});
  
const OrderRow = styled(Box)({
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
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
  // isCreator
}) => {
  const formattedDate = formatOrderDate(date);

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
          <Typography sx={{ color: '#fff', fontSize: '14px', marginLeft: '6px'}}>{type}</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', border: `1px solid ${statusColor}`, borderRadius: '2px', padding: '0px 5px', height: 17}}>
          <Typography sx={{ color: statusColor, fontWeight: 700, fontSize: '15px' }}>{status}</Typography>
        </Box>
      </Box>
      
      <Divider sx={{ borderColor: 'rgba(112, 117, 121, 0.31)', margin: '0px -10px'}}/>

      <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 700, margin: '10px 0px' }}>
        {getOrderTypeLabel(orderType)}
      </Typography>

      <OrderRow>
          <Box sx={{ display: 'flex', alignItems: 'flex-start'}}>
            <img src={pair.icons.first} width={29} height={29} alt={pair.name} style={{ borderRadius: '50%' }} />
            <img src={pair.icons.second} width={29} height={29} alt={pair.name} style={{ marginRight: 8, borderRadius: '50%', marginLeft: -8 }} />
          <Box>
            <Typography sx={{ color: '#fff', fontSize: '15px', lineHeight: '18px'}}>{pair.name}</Typography>
            <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.3, lineHeight: '14px'}}>{pair.collateral}</Typography>
          </Box>
        </Box>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>{amount} {pair.baseAsset}</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>Trigger price:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>{triggerPrice}</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>Margin in:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>{marginIn}</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>Date:</Typography>
        <Typography sx={{ color: '#fff', fontSize: '15px', opacity: 0.5}}>{formattedDate}</Typography>
      </OrderRow>

      {/* {isCreator && (
        <>
          <Divider sx={{ borderColor: 'rgba(112, 117, 121, 0.31)', margin: '0px -10px'}}/>
      
      <Button 
              fullWidth 
              variant="text"
              sx={{ 
                mt: 2,
                color: '#fff',
                fontSize: '15px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CloseIcon withCircle={false} /> CANCEL
            </Button>
          </>
      )} */}
    </Card>
  );
}; 