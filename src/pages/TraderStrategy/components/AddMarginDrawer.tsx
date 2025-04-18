import { Box, Button, Typography, Drawer, Divider, TextField } from '@mui/material';
import { styled } from '@mui/material/styles';
import tonIcon from '@/assets/images/ton.png';
import { CloseIcon } from '@/components/icons';
import { API } from '@/api/api';
import { CACHE_OPTIONS_FAST } from '@/constants';
import * as Yup from 'yup';
import { useQuery } from '@tanstack/react-query';
import { Form } from 'formik';
import { Formik } from 'formik';
import { formatNumber } from '@/utils/formatNumber';
import { useTonAddress } from '@tonconnect/ui-react';
import { useState } from 'react';
import { isMobileDevice } from '@/utils/deviceCheck'; // Uncomment import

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

const MaxButton = styled(Button)({
    color: '#fff',
    padding: '16px 20px',
    minWidth: 'unset',
    fontSize: '15px',
    borderLeft: '1px solid #30313D',
    borderRadius: 0,
    height: '100%',
    '&:hover': {
        background: 'transparent'
    }
});

interface AddMarginDrawerProps {
  open: boolean;
  onClose: () => void;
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
  

export const AddMarginDrawer: React.FC<AddMarginDrawerProps> = ({ open, onClose }) => {
    const userFriendlyAddress = useTonAddress();
    const [isInputFocused, setIsInputFocused] = useState(false);
    const keyboardHeight = isMobileDevice() && isInputFocused ? 180 : 0;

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
          <Typography sx={{ color: '#fff', fontSize: '20px', fontWeight: 600 }}>Add margin</Typography>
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
          {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => (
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
                    endAdornment: (
                      <MaxButton 
                        onClick={() => setFieldValue('amount', formatNumber(tonAmount, true, 6).toString())}
                        disableRipple
                      >
                        MAX
                      </MaxButton>
                    )
                  }}
                />
                <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', mt: '10px' }}>
                  On balance {tonAmount} TON
                </Typography>
              </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Leverage</Typography>
                    <Typography sx={{ color: '#fff' }}>x1</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Est. Liq. Price</Typography>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>0.84 USDT</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '20px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Funding</Typography>
                    <Typography sx={{ color: '#E01B3C', fontSize: '15px' }}>5.10534 USD</Typography>
                </Box>

                <Divider sx={{ borderColor: 'rgba(112, 117, 121, 0.31)', margin: '0px -20px'}}/>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '34px', mt: '10px' }}>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>Position margin</Typography>
                    <Typography sx={{ color: '#fff', fontSize: '15px' }}>1.00 USD</Typography>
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
                        backgroundColor: '#16A34A'
                    }}
                >
                Add margin
                </Button>
            </Form>
          )}
        </Formik>
      </StyledBox>
    </Drawer>
  );
};
