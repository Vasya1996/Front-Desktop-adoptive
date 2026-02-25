import { testTrustApiClient } from "./apiClient";
import { trustApiEndpoints } from "./endpoints";

export enum PaymentKind {
	INIT_STRATEGY = 'init_strategy',
	INITIAL_STRATEGY_DEPOSIT = 'initial_strategy_deposit',
	STRATEGY_REFILL_DEPOSIT = 'strategy_refill_deposit'
}

export interface CreatePaymentPayload {
	address_from: string;
	address_to: string;
	amount: string;
	data: Record<string, string | number>;
	token: string;
	kind: PaymentKind;
}

interface CreateStrategyPayload {
	collateral?: string;
	description?: string;
	products?: string[];
	trader_funds?: string;
}

export interface OpenPositionPayload {
    amount: number;
    deal_type: 'market' | 'limit' | 'stop' | 'stopLimit';
    direction: 'long' | 'short';
    leverage: number;
    limit_price: number;
    pair: string;
    stop_price: number;
	margin: number;
	entry_price: number;
	el_price: number;
	stop_trigger_price?: number;
	take_profit_price?: number;
	stop_loss_price?: number;
}

export interface Position {
    amount: string;
    asset: string;
    closed_at: string | null;
    direction: 'long' | 'short';
    id: number;
    idx: number | null;
    leverage: number;
    limit_price: number;
    opened_at: string;
    participants: string;
    profit_or_loss: number | null;
    stop_trigger_price: number;
    strategy_id: number;
	el_price: number;
	entry_price: number;
	margin: number;
	sync_amount: string;
	sync_pnl: string;
	sync_margin: string;
	sync_amount_ton: string;
	icon_first: string;
	icon_second: string;
}

// Define Strategy interface based on the provided image
export interface Strategy {
    address: string;
    aum: number;
    collateral: string;
    creator_id: number | null;
    description: string;
    id: number;
    protocol: string;
    rating: number;
    roi: string; // String representation of a number
    roi_chart: string[]; // Array of string representations of numbers
    roi_percentage: string; // String representation of a number
    trader_funds: string; // String representation of a number
    trader_name: string;
    name: string;
    trading_frequency: number;
    win_rate: number | null;
		available_to_trade: string;
		trading_days: number;
		tg_channel: string;
		followers_amount: number;
		trades_per_week?: number;
		max_drawdown?: number;
}

// Define interface for an Order based on user description
export interface Order {
    id: string | number; // Assuming an ID for the order for list keys etc.
    asset: string;      // The coin in the pair for which the order is open
    created_at: string; // Creation date (likely an ISO string)
    size: number;       // Position size
    trigger_price: number; // Trigger price for the order to execute
    status: string;      // e.g., 'active', 'pending', 'filled', 'cancelled'
    direction: 'long' | 'short'; // Order direction
    order_type: 'take' | 'stop' | 'limit' | 'market' | 'liquidation'; // Type of order
    // Add other relevant fields as needed, e.g., pair, limit_price for limit orders
}

// Define interface based on the screenshot data structure
export interface UserStrategy {
    collateral: string;
    creator_id: number;
    followers_amount: number;
    id: number; 
    protocol: string;
    rating: number;
    roi: string; 
    roi_chart: { value: number }[]; 
    roi_percentage: string; 
    trader_name: string;
    pnl_usd?: number; 
    available_profit: number;
}

// Define interface for GetBalancePayload
export interface GetBalancePayload {
	address: string;
}

// Define interface for GetBalanceResponse (assuming a balance field)
export interface GetBalanceResponse {
	balance: string; // Or number, please clarify if different
	ton_price: number;
}

// Define InvestorStrategyData interface
export interface InvestorStrategyData {
    total_deposit: number;
    available_profit: number;
    investment_cost?: number;
}

export interface GetWithdrawBalancePayload {
	strategy_id: number;
	investor_id: number;
}

export interface WithdrawBalanceResponse {
	liquid: number;
	illiquid: number;
	total: number;
	error_code: number;
	error: string;
}

export interface AuthPayload {
	strategy_id: number;
	user_id: number;
}

export interface AuthResponse {
	token: string;
	error: string;
	error_code: number;
}

export interface AuthCheckPayload {
	timestamp: number;
	domain: {
		lengthBytes: number;
		value: string;
	};
	signature: string;
	payload: string;
}

export interface AuthCheckResponse {
	auth_token: string;
}

export interface InvestorWallet {
	id: number;
	investor_id: number;
	wallet_address: string;
	created_at: string | null;
	last_used_at: string | null;
}

export interface InvestorWalletsResponse {
	wallets: InvestorWallet[];
	error: string;
	error_code: number;
}

