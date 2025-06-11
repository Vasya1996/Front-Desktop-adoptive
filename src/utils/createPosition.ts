import { BigNumber } from 'bignumber.js';
import { 
    AmmState, 
    AmmSettings, 
    bn, 
    getFee, 
    swapInput, 
    getAdjustedAmmState,
    getRemainMarginWithFundingPayment,
    Position,
    calculateFundingRate,
} from '@storm-trade/dex-math';
import { Market } from '../pages/TraderStrategy/TraderStrategy';

interface CreatePositionParams {
    ammState: AmmState;
    ammSettings: AmmSettings;
    price: number;
    direction: 'long' | 'short';
    leverage: number;
    amount: number;
    limitPrice?: number;
}

interface CreatePositionWithMarginParams extends CreatePositionParams {
    settlementOraclePrice?: number;
    params?: {
        minMarginRatio?: number;
        maxLeverage?: number;
        marginRatio?: number;
        fundingRate?: number;
        fundingPayment?: number;
    };
}

export const getMarketByBaseAsset = (markets: Market[], baseAsset: string): { amm: AmmState; settings: AmmSettings } | null => {
    const market = markets.find(market => market.config.baseAsset === baseAsset);
    
    if (!market) {
        return null;
    }

    return {
        amm: market.amm as AmmState,
        settings: market.settings as AmmSettings
    };
};

export const createPosition = ({
    ammState,
    ammSettings,
    direction,
    price,
    leverage,
    amount,
}: CreatePositionParams) => {
    const indexPrice = Number(ammState.indexPrice) / 1e9;

    const order = {
        leverage: bn(leverage).times(1e9),
        settlementOraclePrice: bn(price / indexPrice * 1e9),
        amount: bn(Number(amount)).times(1e9),
        direction,
    };

    console.log('--order', order, '--amount', amount, '--price', price, '--indexPrice', indexPrice);

    const adjAmmState = getAdjustedAmmState(ammState, bn(price * 1e9));

    const leverageBN = order.leverage ? order.leverage.div(1e9) : bn(0);
    const settlementOraclePrice = (order.settlementOraclePrice ?? bn(0));
    const feeRate = bn(ammSettings.fee);

    const fee = getFee({ 
        amount: order.amount, 
        leverage: leverageBN, 
        feeRate: feeRate.plus(bn(ammSettings!.fee || 0)) 
    });

    const amountWithFee = order.amount.abs().minus(fee);
    let amountIn = amountWithFee.times(leverageBN);
    const isShort = order.direction === 'short';
    
    if (isShort) {
        amountIn = amountIn.negated();
    }

    let { baseAssetOutput } = swapInput(adjAmmState, amountIn.multipliedBy(settlementOraclePrice), isShort);
    baseAssetOutput = baseAssetOutput.decimalPlaces(0, BigNumber.ROUND_DOWN);
    
    console.log('--amountIn', amountIn, 'settlementOraclePrice', settlementOraclePrice, 'isShort', isShort);
    const fraction = order.direction === 'long' ? 
        adjAmmState.latestLongPremiumFraction : 
        adjAmmState.latestShortPremiumFraction;
        
    const openNotional = amountIn.multipliedBy(settlementOraclePrice).abs();

    return {
        size: baseAssetOutput.negated().decimalPlaces(0, BigNumber.ROUND_DOWN),
        notional: openNotional.decimalPlaces(0, BigNumber.ROUND_DOWN),
        fraction: bn(fraction),
        margin: amountWithFee.decimalPlaces(0, BigNumber.ROUND_DOWN),
        feeRate: feeRate,
        timestamp: Date.now(),
    };
};

export const getUnrealizedPnL = ({
    ammState,
    ammSettings,
    price,
    direction,
    leverage,
    amount,
}: CreatePositionWithMarginParams): { unrealizedPnl: number; position: Position } => {
    if(!ammState || !ammSettings) {
        return {
            unrealizedPnl: 0,
            position: {} as Position
        };
    }

    const indexPrice = Number(ammState.indexPrice) / 1e9;
    const settlementOraclePrice = bn(price / indexPrice * 1e9);

    const position = createPosition({
        ammState,
        ammSettings,
        price,
        direction,
        leverage,
        amount
    });

    console.log('--position', position);

    const remainMargin = getRemainMarginWithFundingPayment(
        position,
        ammState,
        ammSettings,
        bn(settlementOraclePrice)
    );

    console.log('--remainMargin', remainMargin);
    return { unrealizedPnl: remainMargin.unrealizedPnl, position };
}; 

export const getFundingRate = (ammSettings: AmmSettings, ammState: AmmState) => {
    const fundingRate = calculateFundingRate(ammSettings, ammState, null);

    return fundingRate;
};