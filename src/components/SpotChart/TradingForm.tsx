import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { Box, Typography, InputAdornment, IconButton } from '@mui/material';
import { SettingsIcon } from '@/components/icons';
import { formatNumber } from '@/utils';
import { ActionButtonsContainer, StyledToggleButtonGroup, StyledToggleButton, AmountInput } from './styles';
import { TradeType, Token } from './types';
import { useQuery } from '@tanstack/react-query';
import { testTrustApiClient } from '@/api/apiClient';
import { trustApiEndpoints } from '@/api/endpoints';

interface TradingFormProps {
  tradeType: TradeType;
  amount: string;
  balance: number;
  selectedToken: Token | null;
  strategyId: string | null;
  hasInsufficientBalance: boolean;
  onBalanceChange?: (balance: number) => void;
  onTradeTypeChange: (type: TradeType) => void;
  onAmountChange: (amount: string) => void;
  onSettingsClick: () => void;
}

interface AggregatedPosition {
  entry_price: number;
  realized_pnl: string;
  token: string;
  token_icon: string;
  total_token_amount: string;
  total_ton_amount: string;
}

export const TradingForm: React.FC<TradingFormProps> = ({
  tradeType,
  amount,
  balance,
  selectedToken,
  strategyId,
  hasInsufficientBalance,
  onBalanceChange,
  onTradeTypeChange,
  onAmountChange,
  onSettingsClick,
}) => {
  const currencySymbol = tradeType === 'buy' ? 'TON' : (selectedToken?.symbol.toUpperCase() || 'TON');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: aggregatedPositionsData } = useQuery<AggregatedPosition[]>({
    queryKey: ['aggregatedPositions', strategyId],
    queryFn: async () => {
      if (!strategyId) return [];
      const response = await testTrustApiClient.get(
        trustApiEndpoints.getAggregatedPositions(strategyId)
      );
      return response.data;
    },
    enabled: !!strategyId,
    refetchInterval: 30000,
  });

  const tokenBalanceFromAggregated = useMemo(() => {
    if (tradeType === 'buy' || !selectedToken || !aggregatedPositionsData || aggregatedPositionsData.length === 0) {
      return 0;
    }

    const tokenSymbol = selectedToken.symbol?.toUpperCase();
    
    const aggregatedPosition = aggregatedPositionsData.find(
      agg => {
        const aggToken = agg.token?.toUpperCase();
        return aggToken === tokenSymbol;
      }
    );

    if (!aggregatedPosition?.total_token_amount) {
      return 0;
    }

    const rawAmount = Number(aggregatedPosition.total_token_amount) || 0;
    const parsedAmount = rawAmount < 1000 ? rawAmount : rawAmount / 1e9;

    return parsedAmount;
  }, [tradeType, selectedToken, aggregatedPositionsData]);

  const displayBalance = tradeType === 'buy' ? balance : tokenBalanceFromAggregated;

  const getRoundedDownBalance = useCallback((value: number) => {
    if (value <= 0) return 0;
    const decimals = Math.abs(value) < 1 ? 6 : 4;
    const multiplier = Math.pow(10, decimals);
    const floored = Math.floor(value * multiplier) / multiplier;
    return floored;
  }, []);

  const handleMaxClick = useCallback(() => {
    if (displayBalance <= 0) return;
    
    let maxAmount = displayBalance;
    
    if (tradeType === 'buy') {
      const feeAmount = 0.35;
      maxAmount = Math.max(0, displayBalance - feeAmount);
    } else {
      maxAmount = displayBalance;
    }
    
    if (maxAmount > 0) {
      const decimals = Math.abs(maxAmount) < 1 ? 6 : 4;
      const multiplier = Math.pow(10, decimals);
      const floored = Math.floor(maxAmount * multiplier) / multiplier;
      const formatted = floored.toFixed(decimals).replace(/\.?0+$/, '');
      onAmountChange(formatted);
    }
  }, [displayBalance, tradeType, onAmountChange]);

  useEffect(() => {
    if (onBalanceChange) {
      if (tradeType === 'sell') {
        onBalanceChange(tokenBalanceFromAggregated);
      } else {
        onBalanceChange(0);
      }
    }
  }, [tradeType, tokenBalanceFromAggregated, onBalanceChange]);

  const scrollToInput = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;

    input.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'center',
    });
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
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <Typography sx={{ color: '#A3A3A3', fontSize: '12px' }}>
            Amount
          </Typography>
          <Typography
            onClick={handleMaxClick}
            sx={{
              color: '#E0E0E0',
              fontSize: '12px',
              fontWeight: 500,
              cursor: displayBalance > 0 ? 'pointer' : 'default',
              opacity: displayBalance > 0 ? 1 : 0.5,
              userSelect: 'none',
              padding: '4px 8px',
              borderRadius: '6px',
              backgroundColor: 'transparent',
              transition: 'all 0.2s ease',
              WebkitTapHighlightColor: 'transparent',
              touchAction: 'manipulation',
              '&:hover': {
                color: displayBalance > 0 ? '#fff' : '#E0E0E0',
                backgroundColor: displayBalance > 0 ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
              },
              '&:active': {
                color: displayBalance > 0 ? '#fff' : '#E0E0E0',
                backgroundColor: displayBalance > 0 ? 'rgba(255, 255, 255, 0.2)' : 'transparent',
                transform: displayBalance > 0 ? 'scale(0.95)' : 'none',
              },
            }}
          >
            MAX
          </Typography>
        </Box>
        <AmountInput
          type="text"
          value={amount}
          onChange={(e) => {
            const value = e.target.value.replace(',', '.');
            onAmountChange(value);
          }}
          placeholder="0"
          fullWidth
          error={hasInsufficientBalance}
          inputRef={inputRef}
          inputProps={{
            inputMode: 'decimal',
            pattern: '[0-9]*[.,]?[0-9]*',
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
            On balance {formatNumber(getRoundedDownBalance(displayBalance))} {currencySymbol}
          </Typography>
        </Box>
      </Box>
    </>
  );
};

