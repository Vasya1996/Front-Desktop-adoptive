import React from 'react';
import { Box, Typography, InputAdornment, IconButton } from '@mui/material';
import { SettingsIcon } from '@/components/icons';
import { formatNumber } from '@/utils';
import { ActionButtonsContainer, StyledToggleButtonGroup, StyledToggleButton, AmountInput } from './styles';
import { TradeType } from './types';

interface TradingFormProps {
  tradeType: TradeType;
  amount: string;
  tonBalance: number;
  hasInsufficientBalance: boolean;
  onTradeTypeChange: (type: TradeType) => void;
  onAmountChange: (amount: string) => void;
  onSettingsClick: () => void;
}

export const TradingForm: React.FC<TradingFormProps> = ({
  tradeType,
  amount,
  tonBalance,
  hasInsufficientBalance,
  onTradeTypeChange,
  onAmountChange,
  onSettingsClick,
}) => {
  return (
    <>
      <ActionButtonsContainer>
        <StyledToggleButtonGroup
          exclusive
          value={tradeType}
          onChange={(_, newValue) => {
            if (newValue !== null) {
              onTradeTypeChange(newValue);
            }
          }}
        >
          <StyledToggleButton value="buy">
            Buy
          </StyledToggleButton>
          <StyledToggleButton value="sell">
            Sell
          </StyledToggleButton>
        </StyledToggleButtonGroup>
        <IconButton
          sx={{
            width: '43px',
            height: '43px',
            backgroundColor: '#222222',
            borderRadius: '12px',
            color: '#fff',
            '&:hover': {
              backgroundColor: '#454545',
            },
          }}
          onClick={onSettingsClick}
        >
          <SettingsIcon width={20} height={20} color="#fff" />
        </IconButton>
      </ActionButtonsContainer>

      <Box sx={{ marginBottom: '24px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '12px' }}>
          Amount
        </Typography>
        <AmountInput
          type="number"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          placeholder="0"
          fullWidth
          error={hasInsufficientBalance}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <Typography sx={{ color: hasInsufficientBalance ? '#FF4444' : '#fff', fontSize: '15px' }}>
                  TON
                </Typography>
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-input': {
              color: hasInsufficientBalance ? '#FF4444' : '#fff',
            },
          }}
        />
        <Box sx={{ display: 'flex', justifyContent: hasInsufficientBalance ? 'space-between' : 'flex-end', alignItems: 'center'}}>
          {hasInsufficientBalance && (
            <Typography sx={{ color: '#FF4444', fontSize: '12px' }}>
              Insufficient balance — change the amount
            </Typography>
          )}
          <Typography sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px' }}>
            On balance {formatNumber(tonBalance)} TON
          </Typography>
        </Box>
      </Box>
    </>
  );
};

