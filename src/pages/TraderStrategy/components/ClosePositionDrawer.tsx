import { Box, Button, Typography, Drawer, ToggleButtonGroup, ToggleButton, TextField } from '@mui/material';
import { styled } from '@mui/material/styles';
import tonIcon from '@/assets/images/ton.png';
import { CloseIcon, LongArrow } from '@/components/icons';
import { useState } from 'react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { useQuery } from '@tanstack/react-query';
import { API } from '@/api/api';
import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import { useTonAddress } from '@tonconnect/ui-react';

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
              '-webkit-text-fill-color': '#fff'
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
}

// interface FormValues {
//   amount: string;
// }

const validationSchema = Yup.object({
  amount: Yup.string()
    .required('Amount is required')
    .test('valid-amount', 'Invalid amount', value => !isNaN(Number(value)))
    .test('max-amount', 'Exceeds balance', function(value) {
      const amount = Number(value);
      return amount <= this.parent.maxAmount;
    })
});

export const ClosePositionDrawer: React.FC<ClosePositionDrawerProps> = ({ open, onClose }) => {
  const userFriendlyAddress = useTonAddress();
  const [closePositionPercentage, setClosePositionPercentage] = useState<number>(100);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const keyboardHeight = isInputFocused ? 180 : 0;

  const { data: assets } = useQuery({
    queryKey: ["assets", userFriendlyAddress],
    queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
    enabled: !!userFriendlyAddress,
    ...CACHE_OPTIONS_FAST
  });

  const nativeToken = assets?.assets?.find(token => token.address === 'native');
  const tonDecimals = nativeToken?.decimals || 9;
  const tonAmount = nativeToken ? nativeToken.amount / Math.pow(10, tonDecimals) : 0;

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
          initialValues={{
            amount: '0.186305'
          }}
          validationSchema={validationSchema}
          onSubmit={(values) => {
            console.log('Form submitted:', values);
          }}
        >
          {({ values, errors, touched, handleChange, handleBlur }) => (
            <Form>
              <Box sx={{ mb: "10px" }}>
                <StyledTextField
                  fullWidth
                  name="amount"
                  value={values.amount}
                  onChange={handleChange}
                  onBlur={(e) => {
                    handleBlur(e);
                    setIsInputFocused(false);
                  }}
                  onFocus={() => setIsInputFocused(true)}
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
                <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', mt: '10px' }}>
                  On balance {tonAmount} TON
                </Typography>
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
                    onClick={() => setClosePositionPercentage(percent)}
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
                  <Typography sx={{ color: '#E01B3C' }}>-0.11 USDT</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                  <Typography sx={{ color: '#fff', fontSize: '15px' }}>Fee</Typography>
                  <Typography sx={{ color: '#fff', fontSize: '15px' }}>
                    <Box component="span" sx={{ color: '#939392' }}>-0.001141 <LongArrow className="inline-block mx-[3px]" /></Box> -0.001046 USDT
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                  <Typography sx={{ color: '#fff', fontSize: '15px' }}>Total</Typography>
                  <Typography sx={{ color: '#fff', fontSize: '15px' }}>0.84 USDT</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                  <Typography sx={{ color: '#fff', fontSize: '15px' }}>Expected Close Price</Typography>
                  <Typography sx={{ color: '#fff', fontSize: '15px' }}>5.10534 USD</Typography>
                </Box>
              </Box>

              <Button 
                fullWidth 
                variant="contained" 
                sx={{ 
                  height: 40,
                  width: 350,
                  borderRadius: '10px',
                  textTransform: 'uppercase',
                  fontSize: '15px',
                  backgroundColor: '#E01B3C'
                }}
              >
                CLOSE POSITION
              </Button>
            </Form>
          )}
        </Formik>
      </StyledBox>
    </Drawer>
  );
};
