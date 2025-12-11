import { useState, useCallback } from 'react';
import { TRUST_API } from '@/api/trustApi';
import { Token } from '../types';
import { TradeType } from '../types';
import { toNano, getTokenDecimals, getOfferAddress, getAskAddress, calculateSlippageTolerance } from '../utils';
import toast from 'react-hot-toast';

interface UseSwapHandlersProps {
  selectedToken: Token | null;
  tradeType: TradeType;
  strategyId: string | null;
  onSuccess?: () => void;
}

export const useSwapHandlers = ({ 
  selectedToken, 
  tradeType, 
  strategyId,
  onSuccess 
}: UseSwapHandlersProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [simulationData, setSimulationData] = useState<any>(null);

  const handleSimulate = useCallback(async (amountNumber: number) => {
    if (!selectedToken || !amountNumber || amountNumber <= 0 || !strategyId) {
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

  const handleSwapSuccess = useCallback((result: any, strategyId: string) => {
    const resetForm = () => {
      onSuccess?.();
    };

    if (result.deal_id) {
      toast.success(
        `Swap completed successfully! Deal ID: ${result.deal_id}${result.tx_hash ? `\nTransaction: ${result.tx_hash}` : ''}`
      );
      resetForm();
    } else if (result.tx_hash?.startsWith('seqno:')) {
      toast.success('Transaction sent, waiting for confirmation...');
      setTimeout(async () => {
        try {
          const checkResult = await TRUST_API.checkSwap(strategyId, {
            tx_hash: result.tx_hash!
          });
          if (checkResult.success) {
            toast.success(`Deal registered: ${checkResult.deal_id}`);
            resetForm();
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
              toast.success(`Deal registered: ${checkResult.deal_id}`);
              resetForm();
            }
          } catch (error: any) {
            console.error('Failed to retry deal registration:', error);
          }
        }, 5000);
      }
    } else {
      toast.success('Swap executed successfully');
      resetForm();
    }
  }, [onSuccess]);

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
        handleSwapSuccess(result, strategyId);
      } else {
        toast.error(result.error || 'Swap failed');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to execute swap');
    } finally {
      setIsLoading(false);
    }
  }, [selectedToken, tradeType, strategyId, handleSwapSuccess]);

  return {
    isLoading,
    simulationData,
    handleSimulate,
    handleSubmit,
  };
};
