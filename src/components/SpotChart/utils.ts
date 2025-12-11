import { Token } from './types';

export const USDT_ADDRESS = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';
export const NATIVE_ADDRESS = 'native';

export const toNano = (amount: number, decimals: number = 9): string => {
  return (amount * Math.pow(10, decimals)).toFixed(0);
};

export const getTokenDecimals = (token: Token | null): number => {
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

export const getOfferAddress = (tradeType: 'buy' | 'sell', selectedToken: Token | null): string => {
  if (tradeType === 'buy') {
    return NATIVE_ADDRESS;
  }
  return selectedToken?.address || NATIVE_ADDRESS;
};

export const getAskAddress = (tradeType: 'buy' | 'sell', selectedToken: Token | null): string => {
  if (tradeType === 'buy') {
    return selectedToken?.address || NATIVE_ADDRESS;
  }
  return NATIVE_ADDRESS;
};

export const calculateSlippageTolerance = (slippage: number, customSlippage: string): string => {
  return customSlippage 
    ? (parseFloat(customSlippage) / 100).toFixed(4)
    : (slippage / 100).toFixed(4);
};
