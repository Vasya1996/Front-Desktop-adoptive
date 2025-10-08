import React, { useState, useEffect, useMemo } from 'react';
import { 
  Box, 
  Button, 
  Typography, 
  Drawer, 
  Slider, 
  TextField
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { ClosePositionData } from '../TraderStrategy';
import { getCloseFee, Numeric } from '@storm-trade/dex-math';
import { BigNumber as BigNumberJS } from 'bignumber.js';
import { formatNumber } from '@/utils';
import { calculateTradingFee, getPositionFee, getPositionDiscount } from '@/utils/feeCalculation';
import { useMutation } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { toast } from 'react-hot-toast';
import { Spinner } from '@/components/ui/spinner';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { CloseIcon } from '@/components/icons';

const PriceField = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#1F1F1F',
    borderRadius: '12px',
    height: '48px',
    outline: 'none',
  },
  '& .MuiOutlinedInput-input': {
    color: '#fff',
    fontSize: '16px',
    textAlign: 'right',
    padding: '12px 16px',
    outline: 'none'
  },
});

const CustomSlider = styled(Slider)({
  color: '#A3A3A3',
  height: 1,
  '& .MuiSlider-track': {
    border: 'none',
    backgroundColor: '#A3A3A3',
  },
  '& .MuiSlider-rail': {
    backgroundColor: '#333',
  },
  '& .MuiSlider-mark': {
    height: 4,
    width: 4,
    borderRadius: '50%',
  },
  '& .MuiSlider-root': {
    padding: '16px'
  },
  '& .MuiSlider-thumb': {
    height: 10,
    width: 10,
    backgroundColor: '#FFD235',
    border: '1px solid #FFD235',
    '&:focus, &:hover, &.Mui-active, &.Mui-focusVisible': {
      boxShadow: '0 0 0 8px rgba(163, 163, 163, 0.16)',
    },
    '&:before': {
      display: 'none',
    },
  },
  '& .MuiSlider-valueLabel': {
    backgroundColor: '#A3A3A3',
    color: '#fff',
    fontSize: '12px',
    padding: '4px 8px',
    borderRadius: '4px',
    '&:before': {
      color: '#A3A3A3',
    },
  },
});

interface ClosePositionDrawerProps {
  open: boolean;
  onClose: () => void;
  data: ClosePositionData | null;
  strategyId: string;
}

