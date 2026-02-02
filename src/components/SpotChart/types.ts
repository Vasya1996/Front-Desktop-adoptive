export interface Token {
  id: string;
  symbol: string;
  name: string;
  icon: string;
  address: string;
  price?: number;
  priceChange24h?: number;
  volume?: number;
  volumeChange24h?: number;
}

export interface StonFiAsset {
  contract_address: string;
  symbol: string;
  display_name: string;
  dex_usd_price: string | null;
  image_url: string;
  popularity_index: number;
  third_party_usd_price: string | null;
}

export type TradeType = 'buy' | 'sell';

