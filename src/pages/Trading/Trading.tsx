import { FC, useState, useEffect, useMemo } from 'react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import {
    Box,
    ToggleButtonGroup,
    ToggleButton,
    TextField,
    Typography,
    Button,
    Menu,
    MenuItem
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useLocation, useNavigate } from 'react-router-dom';
import { IoIosArrowDown, WarningIcon, CheckMarkIcon, UsdtIcon } from '@/components/icons';
import tonIcon from '@/assets/images/ton.png';
import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import { useQuery, useMutation } from '@tanstack/react-query';
import { formatNumber, formatNumberWithoutCommas, formatPosition } from '@/utils';
import {  MarketType, AmmState, AmmSettings, bn, getLiquidationPrice, getFee, swapInput, getEntryPrice, getPriceImpact, getAdjustedAmmState, DECIMAL_UNIT, getPriceByProfitRate, getMaximumLeverage} from '@storm-trade/dex-math';
import { BigNumber } from 'bignumber.js';
import { Strategy, TRUST_API, OpenPositionPayload } from '@/api/trustApi';
import toast from 'react-hot-toast';
import { ORACLE_API } from '@/api/oracleApi';
import { Market } from '../TraderStrategy/TraderStrategy';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';

const TON_COMMISSION = 0.1;

const StyledToggleButtonGroup = styled(ToggleButtonGroup)(() => ({
    background: '#1A1A1A',
    borderRadius: '12px',
    width: '100%',
    height: '47px',
    border: '1px solid #30313D',
    '& .MuiToggleButtonGroup-grouped': {
        border: 'none',
        borderRadius: '12px !important',
        marginLeft: '0 !important',
        color: '#fff',
        padding: '8px 16px',
        '&.Mui-selected': {
            backgroundColor: '#454545 !important',
            color: '#fff',
        },
        '&:hover': {
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
        },
    },
}));

const StyledToggleButton = styled(ToggleButton)({
    textTransform: 'none',
});

const StyledTextField = styled(TextField)({
    '& .MuiInputBase-root': {
        background: '#222222',
        border: 'none',
        borderRadius: '12px',
        color: '#fff',
        height: '47px',
        display: 'flex',
        alignItems: 'center',
        '&.Mui-disabled': {
            background: '#222222',
            border: 'none',
            color: '#fff',
            '& .MuiInputBase-input': {
                color: '#fff',
                WebkitTextFillColor: '#fff'
            }
        },
        '&:before, &:after': {
            display: 'none'
        }
    },
    '& .MuiOutlinedInput-notchedOutline': {
        border: 'none'
    },
    '& .MuiInputBase-input': {
        padding: '10px 20px',
        textAlign: 'right',
        flex: 1
    }
});

const MaxButton = styled(Button)({
    color: '#fff',
    padding: '16px 20px',
    minWidth: 'unset',
    fontSize: '15px',
    borderRadius: 0,
    height: '100%',
    '&:hover': {
        background: 'transparent'
    }
});

interface TradingFormValues {
    amount: string;
    leverage: number;
    stopLoss: string;
    takeProfit: string;
    limitPrice: string | number;
    stopPrice: string;
    stopLimitPrice: string;
    orderType: 'market' | 'limit' | 'stop';
    selectedStopType: string | null;
    stopLossPercent: string | null;
    takeProfitPercent: string | null;
    positionSize: string;
    entryPrice: string;
    estLiqPrice: string;
    priceImpact: string;
    direction: 'long' | 'short';
    maxAmount: number;
}

const validationSchema = Yup.object({
    amount: Yup.string()
        .required('Amount is required')
        .test('valid-amount', 'Invalid amount', value => !isNaN(Number(value)))
        .test('max-amount', 'Exceeds balance', function(value) {
            const amount = Number(value);
            return amount <= this.parent.maxAmount;
        }),
    leverage: Yup.number()
        .required('Leverage is required')
        .min(1, 'Min leverage is 1')
        .max(75, 'Max leverage is 75'),
    stopLoss: Yup.string()
        .test('valid-stop-loss', 'Invalid stop loss', value => !value || !isNaN(Number(value))),
    takeProfit: Yup.string()
        .test('valid-take-profit', 'Invalid take profit', value => !value || !isNaN(Number(value))),
    limitPrice: Yup.string()
        .when(['orderType', 'selectedStopType'], {
            is: (orderType: string, selectedStopType: string | null) => 
                orderType === 'limit' || (orderType === 'stop' && selectedStopType === 'Stop Limit'),
            then: (schema) => schema.required('Limit price is required')
        }),
    stopPrice: Yup.string()
        .when(['orderType', 'selectedStopType'], {
            is: (orderType: string, selectedStopType: string | null) => 
                orderType === 'stop' && (selectedStopType === 'Stop Market' || selectedStopType === 'Stop Limit'),
            then: (schema) => schema.required('Stop price is required')
        }),
});

const initialValues: TradingFormValues = {
    amount: '1',
    leverage: 2,
    stopLoss: '',
    takeProfit: '',
    limitPrice: '',
    stopPrice: '',
    stopLimitPrice: '',
    orderType: 'market',
    selectedStopType: null,
    stopLossPercent: null,
    takeProfitPercent: null,
    positionSize: '2.00',
    entryPrice: '0',
    estLiqPrice: '0',
    priceImpact: '0.00%',
    direction: 'long',
    maxAmount: 1
};

