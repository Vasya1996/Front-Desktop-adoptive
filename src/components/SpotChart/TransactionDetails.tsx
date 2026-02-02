import React, { useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import tonIcon from '@/assets/images/ton.png';
import { formatNumber } from '@/utils';

interface TransactionDetailsProps {
  amount: number;
  slippage: number;
  customSlippage: string;
  hasInsufficientFee: boolean;
  hasExceedsBalanceWithFee?: boolean;
  simulationData?: any;
  tokenPrice?: number;
  tonPrice?: number;
  tradeType?: 'buy' | 'sell';
  selectedToken?: { symbol: string; address: string; icon?: string } | null;
}

const fromNano = (amount: string, decimals: number = 9): number => {
  return parseInt(amount) / Math.pow(10, decimals);
};

const USDT_ADDRESS = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';

const getTokenDecimals = (token: { symbol: string; address?: string } | null | undefined): number => {
  if (!token) return 9;
  
  const symbolUpper = token.symbol.toUpperCase();
  const normalizedSymbol = symbolUpper.replace(/[₮₽$]/g, '');
  
  if (
    normalizedSymbol === 'USDT' || 
    normalizedSymbol === 'USDC' ||
    symbolUpper.includes('USDT') ||
    symbolUpper.includes('USD₮') ||
    token.address === USDT_ADDRESS
  ) {
    return 6;
  }
  
  return 9;
};

export const TransactionDetails: React.FC<TransactionDetailsProps> = ({
  amount,
  slippage,
  customSlippage,
  hasInsufficientFee,
  hasExceedsBalanceWithFee = false,
  simulationData,
  tokenPrice = 0,
  tonPrice = 0,
  tradeType = 'buy',
  selectedToken,
}) => {
  if (amount <= 0) return null;

  const minReceive = useMemo(() => {
    if (!simulationData?.min_ask_units) return 0;
    const decimals = tradeType === 'buy' ? getTokenDecimals(selectedToken) : 9;
    return fromNano(simulationData.min_ask_units, decimals);
  }, [simulationData, tradeType, selectedToken]);

  const minReceiveTokenIcon = useMemo(() => {
    if (tradeType === 'buy' && selectedToken?.icon) {
      return selectedToken.icon;
    }
    return tonIcon;
  }, [tradeType, selectedToken]);

  const valueUsd = useMemo(() => {
    if (!amount || amount <= 0) return 0;
    
    if (tradeType === 'buy') {
      if (!tonPrice || tonPrice <= 0) return 0;
      return amount * tonPrice;
    } else {
      if (!tonPrice || tonPrice <= 0 || !minReceive || minReceive <= 0) return 0;
      return minReceive * tonPrice;
    }
  }, [amount, tradeType, tonPrice, tokenPrice, minReceive]);

  return (
    <Box sx={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          Min. receive
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
            {simulationData ? formatNumber(minReceive, false, 6) : '0'}
          </Typography>
          <img 
            src={minReceiveTokenIcon} 
            alt={tradeType === 'buy' ? selectedToken?.symbol || 'Token' : 'TON'} 
            width={18} 
            height={18} 
            style={{ borderRadius: '50%' }}
            onError={(e) => {
              (e.target as HTMLImageElement).src = tonIcon;
            }}
          />
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          Value
        </Typography>
        <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          ${formatNumber(valueUsd, true, 2)}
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
          Blockchain fee
        </Typography>
        <Typography sx={{ color: '#FFFFFF', fontSize: '15px', fontFamily: 'Roboto', fontWeight: 400 }}>
          0.05-0.22 TON
        </Typography>
      </Box>
      {hasInsufficientFee && (
        <Typography sx={{ color: '#FF4444', fontSize: '12px', marginTop: '-8px' }}>
          Not enough funds - you need 0.35 TON to pay the fee
        </Typography>
      )}
      {hasExceedsBalanceWithFee && (
        <Typography sx={{ color: '#FF4444', fontSize: '12px', marginTop: '-8px' }}>
          You need at least 0.35 TON to cover the transaction fee.
        </Typography>
      )}
    </Box>
  );
};

