import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { testTrustApiClient } from '@/api/apiClient';
import { trustApiEndpoints } from '@/api/endpoints';
import { Token } from '../types';

interface AggregatedPosition {
  entry_price: number;
  realized_pnl: string;
  token: string;
  token_icon: string;
  total_token_amount: string;
  total_ton_amount: string;
}

export const useTokenBalance = (strategyId: string | null, selectedToken: Token | null) => {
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

  const tokenBalance = useMemo(() => {
    if (!selectedToken || !aggregatedPositionsData || aggregatedPositionsData.length === 0) {
      return 0;
    }

    const tokenSymbol = selectedToken.symbol?.toUpperCase();
    
    const aggregatedPosition = aggregatedPositionsData.find(
      agg => agg.token?.toUpperCase() === tokenSymbol
    );

    if (!aggregatedPosition?.total_token_amount) {
      return 0;
    }

    const rawAmount = Number(aggregatedPosition.total_token_amount) || 0;
    return rawAmount < 1000 ? rawAmount : rawAmount / 1e9;
  }, [selectedToken, aggregatedPositionsData]);

  return tokenBalance;
};
