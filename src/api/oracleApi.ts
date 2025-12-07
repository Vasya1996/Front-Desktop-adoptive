import { oracleApiClient } from "./apiClient";

// Normalize symbol for API requests (e.g., USD₮ -> USDT)
const normalizeSymbol = (symbol: string): string => {
  const symbolMap: Record<string, string> = {
    'USD₮': 'USDT',
  };
  
  return symbolMap[symbol] || symbol;
};

// Interface based on the provided JSON structure from https://oracle.stage.stormtrade.dev/feed/TON/last
export interface OracleFeedResponse {
    feed: string;
    provider: string;
    price: number;
    timestamp: number;
    pauseAt: number;
    unpauseAt: number;
    inPause: boolean;
    closestPauseAt: number;
    closestUnpauseAt: number;
    pausedAt: number;
    confidence: number;
    proofs: {
        [key: string]: {
            signer: string;
            proof: string;
            msg: string;
        };
    };
    slot: number;
    isOnline: boolean;
    marketDepthLong: number;
    marketDepthShort: number;
    spread: number;
    k: number;
    result_message: {
        price_ref: string;
        signatures_ref: string;
    };
    delay: string;
}

export const ORACLE_API = {
    /**
     * Fetches the last feed data for a given asset from the Oracle API.
     * @param asset The asset symbol (e.g., "TON").
     * @returns A promise resolving to the OracleFeedResponse.
     * @returns A promise resolving to the asset price as a number (divided by 1e9).
     */
    getAssetPrice: async (asset: string): Promise<number> => {
        try {
            // Normalize symbol before encoding (e.g., USD₮ -> USDT)
            const normalizedAsset = normalizeSymbol(asset);
            // Ensure the asset is properly encoded if it might contain special characters
            const encodedAsset = encodeURIComponent(normalizedAsset);
            const response = await oracleApiClient.get<OracleFeedResponse>(
                `/feed/${encodedAsset}/last`
            );
            // Extract price and divide by 1e9
            const price = response.data.price;
            return price / 1e9;
        } catch (error) {
            console.error(`Error getting asset feed for ${asset}:`, error);
            // Consider how to handle errors: re-throw, return null, or return a default object
            throw error; // Re-throwing by default
            // Return 0 or null if price is not critical, or re-throw
            return 0; // Return 0 on error
        }
    },
};
