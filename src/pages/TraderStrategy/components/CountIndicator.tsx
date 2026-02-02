import { styled } from '@mui/material/styles';
import { Box, Typography } from '@mui/material';

interface CountIndicatorProps {
  count: number;
  isActive?: boolean;
}

const StyledIndicator = styled(Box)<{ isActive?: boolean }>(({ isActive = true }) => ({
  backgroundColor: '#FFD700',
  color: '#000',
  borderRadius: '50%',
  minWidth: '18px',
  height: '18px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginLeft: '7px',
  opacity: isActive ? 1 : 0.7
}));

export const CountIndicator = ({ count, isActive = true }: CountIndicatorProps) => {
  return <StyledIndicator isActive={isActive}><Typography sx={{ fontSize: '12px', fontWeight: 600 }}>{count}</Typography></StyledIndicator>;
};
