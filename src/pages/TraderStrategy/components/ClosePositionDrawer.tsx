import { Box, Button, Typography, Drawer, ToggleButtonGroup, ToggleButton, TextField } from '@mui/material';
import { styled } from '@mui/material/styles';
import tonIcon from '@/assets/images/ton.png';
import { CloseIcon } from '@/components/icons';
import { useEffect, useMemo, useState } from 'react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
// import { isMobileDevice } from '@/utils/deviceCheck'; // Uncomment import
import { ClosePositionData } from '../TraderStrategy';
import { getCloseFee, Numeric } from '@storm-trade/dex-math';
import { BigNumber as BigNumberJS } from 'bignumber.js';
import { formatNumber } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { toast } from 'react-hot-toast';

const StyledBox = styled(Box)({
  backgroundColor: '#1C1C1E',
  padding: '20px',
  height: 'auto',
  minHeight: '400px'
});

const StyledTextField = styled(TextField)({
  '& .MuiInputBase-root': {
      background: '#1E1E1E',
      border: '1px solid #30313D',
      borderRadius: '12px',
      color: '#fff',
      height: '47px',
      display: 'flex',
      alignItems: 'center',
      '&.Mui-disabled': {
          background: '#1E1E1E',
          border: '1px solid #30313D',
          color: '#fff',
          '& .MuiInputBase-input': {
              color: '#fff',
              WebkitTextFillColor: '#fff'
          }
      },
      '&:before, &:after': {
          display: 'none'
      }
  },
  '& .MuiOutlinedInput-notchedOutline': {
      border: 'none'
  },
  '& .MuiInputBase-input': {
      padding: '10px 20px',
      textAlign: 'right',
      flex: 1
  }
});

interface ClosePositionDrawerProps {
  open: boolean;
  onClose: () => void;
  data: ClosePositionData | null;
  strategyId: string;
}

const validationSchema = Yup.object({
  amount: Yup.string()
    .required('Amount is required')
    .test('valid-amount', 'Invalid amount', value => !isNaN(Number(value)))
    .test('max-amount', 'Exceeds balance', function(value) {
      const amount = Number(value);
      return amount <= this.parent.maxAmount;
    })
});

