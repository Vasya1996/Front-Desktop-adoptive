import { getPnlByAddressPayload, getTokenPnlByAddressPayload } from "@/types";

const endpoints = {
  getAssetsByWallet: '/assets_by_wallet',
  gethNFTsByWallet: '/nfts_by_wallet',
  getStonfiInfo: '/stonfi_info',
  getDedustInfo: '/dedust_info/',
  getChart: '/jetton_worth_chart/',
  getJettonInfo: '/jetton_extended_info/',
  getMarketCap: '/market_capital',
  login: '/telegram_login/',
  getAdditionalNftInfo: '/additional_nft_info/',
  getAssetsPnl: (wallet_address: string, start_s = 60) => `/assets_total_pnl/${wallet_address}/${start_s}`,
  addWallet: '/add_wallet/',
  getPnlByAddress: ({ wallet_address, interval, period}: getPnlByAddressPayload) => `wallet_parser/pnl/${wallet_address}?period=${period}&interval=${interval}`,
  getTokenPnlByAddress: ({ wallet_address, token_address, interval, period }: getTokenPnlByAddressPayload ) => `wallet_parser/pnl/${wallet_address}/${token_address}?period=${period}&interval=${interval}`,
  getUserWalletCreationDate: (wallet_address: string) => `transactions?account=${wallet_address}&limit=1&offset=0&sort=asc`,
  getStonfiAssets: (limit = 100, offset = 0) => `/stonfi/assets?limit=${limit}&offset=${offset}`
};

export const userServiceEndpoints = {
  connectReferral: '/users/connect-referral',
  getUser: '/users/profile',
  auth: '/auth/login',
  createUser: '/users'
}

export const settleTonEndpoints = {
  apr: "/apr",
  jettons: "/jettons"
}

export const stormTonEndpoints = {
  positions: "/positions",
  vaults: "/vaults"
}

export const trustApiEndpoints = {
  createPayment: '/payment/create',
  getPaymentStatus: '/payment/status',
  createStrategy: '/strategy/create',
  updateStrategy: '/strategy/update',
  getStrategy: '/strategy/get',
  getStrategyList: '/strategy/list',
  getUserStrategies: '/strategy/get/user',
  openPosition: (strategy_id: string) => `/strategy/${strategy_id}/deal/open`,
  closePosition: (position_id: string) => `/strategy/${position_id}/deal/close`,
  createAddress: '/strategy/address',
  getPositions: (strategy_id: string) => `/strategy/${strategy_id}/deals`,
  getAggregatedPositions: (strategy_id: string) => `/strategy/${strategy_id}/deals/aggregated`,
  getOrders: (strategy_id: string) => `/strategy/${strategy_id}/orders`,
  auth: '/auth',
  authCheck: '/auth/check',
  authStrategy: '/auth/strategy',
  withdrawFromStrategy: (strategyId: string) => `/strategy/${strategyId}/withdraw`,
  createInvestor: '/investor/create',
  getBalance: '/balance',
  getInvestorStrategy: '/investor_strategy/get',
  getInvestor: '/investor/get',
  claimInvestorStrategy: '/investor_strategy/claim',
  getWithdrawBalance: '/investor_strategy/withdraw-balance',
  getReferralCommissions: '/investor_strategy/referral_commissions',
  getStrategyRoi: '/strategy/roi',
  searchStonfiAssets: (q: string, limit = 50) => `/stonfi/assets/search?q=${encodeURIComponent(q)}&limit=${limit}`,
  getStonfiPools: (asset0Address: string, asset1Address: string) => `/stonfi/pools/${asset0Address}/${asset1Address}`,
  simulateSwap: (strategyId: string) => `/strategy/${strategyId}/swap/simulate`,
  executeSwap: (strategyId: string) => `/strategy/${strategyId}/swap/execute`,
  checkSwap: (strategyId: string) => `/strategy/${strategyId}/swap/check`,
  getSwapStatus: (strategyId: string, dealId: number) => `/strategy/${strategyId}/swap/status/${dealId}`,
  getInvestorWallets: (investorId: number) => `/investor/${investorId}/wallets`,
  addInvestorWallet: '/investor/wallet/add',
};

export const smartContractEndpoints = {
  createAddress: '/create-address',
};

export default endpoints;