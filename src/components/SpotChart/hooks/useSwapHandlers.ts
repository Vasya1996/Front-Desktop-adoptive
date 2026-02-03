import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { getTrustAuthToken } from '@/utils/trustAuth';
import { Token } from '../types';
import { TradeType } from '../types';
import { toNano, getTokenDecimals, getOfferAddress, getAskAddress, calculateSlippageTolerance } from '../utils';
import { formatNumber } from '@/utils';
import toast from 'react-hot-toast';
import React from 'react';

interface UseSwapHandlersProps {
  selectedToken: Token | null;
  tradeType: TradeType;
  strategyId: string | null;
  onSuccess?: () => void;
  onAuthRequired?: () => void;
}

export const useSwapHandlers = ({ 
  selectedToken, 
  tradeType, 
  strategyId,
  onSuccess,
  onAuthRequired,
}: UseSwapHandlersProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [simulationData, setSimulationData] = useState<any>(null);

  const handleSimulate = useCallback(async (amountNumber: number) => {
    if (!selectedToken || !amountNumber || amountNumber <= 0 || !strategyId) {
      setSimulationData(null);
      return;
    }

    if (!getTrustAuthToken()) {
      setSimulationData(null);
      return;
    }

    try {
      const offerAddress = getOfferAddress(tradeType, selectedToken);
      const askAddress = getAskAddress(tradeType, selectedToken);
      const decimals = tradeType === 'buy' ? 9 : getTokenDecimals(selectedToken);
      const offerAmount = toNano(amountNumber, decimals);

      const result = await TRUST_API.simulateSwap(strategyId, {
        offer_address: offerAddress,
        ask_address: askAddress,
        offer_amount: offerAmount
      });

      if (result.success) {
        setSimulationData(result);
      } else {
        setSimulationData(null);
      }
    } catch (error: any) {
      console.error('Failed to simulate swap:', error);
      setSimulationData(null);
    }
  }, [selectedToken, tradeType, strategyId]);

  const fromNano = (amount: string, decimals: number = 9): number => {
    return parseInt(amount) / Math.pow(10, decimals);
  };

  const handleSwapSuccess = useCallback((result: any, strategyId: string, amountNumber: number) => {
    const invalidateAggregated = () => {
      queryClient.invalidateQueries({ queryKey: ['aggregatedPositions', strategyId] });
    };

    const resetForm = () => {
      onSuccess?.();
    };

    const getSuccessMessage = (txHash: string | undefined, onLinkClick?: () => void) => {
      const tokenFrom = tradeType === 'buy' ? 'TON' : (selectedToken?.symbol.toUpperCase() || 'TON');
      const tokenTo = tradeType === 'buy' ? (selectedToken?.symbol.toUpperCase() || 'TOKEN') : 'TON';
      const amountFrom = String(formatNumber(amountNumber, false, 6));
      
      let amountTo = '0';
      if (simulationData?.ask_units) {
        const decimals = tradeType === 'buy' ? getTokenDecimals(selectedToken) : 9;
        const askUnitsStr = typeof simulationData.ask_units === 'string' 
          ? simulationData.ask_units 
          : String(simulationData.ask_units);
        const amountToNumber = fromNano(askUnitsStr, decimals);
        amountTo = String(formatNumber(amountToNumber, false, 6));
      }

      const action = tradeType === 'buy' ? 'Bought' : 'Sold';
      const message = tradeType === 'buy' 
        ? `${action} ${amountTo} ${tokenTo} for ${amountFrom} ${tokenFrom}`
        : `${action} ${amountFrom} ${tokenFrom} for ${amountTo} ${tokenTo}`;
      
      if (txHash) {
        const tonscanUrl = `https://tonscan.org/tx/${txHash}`;
        return React.createElement(
          'div',
          { style: { whiteSpace: 'pre-line' } },
          message,
          '\n',
          React.createElement(
            'a',
            {
              href: tonscanUrl,
              target: '_blank',
              rel: 'noopener noreferrer',
              style: { color: '#4A9EFF', textDecoration: 'underline' },
              onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
                e.stopPropagation();
                if (onLinkClick) {
                  onLinkClick();
                } else {
                  toast.dismiss();
                }
              }
            },
            'Tonscan'
          )
        );
      }
      
      return message;
    };

    const redirectToAssets = () => {
      if (strategyId) {
        setTimeout(() => {
          navigate(`/social-trade/strategy?id=${strategyId}&tab=positions`);
        }, 3000);
      }
    };

    const showSuccessToast = (txHash: string | undefined) => {
      const toastIdRef: { current: string | undefined } = { current: undefined };
      const message = getSuccessMessage(txHash, () => {
        if (toastIdRef.current) {
          toast.dismiss(toastIdRef.current);
        }
      });
      toastIdRef.current = toast.success(message);
      return toastIdRef.current;
    };

    if (result.deal_id) {
      invalidateAggregated();
      showSuccessToast(result.tx_hash);
      resetForm();
      redirectToAssets();
    } else if (result.tx_hash?.startsWith('seqno:')) {
      toast.success('Transaction sent, waiting for confirmation...');
      setTimeout(async () => {
        try {
          const checkResult = await TRUST_API.checkSwap(strategyId, {
            tx_hash: result.tx_hash!
          });
          if (checkResult.success) {
            invalidateAggregated();
            showSuccessToast(result.tx_hash);
            resetForm();
            redirectToAssets();
          } else {
            toast.error(`Registration failed: ${checkResult.error}`);
          }
        } catch (error: any) {
          console.error('Failed to check swap status:', error);
        }
      }, 60000);
    } else if (result.deal_warning) {
      toast.error(`Swap executed, but deal registration failed: ${result.deal_warning}`, {
        duration: 5000
      });
      if (result.tx_hash) {
        setTimeout(async () => {
          try {
            const checkResult = await TRUST_API.checkSwap(strategyId, {
              tx_hash: result.tx_hash!
            });
            if (checkResult.success) {
              invalidateAggregated();
              showSuccessToast(result.tx_hash);
              resetForm();
              redirectToAssets();
            }
          } catch (error: any) {
            console.error('Failed to retry deal registration:', error);
          }
        }, 5000);
      }
    } else if (result.tx_hash) {
      invalidateAggregated();
      showSuccessToast(result.tx_hash);
      resetForm();
      redirectToAssets();
    } else {
      invalidateAggregated();
      toast.success('Swap executed successfully');
      resetForm();
      redirectToAssets();
    }
  }, [onSuccess, tradeType, selectedToken, simulationData, navigate, queryClient]);

  const handleSubmit = useCallback(async (
    amountNumber: number,
    slippage: number,
    customSlippage: string
  ) => {
    if (!selectedToken || !amountNumber || amountNumber <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!strategyId) {
      toast.error('Strategy ID is required for swap');
      return;
    }

    if (!getTrustAuthToken()) {
      toast.error('Your session has expired. Please reconnect your wallet.');
      onAuthRequired?.();
      return;
    }

    setIsLoading(true);

    try {
      const offerAddress = getOfferAddress(tradeType, selectedToken);
      const askAddress = getAskAddress(tradeType, selectedToken);
      const decimals = tradeType === 'buy' ? 9 : getTokenDecimals(selectedToken);
      const offerAmount = toNano(amountNumber, decimals);
      const slippageTolerance = calculateSlippageTolerance(slippage, customSlippage);

      const result = await TRUST_API.executeSwap(strategyId, {
        offer_address: offerAddress,
        ask_address: askAddress,
        offer_amount: offerAmount,
        slippage_tolerance: slippageTolerance
      });

      if (result.success) {
        handleSwapSuccess(result, strategyId, amountNumber);
      } else {
        toast.error(
          React.createElement(
            'div',
            { style: { whiteSpace: 'pre-line' } },
            'Swap failed.\n Try again or report the issue'
          )
        );
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to execute swap');
    } finally {
      setIsLoading(false);
    }
  }, [selectedToken, tradeType, strategyId, handleSwapSuccess, onAuthRequired]);

  return {
    isLoading,
    simulationData,
    handleSimulate,
    handleSubmit,
  };
};