export const ClosePositionDrawer: React.FC<ClosePositionDrawerProps> = ({ open, onClose, data, strategyId }) => {
  const [closePositionPercentage, setClosePositionPercentage] = useState<number>(100);
  // const [isInputFocused, setIsInputFocused] = useState(false);
  // const keyboardHeight = isMobileDevice() && isInputFocused ? 180 : 0;
  const keyboardHeight = 0;

  const { 
      mutateAsync: closePosition, 
  } = useMutation({
      mutationFn: (data: {positionId?: number, amount: number, strategyId: string}) => TRUST_API.closePosition(data)
  });



  useEffect(() => {
    if (!open) {
      setClosePositionPercentage(100);
      // setIsInputFocused(false);
    }
  }, [open]);

  const isPositive = data?.unrealizedPnL && Number(data?.unrealizedPnL) > 0;

  const amount = useMemo(() => {
    return data?.amount ?? 0;
  }, [data?.amount]);

  const closePrice = useMemo(() => {
    return formatNumber(Number(data?.market.amm?.indexPrice) / 1e9);
  }, [data?.market.amm?.indexPrice]);

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      disableScrollLock
      BackdropProps={{
        style: {
          overscrollBehavior: 'contain',
          touchAction: 'none'
        },
        onTouchMove: (event) => {
          event.preventDefault()
        }
      }}
      PaperProps={{
        sx: {
          backgroundColor: '#1C1C1E',
          borderTopLeftRadius: '30px',
          borderTopRightRadius: '30px',
          borderTop: '1px solid #FFD700',
          WebkitTransform: 'translate3d(0,0,0)',
          height: 'auto',
          position: 'fixed',
          bottom: keyboardHeight,
          transition: 'bottom 0.3s ease, max-height 0.3s ease',
          overflow: 'hidden',
          overscrollBehavior: 'none',
          width: '100%'
        }
      }}
    >
      <StyledBox>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: '20px' }}>
          <Typography sx={{ color: '#fff', fontSize: '20px', fontWeight: 600 }}>Close Position</Typography>
          <CloseIcon onClick={onClose} style={{ cursor: 'pointer' }} withCircle={false}/>
        </Box>

        <Formik
          initialValues={{ amount, maxAmount: amount }}
          validationSchema={validationSchema}
          onSubmit={async (values) => {
            try {
              await closePosition({positionId: data?.position.id, amount: Number(values.amount), strategyId})
              toast.success('Position close request sent');
              onClose();
            } catch (error) {
              toast.error('Error closing position');
            }
          }}
        >
          {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => {
            const closeFee = useMemo(() => {
              const closePercent = amount && values.amount ? Number(values.amount) / Number(amount) : 0;
              return getCloseFee(
                data?.dexPosition?.notional as Numeric,
                data?.dexPosition?.feeRate as Numeric,
                closePercent
              )
                .decimalPlaces(0, BigNumberJS.ROUND_DOWN)
                .div(1e9)
                .toString();
            }, [data?.dexPosition?.notional, data?.dexPosition?.feeRate, amount, values.amount]);

            const total = useMemo(() => {
              return formatNumber(Number(data?.unrealizedPnL) - Number(closeFee), true, 4);
            }, [closeFee, data?.unrealizedPnL]);

            return (
              <Form>
                <Box sx={{ mb: "10px" }}>
                  <StyledTextField
                    fullWidth
                    name="amount"
                    value={values.amount}
                    onChange={handleChange}
                    onBlur={(e) => {
                      handleBlur(e);
                      // setIsInputFocused(false);
                    }}
                    // onFocus={() => setIsInputFocused(true)}
                    error={touched.amount && Boolean(errors.amount)}
                    helperText={touched.amount && errors.amount}
                    variant="standard"
                    inputProps={{ 
                        inputMode: 'decimal', 
                        pattern: '[0-9]*[.,]?[0-9]*'
                    }}
                    InputProps={{
                      startAdornment: (
                        <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                          <Box 
                            component="img" 
                            src={tonIcon} 
                            sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}
                          />
                          <Typography sx={{ color: '#FFFFFF', opacity: 0.3 }}>Amount</Typography>
                        </Box>
                      ),
                    }}
                  />
                </Box>

                <ToggleButtonGroup 
                  value={closePositionPercentage}
                  exclusive
                  sx={{
                    gap: '16px',
                    '& .MuiToggleButtonGroup-grouped': {
                      borderRadius: '5px !important',
                      marginLeft: '0 !important',
                      border: '1px solid #686867 !important'
                    },
                    marginBottom: '20px'
                  }}
                >
                  {[25, 50, 75, 100].map((percent) => (
                    <ToggleButton 
                      key={percent}
                      value={percent}
                      onClick={() => {
                        setClosePositionPercentage(percent)
                        setFieldValue('amount', formatNumber(Number(amount) * percent / 100, true, 4))
                      }}
                      sx={{ 
                        width: '47px',
                        minWidth: '47px',
                        height: '26px', 
                        fontSize: '15px',
                        padding: 0,
                        color: "#686867",
                        textTransform: 'none',
                        '&.Mui-selected': {
                          backgroundColor: '#4B5563 !important',
                          color: '#fff',
                        }
                      }}
                    >
                      {percent}%
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>

                <Box sx={{ mb: '20px' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Your profit</Typography>
                    <Typography sx={{ color: isPositive ? '#16A34A' : '#E01B3C' }}>{data?.unrealizedPnL ?? 0} TON</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Fee</Typography>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>
                      {formatNumber(Number(closeFee), true, 4)} TON
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Total</Typography>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>{total} TON</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Expected Close Price</Typography>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>{closePrice} USD</Typography>
                  </Box>
                </Box>

                <Button 
                  fullWidth 
                  variant="contained" 
                  type="submit"
                  sx={{ 
                    height: 40,
                    maxWidth: 350,
                    width: '100%',  
                    borderRadius: '10px',
                    textTransform: 'uppercase',
                    fontSize: '15px',
                    backgroundColor: '#E01B3C'
                  }}
                >
                  CLOSE POSITION
                </Button>
              </Form>
            );
          }}
        </Formik>
      </StyledBox>
    </Drawer>
  );
};
