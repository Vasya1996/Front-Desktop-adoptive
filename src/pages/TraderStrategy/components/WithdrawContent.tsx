import { FC, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Box, IconButton, Typography, Avatar, TextField, Button } from '@mui/material';
import { WalletIcon, CloseIcon } from '@/components/icons';
import { TRUST_API, InvestorWallet } from '@/api/trustApi';
import { CACHE_OPTIONS_FAST, Colors } from '@/constants';
import tonIcon from '@/assets/images/ton.png';
import { formatNumber } from '@/utils/formatNumber';
import toast from 'react-hot-toast';
import { useTonAddress } from '@tonconnect/ui-react';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { LocalStorageKeys } from '@/constants/localStorage';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { WalletSelector } from '@/components/WalletSelector/WalletSelector';

interface WithdrawContentProps {
    onClose: () => void;
    withdrawalTokenAmount: string;
    setWithdrawalTokenAmount: (value: string) => void;
    amount: number;
    liquid: number;
    strategyId: string;
    userId: number;
    strategyName: string;
}

export const WithdrawContent: FC<WithdrawContentProps> = ({
    onClose,
    withdrawalTokenAmount,
    setWithdrawalTokenAmount,
    amount,
    liquid,
    strategyId,
    userId,
    strategyName
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const userFriendlyAddress = useTonAddress();
    const [selectedWalletId, setSelectedWalletId] = useState<number | null>(null);

    const { data: balanceData } = useQuery({
        queryKey: ["balance", userFriendlyAddress],
        queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

    const { data: walletsData } = useQuery({
        queryKey: ['investorWallets', userId],
        queryFn: () => TRUST_API.getInvestorWallets(userId),
        enabled: !!userId,
    });

    const sortedWallets = useMemo<InvestorWallet[]>(() => {
        const wallets = walletsData?.wallets ?? [];
        return [...wallets].sort((a, b) => {
            const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
            const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
            return dateB - dateA;
        });
    }, [walletsData]);

    useEffect(() => {
        if (sortedWallets.length > 0 && selectedWalletId === null) {
            setSelectedWalletId(sortedWallets[0].id);
        }
    }, [sortedWallets]);

    const tonPrice = balanceData?.ton_price ?? 0;

    const withdrawMutation = useMutation({
        mutationFn: TRUST_API.withdrawFromStrategy,
        onSuccess: (response) => {
            if (response.error_code === 200 || response.error_code === 0 || !response.error) {
                handleClose();
                setLocalStorageWithEvent(LocalStorageKeys.withdrawSuccess, JSON.stringify({ name: strategyName }));
                toast.success(
                    <ToastNotification
                        title="Withdrawal successful"
                        description="Funds have been sent to your wallet."
                    />,
                    { style: getToastStyle(), icon: <></> }
                );
            } else {
                handleClose();
                toast.error(
                    <ToastNotification
                        title="Withdrawal failed"
                        description={"Try again later or contact support."}
                    />,
                    { style: getToastStyle(), icon: <></> }
                );
            }
        },
        onError: () => {
            handleClose();
            toast.error(
                <ToastNotification
                    title="Withdrawal failed"
                    description={"Try again later or contact support."}
                />,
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

    const withdrawalAmountNumber = Number(withdrawalTokenAmount) || 0;
    const exceedsLiquid = withdrawalAmountNumber > liquid && liquid > 0;
    const isAmountEmpty = !withdrawalTokenAmount || Number(withdrawalTokenAmount) <= 0;

    const selectedWallet = sortedWallets.find(w => w.id === selectedWalletId);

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
               amount: Number(withdrawalTokenAmount) * 1e9,
               investor_id: userId,
               target_wallet_address: selectedWallet?.wallet_address,
           },
       });
    };

    return (
        <Box className="p-5">
            <Box className="relative flex flex-col items-center mb-4">
                <Box className="relative flex items-center justify-center w-full mb-[10px]">
                    <Typography sx={{ fontWeight: 600, fontSize: '16px', color: 'white' }}>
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
            </Box>

            <Box className="flex flex-col h-[52px] mx-[20px] mt-[25px]">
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

            <Box className="flex flex-col items-center">
                {exceedsLiquid ? (
                    <Typography sx={{ fontSize: '12px', fontWeight: 500, lineHeight: '17px', margin: '32px 0px 16px', color: '#FF3333', textAlign: 'center'}}>
                        Your liquid balance is {formatNumber(liquid, false)}. Withdrawing more will force-close your positions.
                    </Typography>
                ) : (
                    <Typography sx={{ fontSize: '12px', fontWeight: 500, lineHeight: '17px', margin: '32px 0px 16px', color: '#A6A9AE'}}>Your assets will be available for withdrawal at any time</Typography>
                )}
            </Box>

            {sortedWallets.length > 0 && (
                <Box sx={{ mb: '20px' }}>
                    <Typography sx={{ color: '#A6A9AE', fontSize: '12px', mb: '8px' }}>
                        Select wallet
                    </Typography>
                    <WalletSelector
                        wallets={sortedWallets}
                        selectedWalletId={selectedWalletId}
                        onSelect={(w) => setSelectedWalletId(w.id)}
                    />
                </Box>
            )}

            <Button
                sx={{
                    width: '100%',
                    height: '43px',
                    borderRadius: '15px',
                    color: isAmountEmpty ? '#898989' : '#FFFFFF',
                    textTransform: 'none',
                    fontSize: '15px',
                    backgroundColor: '#717171',
                    '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    },
                    '&:disabled': {
                        backgroundColor: '#454545',
                        color: '#898989',
                    }
                }}
                onClick={handleWithdraw}
                disabled={isAmountEmpty || Number(withdrawalTokenAmount) > amount || withdrawMutation.isPending}
            >
                {withdrawMutation.isPending ? "Withdrawing..." : "Withdraw"}
            </Button>
        </Box>
    );
};
