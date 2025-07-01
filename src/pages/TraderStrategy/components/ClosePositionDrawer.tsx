import { Box, Button, Typography, ToggleButtonGroup, ToggleButton, TextField } from '@mui/material';
import { styled } from '@mui/material/styles';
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
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { Spinner } from '@/components/ui/spinner';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';

const StyledBox = styled(Box)({
  backgroundColor: '#1C1C1E',
  padding: '20px',
  height: 'auto',
  minHeight: '400px',
  maxHeight: '85vh',
  overflowY: 'auto',
  overscrollBehavior: 'none',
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
      flex: 1,
      // Allow text selection but remove tap highlight on mobile
      WebkitTapHighlightColor: 'transparent'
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
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const { 
      mutateAsync: closePosition, 
  } = useMutation({
      mutationFn: (data: {positionId?: number, amount: number, strategyId: string}) => TRUST_API.closePosition(data)
  });

  useEffect(() => {
    if (!open) {
      setClosePositionPercentage(100);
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
    <StyledBottomSheet
      open={open}
      onClose={onClose}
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
                setIsLoading(true);
                await closePosition({positionId: data?.position.id, amount: Number(values.amount), strategyId})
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
                    }}
                    onFocus={(e) => {
                      // Prevent automatic text selection on focus - move cursor to end
                      setTimeout(() => {
                        const target = e.target as HTMLInputElement;
                        target.setSelectionRange(target.value.length, target.value.length);
                      }, 0);
                    }}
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
                            src={`https://app.storm.tg/markets/${data?.position?.asset?.toLowerCase()}.png`}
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

                <Box sx={{ mb: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Your profit</Typography>
                    <Typography sx={{ color: isPositive ? '#16A34A' : '#E01B3C' }}>{((Number(data?.unrealizedPnL) * closePositionPercentage / 100) || 0).toFixed(6)} TON</Typography>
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
                                  <Button 
                    fullWidth 
                    variant="contained" 
                    type="submit"
                    disabled={isLoading}
                    sx={{ 
                      height: 40,
                      maxWidth: 350,
                      width: '100%',  
                      borderRadius: '10px',
                      textTransform: 'uppercase',
                      fontSize: '15px',
                      backgroundColor: '#E01B3C',
                      alignSelf: 'center',
                      '&.Mui-disabled': {
                        backgroundColor: '#E01B3C',
                        color: '#fff',
                        opacity: 0.8
                      }
                    }}
                    >
                     CLOSE POSITION {isLoading && <Box sx={{ ml: '10px' }}><Spinner size="6" /></Box>}
                  </Button>
                </Box>

              </Form>
            );
          }}
        </Formik>
      </StyledBox>
    </StyledBottomSheet>
  );
};
