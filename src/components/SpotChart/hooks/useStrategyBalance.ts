import { useQuery } from '@tanstack/react-query';
import { TRUST_API, Strategy } from '@/api/trustApi';

export const useStrategyBalance = (strategyId: string | null) => {
  const { data: strategyData } = useQuery<Strategy>({
    queryKey: ['strategy', strategyId],
    queryFn: () => TRUST_API.getStrategy(strategyId as string),
    enabled: !!strategyId,
    refetchInterval: 300000,
  });

  return (Number(strategyData?.available_to_trade) ?? 0) / 1e9; // Convert from nanoTON
};
