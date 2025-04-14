import { useQuery } from '@tanstack/react-query';
import { StonApiClient, AssetTag } from '@ston-fi/api';

/**
 * Хук для получения списка активов из StonFi
 * 
 * @param liquidityFilter Массив тегов ликвидности для фильтрации активов
 * @param options Дополнительные опции для react-query
 */
export const useStonFiAssets = (
  liquidityFilter: AssetTag[] = [
    AssetTag.LiquidityVeryHigh,
    AssetTag.LiquidityHigh,
    AssetTag.LiquidityMedium
  ],
  options = {}
) => {
  return useQuery({
    queryKey: ['stonfi-assets', { liquidityFilter }],
    queryFn: async () => {
      const client = new StonApiClient();
      
      // Создаем строку условия из массива тегов
      const condition = liquidityFilter.join(' | ');
      
      // Запрашиваем ассеты с применением фильтров
      const assetList = await client.queryAssets({ condition });
      
      return assetList;
    },
    staleTime: 5 * 60 * 1000, // 5 минут
    gcTime: 10 * 60 * 1000, // 10 минут
    refetchOnWindowFocus: false,
    ...options
  });
};

export default useStonFiAssets;
