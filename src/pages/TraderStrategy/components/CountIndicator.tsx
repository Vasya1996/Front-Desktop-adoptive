import { styled } from '@mui/material/styles';
import { Box } from '@mui/material';

interface CountIndicatorProps {
  count: number;
}

const StyledIndicator = styled(Box)({
  backgroundColor: '#FFD700',
  color: '#000',
  borderRadius: '50%',
  width: '14px',
  height: '14px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '9px',
  marginLeft: '7px'
});

export const CountIndicator = ({ count }: CountIndicatorProps) => {
  return <StyledIndicator>{count}</StyledIndicator>;
};
