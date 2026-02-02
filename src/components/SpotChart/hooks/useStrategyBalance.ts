import { useQuery } from '@tanstack/react-query';
import { TRUST_API, Strategy, GetBalanceResponse } from '@/api/trustApi';

export const useStrategyBalance = (strategyId: string | null) => {
  const { data: strategyData } = useQuery<Strategy>({
    queryKey: ['strategy', strategyId],
    queryFn: () => TRUST_API.getStrategy(strategyId as string),
    enabled: !!strategyId,
    refetchInterval: 300000,
  });

  const { data: balanceData } = useQuery<GetBalanceResponse>({
    queryKey: ['balance', strategyData?.address],
    queryFn: () => TRUST_API.getBalance(strategyData!.address),
    enabled: !!strategyData?.address,
    refetchInterval: 30000,
  });

  return (Number(balanceData?.balance) ?? 0) / 1e9; // Convert from nanoTON
};