export interface AddInvestorWalletPayload {
	investor_id: number;
	wallet_address: string;
}

export interface AddInvestorWalletResponse {
	ok: boolean;
	wallet?: InvestorWallet;
	error?: string;
}

export interface WithdrawFromStrategyPayload {
	amount: number;
	investor_id: number;
	target_wallet_address?: string;
}

export interface WithdrawFromStrategyResponse {
	withdraw_id: number;
	error_code: number;
	error: string;
}

// Interface for the /investor_strategy/claim request payload
export interface ClaimInvestorStrategyPayload {
	amount: number;
	investor_id: number;
	strategy_id: number;
	target_wallet_address?: string;
}

// Interface for the /investor_strategy/claim response
export interface ClaimInvestorStrategyResponse {
	success: boolean;
	message?: string;
	error_code?: number;
}

// Interface for the /investor/create request body
export interface CreateInvestorPayload {
    address: string;
    id: number;
    is_trader: boolean;
    publickey: string;
}

// Interface for the /investor/get request payload
export interface GetInvestorPayload {
    id: number;
}

// Interface for the /investor/get response (assuming it returns investor details)
export interface InvestorDetails {
    address: string;
    id: number;
    is_trader: boolean;
    publickey: string;
    // Add other fields if the response is different
}

export interface UpdateStrategyPayload {
    id: number;
    description: string;
    name: string;
    tg_channel: string;
}

export interface GetReferralCommissionsPayload {
    user_id: number;
}

export interface ReferralCommissionsResponse {
    amount: number;
    user_id: number;
}

export interface GetStrategyRoiPayload {
    strategy_id: number;
    count: number;
    end: number;
    start: number;
}

export interface StrategyRoiResponse {
    pnl: number;
    pnl_usd: number;
    roi: number;
    timestamp: string;
}

export interface StrategyRoiData extends Array<StrategyRoiResponse> {}

export interface StonFiPool {
	address: string;
	apy_1d: string;
	apy_30d: string;
	apy_7d: string;
	collected_token0_protocol_fee: string;
	collected_token1_protocol_fee: string;
	deprecated: boolean;
	lp_fee: string;
	lp_price_usd: string;
	lp_total_supply: string;
	lp_total_supply_usd: string;
	popularity_index: number;
	protocol_fee: string;
	protocol_fee_address: string;
	ref_fee?: string;
	reserve0: string;
	reserve1: string;
	router_address: string;
	tags: string[];
	token0_address: string;
	token1_address: string;
	volume_24h_usd: string;
	w0?: string;
}

export interface SimulateSwapPayload {
	offer_address: string;
	ask_address: string;
	offer_amount: string;
}

export interface SimulateSwapResponse {
	success: boolean;
	offer_address: string;
	ask_address: string;
	offer_units: string;
	ask_units: string;
	min_ask_units: string;
	price_impact: string;
	swap_rate: string;
	router_address?: string;
	error?: string;
}

export interface ExecuteSwapPayload {
	offer_address: string;
	ask_address: string;
	offer_amount: string;
	slippage_tolerance?: string;
}

export interface ExecuteSwapResponse {
	success: boolean;
	tx_hash?: string;
	deal_id?: number;
	swap_type?: 'buy' | 'sell';
	deal_message?: string;
	deal_warning?: string;
	simulation?: {
		offer_units: string;
		ask_units: string;
		min_ask_units: string;
		price_impact: string;
	};
	error?: string;
}

export interface CheckSwapPayload {
	tx_hash: string;
}

export interface CheckSwapResponse {
	success: boolean;
	deal_id?: number;
	swap_type?: 'buy' | 'sell';
	message?: string;
	error?: string;
	error_code?: number;
}

export interface SwapStatusResponse {
	deal_id: number;
	swap_status: string;
	swap_type: 'buy' | 'sell';
	token: string;
	expected_token_amount: number;
	expected_ton_amount: number;
	actual_token_amount: number;
	actual_ton_amount: number;
	error: string;
	error_code: number;
}

export interface StonFiPoolsResponse {
	asset_0_address: string;
	asset_1_address: string;
	pool_count: number;
	pool_list: StonFiPool[];
	total_lp_supply_usd: string;
	total_volume_24h_usd: string;
}

