import { styled } from '@mui/material/styles';
import { Box, TextField, Button, ToggleButtonGroup, ToggleButton } from '@mui/material';

export const CustomSelectorInput = styled(TextField)(({ open }: { open?: boolean }) => ({
  backgroundColor: '#454545',
  borderRadius: open ? '8px 8px 0 0' : '8px',
  marginBottom: 0,
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#454545',
    borderRadius: open ? '8px 8px 0 0' : '8px',
    border: 'none',
    padding: '8px 16px',
    minHeight: '46px',
    '& fieldset': {
      border: 'none',
    },
    '&:hover fieldset': {
      border: 'none',
    },
    '&.Mui-focused fieldset': {
      border: 'none',
    },
  },
  '& .MuiOutlinedInput-input': {
    color: '#fff',
    fontSize: '15px',
    padding: 0,
    height: '30px',
    '&::placeholder': {
      color: '#A3A3A3',
      opacity: 1,
    },
  },
}));

export const StyledToggleButtonGroup = styled(ToggleButtonGroup)({
  width: '100%',
  background: '#222222',
  borderRadius: '12px',
  border: 'none',
  height: '43px',
  '& .MuiToggleButtonGroup-grouped': {
    margin: 0,
    border: 0,
    borderRadius: '12px !important',
    '&:not(:first-of-type)': {
      borderRadius: '12px !important',
    },
    '&:first-of-type': {
      borderRadius: '12px !important',
    },
    '&.Mui-selected': {
      backgroundColor: '#454545 !important',
      color: '#fff !important',
    },
  },
});

export const StyledToggleButton = styled(ToggleButton)({
  flex: 1,
  height: '43px',
  fontSize: '16px',
  textTransform: 'none',
  color: '#A3A3A3',
  backgroundColor: '#222222',
  border: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
  borderRadius: '12px !important',
  '&.Mui-selected': {
    color: '#fff',
    backgroundColor: '#454545',
    '&:hover': {
      backgroundColor: '#454545',
    },
  },
  '@media (hover: hover)': {
    '&:hover': {
      backgroundColor: '#363636',
    },
  },
});

export const ActionButtonsContainer = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '16px',
  margin: '16px 0px 24px',
});

export const AmountInput = styled(TextField)({
  height: '48px',
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#101010',
    borderRadius: '15px',
    border: 'none',
    paddingRight: 0,
    '& fieldset': {
      border: 'none',
    },
    '&:hover fieldset': {
      border: 'none',
    },
    '&.Mui-focused fieldset': {
      border: 'none',
    },
  },
  '& .MuiOutlinedInput-input': {
    color: '#fff',
    fontSize: '15px',
    padding: '12px 0px',
    '&[type=number]': {
      MozAppearance: 'textfield',
    },
    '&[type=number]::-webkit-outer-spin-button': {
      WebkitAppearance: 'none',
      margin: 0,
    },
    '&[type=number]::-webkit-inner-spin-button': {
      WebkitAppearance: 'none',
      margin: 0,
    },
  },
});

export const SubmitButton = styled(Button)({
  width: '100%',
  height: '43px',
  backgroundColor: '#00B92D',
  color: '#fff',
  borderRadius: '15px',
  textTransform: 'none',
  fontSize: '16px',
  fontWeight: 500,
  '&:hover': {
    backgroundColor: '#009924',
  },
  '&:disabled': {
    backgroundColor: '#898989',
    color: '#454545',
  },
});

export const SlippageButton = styled(Button)({
  flex: 1,
  height: '26px',
  maxWidth: '49px',
  fontSize: '15px',
  textTransform: 'none',
  color: '#fff',
  backgroundColor: '#222222',
  borderRadius: '5px',
  border: 'none',
  '&:hover': {
    backgroundColor: '#363636',
  },
  '&.selected': {
    backgroundColor: '#454545',
  },
});

export const CustomSlippageInput = styled(TextField)({
  width: '100%',
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#222222',
    borderRadius: '12px',
    border: 'none',
    '& fieldset': {
      border: 'none',
    },
    '&:hover fieldset': {
      border: 'none',
    },
    '&.Mui-focused fieldset': {
      border: 'none',
    },
  },
  '& .MuiOutlinedInput-input': {
    color: '#fff',
    fontSize: '15px',
    padding: '12px 16px',
    '&::placeholder': {
      color: '#A3A3A3',
      opacity: 1,
    },
  },
});

export const SaveButton = styled(Button)({
  width: '100%',
  height: '43px',
  backgroundColor: '#E0E0E0',
  color: '#161616',
  borderRadius: '15px',
  textTransform: 'none',
  fontSize: '16px',
  fontWeight: 500,
  marginTop: '24px',
  '&:hover': {
    backgroundColor: '#D1D1D1',
  },
});

