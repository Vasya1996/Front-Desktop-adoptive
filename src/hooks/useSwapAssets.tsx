import { useQuery, RefetchOptions } from "@tanstack/react-query";
import { API } from "@/api/api";
import { useTonAddress } from "@tonconnect/ui-react";
import { convertToUserFriendlyAddress } from "@/utils/convertToUserFriendlyAddress";
import { useMemo } from "react";
import { Asset } from "@/types";
import { formatNumber } from "@/utils";
import { CACHE_OPTIONS_FAST, OMNISTON_ASSETS } from "@/constants";
import { useStonFiAssets } from "./useStonFiAssets";

export interface SwapAsset {
  address: string;
  amount: number;
  price: number;
  name: string;
  symbol: string;
  imageUrl: string;
  decimals: number;
}

interface SwapAssetsResponse {
  assets: SwapAsset[],
  refetchBalances: (options?: RefetchOptions) => void;
}

export const useSwapAssets = (): SwapAssetsResponse => {
  // Используем только StonFi активы
  const { data: stonfiAssets } = useStonFiAssets();

  const userFriendlyAddress = useTonAddress();

  // Get additional data (similar to the screenshot format)
  const { data: externalData, refetch } = useQuery({
    queryKey: ["assets", userFriendlyAddress],
    queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
    enabled: !!userFriendlyAddress,
    ...CACHE_OPTIONS_FAST
  });

  // Transform external data to match the format of assetList for merging
  const formattedExternalData = useMemo(() => externalData?.assets.map((item: Asset) => ({
    address: item.address === "native" ? "EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c" : convertToUserFriendlyAddress(item.address),
    amount: item.amount,
    price: item.price_usd,
    name: item.name,
    symbol: item.symbol,
    imageUrl: item.image_url,
  })),[externalData]);

  // Преобразуем stonfiAssets в формат, аналогичный omnistonAssets
  const formattedStonfiAssets = useMemo(() => {
    if (!stonfiAssets) return OMNISTON_ASSETS.assets;

    return stonfiAssets.map(asset => ({
      address: { address: asset.contractAddress },
      amount: 0, // Будет заполнено позже при объединении с balances
      price: 0,  // Будет заполнено позже
      name: asset.meta?.displayName || asset.contractAddress.substring(0, 8),
      symbol: asset.meta?.symbol || "UNKNOWN",
      imageUrl: asset.meta?.imageUrl || "",
      decimals: asset.meta?.decimals || 9
    }));
  }, [stonfiAssets]);

  // Используем формат stonfiAssets вместо omnistonAssets
  const mergedAssetList = useMemo(() => {
    const assetSource = formattedStonfiAssets.length > 0 
      ? formattedStonfiAssets 
      : OMNISTON_ASSETS.assets;

    return assetSource.map((asset) => {
      const matchingExternalData = formattedExternalData?.find(
        (externalAsset) => externalAsset.address === asset.address?.address
      );

      if (matchingExternalData) {
        const amount = +matchingExternalData.amount / Math.pow(10, +asset.decimals);
        return {
          ...asset,
          address: asset.address?.address,
          amount: amount,
          price: formatNumber(matchingExternalData.price * Number(amount), false),
        };
      }

      // Return original asset if no match is found
      return {
        ...asset,
        address: asset.address?.address
      };
    });
  }, [formattedStonfiAssets, formattedExternalData]);

  return {
    assets: mergedAssetList as SwapAsset[] ?? [],
    refetchBalances: refetch,
  };
};
