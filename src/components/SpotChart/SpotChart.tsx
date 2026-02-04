import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { useLocation, useSearchParams } from 'react-router-dom';
import { DyorChart } from './DyorChart';
import { TokenSelector } from './TokenSelector';
import { TradingForm } from './TradingForm';
import { TransactionDetails } from './TransactionDetails';
import { SlippageModal } from './SlippageModal';
import { useTonConnectLogin } from '@/hooks/useTonConnectLogin';
import { useTokenSelection, useTokenPrice, useTransactionValidation, useTokenMetrics } from './hooks';
import { useStrategyId, useStrategyBalance, useSwapHandlers } from './hooks/index';
import { Token } from './types';
import { TradeType } from './types';
import { DEFAULT_SLIPPAGE } from './constants';
import { SubmitButton } from './styles';
import { MetricsHeader } from './MetricsHeader';
import { useQuery } from '@tanstack/react-query';

export const SpotChart: React.FC = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { connectWallet } = useTonConnectLogin(false);
  const strategyId = useStrategyId();
  const strategyTonBalance = useStrategyBalance(strategyId);
  const { selectedToken, setSelectedToken } = useTokenSelection();
  const tokenPrice = useTokenPrice(selectedToken);
  const [tokenBalanceFromForm, setTokenBalanceFromForm] = useState(0);
  const { data: tokenMetrics } = useTokenMetrics(selectedToken, tokenPrice);
  
  const TON_ADDRESS = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
  
  const { data: tonPriceData } = useQuery<number | undefined>({
    queryKey: ['stonfiAssetPrice', TON_ADDRESS],
    queryFn: async () => {
      try {
        const response = await fetch(`https://api.ston.fi/v1/assets/${TON_ADDRESS}`);
        if (!response.ok) return undefined;
        const data = await response.json();
        const price = parseFloat(data.asset?.dex_price_usd || data.asset?.dex_usd_price || '0');
        return price > 0 ? price : undefined;
      } catch (error) {
        console.error('Error fetching TON price:', error);
        return undefined;
      }
    },
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
  
  const tonPrice = tonPriceData;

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
    onAuthRequired: connectWallet,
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
    hasExceedsBalanceWithFee,
    currentBalance,
  } = useTransactionValidation(amount, strategyTonBalance, effectiveTokenBalance, tradeType);

  const handleTokenSelect = (token: Token) => {
    setSelectedToken(token);
    setInputDisplayValue(token.symbol.toUpperCase());
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set('token', token.address);
    setSearchParams(newSearchParams, { replace: true });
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

  return (
    <Box>
      <div 
        ref={containerRef}
        id="chart-container" 
        className="relative pb-[120px] bg-[#1a1a1a] min-h-[100dvh]"
      >
        <Box className="p-4">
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
            <DyorChart 
              tokenAddress={selectedToken.address}
              tokenSymbol={selectedToken.symbol}
              height={307}
              tonPrice={tonPrice}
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
        </Box>
        <Box className="bg-[#101010] p-4" sx={{ borderRadius: '15px 15px 0 0' }}>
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
              hasExceedsBalanceWithFee={hasExceedsBalanceWithFee}
              simulationData={simulationData}
              tokenPrice={tokenPrice}
              tonPrice={tonPrice}
              tradeType={tradeType}
              selectedToken={selectedToken}
            />

            <SubmitButton 
              onClick={handleSubmit}
              disabled={
                isLoading ||
                hasInsufficientBalance ||
                hasInsufficientFee ||
                hasExceedsBalanceWithFee ||
                amountNumber <= 0
              }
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
        </Box>
      </div>
    </Box>
  );
};

