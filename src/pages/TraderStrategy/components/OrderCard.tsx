import { Box, Button, Typography, Dialog, DialogTitle, DialogContent, DialogActions, IconButton } from '@mui/material';
import { styled } from '@mui/material/styles';
import { CloseIcon, LongPositionArrow } from '@/components/icons';
import { formatOrderDate } from '@/utils/formatDate';
import { useMemo, useState } from 'react';
import { formatPosition } from '@/utils';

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
  const [openCancelModal, setOpenCancelModal] = useState(false);

  const handleCancelOrder = () => {
    // TODO: Implement cancel order logic
    console.log('Cancelling order...');
    setOpenCancelModal(false);
  };

  return (
    <Card>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '22px', marginTop: '10px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {type === 'Long' ? (
            <LongPositionArrow size={14} fill="#00B92D" />
          ) : (
            <LongPositionArrow 
              size={14} 
              fill="#FF3333" 
              style={{ transform: 'rotate(90deg)' }} 
            />
          )}
          <Typography sx={{ color: statusColor, fontSize: '15px', fontWeight: 600, marginLeft: '6px'}}>{type.toUpperCase()}</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center',  padding: '0px 5px', height: 17}}>
          <Typography sx={{ color: '#00B92D', fontWeight: 500, fontSize: '15px' }}>{status}</Typography>
        </Box>
      </Box>

      <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 700, margin: '10px 0px' }}>
        {getOrderTypeLabel(orderType)}
      </Typography>

      <OrderRow>
          <Box sx={{ display: 'flex', alignItems: 'flex-start'}}>
            <img src={pair.icons.first} width={18} height={18} alt={pair.name} style={{ borderRadius: '50%' }} />
            <img src={pair.icons.second} width={18} height={18} alt={pair.name} style={{ marginRight: 8, borderRadius: '50%', marginLeft: -8 }} />
          <Box>
            <Typography sx={{ color: '#fff', fontSize: '15px', lineHeight: '18px'}}>{pair.name}</Typography>
          </Box>
        </Box>
        <Typography sx={{ color: '#fff', fontSize: '15px' }}>{amount} {pair.baseAsset}</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Trigger price:</Typography>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>{formatPosition(triggerPrice)}</Typography>
      </OrderRow>

      <OrderRow>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>Margin in:</Typography>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px'}}>{formatPosition(marginIn)}</Typography>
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
            onClick={() => setOpenCancelModal(true)}
            sx={{
              color: '#fff',
              fontSize: '16px',
              height: 43,
              backgroundColor: '#454545',
              borderWidth: 0,
              borderRadius: '15px',
              textTransform: 'none',
              whiteSpace: 'nowrap',
              marginTop: '24px',
          }}
        >
          Cancel
        </Button>

        {/* Cancel Order Modal */}
        <Dialog
          open={openCancelModal}
          onClose={() => setOpenCancelModal(false)}
          maxWidth="xs"
          fullWidth
          PaperProps={{
            sx: {
              backgroundColor: '#1a1a1a',
              color: '#fff',
              borderRadius: '15px',
              border: '1px solid #333',
              padding: '16px'
            }
          }}
        >
          <DialogTitle sx={{ 
            color: '#fff', 
            fontSize: '16px', 
            fontWeight: 600,
            textAlign: 'center',
            padding: 0,
            paddingBottom: '24px',
            position: 'relative'
          }}>
            Cancel order
            <IconButton
              onClick={() => setOpenCancelModal(false)}
              sx={{
                position: 'absolute',
                right: -16,
                top: -10,
                color: '#FFFFFF',
                '&:hover': {
                  color: '#A3A3A3',
                }
              }}
            >
              <CloseIcon size={30} withCircle={false} color='#FFFFFF' strokeWidth={2.5} />
            </IconButton>
          </DialogTitle>
          
          <DialogContent sx={{ padding: 0, marginBottom: '24px' }}>
            {/* Order Type */}
            <Box display={'flex'} justifyContent={'space-between'}>
              <Typography sx={{ 
                color: '#fff', 
                fontSize: '15px',
                fontWeight: 400,
                textAlign: 'left'
              }}>
                {getOrderTypeLabel(orderType)}
              </Typography>

              {/* Long/Short indicator */}
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center',
                justifyContent: 'flex-end',
                marginBottom: '16px'
              }}>
                {type === 'Long' ? (
                  <LongPositionArrow fill="#00B92D" size={16} />
                ) : (
                  <LongPositionArrow 
                    size={16} 
                    fill="#FF3333" 
                    style={{ transform: 'rotate(90deg)' }} 
                  />
                )}
                <Typography sx={{ 
                  color: type === 'Long' ? '#00B92D' : '#FF3333', 
                  fontSize: '15px', 
                  fontWeight: 400,
                  marginLeft: '6px'
                }}>
                  {type.toUpperCase()}
                </Typography>
              </Box>
            </Box>

            {/* Pair with icons */}
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <img src={pair.icons.first} width={18} height={18} alt={pair.name} style={{ borderRadius: '50%', marginRight: 8 }} />
                <img src={pair.icons.second} width={18} height={18} alt={pair.name} style={{ borderRadius: '50%', marginLeft: -8, marginRight: 8 }} />
                <Typography sx={{ color: '#fff', fontSize: '15px', fontWeight: 400 }}>
                  {pair.name}
                </Typography>
              </Box>
              <Typography sx={{ 
                color: '#fff', 
                fontSize: '15px', 
                fontWeight: 400 
              }}>
                {amount} {pair.baseAsset}
              </Typography>
            </Box>
          </DialogContent>

          <DialogActions sx={{ padding: 0 }}>
            <Button
              onClick={handleCancelOrder}
              fullWidth
              variant="contained"
              sx={{
                backgroundColor: '#454545',
                color: '#fff',
                borderRadius: '15px',
                textTransform: 'none',
                fontSize: '16px',
                fontWeight: 500,
                height: '43px',
                '&:hover': {
                  backgroundColor: '#666',
                }
              }}
            >
              Confirm
            </Button>
          </DialogActions>
        </Dialog>
          </>
      )}
    </Card>
  );
}; 