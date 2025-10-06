const DECIMAL_UNIT = 1e9;
const EXECUTOR_FEE = 200000; // Hardcoded executor fee

/**
 * Calculate total fee including position_fee, executor_fee and discount
 * @param positionFee - Position fee from exchange_settings (in 9th decimal)
 * @param positionDiscount - Position discount (in 9th decimal)
 * @param leverage - Leverage multiplier
 * @param orderAmount - Order amount
 * @returns Object with calculated fees and final amount
 */
export const calculateTradingFee = (
    positionFee: number,
    positionDiscount: number = 0,
    leverage: number,
    orderAmount: number
) => {
    // Apply discount to position fee
    const protocolFeeWithDiscount = Math.round(
        positionFee * (DECIMAL_UNIT - positionDiscount) / DECIMAL_UNIT
    );
    
    // Calculate total fee
    const increaseFee = protocolFeeWithDiscount + EXECUTOR_FEE;
    
    // Calculate fee percentage with leverage
    const feePercentage = (increaseFee * leverage / DECIMAL_UNIT);
    
    // Calculate fee amount in TON (orderAmount is already in TON)
    const feeAmount = orderAmount * feePercentage;
    
    // Calculate final amount after fee deduction
    const amountWithFee = orderAmount - feeAmount;
    
    const result = {
        protocolFee: positionFee,
        protocolFeeWithDiscount,
        executorFee: EXECUTOR_FEE,
        totalFee: increaseFee,
        feeAmount,
        amountWithFee,
        feePercentage: feePercentage * 100
    };
    
    return result;
};

/**
 * Get position fee from exchange settings
 * Currently using ammSettings.fee as position_fee
 * @param ammSettings - AMM settings object
 * @returns Position fee in 9th decimal
 */
export const getPositionFee = (ammSettings: any): number => {
    // For now, we'll use the existing fee from ammSettings
    // In the future, this should be replaced with actual position_fee from exchange_settings
    return ammSettings?.fee || 0;
};

/**
 * Get position discount from strategy data
 * Currently returns 0 as position discount is not available in current API
 * @param strategyData - Strategy data object
 * @returns Position discount in 9th decimal
 */
export const getPositionDiscount = (_strategyData: any): number => {
    // For now, we'll return 0 as position discount is not available in current API
    // In the future, this should be replaced with actual position_discount from strategy data
    return 0;
};
