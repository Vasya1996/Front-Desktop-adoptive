import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { useLocation } from 'react-router-dom';
import { TradingViewChart } from '@/components/TradingViewChart';
import { TokenSelector } from './TokenSelector';
import { TradingForm } from './TradingForm';
import { TransactionDetails } from './TransactionDetails';
import { SlippageModal } from './SlippageModal';
import { useTokenSelection, useTokenPrice, useTransactionValidation, useTokenVolumeData, useMarketData, useTokenMetrics, useBalance } from './hooks';
import { useStrategyId, useStrategyBalance, useSwapHandlers, useTokenBalance } from './hooks/index';
import { Token } from './types';
import { TradeType } from './types';
import { DEFAULT_SLIPPAGE } from './constants';
import { SubmitButton } from './styles';
import { MetricsHeader } from './MetricsHeader';
import { useQuery } from '@tanstack/react-query';
import { ORACLE_API } from '@/api/oracleApi';

export const SpotChart: React.FC = () => {
  const location = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  
  const strategyId = useStrategyId();
  const strategyTonBalance = useStrategyBalance(strategyId);
  const userTonBalance = useBalance();
  const { selectedToken, setSelectedToken } = useTokenSelection();
  const tokenPrice = useTokenPrice(selectedToken);
  const [tokenBalanceFromForm, setTokenBalanceFromForm] = useState(0);
  const tokenVolume = useTokenVolumeData(selectedToken);
  const { data: marketData } = useMarketData(selectedToken?.symbol || null);
  const { data: tokenMetrics } = useTokenMetrics(selectedToken, tokenPrice);
  
  const { data: tonPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', 'TON'],
    queryFn: () => ORACLE_API.getAssetPrice('TON'),
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
  
  const tonPrice = tonPriceData ?? 2.5;

  const [inputDisplayValue, setInputDisplayValue] = useState(selectedToken?.symbol.toUpperCase() || '');
  const [tradeType, setTradeType] = useState<TradeType>(() => {
    const state = location.state as { tradeType?: TradeType } | null;
    return state?.tradeType || 'buy';
  });
  const [amount, setAmount] = useState('');
  const [isSlippageModalOpen, setIsSlippageModalOpen] = useState(false);
  const [slippage, setSlippage] = useState(DEFAULT_SLIPPAGE);
  const [customSlippage, setCustomSlippage] = useState('');

  const {
    isLoading,
    simulationData,
    handleSimulate,
    handleSubmit: handleSwapSubmit,
  } = useSwapHandlers({
    selectedToken,
    tradeType,
    strategyId,
    onSuccess: () => {
      setAmount('');
    },
  });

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

  const effectiveTokenBalance = tradeType === 'sell' ? tokenBalanceFromForm : 0;
  
  const {
    amountNumber,
    hasInsufficientBalance,
    hasInsufficientFee,
    currentBalance,
  } = useTransactionValidation(amount, strategyTonBalance, effectiveTokenBalance, tradeType, userTonBalance);

  const handleTokenSelect = (token: Token) => {
    setSelectedToken(token);
    setInputDisplayValue(token.symbol.toUpperCase());
  };

  const handleSearchChange = (value: string) => {
    setInputDisplayValue(value);
  };

  useEffect(() => {
    if (amountNumber > 0 && selectedToken && strategyId) {
      const timeoutId = setTimeout(() => {
        handleSimulate(amountNumber);
      }, 500);
      return () => clearTimeout(timeoutId);
    } else {
      handleSimulate(0);
    }
  }, [amountNumber, selectedToken, tradeType, slippage, customSlippage, strategyId, handleSimulate]);

  const handleSubmit = () => {
    handleSwapSubmit(amountNumber, slippage, customSlippage);
  };

  const chartMarketData = marketData ? {
    price: marketData.price || tokenPrice || 0,
    volume: marketData.volume || tokenVolume || 0,
    funding: marketData.funding || 0,
    nextFundingTime: marketData.nextFundingTime || 0
  } : {
    price: tokenPrice || 0,
    volume: tokenVolume || 0,
    funding: 0,
    nextFundingTime: 0
  };

  return (
    <Box>
      <div 
        ref={containerRef}
        id="chart-container" 
        className="relative p-[16px] pb-[120px] bg-[#101010] min-h-[100dvh]"
      >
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
              marketData={chartMarketData}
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
              <Typography sx={{ color: '#A3A3A3' }}>
                Select a token to view chart
              </Typography>
            </Box>
          )}
        </Box>

        {!isSlippageModalOpen ? (
          <>
            <TradingForm
              tradeType={tradeType}
              amount={amount}
              balance={currentBalance}
              selectedToken={selectedToken}
              strategyId={strategyId}
              hasInsufficientBalance={hasInsufficientBalance}
              onBalanceChange={setTokenBalanceFromForm}
              onTradeTypeChange={setTradeType}
              onAmountChange={setAmount}
              onSettingsClick={() => setIsSlippageModalOpen(true)}
            />

            <TransactionDetails
              amount={amountNumber}
              slippage={slippage}
              customSlippage={customSlippage}
              hasInsufficientFee={hasInsufficientFee}
              simulationData={simulationData}
              tokenPrice={tokenPrice}
              tonPrice={tonPrice}
              tradeType={tradeType}
              selectedToken={selectedToken}
            />

            <SubmitButton 
              onClick={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? 'Processing...' : tradeType.toUpperCase()}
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

