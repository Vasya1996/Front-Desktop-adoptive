import React from 'react';
import { Box, Typography } from '@mui/material';
import tonIcon from '@/assets/images/ton.png';

interface TransactionDetailsProps {
  amount: number;
  slippage: number;
  customSlippage: string;
  hasInsufficientFee: boolean;
}

export const TransactionDetails: React.FC<TransactionDetailsProps> = ({
  amount,
  slippage,
  customSlippage,
  hasInsufficientFee,
}) => {
  if (amount <= 0) return null;

  return (
    <Box sx={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          Min. receive
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
            86.0068
          </Typography>
          <img src={tonIcon} alt="TON" width={18} height={18} style={{ borderRadius: '50%' }} />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          Value
        </Typography>
        <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          $143
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          Slippage
        </Typography>
        <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          {customSlippage ? `${customSlippage}%` : `${slippage}%`}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          Fee
        </Typography>
        <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          ~ 0,25 TON
        </Typography>
      </Box>
      {hasInsufficientFee && (
        <Typography sx={{ color: '#FF4444', fontSize: '12px', marginTop: '-8px' }}>
          Not enough funds — you need 0.25 TON to pay the fee
        </Typography>
      )}
    </Box>
  );
};

