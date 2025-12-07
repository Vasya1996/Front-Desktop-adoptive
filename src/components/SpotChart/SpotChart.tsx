import React, { useState, useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import { useLocation } from 'react-router-dom';
import { TradingViewChart } from '@/components/TradingViewChart';
import { TokenSelector } from './TokenSelector';
import { TradingForm } from './TradingForm';
import { TransactionDetails } from './TransactionDetails';
import { SlippageModal } from './SlippageModal';
import { useTokenSelection, useTokenPrice, useBalance, useTransactionValidation, useTokenVolumeData, useMarketData, useTokenMetrics } from './hooks';
import { Token } from './types';
import { TradeType } from './types';
import { DEFAULT_SLIPPAGE } from './constants';
import { SubmitButton } from './styles';
import { MetricsHeader } from './MetricsHeader';

export const SpotChart: React.FC = () => {
  const location = useLocation();
  const { selectedToken, setSelectedToken } = useTokenSelection();
  const tokenPrice = useTokenPrice(selectedToken);
  const tokenVolume = useTokenVolumeData(selectedToken);
  const { data: marketData } = useMarketData(selectedToken?.symbol || null);
  const { data: tokenMetrics } = useTokenMetrics(selectedToken, tokenPrice);
  const tonBalance = useBalance();


  const [inputDisplayValue, setInputDisplayValue] = useState(selectedToken?.symbol.toUpperCase() || '');
  const [tradeType, setTradeType] = useState<TradeType>(() => {
    const state = location.state as { tradeType?: TradeType } | null;
    return state?.tradeType || 'buy';
  });
  const [amount, setAmount] = useState('');
  const [isSlippageModalOpen, setIsSlippageModalOpen] = useState(false);
  const [slippage, setSlippage] = useState(DEFAULT_SLIPPAGE);
  const [customSlippage, setCustomSlippage] = useState('');

  useEffect(() => {
    if (selectedToken) {
      setInputDisplayValue(selectedToken.symbol.toUpperCase());
    }
  }, [selectedToken]);

  useEffect(() => {
    const state = location.state as { tradeType?: TradeType } | null;
    if (state?.tradeType) {
      setTradeType(state.tradeType);
    }
  }, [location.state]);

  const {
    amountNumber,
    hasInsufficientBalance,
    hasInsufficientFee,
    isButtonDisabled,
  } = useTransactionValidation(amount, tonBalance);

  const handleTokenSelect = (token: Token) => {
    setSelectedToken(token);
    setInputDisplayValue(token.symbol.toUpperCase());
  };

  const handleSearchChange = (value: string) => {
    setInputDisplayValue(value);
  };

  const handleSubmit = () => {
    console.log(`${tradeType.toUpperCase()} ${amount} TON of ${selectedToken?.symbol}`);
  };

  return (
    <Box>
      <div id="chart-container" className="relative p-[16px] pb-[120px] bg-[#101010] min-h-[100dvh]">
        <TokenSelector
          selectedToken={selectedToken}
          inputDisplayValue={inputDisplayValue}
          onTokenSelect={handleTokenSelect}
          onSearchChange={handleSearchChange}
          onInputDisplayChange={setInputDisplayValue}
        />

        {selectedToken && (
          <MetricsHeader
            mcap={tokenMetrics?.mcap ?? 0}
            fdv={tokenMetrics?.fdv ?? 0}
            liquidity={tokenMetrics?.liquidity ?? 0}
            volume24h={tokenMetrics?.volume24h ?? 0}
          />
        )}

        <Box>
          {selectedToken ? (
            <TradingViewChart 
              symbol={selectedToken.symbol} 
              height={307}
              headerType="market"
              showHeader={false}
              marketData={marketData ? {
                price: marketData.price || tokenPrice || 0,
                volume: marketData.volume || tokenVolume || 0,
                funding: marketData.funding || 0,
                nextFundingTime: marketData.nextFundingTime || 0
              } : {
                price: tokenPrice || 0,
                volume: tokenVolume || 0,
                funding: 0,
                nextFundingTime: 0
              }}
            />
          ) : (
            <Box 
              sx={{ 
                height: 307, 
                backgroundColor: '#1a1a1a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Typography sx={{ color: '#A3A3A3' }}>Select a token to view chart</Typography>
            </Box>
          )}
        </Box>

        {!isSlippageModalOpen ? (
          <>
            <TradingForm
              tradeType={tradeType}
              amount={amount}
              tonBalance={tonBalance}
              selectedToken={selectedToken}
              hasInsufficientBalance={hasInsufficientBalance}
              onTradeTypeChange={setTradeType}
              onAmountChange={setAmount}
              onSettingsClick={() => setIsSlippageModalOpen(true)}
            />

            <TransactionDetails
              amount={amountNumber}
              slippage={slippage}
              customSlippage={customSlippage}
              hasInsufficientFee={hasInsufficientFee}
            />

            <SubmitButton 
              onClick={handleSubmit}
              disabled={isButtonDisabled}
            >
              {tradeType.toUpperCase()}
            </SubmitButton>
          </>
        ) : (
          <SlippageModal
            open={isSlippageModalOpen}
            onClose={() => setIsSlippageModalOpen(false)}
            slippage={slippage}
            customSlippage={customSlippage}
            onSlippageChange={setSlippage}
            onCustomSlippageChange={setCustomSlippage}
          />
        )}
      </div>
    </Box>
  );
};