export const ClosePositionDrawer: React.FC<ClosePositionDrawerProps> = ({ open, onClose, data, strategyId }) => {
  const [balancePercent, setBalancePercent] = useState(100);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const { 
      mutateAsync: closePosition, 
  } = useMutation({
      mutationFn: (data: {positionId?: number, amount: number, strategyId: string}) => TRUST_API.closePosition(data)
  });

  useEffect(() => {
    if (!open) {
      setBalancePercent(100);
    }
  }, [open]);

  const isPositive = data?.unrealizedPnL && Number(data?.unrealizedPnL) > 0;

  const totalAmount = useMemo(() => {
    return data?.amount ?? 0;
  }, [data?.amount]);

  const amount = (totalAmount * balancePercent) / 100;

  const closePrice = useMemo(() => {
    return formatNumber(Number(data?.market.amm?.indexPrice) / 1e9);
  }, [data?.market.amm?.indexPrice]);

  const closeFee = useMemo(() => {
    const closePercent = totalAmount && amount ? amount / totalAmount : 0;
    
    // Use existing close fee calculation as fallback
    const existingCloseFee = getCloseFee(
      data?.dexPosition?.notional as Numeric,
      data?.dexPosition?.feeRate as Numeric,
      closePercent
    )
      .decimalPlaces(0, BigNumberJS.ROUND_DOWN)
      .div(1e9)
      .toString();

    // Try to calculate new fee if we have market settings and strategy data
    if (data?.market?.settings && data?.market?.amm) {
      try {
        const positionFee = getPositionFee(data.market.settings);
        const positionDiscount = getPositionDiscount(data); // Assuming strategy data is available in data
        
        const feeCalculation = calculateTradingFee(
          positionFee,
          positionDiscount,
          1, // leverage for close position
          Number(amount)
        );
        
        return feeCalculation.feeAmount.toString();
      } catch (error) {
        console.warn('Failed to calculate new fee, using existing calculation:', error);
      }
    }
    
    return existingCloseFee;
  }, [data?.dexPosition?.notional, data?.dexPosition?.feeRate, data?.market?.settings, totalAmount, amount]);

  const total = useMemo(() => {
    return formatNumber(Number(data?.unrealizedPnL) * (balancePercent / 100) - Number(closeFee), true, 4);
  }, [closeFee, data?.unrealizedPnL, balancePercent]);

  const handleClosePosition = async () => {
    try {
      setIsLoading(true);
      await closePosition({positionId: data?.position.id, amount: Number(amount), strategyId})
      toast.success(
          <ToastNotification title="Position close request sent" />,
          { style: getToastStyle(), icon: <></> }
      );
      onClose();
    } catch (error) {
      toast.error(
          <ToastNotification title="Error closing position" />,
          { style: getToastStyle(), icon: <></> }
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          backgroundColor: '#161616',
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          padding: '20px 20px 30px',
          maxHeight: '75vh',
          border: 'none',
        }
      }}
    >
      <Box sx={{ position: 'relative' }}>
        {/* Header */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '32px' 
        }}>
          <Typography sx={{ 
            color: '#fff', 
            fontSize: '20px',
            fontWeight: 400
          }}>
            Close position
          </Typography>
          <Button
            onClick={onClose}
            sx={{ 
              minWidth: 'auto', 
              padding: '4px',
              color: '#A3A3A3',
              fontSize: '24px',
              lineHeight: 1,
              '&:hover': {
                backgroundColor: '#2A2A2A',
                color: '#fff',
              }
            }}
          >
            <CloseIcon withCircle={false} />
          </Button>
        </Box>

        {/* Amount Field */}
        <Box sx={{ marginBottom: '8px' }}>
          <PriceField
            fullWidth
            value={amount.toFixed(4)}
            onChange={() => {}} // Read-only field
            placeholder="0"
            InputProps={{
              readOnly: true,
              startAdornment: (
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Box 
                    component="img" 
                    src={`https://app.storm.tg/markets/${data?.position?.asset?.toLowerCase()}.png`}
                    sx={{ width: 29, height: 29, borderRadius: '50%', marginRight: '8px' }}
                  />
                  <Typography sx={{ fontSize: '15px', whiteSpace: 'nowrap', color: '#A3A3A3' }}>
                    Amount
                  </Typography>
                </Box>
              ),
            }}
          />
          <CustomSlider
            value={balancePercent}
            onChange={(_, newValue) => setBalancePercent(newValue as number)}
            min={0}
            max={100}
            step={1}
            marks={[
              { value: 25, label: '' },
              { value: 50, label: '' },
              { value: 75, label: '' },
            ]}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${value}%`}
          />
        </Box>

        {/* Stats */}
        <Box sx={{ marginBottom: '24px' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <Typography sx={{ color: '#929292', fontSize: '15px' }}>Your profit</Typography>
            <Typography sx={{ 
              color: isPositive ? '#00B92D' : '#EF4444', 
              fontSize: '15px' 
            }}>
              {((Number(data?.unrealizedPnL) * balancePercent / 100) || 0).toFixed(2)} TON
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <Typography sx={{ color: '#929292', fontSize: '15px' }}>Total</Typography>
            <Typography sx={{ color: '#fff', fontSize: '15px' }}>{total} TON</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <Typography sx={{ color: '#929292', fontSize: '15px' }}>Expected close price</Typography>
            <Typography sx={{ color: '#fff', fontSize: '15px' }}>{closePrice} USD</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography sx={{ color: '#929292', fontSize: '15px' }}>Fee</Typography>
            <Typography sx={{ color: '#fff', fontSize: '15px' }}>
              -{formatNumber(Number(closeFee), true, 2)} TON
            </Typography>
          </Box>
        </Box>

        {/* Fee and Close Button */}
        <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', }}>
          
          <Button
            fullWidth
            variant="outlined"
            onClick={handleClosePosition}
            disabled={isLoading || Number(amount) <= 0}
            sx={{
              color: '#fff',
              fontSize: '16px',
              height: 43,
              backgroundColor: '#454545',
              borderWidth: 0,
              borderRadius: '15px',
              textTransform: 'none',
              '&:hover': {
                backgroundColor: '#454545',
              },
              '&.Mui-disabled': {
                backgroundColor: '#454545',
                color: '#898989',
                opacity: 0.8
              }
            }}
          >
            Close position {isLoading && <Box sx={{ ml: '10px' }}><Spinner size="6" /></Box>}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
};