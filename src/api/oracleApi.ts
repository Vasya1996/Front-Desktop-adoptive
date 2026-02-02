
export const ORACLE_API = {
    /**
     * Fetches the asset price from StonFi API using contract address.
     * @param contractAddress The contract address of the asset (e.g., "EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c" for TON).
     * @returns A promise resolving to the asset price in USD as a number.
     */
    getAssetPrice: async (contractAddress: string): Promise<number> => {
        try {
            if (!contractAddress) {
                throw new Error('Contract address is required');
            }
            
            const response = await fetch(`https://api.ston.fi/v1/assets/${contractAddress}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            let price: number | null = null;
            
            if (data.asset?.dex_usd_price) {
                price = parseFloat(data.asset.dex_usd_price);
            } else if (data.asset?.third_party_usd_price) {
                price = parseFloat(data.asset.third_party_usd_price);
            } else if (data.asset?.third_party_price_usd) {
                price = parseFloat(data.asset.third_party_price_usd);
            } else if (data.dex_usd_price) {
                price = parseFloat(data.dex_usd_price);
            }
            
            if (!price || isNaN(price)) {
                throw new Error('Invalid price data');
            }
            
            return price;
        } catch (error) {
            console.error(`Error getting asset price for ${contractAddress}:`, error);
            throw error;
        }
    },
};
