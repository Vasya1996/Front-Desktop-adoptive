import { styled } from '@mui/material/styles';
import { Box, Typography } from '@mui/material';

interface CountIndicatorProps {
  count: number;
}

const StyledIndicator = styled(Box)({
  backgroundColor: '#FFD700',
  color: '#000',
  borderRadius: '50%',
  width: '18px',
  height: '18px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginLeft: '7px'
});

export const CountIndicator = ({ count }: CountIndicatorProps) => {
  return <StyledIndicator><Typography sx={{ fontSize: '12px', fontWeight: 600 }}>{count}</Typography></StyledIndicator>;
};
