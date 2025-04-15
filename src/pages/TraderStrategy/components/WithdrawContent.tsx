import { FC, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, IconButton, Typography, Avatar, TextField, Divider, Button } from '@mui/material';
import { WalletIcon, CloseIcon } from '@/components/icons';
import { API } from '@/api/api';
import { Colors } from '@/constants';
import tonIcon from '@/assets/images/ton.png';
import { useTonAddress } from '@tonconnect/ui-react';
import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import { formatNumber } from '@/utils/formatNumber';

interface WithdrawContentProps {
    onClose: () => void;
    onWithdraw: () => void;
    withdrawalTokenAmount: string;
    setWithdrawalTokenAmount: (value: string) => void;
    onInputFocus: () => void;
    onInputBlur: () => void;
}

const TON_COMMISSION = 0.25;

export const WithdrawContent: FC<WithdrawContentProps> = ({
    onClose,
    onWithdraw,
    withdrawalTokenAmount,
    setWithdrawalTokenAmount,
    onInputFocus,
    onInputBlur
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const userFriendlyAddress = useTonAddress();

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

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setWithdrawalTokenAmount("0");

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

    const usdAmount = useMemo(() => Number(withdrawalTokenAmount) * tonPrice || 0, [withdrawalTokenAmount, tonPrice]);

    const handleWithdraw = () => {
       onWithdraw();
    };

    return (
        <Box className="p-5">
            <Box className="relative flex flex-col items-center mb-4">
                <Box className="relative flex items-center justify-center w-full mb-[10px]">
                    <Typography className="text-white text-[20px] font-medium">
                        Withdraw funds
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
                        You receive
                    </Typography>
                    <Box className="flex items-center">
                        <WalletIcon color={Colors.blue} size={9} />
                        <Typography 
                            onClick={() => setWithdrawalTokenAmount(String(Number(tonAmount) - TON_COMMISSION) ?? "0")}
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
                                src={tonIcon} 
                                alt="TON"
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
                            TON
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
                                    setWithdrawalTokenAmount(String(Math.max(0, maxAmount)));
                                    return;
                                }
                            }
                            
                            setWithdrawalTokenAmount(value);
                        }}
                        onFocus={onInputFocus}
                        onBlur={onInputBlur}
                        type="number"
                        variant="outlined"
                        size="small"
                        value={withdrawalTokenAmount}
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
            <Box className="flex flex-col items-center">
                <Typography sx={{ fontSize: '10px', fontWeight: 500, lineHeight: '17px', margin: '32px 0px 28px', color: '#fff'}}>Your assets will be available for withdrawal at any time</Typography>
            </Box>
            <Button 
                sx={{
                    width: '100%',
                    height: '40px',
                    borderRadius: '10px',
                    border: '1px solid #AFAFAF',
                    color: '#AFAFAF',
                    textTransform: 'none',
                    fontSize: '15px',
                    '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    }
                }}
                onClick={handleWithdraw}
                disabled={!withdrawalTokenAmount}
            >
                Withdraw
            </Button>
        </Box>
    );
}; 