export const TRUST_API = {
	createPayment: async (payload: CreatePaymentPayload) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.createPayment,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error creating payment:", error);
			throw error;
		}
	},

	getPaymentStatus: async (id: string) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getPaymentStatus,
				{ id }
			);
			return response.data;
		} catch (error) {
			console.error("Error getting payment status:", error);
			throw error;
		}
	},

	createStrategy: async (payload: CreateStrategyPayload) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.createStrategy,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error creating strategy:", error);
			throw error;
		}
	},

	getStrategy: async (id: string): Promise<Strategy> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getStrategy,
				{ id }
			);
			return response.data;
		} catch (error) {
			console.error("Error getting strategy:", error);
			throw error;
		}
	},

	getPositions: async (id: string, protocol?: string): Promise<Position[]> => {
		try {
			const endpoint = protocol === 'stonfi' 
				? trustApiEndpoints.getAggregatedPositions(id)
				: trustApiEndpoints.getPositions(id);
			const response = await testTrustApiClient.get(endpoint);
			return response.data;
		} catch (error) {
			console.error("Error getting positions:", error);
			throw error;
		}
	},

	getStrategyList: async () => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getStrategyList,
				{ count: 50, offset: 0 }
			);

			if (Array.isArray(response.data)) {
				response.data = response.data.map(item => {
					if (item.roi_chart && Array.isArray(item.roi_chart)) {
						item.roi_chart = item.roi_chart.map((value: string) => ({ 
							value: Number(value)
						}));
					}
					return item;
				});
			}
			
			return response.data;
		} catch (error) {
			console.error("Error getting strategy list:", error);
			throw error;
		}
	},

	getUserStrategies: async (userId: number) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getUserStrategies,
				{ user_id: userId }
			);

			if (Array.isArray(response.data)) {
				response.data = response.data.map(item => {
					if (item.roi_chart && Array.isArray(item.roi_chart)) {
						item.roi_chart = item.roi_chart.map((value: string) => ({ 
							value: Number(value)
						}));
					}
					return item;
				});
			}
			
			return response.data;
		} catch (error) {
			console.error("Error getting user strategies:", error);
			throw error;
		}
	},

	openPosition: async ({strategy_id, payload}: {strategy_id: string, payload: OpenPositionPayload}) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.openPosition(strategy_id),
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error opening position:", error);
			throw error;
		}
	},

	closePosition: async ({positionId, amount, strategyId}: {positionId?: number, amount: number, strategyId: string}) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.closePosition(strategyId),
				{
					id: positionId,
					amount
				}
			);
			return response.data;
		} catch (error) {
			console.error("Error closing position:", error);
			throw error;
		}
	},

	createAddress: async (user_id: number): Promise<{ wallet: string }> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.createAddress,
				{
					user_id
				}
			);
			return response.data;
		} catch (error) {
			console.error("Error creating address:", error);
			throw error;
		}
	},

	// Add getInvestorStrategy function
	getInvestorStrategy: async ({ investor_id, strategy_id }: { investor_id: number; strategy_id: string }): Promise<InvestorStrategyData> => {
		try {
			const response = await testTrustApiClient.post(
				`/investor_strategy/get`, // Assuming direct path usage based on others
				{ investor_id, strategy_id }
			);
			return response.data;
		} catch (error) {
			console.error("Error getting investor strategy data:", error);
			// Return default values or re-throw depending on desired error handling
			// Returning default to avoid breaking the UI if the call fails for a non-investor
			return { total_deposit: 0, available_profit: 0 }; 
			// throw error; // Alternative: re-throw if the error should stop the flow
		}
	},

	// Method to get all orders for a strategy
	getOrders: async (strategy_id: string): Promise<Order[]> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getOrders(strategy_id), { limit: 100, offset: 0 } // Assuming endpoint will be added to trustApiEndpoints
			);
			return response.data;
		} catch (error) {
			console.error("Error getting orders for strategy:", error);
			throw error;
		}
	},

	auth: async (payload: AuthPayload): Promise<AuthResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.auth, // Assuming this will be added to endpoints
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error in auth request:", error);
			throw error;
		}
	},

	authCheck: async (payload: AuthCheckPayload): Promise<AuthCheckResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.authCheck, // Assuming this will be added to endpoints
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error in authCheck request:", error);
			throw error;
		}
	},

	authStrategy: async (payload: { code: number }): Promise<{ ok: boolean }> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.authStrategy,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error in authStrategy request:", error);
			throw error;
		}
	},

	withdrawFromStrategy: async ({ strategyId, payload }: { strategyId: string; payload: WithdrawFromStrategyPayload }): Promise<WithdrawFromStrategyResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.withdrawFromStrategy(strategyId), // This will be added to endpoints.ts
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error withdrawing from strategy:", error);
			throw error;
		}
	},

	// Method to create an investor
	createInvestor: async (payload: CreateInvestorPayload) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.createInvestor,
				payload
			);
			return response.data; // Assuming the API returns some data upon success
		} catch (error) {
			console.error("Error creating investor:", error);
			throw error;
		}
	},

	getInvestor: async (payload: GetInvestorPayload): Promise<InvestorDetails> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getInvestor, // This will be added to endpoints.ts
				payload
			);
			return response.data.data;
		} catch (error) {
			console.error("Error getting investor details:", error);
			throw error;
		}
	},

	getBalance: async (address: string): Promise<GetBalanceResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getBalance, // Assuming getBalance will be added to trustApiEndpoints
				{
					address
				}
			);
			return response.data;
		} catch (error) {
			console.error("Error getting balance:", error);
			throw error;
		}
	},

	// Method to claim investor strategy rewards
	claimInvestorStrategy: async (payload: ClaimInvestorStrategyPayload): Promise<ClaimInvestorStrategyResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.claimInvestorStrategy,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error claiming investor strategy:", error);
			throw error;
		}
	},
	updateStrategy: async (payload: UpdateStrategyPayload) => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.updateStrategy,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error updating strategy:", error);
			throw error;
		}
	},
	getReferralCommissions: async (payload: GetReferralCommissionsPayload): Promise<ReferralCommissionsResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getReferralCommissions,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error getting referral commissions:", error);
			throw error;
		}
	},

	getStrategyRoi: async (payload: GetStrategyRoiPayload): Promise<StrategyRoiData> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getStrategyRoi,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error getting strategy ROI:", error);
			throw error;
		}
	},

	searchStonfiAssets: async (q: string, limit = 50) => {
		try {
			const response = await testTrustApiClient.get(
				trustApiEndpoints.searchStonfiAssets(q, limit)
			);
			return response.data;
		} catch (error) {
			console.error("Error searching StonFi assets:", error);
			throw error;
		}
	},

	getStonfiPools: async (asset0Address: string, asset1Address: string): Promise<StonFiPoolsResponse> => {
		try {
			const response = await testTrustApiClient.get(
				trustApiEndpoints.getStonfiPools(asset0Address, asset1Address)
			);
			return response.data;
		} catch (error) {
			console.error("Error getting StonFi pools:", error);
			throw error;
		}
	},

	simulateSwap: async (strategyId: string, payload: SimulateSwapPayload): Promise<SimulateSwapResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.simulateSwap(strategyId),
				payload
			);
			return response.data;
		} catch (error: any) {
			console.error("Error simulating swap:", error);
			return {
				success: false,
				offer_address: payload.offer_address,
				ask_address: payload.ask_address,
				offer_units: payload.offer_amount,
				ask_units: '0',
				min_ask_units: '0',
				price_impact: '0',
				swap_rate: '0',
				error: error?.response?.data?.error || error?.message || 'Simulation failed'
			};
		}
	},

	executeSwap: async (strategyId: string, payload: ExecuteSwapPayload): Promise<ExecuteSwapResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.executeSwap(strategyId),
				{
					...payload,
					slippage_tolerance: payload.slippage_tolerance || '0.01'
				}
			);
			return response.data;
		} catch (error: any) {
			console.error("Error executing swap:", error);
			return {
				success: false,
				error: error?.response?.data?.error || error?.message || 'Swap execution failed'
			};
		}
	},

	checkSwap: async (strategyId: string, payload: CheckSwapPayload): Promise<CheckSwapResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.checkSwap(strategyId),
				payload
			);
			return response.data;
		} catch (error: any) {
			console.error("Error checking swap:", error);
			return {
				success: false,
				error: error?.response?.data?.error || error?.message || 'Swap check failed',
				error_code: error?.response?.status || 500
			};
		}
	},

	getSwapStatus: async (strategyId: string, dealId: number): Promise<SwapStatusResponse> => {
		const response = await testTrustApiClient.get(
			trustApiEndpoints.getSwapStatus(strategyId, dealId)
		);
		return response.data;
	},

	getWithdrawBalance: async (payload: GetWithdrawBalancePayload): Promise<WithdrawBalanceResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.getWithdrawBalance,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error getting withdraw balance:", error);
			throw error;
		}
	},

	getInvestorWallets: async (investorId: number): Promise<InvestorWalletsResponse> => {
		try {
			const response = await testTrustApiClient.get(
				trustApiEndpoints.getInvestorWallets(investorId)
			);
			return response.data;
		} catch (error) {
			console.error("Error getting investor wallets:", error);
			throw error;
		}
	},

	addInvestorWallet: async (payload: AddInvestorWalletPayload): Promise<AddInvestorWalletResponse> => {
		try {
			const response = await testTrustApiClient.post(
				trustApiEndpoints.addInvestorWallet,
				payload
			);
			return response.data;
		} catch (error) {
			console.error("Error adding investor wallet:", error);
			throw error;
		}
	},
};
