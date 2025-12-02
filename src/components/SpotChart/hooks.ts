import { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useTonAddress } from '@tonconnect/ui-react';
import { ORACLE_API } from '@/api/oracleApi';
import { TRUST_API } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST } from '@/constants';
import { Token } from './types';
import { MOCK_TOKENS } from './constants';

export const useTokenSelection = () => {
  const { tokenSymbol } = useParams<{ tokenSymbol: string }>();
  const [selectedToken, setSelectedToken] = useState<Token | null>(() => {
    if (tokenSymbol) {
      return MOCK_TOKENS.find(t => t.symbol.toLowerCase() === tokenSymbol.toLowerCase()) || null;
    }
    return null;
  });

  useEffect(() => {
    if (tokenSymbol && !selectedToken) {
      const token = MOCK_TOKENS.find(t => t.symbol.toLowerCase() === tokenSymbol.toLowerCase());
      if (token) {
        setSelectedToken(token);
      }
    }
  }, [tokenSymbol, selectedToken]);

  return { selectedToken, setSelectedToken };
};

export const useTokenPrice = (selectedToken: Token | null) => {
  const { data: tokenPriceData } = useQuery<number>({
    queryKey: ['oraclePrice', selectedToken?.symbol],
    queryFn: () => ORACLE_API.getAssetPrice(selectedToken?.symbol || 'TON'),
    enabled: !!selectedToken,
    staleTime: 3 * 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  return tokenPriceData ?? 0;
};

export const useBalance = () => {
  const userFriendlyAddress = useTonAddress();

  const { data: balanceData } = useQuery({
    queryKey: ["balance", userFriendlyAddress],
    queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
    enabled: !!userFriendlyAddress,
    ...CACHE_OPTIONS_FAST
  });

  const tonBalance = useMemo(() => {
    if (!balanceData?.balance) return 0;
    return Number(balanceData.balance);
  }, [balanceData?.balance]);

  return tonBalance;
};

export const useTokenFilter = (searchTerm: string) => {
  const filteredTokens = useMemo(() => {
    if (!searchTerm.trim()) {
      return MOCK_TOKENS;
    }
    
    return MOCK_TOKENS.filter(token => 
      token.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      token.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      token.address.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  return filteredTokens;
};

export const useTransactionValidation = (amount: string, tonBalance: number) => {
  const amountNumber = Number(amount) || 0;
  const feeAmount = 0.25;

  const hasInsufficientBalance = amountNumber > 0 && amountNumber > tonBalance;
  const hasInsufficientFee = amountNumber > 0 && tonBalance < feeAmount;
  const isButtonDisabled = !amount || amountNumber <= 0 || hasInsufficientBalance || hasInsufficientFee;

  return {
    amountNumber,
    feeAmount,
    hasInsufficientBalance,
    hasInsufficientFee,
    isButtonDisabled,
  };
};