export const TradingForm: FC = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const selectedMarket = state.market;
    const type = state.type;
    const strategy_id = state.id;
    const [stopAnchorEl, setStopAnchorEl] = useState<null | HTMLElement>(null);
    const [warningMessage, setWarningMessage] = useState<string | null>(null);
    const [isAnyInputFocused, setIsAnyInputFocused] = useState(false);
    const [feeInfo, setFeeInfo] = useState({ feeAmount: 0, feeDisplay: '0.00 TON' });


      // Запрос данных стратегии через react-query
    const { data: strategyData } = useQuery<Strategy>({
        queryKey: ['strategy', strategy_id],
        queryFn: () => TRUST_API.getStrategy(strategy_id as string),
        enabled: !!strategy_id,
        ...CACHE_OPTIONS_FAST,
    });

    // Fetch TON price from Oracle API
    const { data: tonPriceData, isLoading: isTonPriceLoading } = useQuery<number>({
        queryKey: ['oraclePrice', 'TON'],
        queryFn: () => ORACLE_API.getAssetPrice('TON'),
        staleTime: 5 * 60 * 1000, // Increased staleTime to 5 minutes
        refetchInterval: 5 * 60 * 1000, // Increased refetchInterval to 5 minutes
        refetchOnWindowFocus: false, // Disabled refetch on window focus to reduce resets
    });

    const { data: markets = [] } = useQuery<Market[]>({
        queryKey: ['markets'],
        queryFn: async () => {
          const response = await fetch('https://api5.storm.tg/api/markets');
          return response.json();
        },
        refetchInterval: 8000, // Обновление каждые 5 секунд
        refetchOnWindowFocus: true,
        ...CACHE_OPTIONS_FAST
      });

    const tonAmount = Number(strategyData?.available_to_trade) ?? 0;

    const openPositionMutation = useMutation({
        mutationFn: TRUST_API.openPosition,
        onSuccess: (data) => {
            console.log('Position opened successfully:', data);
            // Здесь можно добавить обработку успеха
            // Например, показать уведомление
        },
        onError: (error) => {
            console.error('Error opening position:', error);
            // Здесь можно добавить обработку ошибки
            // Например, показать уведомление об ошибке
        }
    });

    const handleSubmit = async (values: TradingFormValues) => {
        try {
            let deal_type: 'market' | 'stopLimit' = 'market';
            let limit_price = 0;
            let stop_trigger_price = 0;

            // Определяем параметры payload на основе типа ордера
            if (values.orderType === 'market') {
                deal_type = 'market';
                limit_price = 0;
                stop_trigger_price = 0;
            } else if (values.orderType === 'limit') {
                deal_type = 'stopLimit';
                limit_price = Number(values.limitPrice);
                stop_trigger_price = 0;
            } else if (values.orderType === 'stop') {
                if (values.selectedStopType === 'Stop Market') {
                    deal_type = 'stopLimit';
                    limit_price = 0;
                    stop_trigger_price = Number(values.stopPrice);
                } else if (values.selectedStopType === 'Stop Limit') {
                    deal_type = 'stopLimit';
                    limit_price = Number(values.limitPrice);
                    stop_trigger_price = Number(values.stopPrice);
                }
            }

            // Construct the base payload
            const payload: OpenPositionPayload = {
                amount: Number(values.amount),
                deal_type: deal_type,
                direction: type as 'long' | 'short' || 'long',
                leverage: Number(values.leverage),
                limit_price: limit_price ?? 0,
                pair: selectedMarket.config.name,
                stop_price: stop_trigger_price ?? 0,
                margin: Number(values.amount) * Number(values.leverage),
                entry_price: Number(values.entryPrice),
                el_price: Number(values.estLiqPrice),
                stop_trigger_price: Number(values.stopLoss) || 0,
                take_profit_price: Number(values.takeProfit) || 0,
                stop_loss_price: Number(values.stopLoss) || 0
            };
            
            toast.success(
                <ToastNotification title={`Order sent ${payload.direction} ${payload.leverage}x`} />,
                { style: getToastStyle(), duration: 3000, icon: <></> }
            );

            await openPositionMutation.mutateAsync({ strategy_id, payload });
            navigate(`/social-trade/strategy?id=${strategy_id}&tab=positions`);
            
        } catch (error) {
            toast.error(
                <ToastNotification title="Submit error" />,
                { style: getToastStyle(), icon: <></> }
            );
        }
    };

    const [ammState, setAmmState] = useState<AmmState | null>(null);
    const [ammSettings, setAmmSettings] = useState<AmmSettings | null>(null);
    const [marketPrice, setMarketPrice] = useState(0);

    const [maxLeverage, setMaxLeverage] = useState(75);

    useEffect(() => {
        if (ammSettings) {
            setMaxLeverage(getMaximumLeverage(ammSettings));
        }
    }, [ammSettings])

    // Calculate trading fee using getFee function
    const calculateFee = (amount: number, leverage: number) => {
        if (!ammSettings || amount <= 0 || leverage <= 0) {
            return { feeAmount: 0, feeDisplay: '0.00 TON' };
        }

        try {
            const fee = getFee({
                amount: bn(amount * 1e9), // Convert to wei
                leverage: bn(leverage),
                feeRate: bn(ammSettings.fee),
            });

            const feeInTon = fee.div(1e9).toNumber();
            
            return {
                feeAmount: feeInTon,
                feeDisplay: `${formatNumber(feeInTon, true, 3)} TON`
            };
        } catch (error) {
            console.error('Error calculating fee:', error);
            return { feeAmount: 0, feeDisplay: '0.00 TON' };
        }
    };

    // Function to update fee when form values change
    const updateFeeCalculation = (amount: number, leverage: number) => {
        if (ammSettings && amount > 0 && leverage > 0) {
            const fee = calculateFee(amount, leverage);
            setFeeInfo(fee);
        }
    };

    // Update fee calculation when form values change
    useEffect(() => {
        if (ammSettings) {
            const fee = calculateFee(0, 1); // Default values for initial calculation
            setFeeInfo(fee);
        }
    }, [ammSettings]);


    useEffect(() => {
        try {
            const market = state?.market;

            if (market) {
                setAmmState(market.amm);
                setAmmSettings(market.settings);
                setMarketPrice(Number(formatNumberWithoutCommas(Number(market.amm?.indexPrice ?? 1) / 1e9, true)));

            }
        } catch (error) {
            console.error('Ошибка при получении данных рынка:', error);
        }
    }, [state?.market]);

    // Update ammState and ammSettings from markets data
    useEffect(() => {
        try {
            if (markets.length && selectedMarket) {
                const selected = markets.find(market => market.config.settlementToken === selectedMarket.config.settlementToken && market.config.baseAsset === selectedMarket.config.baseAsset && market.config.quoteAsset === selectedMarket.config.quoteAsset );
                if (selected && selected.amm && selected.settings) {
                    setAmmState(selected.amm);
                    setAmmSettings(selected.settings);
                    setMarketPrice(Number(formatNumberWithoutCommas(Number(selected.amm?.indexPrice ?? 1) / 1e9, true)));
                }
            }
        } catch (error) {
            console.error('Ошибка при обновлении данных рынка:', error);
        }
    }, [markets, selectedMarket]);

    // Memoize initial values to prevent unnecessary Formik resets if possible
    const initialFormValues = useMemo(() => ({
        ...initialValues, // Base initial values
        direction: type as 'long' | 'short',
        // Set initial limit price only once based on the first fetched price or default
        limitPrice: marketPrice,
        maxAmount: tonAmount
    }), [type, tonAmount, isTonPriceLoading, marketPrice]); // Only depend on type, tonAmount, and initial loading state

     // Helper function to calculate potential loss with percentage
     const calculatePotentialLoss = (vals: TradingFormValues, currentTonPriceUSD: number | undefined): string => {
        const { amount, leverage, stopLoss, direction, orderType, selectedStopType, limitPrice, stopPrice } = vals;

        // Basic validation for input values
        if (!stopLoss || !amount || !leverage || !currentTonPriceUSD || currentTonPriceUSD <= 0) {
            return '-0.00 TON (-0.00$)';
        }

        // Determine correct entry price based on order type
        let entryPrice: number;
        if (orderType === 'market') {
            entryPrice = marketPrice;
        } else if (orderType === 'stop' && selectedStopType === 'Stop Market') {
            entryPrice = Number(stopPrice); // Для стоп-маркет используем стоп-цену
        } else if (orderType === 'limit' || (orderType === 'stop' && selectedStopType === 'Stop Limit')) {
            entryPrice = Number(limitPrice);
        } else {
            entryPrice = marketPrice;
        }

        if (!entryPrice || entryPrice <= 0) {
            return '-0.00 TON (-0.00$)';
        }

        try {
            const amountBN = bn(Number(amount));
            const leverageBN = bn(Number(leverage));
            const stopLossPriceBN = bn(Number(stopLoss));
            const entryPriceBN = bn(entryPrice); // Use calculated entry price

            // Further validation for numeric values
            if (amountBN.isNaN() || leverageBN.isNaN() || stopLossPriceBN.isNaN() || entryPriceBN.isNaN() ||
                amountBN.isLessThanOrEqualTo(0) || leverageBN.isLessThanOrEqualTo(0) ||
                stopLossPriceBN.isLessThanOrEqualTo(0) || entryPriceBN.isLessThanOrEqualTo(0)) {
                return '-.-- TON (-.--$)';
            }

            // Calculate initial margin and position size in USD
            const initialMarginTON = amountBN;
            const initialMarginUSD = initialMarginTON.times(currentTonPriceUSD);
            const positionNotionalUSD = initialMarginUSD.times(leverageBN);

            // Calculate position size in base asset (assuming entryPrice is USD/Base)
            const positionSizeBase = positionNotionalUSD.div(entryPriceBN);

            let pnlUSD: BigNumber;
            if (direction === 'long') {
                // PnL = Size * (Exit - Entry)
                pnlUSD = positionSizeBase.times(stopLossPriceBN.minus(entryPriceBN));
            } else { // Short
                // PnL = Size * (Entry - Exit)
                pnlUSD = positionSizeBase.times(entryPriceBN.minus(stopLossPriceBN));
            }

            // Stop Loss should result in negative PnL (or zero)
            if (pnlUSD.isGreaterThan(0)) {
                 // Set PnL to zero or handle as invalid input state if SL > entry (long) or SL < entry (short)
                 pnlUSD = bn(0);
            }

            // Convert PnL USD to PnL TON
            const pnlTON = pnlUSD.div(currentTonPriceUSD);

            // Format output: -Value TON (-Value$) (Percent%)
            const formattedPnlTON = formatNumber(pnlTON.abs().toNumber(), true, 2);
            const formattedPnlUSD = formatNumber(pnlUSD.abs().toNumber(), false, 2);

             // Ensure '-' sign is present only if loss is non-zero
            const sign = pnlTON.isLessThan(0) ? '-' : '';

            return `${sign}${formattedPnlTON} TON (${sign}${formattedPnlUSD}$)`;

        } catch (e) {
            return '-.-- TON (-.--$)'; // Error case
        }
    };


    // Helper function to calculate potential profit
    const calculatePotentialProfit = (vals: TradingFormValues, currentTonPriceUSD: number | undefined): string => {
        const { takeProfit, direction, amount, leverage, orderType, selectedStopType, limitPrice, stopPrice } = vals;

        // Basic validation
        if (!takeProfit || !amount || !leverage || !currentTonPriceUSD || currentTonPriceUSD <= 0) {
            return '+0.00 TON (+0.00$)';
        }

        // Determine correct entry price based on order type
        let entryPrice: number;
        if (orderType === 'market') {
            entryPrice = marketPrice;
        } else if (orderType === 'stop' && selectedStopType === 'Stop Market') {
            entryPrice = Number(stopPrice); // Для стоп-маркет используем стоп-цену
        } else if (orderType === 'limit' || (orderType === 'stop' && selectedStopType === 'Stop Limit')) {
            entryPrice = Number(limitPrice);
        } else {
            entryPrice = marketPrice;
        }

        if (!entryPrice || entryPrice <= 0) {
            return '+0.00 TON (+0.00$)';
        }

         try {
            const amountBN = bn(Number(amount));
            const leverageBN = bn(Number(leverage));
            const takeProfitPriceBN = bn(Number(takeProfit));
            const entryPriceBN = bn(entryPrice); // Use calculated entry price

            // Further validation
            if (amountBN.isNaN() || leverageBN.isNaN() || takeProfitPriceBN.isNaN() || entryPriceBN.isNaN() ||
                amountBN.isLessThanOrEqualTo(0) || leverageBN.isLessThanOrEqualTo(0) ||
                takeProfitPriceBN.isLessThanOrEqualTo(0) || entryPriceBN.isLessThanOrEqualTo(0)) {
                return '+.-- TON (+.--$)';
            }

             // Calculate initial margin and position size in USD
            const initialMarginTON = amountBN;
            const initialMarginUSD = initialMarginTON.times(currentTonPriceUSD);
            const positionNotionalUSD = initialMarginUSD.times(leverageBN);

            // Calculate position size in base asset
            const positionSizeBase = positionNotionalUSD.div(entryPriceBN);

            let pnlUSD: BigNumber;
            if (direction === 'long') {
                // PnL = Size * (Exit - Entry)
                pnlUSD = positionSizeBase.times(takeProfitPriceBN.minus(entryPriceBN));
            } else { // Short
                // PnL = Size * (Entry - Exit)
                pnlUSD = positionSizeBase.times(entryPriceBN.minus(takeProfitPriceBN));
            }

             // Take Profit should result in positive PnL (or zero)
            if (pnlUSD.isLessThan(0)) {
                 // Set PnL to zero or handle as invalid input state if TP < entry (long) or TP > entry (short)
                 pnlUSD = bn(0);
            }


            // Convert PnL USD to PnL TON
            const pnlTON = pnlUSD.div(currentTonPriceUSD);


            // Format output: +Value TON (+Value$)
            const formattedPnlTON = formatNumber(pnlTON.abs().toNumber(), true, 2);
            const formattedPnlUSD = formatNumber(pnlUSD.abs().toNumber(), false, 2);
            const sign = pnlTON.isGreaterThan(0) ? '+' : '';


            return `${sign}${formattedPnlTON} TON (${sign}${formattedPnlUSD}$)`;

        } catch (e) {
            return '+.-- TON (+.--$)'; // Error case
        }
    };

    return (
        <div 
            className="h-full overflow-y-auto"
            style={{ 
                touchAction: 'pan-y pinch-zoom',
                height: '100dvh',
                padding: 0,
                margin: 0,
                backgroundColor: '#1E1E1E',
            }}
        >
            <Formik
                initialValues={initialFormValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
            >
                {({ values, errors, touched, handleBlur, setFieldValue }) => {
                    const handleInputFocus = () => setIsAnyInputFocused(true);
                    const handleInputBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                        handleBlur(e); // Call original Formik blur handler
                        setIsAnyInputFocused(false);
                    };

                    const handleProfitRateButtonClick = (percentInput: string | number, isStopLoss?: boolean) => {
                        // Handle "None" case - clear both stop loss and take profit
                        if (percentInput === 'None') {
                            if (isStopLoss) {
                                setFieldValue('stopLoss', '');
                                setFieldValue('stopLossPercent', 'None');
                            } else {
                                setFieldValue('takeProfit', '');
                                setFieldValue('takeProfitPercent', 'None');
                            }
                            return;
                        }

                        // Extract numeric value from string (e.g., "25%" -> 25)
                        let percent: number;
                        if (typeof percentInput === 'string') {
                            // Remove % sign and convert to number
                            const numericValue = percentInput.replace('%', '');
                            percent = Number(numericValue);

                            // Validate that it's a valid number
                            if (isNaN(percent)) {
                                toast.error(
                                    <ToastNotification title="Invalid percentage value." />,
                                    { style: getToastStyle(), icon: <></> }
                                );
                                return;
                            }
                        } else {
                            percent = percentInput;
                        }

                        const { amount } = values;
                        const profitRate = bn(1 + percent / 100); // e.g., -0.15, 0.25

                        if (
                            amount && ammState && ammSettings
                        ) {
                            try {
                                const indexPrice = Number(ammState.indexPrice) / 1e9;

                                // Determine correct price based on order type
                                let price: number;
                                if (values.orderType === 'market') {
                                    price = indexPrice;
                                } else if (values.orderType === 'stop' && values.selectedStopType === 'Stop Market') {
                                    price = Number(values.stopPrice); // Для стоп-маркет используем стоп-цену
                                } else if (values.orderType === 'limit' || (values.orderType === 'stop' && values.selectedStopType === 'Stop Limit')) {
                                    price = Number(values.limitPrice);
                                } else {
                                    price = indexPrice;
                                }

                                const order = {
                                    leverage: bn(values.leverage).times(1e9),
                                    settlementOraclePrice: bn(price / indexPrice * 1e9),
                                    amount: bn(Number(values.amount)).times(1e9),
                                    direction: values.direction,
                                };

                                const adjAmmState = getAdjustedAmmState(ammState, bn(price * 1e9));

                                const leverage = order.leverage ? order.leverage.div(1e9) : bn(0);
                                const settlementOraclePrice = (order.settlementOraclePrice ?? bn(0)).div(1e9);
                                const feeRate = bn(ammSettings.fee);

                                const fee = getFee({
                                    amount: order.amount,
                                    leverage,
                                    feeRate: feeRate || 0,
                                });

                                const amountWithFee = order.amount.abs().minus(fee);
                                let amountIn = amountWithFee.times(leverage);
                                const isShort = order.direction === 'short';

                                if (isShort) {
                                    amountIn = amountIn.negated();
                                }

                                let { baseAssetOutput } = swapInput(adjAmmState, amountIn.multipliedBy(settlementOraclePrice), isShort);
                                baseAssetOutput = baseAssetOutput.decimalPlaces(0, BigNumber.ROUND_DOWN);

                                const fraction = order.direction === 'long' ?
                                    adjAmmState.latestLongPremiumFraction :
                                    adjAmmState.latestShortPremiumFraction;

                                const openNotional = amountIn.multipliedBy(settlementOraclePrice).abs();

                                const position = {
                                    size: baseAssetOutput.negated().decimalPlaces(0, BigNumber.ROUND_DOWN),
                                    notional: openNotional.decimalPlaces(0, BigNumber.ROUND_DOWN),
                                    fraction: bn(fraction),
                                    margin: amountWithFee.decimalPlaces(0, BigNumber.ROUND_DOWN),
                                    feeRate: feeRate,
                                    timestamp: Date.now(),
                                };

                                const exitPriceString = getPriceByProfitRate(profitRate, position, ammState, ammSettings, settlementOraclePrice).div(DECIMAL_UNIT).toFixed(6);

                                if (percent < 0) {
                                    setFieldValue('stopLoss', exitPriceString);
                                    setFieldValue('stopLossPercent', `${percent}%`); // Update percentage state
                                     // Clear Take Profit percentage if Stop Loss is set this way
                                    setFieldValue('takeProfitPercent', null);
                                } else {
                                    setFieldValue('takeProfit', exitPriceString);
                                    setFieldValue('takeProfitPercent', `${percent}%`); // Update percentage state
                                     // Clear Stop Loss percentage if Take Profit is set this way
                                    setFieldValue('stopLossPercent', null);
                                }
                            } catch (error) {
                                 toast.error(
                                     <ToastNotification title="Could not calculate price for selected percentage." />,
                                     { style: getToastStyle(), icon: <></> }
                                 );
                            }
                        } else {
                             toast.error(
                                 <ToastNotification title="Calculation error: Missing required data." />,
                                 { style: getToastStyle(), icon: <></> }
                             );
                        }
                    };
                

                    // Effect to update limitPrice when tonPriceData changes,
                    // UNLESS the order type is 'limit' or 'Stop Limit'.
                    useEffect(() => {
                        // Determine if limit price should be preserved based on order type
                        const shouldPreserveLimitPrice = 
                            values.orderType === 'limit' || 
                            (values.orderType === 'stop' && values.selectedStopType === 'Stop Limit');

                        if (marketPrice !== undefined && !shouldPreserveLimitPrice) {
                            // Only update if the price should NOT be preserved
                            const currentLimitPrice = values.limitPrice;
                            const newPriceString = formatNumberWithoutCommas(marketPrice);
                            
                            // Update only if the value actually changed and the field wasn't touched
                            // (We might still want to update if it wasn't touched, e.g., for Market/Stop Market)
                            if (currentLimitPrice !== newPriceString && !touched.limitPrice) {
                                setFieldValue('limitPrice', newPriceString, false); 
                            }
                        }
                    // Dependencies: run when price, order type, or selected stop type changes
                    }, [marketPrice, values.orderType, values.selectedStopType, touched.limitPrice, setFieldValue, values.limitPrice]);
                    
                    // Effect to update maxAmount for validation purposes
                    useEffect(() => {
                         // Check if maxAmount is different before setting to avoid unnecessary renders
                         if (values.maxAmount !== tonAmount) {
                            setFieldValue('maxAmount', tonAmount, false); // Update maxAmount silently
                         }
                    }, [tonAmount, setFieldValue, values]);

                    useEffect(() => {
                        if (ammState && ammSettings) {
                            const indexPrice = Number(ammState.indexPrice) / 1e9;
                            const price = values.orderType === 'market' ? 
                                indexPrice : 
                                Number(values.limitPrice);

                            const order = {
                                leverage: bn(values.leverage).times(1e9),
                                settlementOraclePrice: bn(price / indexPrice * 1e9),
                                amount: bn(Number(values.amount)).times(1e9),
                                direction: values.direction,
                            };

                            
                            const adjAmmState = getAdjustedAmmState(ammState, bn(price * 1e9));
                           

                            const leverage = order.leverage ? order.leverage.div(1e9) : bn(0);
                            const settlementOraclePrice = (order.settlementOraclePrice ?? bn(0)).div(1e9);
                            const feeRate = bn(ammSettings.fee);

                            const fee = getFee({ 
                                amount: order.amount, 
                                leverage, 
                                feeRate: feeRate || 0,
                            });

                            const amountWithFee = order.amount.abs().minus(fee);
                            let amountIn = amountWithFee.times(leverage);
                            const isShort = order.direction === 'short';
                            
                            if (isShort) {
                                amountIn = amountIn.negated();
                            }

                            let { baseAssetOutput } = swapInput(adjAmmState, amountIn.multipliedBy(settlementOraclePrice), isShort);
                            baseAssetOutput = baseAssetOutput.decimalPlaces(0, BigNumber.ROUND_DOWN);
                            
                            const fraction = order.direction === 'long' ? 
                                adjAmmState.latestLongPremiumFraction : 
                                adjAmmState.latestShortPremiumFraction;
                                
                            const openNotional = amountIn.multipliedBy(settlementOraclePrice).abs();

                            const position = {
                                size: baseAssetOutput.negated().decimalPlaces(0, BigNumber.ROUND_DOWN),
                                notional: openNotional.decimalPlaces(0, BigNumber.ROUND_DOWN),
                                fraction: bn(fraction),
                                margin: amountWithFee.decimalPlaces(0, BigNumber.ROUND_DOWN),
                                feeRate: feeRate,
                                timestamp: Date.now(),
                            };
                            const entryPrice = getEntryPrice(position);

                            const priceImpact = getPriceImpact(
                                entryPrice, 
                                marketPrice
                            );

                            const liqPrice = getLiquidationPrice(
                                position, 
                                ammState, 
                                ammSettings,
                                1, 
                                { type: MarketType.base, isSettleBySpotPrice: false }
                            );


                            setFieldValue('estLiqPrice', liqPrice.div(bn(1e9)).toString());
                            setFieldValue('entryPrice', entryPrice.toString());
                            setFieldValue('priceImpact', priceImpact.div(1e9).toString());
                        }
                    }, [values.amount, values.leverage, values.direction, values.limitPrice, ammState, ammSettings, marketPrice, setFieldValue]);

                    // Warning Logic
                    useEffect(() => {
                        setWarningMessage(null); // Reset warning on each change
                        const limitPriceNum = Number(values.limitPrice);
                        const stopPriceNum = Number(values.stopPrice);
                        const isLong = values.direction === 'long';
                        const marketPriceNum = Number(marketPrice); // Убедимся, что marketPrice - число
                        const stopLossNum = Number(values.stopLoss);
                        const takeProfitNum = Number(values.takeProfit);

                        // Determine entry price based on order type
                        let entryPrice: number;
                        if (values.orderType === 'market') {
                            entryPrice = marketPriceNum;
                        } else if (values.orderType === 'stop' && values.selectedStopType === 'Stop Market') {
                            entryPrice = stopPriceNum; // Для стоп-маркет используем стоп-цену
                        } else if (values.orderType === 'limit' || 
                                  (values.orderType === 'stop' && values.selectedStopType === 'Stop Limit')) {
                            entryPrice = limitPriceNum;
                        } else {
                            entryPrice = marketPriceNum;
                        }

                        // Stop Loss and Take Profit validation
                        if (values.stopLoss && stopLossNum > 0) {
                            if (isLong) {
                                // For long positions, Stop Loss must be below entry price
                                if (stopLossNum >= entryPrice) {
                                    setWarningMessage(`Stop Loss must be below entry price (${formatNumber(entryPrice, true)} USD).`);
                                    return;
                                }
                            } else {
                                // For short positions, Stop Loss must be above entry price
                                if (stopLossNum <= entryPrice) {
                                    setWarningMessage(`Stop Loss must be above entry price (${formatNumber(entryPrice, true)} USD).`);
                                    return;
                                }
                            }
                        }

                        if (values.takeProfit && takeProfitNum > 0) {
                            if (isLong) {
                                // For long positions, Take Profit must be above entry price
                                if (takeProfitNum <= entryPrice) {
                                    setWarningMessage(`Take Profit must be above entry price (${formatNumber(entryPrice, true)} USD).`);
                                    return;
                                }
                            } else {
                                // For short positions, Take Profit must be below entry price
                                if (takeProfitNum >= entryPrice) {
                                    setWarningMessage(`Take Profit must be below entry price (${formatNumber(entryPrice, true)} USD).`);
                                    return;
                                }
                            }
                        }

                        // Scenario 1: Limit Orders
                        if (values.orderType === 'limit') {
                            const minLimitLong = marketPriceNum / 2;
                            const maxLimitLong = marketPriceNum;
                            const maxLimitShort = marketPriceNum * 2;
                            const minLimitShort = marketPriceNum;

                            if (isLong) {
                                if (limitPriceNum < minLimitLong) {
                                    setWarningMessage(`The Limit price is too low. Min price ${formatNumber(minLimitLong, true)} USD.`);
                                } else if (limitPriceNum > maxLimitLong) {
                                    setWarningMessage(`The Limit price is too high. Max price ${formatNumber(maxLimitLong, true)} USD (order might execute immediately).`);
                                }
                            } else { // Short
                                if (limitPriceNum > maxLimitShort) {
                                    setWarningMessage(`The Limit price is too high. Max price ${formatNumber(maxLimitShort, true)} USD.`);
                                } else if (limitPriceNum < minLimitShort) {
                                    setWarningMessage(`The Limit price is too low. Min price ${formatNumber(minLimitShort, true)} USD (order might execute immediately).`);
                                }
                            }
                        }
                        // Scenario 2: Stop Market Orders
                        else if (values.orderType === 'stop' && values.selectedStopType === 'Stop Market') {
                            if (isLong && stopPriceNum <= marketPriceNum) {
                                setWarningMessage(`The Stop price is too low. Min price should be above ${formatNumber(marketPriceNum, true)} USD.`);
                            } else if (!isLong && stopPriceNum >= marketPriceNum) {
                                setWarningMessage(`The Stop price is too high. Max price should be below ${formatNumber(marketPriceNum, true)} USD.`);
                            }
                        }
                        // Scenario 3: Stop Limit Orders
                        else if (values.orderType === 'stop' && values.selectedStopType === 'Stop Limit') {
                            const maxStop = marketPriceNum * 2;
                            const minStop = marketPriceNum / 2;
                            if (isLong) {
                                if (limitPriceNum < stopPriceNum) {
                                    setWarningMessage('Limit price must be above Stop price.');
                                } else if (stopPriceNum > maxStop) {
                                    setWarningMessage(`The Stop price is too high. Max Stop price is ${formatNumber(maxStop, true)} USD.`);
                                } else if (stopPriceNum < minStop) {
                                    setWarningMessage(`The Stop price is too low. Min Stop price is ${formatNumber(minStop, true)} USD.`);
                                }
                            } else { // Short
                                if (limitPriceNum > stopPriceNum) {
                                    setWarningMessage('Limit price must be below Stop price.');
                                } else if (stopPriceNum > maxStop) {
                                    setWarningMessage(`The Stop price is too high. Max Stop price is ${formatNumber(maxStop, true)} USD.`);
                                } else if (stopPriceNum < minStop) {
                                    setWarningMessage(`The Stop price is too low. Min Stop price is ${formatNumber(minStop, true)} USD.`);
                                }
                            }
                        }
                    }, [
                        values.orderType,
                        values.limitPrice,
                        values.stopPrice,
                        values.direction,
                        values.selectedStopType,
                        values.stopLoss,
                        values.takeProfit,
                        marketPrice,
                        setWarningMessage // Include setter in dependency array
                    ]);

                    return (
                        <Form>
                            <Box 
                                sx={{
                                    bgcolor: '#1E1E1E', 
                                    p: 2, 
                                    color: '#fff',
                                    paddingBottom: isAnyInputFocused ? '200px' : '30px',
                                    transition: 'padding-bottom 0.3s ease'
                                }}
                            >
                                {/* Order Type Toggle */}
                                <StyledToggleButtonGroup
                                    value={values.orderType}
                                    exclusive
                                    onChange={(_, newValue) => {
                                        if (newValue !== null) {
                                            setFieldValue('orderType', newValue);
                                            if (newValue !== 'stop') {
                                                setFieldValue('selectedStopType', null);
                                            }
                                        }
                                        if(newValue === 'limit') {
                                            const defaultLimitPrice = marketPrice ? marketPrice.toString() : '0';
                                            setFieldValue('limitPrice', defaultLimitPrice);
                                        } else if(newValue === 'market') {
                                            // Clear stop/limit prices when switching to market
                                            setFieldValue('stopPrice', '');
                                            setFieldValue('limitPrice', '');
                                        }
                                    }}
                                    sx={{ mb: 2 }}
                                >
                                    <StyledToggleButton value="market" sx={{ flex: 1, fontSize: '15px' }}>
                                        Market
                                    </StyledToggleButton>
                                    <StyledToggleButton value="limit" sx={{ flex: 1, fontSize: '15px' }}>
                                        Limit
                                    </StyledToggleButton>
                                    <StyledToggleButton 
                                        value="stop" 
                                        onClick={(event: React.MouseEvent<HTMLElement>) => {
                                            setStopAnchorEl(event.currentTarget);
                                            // Only set selectedStopType if not already set, to avoid conflicts
                                            if (!values.selectedStopType) {
                                                setFieldValue('selectedStopType', 'Stop Market');
                                            }
                                        }}
                                        sx={{ 
                                            flex: 1, 
                                            fontSize: '15px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1
                                        }}
                                    >
                                        Stop
                                        <IoIosArrowDown 
                                            style={{
                                                transform: values.orderType === 'stop' ? 'rotate(180deg)' : 'none',
                                                padding: '4px',
                                                borderRadius: '50%',
                                                marginLeft: '20px',
                                                width: '24px',
                                                height: '24px',
                                                color: '#fff',
                                            }}
                                        />
                                    </StyledToggleButton>
                                </StyledToggleButtonGroup>

                                <Menu
                                    anchorEl={stopAnchorEl}
                                    open={Boolean(stopAnchorEl)}
                                    onClose={() => setStopAnchorEl(null)}
                                    PaperProps={{
                                        sx: {
                                            backgroundColor: '#454545',
                                            color: '#fff',
                                            mt: 1,
                                            width: '183px',
                                            height: '90px',
                                            borderRadius: '15px',
                                            marginTop: '6px',
                                            '& .MuiList-root': {
                                                padding: 0,
                                                height: '76px',
                                            },
                                            '& .MuiMenuItem-root': {
                                                fontSize: '15px',
                                                minHeight: '18px',
                                                color: '#fff',
                                                padding: '8px 16px'
                                            }
                                        }
                                    }}
                                >
                                    <MenuItem 
                                        onClick={() => {
                                            setFieldValue('selectedStopType', 'Stop Market');
                                            setFieldValue('orderType', 'stop');
                                            // Set default stopPrice based on marketPrice
                                            const defaultStopPrice = marketPrice ? marketPrice.toString() : ''; 
                                            setFieldValue('stopPrice', defaultStopPrice, false); // Set default, don't mark touched
                                            setStopAnchorEl(null);
                                        }}
                                        sx={{ 
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            marginTop: '8px',
                                        }}
                                    >
                                        Stop Market
                                        {values.selectedStopType === 'Stop Market' && <CheckMarkIcon />}
                                    </MenuItem>
                                    <MenuItem 
                                        onClick={() => {
                                            setFieldValue('selectedStopType', 'Stop Limit');
                                            setFieldValue('orderType', 'stop');
                                            // Set default stopPrice based on marketPrice
                                            const defaultStopPrice = marketPrice ? marketPrice.toString() : ''; 
                                            setFieldValue('stopPrice', defaultStopPrice, false); // Set default, don't mark touched
                                            // Set default limit price as well, based on market price
                                            const defaultLimitPrice = marketPrice ? marketPrice.toString() : '';
                                            setFieldValue('limitPrice', defaultLimitPrice, false); 
                                            setStopAnchorEl(null);
                                        }}
                                        sx={{ 
                                            display: 'flex',
                                            justifyContent: 'space-between'
                                        }}
                                    >
                                        Stop Limit
                                        {values.selectedStopType === 'Stop Limit' && <CheckMarkIcon />}
                                    </MenuItem>
                                </Menu>

                                {/* Price Input Section */}
                                {values.orderType === 'stop' && values.selectedStopType === 'Stop Limit' ? (
                                    <>
                                        <Box sx={{ mb: 2 }}>
                                            <StyledTextField
                                                fullWidth
                                                name="stopPrice"
                                                value={values.stopPrice}
                                                onChange={(e) => {
                                                    const value = e.target.value.replace(/,/g, '.');
                                                    if (/^[0-9]*[.]?[0-9]*$/.test(value)) {
                                                        setFieldValue('stopPrice', value);
                                                    }
                                                }}
                                                onBlur={handleInputBlur}
                                                onFocus={handleInputFocus}
                                                error={touched.stopPrice && Boolean(errors.stopPrice)}
                                                helperText={touched.stopPrice && errors.stopPrice}
                                                variant="standard"
                                                inputProps={{ 
                                                    inputMode: 'decimal', 
                                                    pattern: '[0-9]*[.,]?[0-9]*'
                                                }}
                                                InputProps={{
                                                    startAdornment: (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                            <Box sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}>
                                                                <UsdtIcon />
                                                            </Box>
                                                            <Typography sx={{ fontSize: '15px' }}>Stop</Typography>
                                                        </Box>
                                                    ),
                                                }}
                                            />
                                        </Box>
                                        <Box sx={{ mb: 2 }}>
                                            <StyledTextField
                                                fullWidth
                                                name="limitPrice"
                                                value={values.limitPrice}
                                                onChange={(e) => {
                                                    const value = e.target.value.replace(/,/g, '.');
                                                    if (/^[0-9]*[.]?[0-9]*$/.test(value)) {
                                                        setFieldValue('limitPrice', value);
                                                    }
                                                }}
                                                onBlur={handleInputBlur}
                                                onFocus={handleInputFocus}
                                                error={touched.limitPrice && Boolean(errors.limitPrice)}
                                                helperText={touched.limitPrice && errors.limitPrice}
                                                variant="standard"
                                                inputProps={{ 
                                                    inputMode: 'decimal', 
                                                    pattern: '[0-9]*[.,]?[0-9]*'
                                                }}
                                                InputProps={{
                                                    startAdornment: (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                            <Box sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}>
                                                                <UsdtIcon />
                                                            </Box>
                                                            <Typography sx={{ fontSize: '15px' }}>Limit</Typography>
                                                        </Box>
                                                    ),
                                                }}
                                            />
                                        </Box>
                                    </>
                                ) : (
                                    <Box sx={{ mb: 2 }}>
                                        <StyledTextField
                                            fullWidth
                                            name={values.orderType === 'limit' ? 'limitPrice' : 'stopPrice'}
                                            value={values.orderType === 'market' ? marketPrice : 
                                                   values.orderType === 'limit' ? values.limitPrice : values.stopPrice}
                                            onChange={(e) => {
                                                if (values.orderType !== 'market') {
                                                    const fieldName = values.orderType === 'limit' ? 'limitPrice' : 'stopPrice';
                                                    const value = e.target.value.replace(/,/g, '.');
                                                    if (/^[0-9]*[.]?[0-9]*$/.test(value)) {
                                                        setFieldValue(fieldName, value);
                                                    }
                                                }
                                            }}
                                            onBlur={handleInputBlur}
                                            onFocus={handleInputFocus}
                                            disabled={values.orderType === 'market'}
                                            error={touched[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice'] && 
                                                   Boolean(errors[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice'])}
                                            helperText={touched[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice'] && 
                                                      errors[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice']}
                                            variant="standard"
                                            inputProps={{ 
                                                inputMode: 'decimal', 
                                                pattern: '[0-9]*[.,]?[0-9]*'
                                            }}
                                            InputProps={{
                                                startAdornment: (
                                                    <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                        <Box sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}>
                                                            <UsdtIcon />
                                                        </Box>
                                                        <Typography sx={{ fontSize: '15px' }}>
                                                            {values.orderType === 'market' ? 'Market Price' : 
                                                             values.orderType === 'limit' ? 'Limit' : 'Stop'}
                                                        </Typography>
                                                    </Box>
                                                ),
                                            }}
                                        />
                                    </Box>
                                )}

                                {/* Warning - Render only if warningMessage exists */}
                                {warningMessage && (
                                    <Box sx={{ 
                                        display: 'flex', 
                                        flexDirection: 'row', 
                                        alignItems: 'center', 
                                        mb: 2, 
                                        minHeight: '35px', 
                                        padding: '9px 16px', 
                                        fontSize: '14px', 
                                        border: "1px solid #FFD235", 
                                        borderRadius: "4px", 
                                        color: "#FFD235" 
                                    }}>
                                        <WarningIcon size={18} className="mr-[10px]" />
                                        {warningMessage}
                                    </Box>
                                )}

                                {/* Amount Input */}
                                <Box sx={{ mb: "10px" }}>
                                    <StyledTextField
                                        fullWidth
                                        name="amount"
                                        value={values.amount}
                                        onChange={async (e) => {
                                            const value = e.target.value.replace(/,/g, '.');
                                            if (/^[0-9]*[.]?[0-9]*$/.test(value) || value === '') {
                                                setFieldValue('amount', value);
                                                // Update fee calculation when amount changes
                                                updateFeeCalculation(Number(value) || 0, Number(values.leverage) || 1);
                                            }
                                        }}
                                        onBlur={handleInputBlur}
                                        onFocus={handleInputFocus}
                                        error={touched.amount && Boolean(errors.amount)}
                                        helperText={touched.amount && errors.amount}
                                        variant="standard"
                                        inputProps={{ 
                                            inputMode: 'decimal', 
                                            pattern: '[0-9]*[.,]?[0-9]*'
                                        }}
                                        InputProps={{
                                            startAdornment: (
                                                <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                    <Box 
                                                        component="img" 
                                                        src={tonIcon} 
                                                        sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}
                                                    />
                                                    <Typography sx={{ fontSize: '15px' }}>TON</Typography>
                                                </Box>
                                            ),
                                            endAdornment: (
                                                <MaxButton 
                                                    onClick={() => setFieldValue('amount', ((tonAmount - TON_COMMISSION).toFixed(2)).toString())}
                                                    disableRipple
                                                >
                                                    MAX
                                                </MaxButton>
                                            )
                                        }}
                                    />
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', mt: '8px', textAlign: 'right' }}>
                                            On balance {tonAmount.toFixed(6)} TON
                                        </Typography>
                                    </Box>
                                </Box>

                                {/* Leverage Input */}
                                <Box sx={{ position: 'relative' }}>
                                    <StyledTextField
                                        fullWidth
                                        name="leverage"
                                        value={`x${values.leverage}`}
                                        onChange={async (e) => {
                                            const rawValue = e.target.value;
                                            if (rawValue.startsWith('x')) {
                                                const numericPart = rawValue.substring(1);
                                                if (/^[0-9]*$/.test(numericPart)) {
                                                    const numValue = numericPart === '' ? 0 : Number(numericPart);
                                                    if (numValue <= maxLeverage) {
                                                        setFieldValue('leverage', numValue);
                                                        // Update fee calculation when leverage changes
                                                        updateFeeCalculation(Number(values.amount) || 0, numValue);
                                                    }
                                                }
                                            } else if (rawValue === '') {
                                                setFieldValue('leverage', 0);
                                                // Update fee calculation when leverage changes
                                                updateFeeCalculation(Number(values.amount) || 0, 0);
                                            }
                                        }}
                                        onBlur={(e) => {
                                            handleInputBlur(e);
                                            if (values.leverage < 1) {
                                                setFieldValue('leverage', 1);
                                            }
                                        }}
                                        onFocus={handleInputFocus}
                                        variant="standard"
                                        error={touched.leverage && Boolean(errors.leverage)}
                                        helperText={touched.leverage && errors.leverage}
                                        inputProps={{
                                            inputMode: 'numeric', 
                                            pattern: '^x[0-9]*$'
                                        }}
                                        InputProps={{
                                            startAdornment: (
                                                <Typography sx={{ ml: '20px' }}>Leverage</Typography>
                                            ),
                                            endAdornment: (
                                                <Typography sx={{ 
                                                    position: 'absolute', 
                                                    left: '50%', 
                                                    transform: 'translateX(-50%)',
                                                    color: 'rgba(255, 255, 255, 0.5)'
                                                }}>
                                                    max x{maxLeverage}
                                                </Typography>
                                            )
                                        }}
                                        sx={{
                                            '& .MuiInputBase-root': {
                                                borderBottom: 'none',
                                                borderBottomLeftRadius: '0',
                                                borderBottomRightRadius: '0',
                                            }
                                        }}
                                    />
                                </Box>

                                {/* Stop Loss Section */}
                                <Box sx={{ mb: 3, mt: "24px" }}>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        mb: 2 
                                    }}>
                                        <Typography sx={{ fontSize: '15px', fontWeight: 600 }}>
                                            Stop loss<span style={{ color: '#FF3333', marginLeft: '5px' }}>{values.stopLoss}</span>
                                        </Typography>
                                        <Typography sx={{ fontSize: '15px', color: '#FF3333' }}>
                                            {calculatePotentialLoss(values, tonPriceData)}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center' 
                                    }}>
                                        <ToggleButtonGroup 
                                            value={values.stopLossPercent}
                                            sx={{
                                                gap: '15px',
                                                '& .MuiToggleButtonGroup-grouped': {
                                                    borderRadius: '5px !important',
                                                    marginLeft: '0 !important',
                                                    border: '1px solid #686867 !important'
                                                }
                                            }}
                                        >
                                            {['None', '-15%', '-25%', '-50%'].map((value) => (
                                                <ToggleButton 
                                                    key={value}
                                                    value={value}
                                                    onClick={() => {
                                                        if (value === 'None') {
                                                            setFieldValue('stopLoss', '');
                                                            setFieldValue('stopLossPercent', value);
                                                        } else {
                                                            const percentValue = Number(value.replace('%', ''));
                                                            handleProfitRateButtonClick(percentValue, true);
                                                        }
                                                    }}
                                                    sx={{ 
                                                        width: value === 'None' ? '52px' : '49px',
                                                        minWidth: '49px',
                                                        height: '26px', 
                                                        fontSize: '15px',
                                                        padding: 0,
                                                        color: "#686867",
                                                        textTransform: 'none',
                                                        '&.Mui-selected': {
                                                            backgroundColor: '#4B5563 !important',
                                                            color: '#fff',
                                                        }
                                                    }}
                                                >
                                                    {value}
                                                </ToggleButton>
                                            ))}
                                        </ToggleButtonGroup>
                                        <TextField
                                            variant="standard"
                                            name="stopLoss"
                                            placeholder="Custom price"
                                            value={values.stopLoss}
                                            onChange={(e) => {
                                                const value = e.target.value.replace(/,/g, '.');
                                                if (value === '' || /^[0-9]*[.]?[0-9]*$/.test(value)) {
                                                    setFieldValue('stopLoss', value); 
                                                    setFieldValue('stopLossPercent', null);
                                                }
                                            }}
                                            onBlur={handleInputBlur}
                                            onFocus={handleInputFocus}
                                            inputProps={{ 
                                                inputMode: 'decimal', 
                                                pattern: '[0-9]*[.,]?[0-9]*'
                                            }}
                                            sx={{
                                                width: '95px',
                                                '& .MuiInputBase-input': {
                                                    fontSize: '15px',
                                                    textAlign: 'right',
                                                    color: '#fff'
                                                },
                                                '& .MuiInput-underline:before': {
                                                    borderBottomColor: '#707579'
                                                },
                                                '& .MuiInput-underline:hover:before': {
                                                    borderBottomColor: '#707579'
                                                },
                                                '& .MuiInput-underline:after': {
                                                    borderBottomColor: '#707579'
                                                }
                                            }}
                                        />
                                    </Box>
                                </Box>

                                {/* Take Profit Section */}
                                <Box sx={{ mb: '24px' }}>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        mb: 2
                                    }}>
                                        <Typography sx={{ fontSize: '15px', fontWeight: 600 }}>
                                            Take profit<span style={{ color: '#00B92D', marginLeft: '5px' }}>{values.takeProfit}</span>
                                        </Typography>
                                        <Typography sx={{ fontSize: '15px', color: '#00B92D' }}>
                                            {calculatePotentialProfit(values, tonPriceData)}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center' 
                                    }}>
                                        <ToggleButtonGroup 
                                            value={values.takeProfitPercent}
                                            sx={{
                                                gap: '15px',
                                                '& .MuiToggleButtonGroup-grouped': {
                                                    borderRadius: '5px !important',
                                                    marginLeft: '0 !important',
                                                    border: '1px solid #686867 !important'
                                                }
                                            }}
                                        >
                                            {['None', '25%', '50%', '100%'].map((percent) => (
                                                <ToggleButton 
                                                    key={percent}
                                                    value={percent}
                                                    onClick={() => handleProfitRateButtonClick(percent, false)}
                                                    sx={{ 
                                                        width: '52px',
                                                        minWidth: '47px',
                                                        height: '26px', 
                                                        fontSize: '15px',
                                                        padding: 0,
                                                        color: "#686867",
                                                        textTransform: 'none',
                                                        '&.Mui-selected': {
                                                            backgroundColor: '#4B5563 !important',
                                                            color: '#fff',
                                                        }
                                                    }}
                                                >
                                                    {percent}
                                                </ToggleButton>
                                            ))}
                                        </ToggleButtonGroup>
                                        <TextField
                                            variant="standard"
                                            name="takeProfit"
                                            placeholder="Custom price"
                                            value={values.takeProfit}
                                            onChange={(e) => {
                                                const value = e.target.value.replace(/,/g, '.');
                                                if (value === '' || /^[0-9]*[.]?[0-9]*$/.test(value)) {
                                                   setFieldValue('takeProfit', value);
                                                   setFieldValue('takeProfitPercent', null);
                                                }
                                            }}
                                            onBlur={handleInputBlur}
                                            onFocus={handleInputFocus}
                                            inputProps={{ 
                                                inputMode: 'decimal', 
                                                pattern: '[0-9]*[.,]?[0-9]*'
                                            }}
                                            sx={{
                                                width: '95px',
                                                '& .MuiInputBase-input': {
                                                    fontSize: '15px',
                                                    textAlign: 'right',
                                                    color: '#fff'
                                                },
                                                '& .MuiInput-underline:before': {
                                                    borderBottomColor: '#707579'
                                                },
                                                '& .MuiInput-underline:hover:before': {
                                                    borderBottomColor: '#707579'
                                                },
                                                '& .MuiInput-underline:after': {
                                                    borderBottomColor: '#707579'
                                                }
                                            }}
                                        />
                                    </Box>
                                </Box>


                                {/* Information Blocks */}
                                <Box>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '16px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px', color: '#A3A3A3' }}>Position size</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{formatPosition(Number(values.amount) * Number(values.leverage))} TON</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '16px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px', color: '#A3A3A3' }}>Entry price</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{formatPosition(values.entryPrice)} USD</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '16px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px', color: '#A3A3A3' }}>Est. Liq. Price</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{formatPosition(values.estLiqPrice)} USD</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '16px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px', color: '#A3A3A3' }}>Price impact</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{formatNumber(Number(values.priceImpact.substring(0, values.priceImpact.length - 1)), true)}%</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '16px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px', color: '#A3A3A3' }}>Fee</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>
                                            {feeInfo.feeDisplay}
                                        </Typography>
                                    </Box>
                                </Box>

                                {/* Submit Button */}
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '32px' }}>
                                    <Button 
                                        type="submit"
                                        variant="contained" 
                                        disabled={openPositionMutation.isPending || !!warningMessage}
                                        sx={{ 
                                            width: '100%', 
                                            height: '43px', 
                                            borderRadius: '15px',
                                            bgcolor: type === 'long' ? '#00B92D' : '#FF3333',
                                            color: '#fff',
                                            transition: 'background-color 0.3s, opacity 0.3s',
                                            '&:hover': {
                                                bgcolor: type === 'long' ? '#00B92D' : '#FF3333',
                                                opacity: 0.9
                                            },
                                            '&:disabled': {
                                                bgcolor: type === 'long' ? '#00B92D' : '#FF3333',
                                                color: 'rgba(255, 255, 255, 0.5)',
                                                opacity: 0.7
                                            }
                                        }}
                                    >
                                            {openPositionMutation.isPending ? 'Opening...' : 
                                             `${(values.orderType === 'market' ? 'Market' : 
                                              values.orderType === 'limit' ? 'Limit' : 
                                              'Stop') + " " +type?.toUpperCase()}`}
                                    </Button>
                                </Box>
                            </Box>
                        </Form>
                    );
                }}
            </Formik>
        </div>
    );
};

