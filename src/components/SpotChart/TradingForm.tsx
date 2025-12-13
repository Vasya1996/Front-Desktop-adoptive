import React, { useRef, useEffect, useCallback } from 'react';
import { Box, Typography, InputAdornment, IconButton } from '@mui/material';
import { SettingsIcon } from '@/components/icons';
import { formatNumber } from '@/utils';
import { ActionButtonsContainer, StyledToggleButtonGroup, StyledToggleButton, AmountInput } from './styles';
import { TradeType, Token } from './types';

interface TradingFormProps {
  tradeType: TradeType;
  amount: string;
  tonBalance: number;
  selectedToken: Token | null;
  hasInsufficientBalance: boolean;
  onTradeTypeChange: (type: TradeType) => void;
  onAmountChange: (amount: string) => void;
  onSettingsClick: () => void;
}

export const TradingForm: React.FC<TradingFormProps> = ({
  tradeType,
  amount,
  tonBalance,
  selectedToken,
  hasInsufficientBalance,
  onTradeTypeChange,
  onAmountChange,
  onSettingsClick,
}) => {
  const currencySymbol = tradeType === 'buy' ? 'TON' : (selectedToken?.symbol.toUpperCase() || 'TON');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const scrollToInput = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const inputRect = container.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const keyboardHeight = windowHeight * 0.5;
    const targetPosition = windowHeight - keyboardHeight - 50;

    if (inputRect.bottom > targetPosition) {
      const scrollAmount = inputRect.bottom - targetPosition;
      window.scrollBy({
        top: scrollAmount,
        behavior: 'smooth'
      });
    }
  }, []);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      input.blur();
    };

    const handleFocus = () => {
      document.body.style.overflow = 'auto';
      document.documentElement.style.overflow = 'auto';
      const root = document.getElementById('root');
      if (root) root.style.overflow = 'auto';

      const chartContainer = document.getElementById('chart-container');
      if (chartContainer) {
        chartContainer.style.paddingBottom = `${window.innerHeight * 0.6}px`;
      }

      setTimeout(scrollToInput, 300);
      setTimeout(scrollToInput, 600);
    };

    const handleBlur = () => {
      setTimeout(() => {
        if (document.activeElement?.tagName !== 'INPUT' && 
            document.activeElement?.tagName !== 'TEXTAREA') {
          document.body.style.overflow = 'hidden';
          document.documentElement.style.overflow = 'hidden';
          const root = document.getElementById('root');
          if (root) root.style.overflow = 'hidden';

          const chartContainer = document.getElementById('chart-container');
          if (chartContainer) {
            chartContainer.style.paddingBottom = '120px';
          }
        }
      }, 100);
    };

    input.addEventListener('wheel', handleWheel, { passive: false });
    input.addEventListener('focus', handleFocus);
    input.addEventListener('blur', handleBlur);

    return () => {
      input.removeEventListener('wheel', handleWheel);
      input.removeEventListener('focus', handleFocus);
      input.removeEventListener('blur', handleBlur);
    };
  }, [scrollToInput]);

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

      <Box ref={containerRef} sx={{ marginBottom: '24px' }}>
        <Typography sx={{ color: '#A3A3A3', fontSize: '12px' }}>
          Amount
        </Typography>
        <AmountInput
          type="text"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          placeholder="0"
          fullWidth
          error={hasInsufficientBalance}
          inputRef={inputRef}
          inputProps={{
            inputMode: 'numeric',
            pattern: '[0-9]*',
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <Typography sx={{ color: hasInsufficientBalance ? '#FF4444' : '#fff', fontSize: '15px' }}>
                  {currencySymbol}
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
            On balance {formatNumber(tonBalance)} {currencySymbol}
          </Typography>
        </Box>
      </Box>
    </>
  );
};

