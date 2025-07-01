import { FC, useMemo, useRef } from 'react';
// import { useQuery, useMutation } from '@tanstack/react-query';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Box, IconButton, Typography, Avatar, TextField, Divider, Button } from '@mui/material';
import { WalletIcon, CloseIcon } from '@/components/icons';
import { TRUST_API } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST, Colors } from '@/constants';
import tonIcon from '@/assets/images/ton.png';
// import { useTonAddress } from '@tonconnect/ui-react';
// import { CACHE_OPTIONS_FAST } from '@/constants/cache';
import { formatNumber } from '@/utils/formatNumber';
import toast from 'react-hot-toast';
import { useTonAddress } from '@tonconnect/ui-react';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';

interface WithdrawContentProps {
    onClose: () => void;
    withdrawalTokenAmount: string;
    setWithdrawalTokenAmount: (value: string) => void;
    amount: number;
    strategyId: string;
    userId: number;
}

export const WithdrawContent: FC<WithdrawContentProps> = ({
    onClose,
    withdrawalTokenAmount,
    setWithdrawalTokenAmount,
    amount,
    strategyId,
    userId
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const userFriendlyAddress = useTonAddress();

    const { data: balanceData } = useQuery({
        queryKey: ["balance", userFriendlyAddress],
        queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

    const tonPrice = balanceData?.ton_price ?? 0;

    const withdrawMutation = useMutation({
        mutationFn: TRUST_API.withdrawFromStrategy,
        onSuccess: () => {
            toast.success(
                <ToastNotification title="Withdrawal successful" />,
                { style: getToastStyle(), icon: <></> }
            );
            handleClose();
        },
        onError: () => {
            toast.error(
                <ToastNotification title="Withdrawal failed" />,
                { style: getToastStyle(), icon: <></> }
            );
        },
    });

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setWithdrawalTokenAmount("0");

        const isKeyboardOpen = window.innerHeight < window.outerHeight;
        
        if (isKeyboardOpen) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            onClose();
        } else {
            setTimeout(() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                onClose();
            }, 50);
        }
    };

    const usdAmount = useMemo(() => Number(withdrawalTokenAmount) * tonPrice || 0, [withdrawalTokenAmount, tonPrice]);

    const handleWithdraw = () => {
       if (!withdrawalTokenAmount || Number(withdrawalTokenAmount) <= 0 || Number(withdrawalTokenAmount) > amount) {
           toast.error(
               <ToastNotification title="Withdrawal amount is invalid or exceeds available funds." />,
               { style: getToastStyle(), icon: <></> }
           );
           return;
       }
       withdrawMutation.mutate({
           strategyId,
           payload: {
               amount: Number(withdrawalTokenAmount),
               investor_id: userId,
           },
       });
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
                            onClick={() => {
                                setWithdrawalTokenAmount(String(amount));
                            }}
                            sx={{ 
                                ml: "5.5px", 
                                color: Colors.blue, 
                                cursor: 'pointer',
                                fontSize: '10px'
                            }}
                        >
                            {formatNumber(amount) ?? 0}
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
                            let value = e.target.value.replace(/^0+(?=\d)/, '');
                            
                            const numValue = parseFloat(value);
                            
                            if (!isNaN(numValue) && numValue > amount) {
                                value = String(amount);
                            }
                            
                            setWithdrawalTokenAmount(value);
                        }}
                        type="number"
                        variant="outlined"
                        size="small"
                        value={withdrawalTokenAmount}
                        sx={{
                            width: '160px',
                            '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': {
                                WebkitAppearance: 'none',
                                margin: 0,
                            },
                            '& input[type=number]': {
                                MozAppearance: 'textfield',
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
                disabled={!withdrawalTokenAmount || Number(withdrawalTokenAmount) <= 0 || Number(withdrawalTokenAmount) > amount || withdrawMutation.isPending}
            >
                {withdrawMutation.isPending ? "Withdrawing..." : "Withdraw"}
            </Button>
        </Box>
    );
}; 