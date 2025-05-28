import { FC, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, IconButton, Typography, Avatar, TextField, Divider } from '@mui/material';
import { WalletIcon, CloseIcon, WarningIcon } from '@/components/icons';
import { Colors } from '@/constants';
import notcoinIcon from '@/assets/images/notcoin.png';
import usdtIcon from '@/assets/images/usdt.png';
import tonIcon from '@/assets/images/ton.png';
import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import { formatNumber } from '@/utils/formatNumber';
import { useTonAddress } from '@tonconnect/ui-react';
import { TRUST_API } from '@/api/trustApi';
import { toast } from 'react-hot-toast';

interface DepositContentProps {
    onClose: () => void;
    onInvest: () => void;
    sendTokenAmount: string | null;
    setSendTokenAmount: (value: string | null) => void;
    canDoSwap: boolean;
    collateral: string;
    isAddLiquidity?: boolean;
    onInputFocus?: () => void;
    onInputBlur?: () => void;
}

const TOKEN_ICONS = {
    'USDT': usdtIcon,
    'TON': tonIcon,
    'NOT': notcoinIcon
} as const;

const TON_COMMISSION = 0.1;

export const DepositContent: FC<DepositContentProps> = ({
    onClose,
    onInvest,
    sendTokenAmount,
    setSendTokenAmount,
    collateral,
    isAddLiquidity = false,
    onInputFocus,
    onInputBlur,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const userFriendlyAddress = useTonAddress();

    const { data: balanceData } = useQuery({
        queryKey: ["balance", userFriendlyAddress],
        queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });
    
    // Используем useMemo для расчета tonAmount
    const {tonAmount, tonPrice} = useMemo(() => {
        if (!balanceData?.balance) return {
            tonAmount: 0,
            tonPrice: 0
        };

        return {
            tonAmount: formatNumber(Number(balanceData?.balance)),
            tonPrice: balanceData?.ton_price,
        };
    }, [balanceData?.balance]);

    const minAmountOfDeposit = useMemo(() => {
        if(tonPrice) {
            const rawAmount = 100 / tonPrice;
            return Math.ceil(rawAmount * 10000) / 10000;
        }
        return 0;
    }, [tonPrice]);

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setSendTokenAmount(null);

        // Проверяем, была ли открыта клавиатура
        const isKeyboardOpen = window.innerHeight < window.outerHeight;
        
        if (isKeyboardOpen) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            onClose();
        } else {
            // Если клавиатура уже закрыта, добавляем задержку
            setTimeout(() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                onClose();
            }, 50);
        }
    };

    const usdAmount = useMemo(() => Number(sendTokenAmount) * tonPrice || 0, [sendTokenAmount, tonPrice]);

    const handleInvest = () => {
        //  if (usdAmount >= 100) {
        const activeEl = document.activeElement;
        if (activeEl instanceof HTMLElement && typeof activeEl.blur === 'function') {
            activeEl.blur();
        }

        //     } else {
        //         // Фокус на поле ввода, если сумма меньше минимальной
        //         inputRef.current?.focus();
        //     }
        // Даем браузеру время обработать blur и скрыть клавиатуру перед вызовом onInvest
        setTimeout(() => {
            onInvest();
        }, 100); // Задержку можно настроить (например, 50-150ms)
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === 'Return') {
            // Blur the input field to hide keyboard
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
            
            // If the amount is valid, trigger invest
            if (sendTokenAmount && Number(sendTokenAmount) > 0 && !Number.isNaN(Number(sendTokenAmount))) {
                handleInvest();
            }
        }
    };

    // Обработчики для фокуса и блюра
    const handleFocus = () => {
        if (onInputFocus) { 
            onInputFocus();
        }
    };
    
    const handleBlur = () => {
        if (onInputBlur) {
            onInputBlur();
        }
    };

    // Обработчик изменения значения в инпуте с валидацией положительных значений
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/,/g, '.');
        
        // Проверка на отрицательные значения
        if (value === '-' || value.startsWith('-')) {
            return; // Игнорируем отрицательные значения
        }
        
        // Разрешаем пустую строку, цифры и одну точку
        if (value === '' || /^(\d+)?\.?(\d+)?$/.test(value)) {
            setSendTokenAmount(value);
        }
    };

    return (
        <Box 
            ref={containerRef}
            className="p-5" 
            sx={{ 
                backgroundColor: '#1C1C1E',
                pb: "110px",
                overflowY: 'hidden',
                flexGrow: 1,
                mt: "-20px"
            }}
        >
            <Box className="relative flex flex-col items-center mb-4">
                <Box className="relative flex items-center justify-center w-full mb-[10px]">
                    <Typography className="text-white text-[20px] font-medium">
                        Deposit in strategy
                    </Typography>
                    <IconButton 
                        onClick={handleClose} 
                        sx={{ 
                            p: 0, 
                            color: 'white',
                            position: 'absolute',
                            right: 0,
                            top: '50%',
                            transform: 'translateY(-50%)'
                        }}
                    >
                        <CloseIcon withCircle={false} />
                    </IconButton>
                </Box>
                <Divider 
                    sx={{ 
                        width: '100%',
                        borderColor: '#7075794F'
                    }} 
                />
            </Box>

            <Box className="flex flex-col h-[52px] mx-[20px] my-[25px]">
                <Box className="flex items-center justify-between w-full mb-[6px]">
                    <Typography 
                        sx={{ 
                            color: '#707579',
                            fontSize: '10px'
                        }}
                    >
                        You invest
                    </Typography>
                    <Box className="flex items-center">
                        <WalletIcon color={Colors.blue} size={9} />
                        <Typography 
                            onClick={() => setSendTokenAmount(String((Number(tonAmount) - TON_COMMISSION).toFixed(2)) ?? null)}
                            sx={{ 
                                ml: "5.5px", 
                                color: Colors.blue, 
                                cursor: 'pointer',
                                fontSize: '10px'
                            }}
                        >
                            {tonAmount ?? 0}
                        </Typography>
                    </Box>
                </Box>
                <Box className="flex items-center justify-between w-full">
                    <Box className="flex items-center gap-[6px]">
                        <Avatar 
                            sx={{ 
                                width: 24, 
                                height: 24,
                            }}
                        >
                            <img 
                                src={TOKEN_ICONS[collateral as keyof typeof TOKEN_ICONS]} 
                                alt={collateral}
                                width="24"
                                height="24"
                                className="rounded-full"
                            />
                        </Avatar>
                        <Typography 
                            sx={{ 
                                color: 'white',
                                fontSize: '15px'
                            }}
                        >
                            {collateral}
                        </Typography>
                    </Box>
                    <TextField
                        inputRef={inputRef}
                        placeholder="0.00"
                        onChange={handleInputChange}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        onKeyDown={handleKeyDown}
                        type="text"
                        variant="outlined"
                        size="small"
                        value={sendTokenAmount}

                        inputProps={{
                            inputMode: 'decimal',
                            pattern: '[0-9]*[.]?[0-9]*',
                            step: '0.01',
                            min: '0',
                            enterKeyHint: 'done',
                        }}
                        sx={{
                            width: '160px',
                            '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': {
                                '-webkit-appearance': 'none',
                                margin: 0,
                            },
                            '& input[type=number]': {
                                '-moz-appearance': 'textfield',
                            },
                            '& .MuiInputBase-input': {
                                fontSize: '17px',
                                fontWeight: 500,
                                textAlign: 'right',
                                p: 0,
                                color: 'white',
                                lineHeight: 1.5,
                                caretColor: '#FFD235',
                                '&::placeholder': {
                                    color: '#fff',
                                    opacity: 1
                                },
                                '&.Mui-disabled': {
                                    WebkitTextFillColor: '#fff',
                                    '&::placeholder': {
                                        opacity: 1,
                                        color: '#fff'
                                    }
                                }
                            },
                            '& .MuiOutlinedInput-notchedOutline': {
                                border: 'none'
                            }
                        }}
                    />
                </Box>
                <Typography 
                    sx={{ 
                        color: '#707579',
                        fontSize: '10px',
                        textAlign: 'right'
                    }}
                >
                    ${formatNumber(usdAmount, false)}
                </Typography>
            </Box>

            <Divider 
                    sx={{ 
                        width: '100%',
                        borderColor: '#7075794F'
                    }} 
                />
            {/* Warning */}
            <Box sx={{ 
                    display: 'flex', 
                    flexDirection: 'row', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    mb: 2, 
                    height: '35px', 
                    padding: '9px 16px', 
                    fontSize: '10px', 
                    border: "1px solid #FFD235", 
                    borderRadius: "4px", 
                    color: "#FFD235", 
                    margin: '20px 0px 21px'
            }}>
                <WarningIcon size={18} className="mr-[10px]" />
                {isAddLiquidity ? `Minimum deposit: 1 TON. Your assets will be available for withdrawal at any time.` : `Minimum deposit to create a pool is $100 ≈ ${minAmountOfDeposit} TON`}
            </Box>
            <button 
                className="w-full h-[40px] bg-[#FFD235] text-black rounded-xl font-medium text-[17px] mb-[20px] disabled:opacity-50"
                style={{ position: 'relative', zIndex: 2 }}
                onClick={handleInvest}
                // disabled={!canDoSwap || !sendTokenAmount || usdAmount < 100 || issLoadingAddress}
                disabled={Number(sendTokenAmount) <= 0 || Number.isNaN(Number(sendTokenAmount))}
                onTouchEnd={(e) => {
                    e.preventDefault();
                    handleInvest();
                    toast.success('TouchEnd: Invest action initiated');
                }}
            >
                Invest
            </button>
        </Box>
    );
}; 