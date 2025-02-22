import { FC, useState, useEffect } from 'react';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { 
    Box,
    ToggleButtonGroup,
    ToggleButton,
    TextField,
    Typography,
    Button,
    Divider,
    Menu,
    MenuItem
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { IoIosArrowDown, WarningIcon, CheckMarkIcon } from '@/components/icons';
import tonIcon from '@/assets/images/ton.png';
import Slider from '@mui/material/Slider';
import { useSearchParams } from 'react-router-dom';
// import { useTonAddress } from '@tonconnect/ui-react';
import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import { API } from '@/api/api';
import { useQuery, useMutation } from '@tanstack/react-query';
import { formatNumber } from '@/utils';
import {  MarketType, AmmState, AmmSettings, bn, getLiquidationPrice, getFee, swapInput, getEntryPrice, getPriceImpact, getAdjustedAmmState } from '@storm-trade/dex-math';
import { BigNumber } from 'bignumber.js';
import { OpenPositionPayload, TRUST_API } from '@/api/trustApi';

const StyledToggleButtonGroup = styled(ToggleButtonGroup)(() => ({
    background: '#1A1A1A',
    borderRadius: '16px',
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
            backgroundColor: '#4B5563 !important',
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
        background: '#1E1E1E',
        border: '1px solid #30313D',
        borderRadius: '12px',
        color: '#fff',
        height: '47px',
        display: 'flex',
        alignItems: 'center',
        '&.Mui-disabled': {
            background: '#1E1E1E',
            border: '1px solid #30313D',
            color: '#fff',
            '& .MuiInputBase-input': {
                color: '#fff',
                '-webkit-text-fill-color': '#fff'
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
    borderLeft: '1px solid #30313D',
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
    limitPrice: string;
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
        .min(2, 'Min leverage is 2')
        .max(75, 'Max leverage is 75'),
    stopLoss: Yup.string()
        .test('valid-stop-loss', 'Invalid stop loss', value => !value || !isNaN(Number(value))),
    takeProfit: Yup.string()
        .test('valid-take-profit', 'Invalid take profit', value => !value || !isNaN(Number(value))),
    limitPrice: Yup.string()
        .when('orderType', {
            is: 'limit',
            then: (schema) => schema.required('Limit price is required')
        }),
    stopPrice: Yup.string()
        .when(['orderType', 'selectedStopType'], {
            is: (orderType: string, selectedStopType: string | null) => 
                orderType === 'stop' && selectedStopType === 'Stop Market',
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
    direction: 'long'
};

export const TradingForm: FC = () => {
    const [searchParams] = useSearchParams();
    const type = searchParams.get('type');
    const userFriendlyAddress = "UQAINHiKgQMi0BQ-Y4C5AMFiZm_2dgvf-KPxdWJImKWArNwM"; //useTonAddress();
    const [stopAnchorEl, setStopAnchorEl] = useState<null | HTMLElement>(null);

    const { data: assets } = useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        ...CACHE_OPTIONS_FAST
    });

    const nativeToken = assets?.assets?.find(token => token.address === 'native');
    const tonPrice = formatNumber(nativeToken?.price_usd || 0);
    const tonDecimals = nativeToken?.decimals || 9;
    const tonAmount = nativeToken ? nativeToken.amount / Math.pow(10, tonDecimals) : 0;

    console.log('--tonPrice',tonPrice);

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
            // const indexPrice = Number(ammState?.indexPrice || 0) / 1e9;
            // const price = values.orderType === 'market' ? 
            //     indexPrice : 
            //     Number(values.limitPrice);

            const payload: OpenPositionPayload = {
                amount: Number(values.amount) * 1e9,
                deal_type: values.orderType,
                direction: type as 'long' | 'short' || 'long',
                leverage: Number(values.leverage) * 1e9,
                limit_price: values.orderType === 'market' ? 0 : Number(values.limitPrice) * 1e9,
                pair: "TON/USDT",
                stop_trigger_price: values.orderType === 'stop' ? Number(values.stopPrice) * 1e9 : 0
            };

            await openPositionMutation.mutateAsync({strategy_id: '1', payload});
            
        } catch (error) {
            console.error('Submit error:', error);
        }
    };

    const [ammState, setAmmState] = useState<AmmState | null>(null);
    const [ammSettings, setAmmSettings] = useState<AmmSettings | null>(null);
    const [marketPrice, setMarketPrice] = useState(0);

    console.log('--ammState', ammState, 'ammSettings', ammSettings, 'marketPrice', marketPrice);
    // Получаем данные с API Storm Trade
    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await fetch('https://api5.storm.tg/api/markets');
                const markets = await response.json();
                
                if (Array.isArray(markets) && markets.length > 0) {
                    console.log('--markets', markets);
                    const market = markets.find(m => 
                        m.config?.baseAsset === 'TON' && 
                        m.config?.quoteAsset === 'USD'
                    );
                    
                    console.log('--market', market);
                    if (market) {
                        setAmmState(market.amm);
                        setAmmSettings(market.settings);
                        setMarketPrice(Number(market.amm?.indexPrice || 0));

                        console.log('--market data:', {
                            name: market.config?.name,
                            price: market.amm?.indexPrice,
                            baseAsset: market.config?.baseAsset,
                            quoteAsset: market.config?.quoteAsset
                        });
                    }
                }
            } catch (error) {
                console.error('Ошибка при получении данных рынка:', error);
            }
        };

        fetchData();
    }, []);

    // const getPriceImpactFunc = (beforePrice: number, afterPrice: number) => {
    //     return getPriceImpact(
    //         bn(beforePrice * 1e9), 
    //         bn(afterPrice * 1e9)
    //     ).div(bn(1e9)).toNumber();
    // };

    return (
        <div 
            className="h-full overflow-y-auto overscroll-none"
            style={{ 
                WebkitOverflowScrolling: 'touch',
                touchAction: 'pan-y pinch-zoom',
                height: '100dvh',
                padding: 0,
                margin: 0
            }}
        >
            <Formik
                enableReinitialize
                initialValues={{
                    ...initialValues,
                    limitPrice: tonPrice.toString()
                }}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
            >
                {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => {
                    useEffect(() => {
                        if (ammState && ammSettings) {
                            const indexPrice = Number(ammState.indexPrice) / 1e9;
                            const price = values.orderType === 'market' ? 
                                indexPrice : 
                                Number(values.limitPrice);

                            console.log('--price',price);
                            const order = {
                                leverage: bn(values.leverage).times(1e9),
                                settlementOraclePrice: bn(price / indexPrice * 1e9),
                                amount: bn(Number(values.amount)).times(1e9),
                                direction: values.direction,
                            };

                            const adjAmmState = getAdjustedAmmState(ammState, bn(price * 1e9));
                            console.log('--order',order.settlementOraclePrice);

                            const leverage = order.leverage ? order.leverage.div(1e9) : bn(0);
                            const settlementOraclePrice = (order.settlementOraclePrice ?? bn(0)).div(1e9);
                            const feeRate = bn(ammSettings.fee);

                            const fee = getFee({ 
                                amount: order.amount, 
                                leverage, 
                                feeRate: feeRate.plus(bn(ammSettings!.fee || 0)) 
                            });

                            const amountWithFee = order.amount.abs().minus(fee);
                            let amountIn = amountWithFee.times(leverage);
                            const isShort = order.direction === 'short';
                            
                            if (isShort) {
                                amountIn = amountIn.negated();
                            }

                            console.log('--settlementOraclePrice',settlementOraclePrice, '--isShort',isShort);
                            let { baseAssetOutput } = swapInput(adjAmmState, amountIn.multipliedBy(settlementOraclePrice), isShort);
                            baseAssetOutput = baseAssetOutput.decimalPlaces(0, BigNumber.ROUND_DOWN);
                            
                            console.log('--ammState', adjAmmState);
                            const fraction = order.direction === 'long' ? 
                                adjAmmState.latestLongPremiumFraction : 
                                adjAmmState.latestShortPremiumFraction;
                                
                            const openNotional = amountIn.multipliedBy(settlementOraclePrice).abs();

                            console.log('--baseAssetOutput',baseAssetOutput); 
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
                    }, [values.amount, values.leverage, values.direction, values.limitPrice, ammState, ammSettings, marketPrice]);

                    return (
                        <Form>
                            <Box 
                                sx={{ 
                                    bgcolor: '#1E1E1E', 
                                    p: 2, 
                                    color: '#fff', 
                                    pb: '140px',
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
                                            setFieldValue('limitPrice', tonPrice.toString());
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
                                            setFieldValue('selectedStopType', 'Stop Market');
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
                                                color: values.orderType === 'stop' ? "#fff" : "#FFD235",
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
                                            backgroundColor: '#4B5563',
                                            color: '#fff',
                                            mt: 1,
                                            width: '259px',
                                            '& .MuiList-root': {
                                                padding: 0,
                                                height: '76px',
                                            },
                                            '& .MuiMenuItem-root': {
                                                fontSize: '15px',
                                                minHeight: '38px',
                                                color: '#fff',
                                                padding: '0 16px'
                                            }
                                        }
                                    }}
                                >
                                    <MenuItem 
                                        onClick={() => {
                                            setFieldValue('selectedStopType', 'Stop Market');
                                            setFieldValue('orderType', 'stop');
                                            setStopAnchorEl(null);
                                        }}
                                        sx={{ 
                                            display: 'flex',
                                            justifyContent: 'space-between'
                                        }}
                                    >
                                        Stop Market
                                        {values.selectedStopType === 'Stop Market' && <CheckMarkIcon />}
                                    </MenuItem>
                                    <MenuItem 
                                        onClick={() => {
                                            setFieldValue('selectedStopType', 'Stop Limit');
                                            setFieldValue('orderType', 'stop');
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
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.stopPrice && Boolean(errors.stopPrice)}
                                                helperText={touched.stopPrice && errors.stopPrice}
                                                variant="standard"
                                                InputProps={{
                                                    startAdornment: (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                            <Typography>Stop</Typography>
                                                        </Box>
                                                    ),
                                                }}
                                            />
                                        </Box>
                                        <Box sx={{ mb: 2 }}>
                                            <StyledTextField
                                                fullWidth
                                                name="stopLimitPrice"
                                                value={values.limitPrice}
                                                onChange={handleChange}
                                                onBlur={handleBlur}
                                                error={touched.stopLimitPrice && Boolean(errors.stopLimitPrice)}
                                                helperText={touched.stopLimitPrice && errors.stopLimitPrice}
                                                variant="standard"
                                                InputProps={{
                                                    startAdornment: (
                                                        <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                            <Typography>Limit</Typography>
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
                                            value={values.orderType === 'market' ? tonPrice : 
                                                   values.orderType === 'limit' ? values.limitPrice : values.stopPrice}
                                            onChange={handleChange}
                                            onBlur={handleBlur}
                                            disabled={values.orderType === 'market'}
                                            error={touched[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice'] && 
                                                   Boolean(errors[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice'])}
                                            helperText={touched[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice'] && 
                                                      errors[values.orderType === 'limit' ? 'limitPrice' : 'stopPrice']}
                                            variant="standard"
                                            InputProps={{
                                                startAdornment: (
                                                    <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                        <Typography>
                                                            {values.orderType === 'market' ? 'Market Price' : 
                                                             values.orderType === 'limit' ? 'Limit' : 'Stop'}
                                                        </Typography>
                                                    </Box>
                                                ),
                                            }}
                                        />
                                    </Box>
                                )}

                                {/* Warning */}
                                <Box sx={{ 
                                    display: 'flex', 
                                    flexDirection: 'row', 
                                    alignItems: 'center', 
                                    mb: 2, 
                                    height: '35px', 
                                    padding: '9px 16px', 
                                    fontSize: '14px', 
                                    border: "1px solid #FFD235", 
                                    borderRadius: "4px", 
                                    color: "#FFD235" 
                                }}>
                                    <WarningIcon size={18} className="mr-[10px]" />
                                    The Limit price is too low. Min price 2.69
                                    {/* {values.orderType === 'limit' ? 'The Limit price is too low. Min price 2.69' : 
                                     values.orderType === 'stop' ? 'The Stop price is too low. Min price 2.69' : null} */}
                                </Box>

                                {/* Amount Input */}
                                <Box sx={{ mb: "10px" }}>
                                    <StyledTextField
                                        fullWidth
                                        name="amount"
                                        value={values.amount}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={touched.amount && Boolean(errors.amount)}
                                        helperText={touched.amount && errors.amount}
                                        variant="standard"
                                        InputProps={{
                                            startAdornment: (
                                                <Box sx={{ display: 'flex', alignItems: 'center', ml: "20px" }}>
                                                    <Box 
                                                        component="img" 
                                                        src={tonIcon} 
                                                        sx={{ width: 29, height: 29, borderRadius: '50%', mr: "20px" }}
                                                    />
                                                    <Typography>TON</Typography>
                                                </Box>
                                            ),
                                            endAdornment: (
                                                <MaxButton 
                                                    onClick={() => setFieldValue('amount', tonAmount.toString())}
                                                    disableRipple
                                                >
                                                    MAX
                                                </MaxButton>
                                            )
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', mt: '10px' }}>
                                        On balance {tonAmount} TON
                                    </Typography>
                                </Box>

                                {/* Leverage Input */}
                                <Box sx={{ position: 'relative' }}>
                                    <StyledTextField
                                        fullWidth
                                        name="leverage"
                                        value={`x${values.leverage}`}
                                        onChange={(e) => {
                                            const value = e.target.value.replace('x', '');
                                            const numValue = Number(value);
                                            if (!isNaN(numValue) && numValue <= 75) {
                                                setFieldValue('leverage', numValue);
                                            }
                                        }}
                                        onBlur={(e) => {
                                            handleBlur(e);
                                            if (values.leverage < 2) {
                                                setFieldValue('leverage', 2);
                                            }
                                        }}
                                        variant="standard"
                                        error={touched.leverage && Boolean(errors.leverage)}
                                        helperText={touched.leverage && errors.leverage}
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
                                                    max x75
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
                                    <Slider
                                        value={values.leverage}
                                        onChange={(_, newValue) => setFieldValue('leverage', newValue)}
                                        min={2}
                                        max={75}
                                        marks={[
                                            { value: 2, label: 'x2' },
                                            { value: 15, label: 'x15' },
                                            { value: 30, label: 'x30' },
                                            { value: 45, label: 'x45' },
                                            { value: 60, label: 'x60' },
                                            { value: 75, label: 'x75' },
                                        ]}
                                        sx={{
                                            color: '#FFD235',
                                            height: 2,
                                            top: "-20px",
                                            marginBottom: 0,
                                            '& .MuiSlider-thumb': {
                                                width: 12,
                                                height: 12,
                                                backgroundColor: '#FFD235',
                                                '&:hover, &.Mui-focusVisible': {
                                                    boxShadow: 'none'
                                                }
                                            },
                                            '& .MuiSlider-rail': {
                                                opacity: 0.5,
                                                backgroundColor: '#30313D',
                                            },
                                            '& .MuiSlider-track': {
                                                border: 'none',
                                            },
                                            '& .MuiSlider-mark': {
                                                height: 6,
                                                width: 2,
                                                backgroundColor: '#FFD235',
                                            },
                                            '& .MuiSlider-markLabel': {
                                                color: '#fff',
                                                fontSize: '12px',
                                                top: 30,
                                                transform: 'translateX(-55%)',
                                                fontWeight: 400,
                                            }
                                        }}
                                    />
                                </Box>

                                {/* Information Blocks */}
                                <Box>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '20px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px' }}>Position size</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{values.positionSize} TON</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '20px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px' }}>Entry price</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{formatNumber(Number(values.entryPrice))} USD</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '20px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px' }}>Est. Liq. Price</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{formatNumber(Number(values.estLiqPrice))} USD</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '20px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px' }}>Reward Points</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>0</Typography>
                                    </Box>

                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center',
                                        mb: '20px'
                                    }}>
                                        <Typography sx={{ fontSize: '15px' }}>Price impact</Typography>
                                        <Typography sx={{ fontSize: '15px' }}>{formatNumber(Number(values.priceImpact.substring(0, values.priceImpact.length - 1)), false, 2)}%</Typography>
                                    </Box>
                                </Box>

                                <Box sx={{ position: 'relative', mx: -3 }}>
                                    <Divider sx={{ backgroundColor: '#707579' }}/>
                                </Box>

                                {/* Stop Loss Section */}
                                <Box sx={{ mb: 2, mt: "20px" }}>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        mb: 1 
                                    }}>
                                        <Typography sx={{ fontSize: '15px', fontWeight: 600 }}>
                                            Stop loss {values.stopLoss}
                                        </Typography>
                                        <Typography color="error" sx={{ fontSize: '15px' }}>
                                            {values.stopLoss ? (
                                                `-${formatNumber(Math.min(Number(values.amount), Math.abs((Number(values.stopLoss) - Number(values.limitPrice)) * Number(values.amount))))} TON (${
                                                    formatNumber(Math.min(Number(values.amount), Math.abs((Number(values.stopLoss) - Number(values.limitPrice)) * Number(values.amount))) * Number(tonPrice), false)
                                                }$)`
                                            ) : '-0.00 TON (0.00$)'}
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
                                                        setFieldValue('stopLossPercent', value);
                                                        if (value === 'None') {
                                                            setFieldValue('stopLoss', '');
                                                        } else {
                                                            const percent = Number(value.replace('%', '')) / 100;
                                                            const limitPrice = Number(values.limitPrice);
                                                            const stopLoss = limitPrice - (limitPrice * Math.abs(percent));
                                                            setFieldValue('stopLoss', formatNumber(stopLoss));
                                                        }
                                                    }}
                                                    sx={{ 
                                                        width: '47px',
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
                                                const value = e.target.value;
                                                if (value === '' || /^[0-9]*[.,]?[0-9]*$/.test(value)) {
                                                    handleChange(e);
                                                }
                                            }}
                                            onBlur={handleBlur}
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
                                <Box sx={{ mb: 3 }}>
                                    <Box sx={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        mb: 1 
                                    }}>
                                        <Typography sx={{ fontSize: '15px', fontWeight: 600 }}>
                                            Take profit {values.takeProfit}
                                        </Typography>
                                        <Typography sx={{ fontSize: '15px', color: '#16A34A' }}>
                                            {values.takeProfit ? (
                                                `+${formatNumber((Number(values.takeProfit) - Number(values.limitPrice)) * Number(values.amount) * values.leverage)} TON (${
                                                    formatNumber((Number(values.takeProfit) - Number(values.limitPrice)) * Number(values.amount) * values.leverage * Number(tonPrice), false)}$)`                                            ) : '+0.00 TON (0.00$)'}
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
                                            {[25, 50, 100, 300].map((percent) => (
                                                <ToggleButton 
                                                    key={percent}
                                                    value={String(percent)}
                                                    onClick={() => {
                                                        setFieldValue('takeProfitPercent', String(percent));
                                                        const limitPrice = Number(values.limitPrice);
                                                        const takeProfit = limitPrice + (limitPrice * (percent / 100));
                                                        setFieldValue('takeProfit', formatNumber(takeProfit));
                                                    }}
                                                    sx={{ 
                                                        width: '47px',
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
                                                    {percent}%
                                                </ToggleButton>
                                            ))}
                                        </ToggleButtonGroup>
                                        <TextField
                                            variant="standard"
                                            name="takeProfit"
                                            placeholder="Custom price"
                                            value={values.takeProfit}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (value === '' || /^[0-9]*[.,]?[0-9]*$/.test(value)) {
                                                    handleChange(e);
                                                }
                                            }}
                                            onBlur={handleBlur}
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

                                {/* Submit Button */}
                                <Button 
                                    type="submit"
                                    variant="contained" 
                                    color={type === 'short' ? 'error' : 'success'}
                                    fullWidth
                                    size="large"
                                    disabled={openPositionMutation.isPending}
                                >
                                    {openPositionMutation.isPending ? 'Opening...' : 
                                        `${values.orderType === 'market' ? 'Market' : 
                                          values.orderType === 'limit' ? 'Limit' : 
                                          values.selectedStopType === 'Stop Limit' ? 'Stop Limit' : 'Stop Market'} ${type?.toUpperCase()}`}
                                </Button>
                            </Box>
                        </Form>
                    );
                }}
            </Formik>
        </div>
    );
};

