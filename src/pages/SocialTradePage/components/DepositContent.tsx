import { FC, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, IconButton, Typography, Avatar, TextField, Divider } from '@mui/material';
import { WalletIcon, CloseIcon, WarningIcon } from '@/components/icons';
import { API } from '@/api/api';
import { Colors } from '@/constants';
import notcoinIcon from '@/assets/images/notcoin.png';
import usdtIcon from '@/assets/images/usdt.png';
import tonIcon from '@/assets/images/ton.png';
// import { useTonAddress } from '@tonconnect/ui-react';
import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import { formatNumber } from '@/utils/formatNumber';

interface DepositContentProps {
    onClose: () => void;
    onInvest: () => void;
    sendTokenAmount: string;
    setSendTokenAmount: (value: string) => void;
    canDoSwap: boolean;
    collateral: string;
}

const TOKEN_ICONS = {
    'USDT': usdtIcon,
    'TON': tonIcon,
    'NOT': notcoinIcon
} as const;

const TON_COMMISSION = 0.25;

export const DepositContent: FC<DepositContentProps> = ({
    onClose,
    onInvest,
    sendTokenAmount,
    setSendTokenAmount,
    collateral,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const userFriendlyAddress = 'UQAINHiKgQMi0BQ-Y4C5AMFiZm_2dgvf-KPxdWJImKWArNwM';//useTonAddress();
    const [investAttempted, setInvestAttempted] = useState(false);

    const { data: assets } = useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        ...CACHE_OPTIONS_FAST
    });

    const nativeToken = assets?.assets?.find(token => token.address === 'native');
    const tonDecimals = nativeToken?.decimals || 9;
    
    // Используем useMemo для расчета tonAmount
    const tonAmount = useMemo(() => {
        if (!nativeToken) return 0;
        const rawAmount = nativeToken.amount / Math.pow(10, tonDecimals);
        return formatNumber(rawAmount);
    }, [nativeToken, tonDecimals]);

    // Используем useMemo для расчета tonPrice
    const tonPrice = useMemo(() => {
        return nativeToken?.price_usd || 0;
    }, [nativeToken?.price_usd]);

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
        setSendTokenAmount("0");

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
        setInvestAttempted(true);
        if (usdAmount >= 100) {
            onInvest();
        } else {
            // Фокус на поле ввода, если сумма меньше минимальной
            inputRef.current?.focus();
        }
    };

    return (
        <Box className="p-5">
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
                            onClick={() => setSendTokenAmount(String(Number(tonAmount) - TON_COMMISSION) ?? "0")}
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
                        onChange={(e) => {
                            const value = e.target.value.replace(/^0+(?=\d)/, ''); // удаляем ведущие нули
                            
                            // Проверяем, чтобы введенное значение не превышало доступный баланс минус комиссия
                            if (nativeToken) {
                                const maxAmount = (nativeToken.amount / Math.pow(10, tonDecimals)) - TON_COMMISSION;
                                const numValue = parseFloat(value);
                                
                                if (!isNaN(numValue) && numValue > maxAmount) {
                                    // Если введенное значение больше доступного баланса с учетом комиссии, устанавливаем максимально доступное
                                    setSendTokenAmount(String(Math.max(0, maxAmount)));
                                    return;
                                }
                            }
                            
                            setSendTokenAmount(value);
                        }}
                        type="number"
                        variant="outlined"
                        size="small"
                        value={sendTokenAmount}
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
            {(investAttempted && usdAmount < 100 && sendTokenAmount) ? (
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
                    Minimum deposit to create a pool is $100 ≈ {minAmountOfDeposit} TON
                </Box>
            ) : (
                <Box className="mt-4 mb-4">
                    <Typography 
                        sx={{ 
                            color: 'white',
                            fontSize: '10px',
                            textAlign: 'center',
                            mt: '32px',
                            mb: '29px'
                        }}
                    >
                        Your assets will be available for withdrawal at any time
                    </Typography>
                </Box>
            )}
            <button 
                className="w-full h-[40px] bg-[#FFD235] text-black rounded-xl font-medium text-[17px] mb-[20px] disabled:opacity-50"
                onClick={handleInvest}
                // disabled={!canDoSwap || !sendTokenAmount || usdAmount < 100 || isLoadingAddress}
            >
                Invest
            </button>
        </Box>
    );
}; 