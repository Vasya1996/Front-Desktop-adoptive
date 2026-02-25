import { FC, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { CloseIcon } from '@/components/icons';
import { TRUST_API, InvestorWallet } from '@/api/trustApi';
import { WalletSelector } from '@/components/WalletSelector/WalletSelector';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import toast from 'react-hot-toast';
import tonIcon from '@/assets/images/ton.png';
import { formatNumber } from '@/utils/formatNumber';

interface ClaimDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    availableProfit: number;
    userId: number;
    strategyId: string;
    onSuccess: () => void;
}

export const ClaimDrawer: FC<ClaimDrawerProps> = ({
    isOpen,
    onClose,
    availableProfit,
    userId,
    strategyId,
    onSuccess,
}) => {
    const [selectedWalletId, setSelectedWalletId] = useState<number | null>(null);

    const { data: walletsData } = useQuery({
        queryKey: ['investorWallets', userId],
        queryFn: () => TRUST_API.getInvestorWallets(userId),
        enabled: !!userId && isOpen,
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

    const claimMutation = useMutation({
        mutationFn: TRUST_API.claimInvestorStrategy,
        onSuccess: (response) => {
            if (response.success === true || response.success === undefined || response.error_code === 200) {
                toast.success(
                    <ToastNotification
                        title="Claim successful"
                        description="Rewards have been claimed successfully."
                    />,
                    { style: getToastStyle(), icon: <></> }
                );
                onClose();
                onSuccess();
            } else {
                toast.error(
                    <ToastNotification
                        title="Claim failed"
                        description="Temporary issue with the TON provider. Please try again later."
                    />,
                    { style: getToastStyle(), icon: <></> }
                );
            }
        },
        onError: () => {
            toast.error(
                <ToastNotification
                    title="Claim failed"
                    description="Temporary issue with the TON provider. Please try again later."
                />,
                { style: getToastStyle(), icon: <></> }
            );
        },
    });

    const selectedWallet = sortedWallets.find(w => w.id === selectedWalletId);

    const handleClaim = () => {
        claimMutation.mutate({
            amount: availableProfit * 1e9,
            investor_id: userId,
            strategy_id: Number(strategyId),
            target_wallet_address: selectedWallet?.wallet_address,
        });
    };

    return (
        <StyledBottomSheet open={isOpen} onClose={onClose}>
            <Box className="p-5" sx={{ maxHeight: '85vh', overflowY: 'auto' }}>
                <Box className="relative flex items-center justify-center w-full mb-[20px]">
                    <Typography sx={{ fontWeight: 600, fontSize: '16px', color: 'white' }}>
                        Claim rewards
                    </Typography>
                    <IconButton
                        onClick={onClose}
                        sx={{
                            p: 0,
                            color: 'white',
                            position: 'absolute',
                            right: 0,
                            top: '50%',
                            transform: 'translateY(-50%)',
                        }}
                    >
                        <CloseIcon withCircle={false} />
                    </IconButton>
                </Box>

                <Box
                    sx={{
                        backgroundColor: '#1C1C1C',
                        borderRadius: '10px',
                        padding: '16px',
                        mb: '20px',
                    }}
                >
                    <Typography sx={{ color: '#707579', fontSize: '10px', mb: '8px' }}>
                        Available to claim
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <img src={tonIcon} alt="TON" width={24} height={24} className="rounded-full" />
                        <Typography sx={{ color: 'white', fontSize: '20px', fontWeight: 600 }}>
                            {formatNumber(availableProfit, false, 2)} TON
                        </Typography>
                    </Box>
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
                        color: '#FFFFFF',
                        textTransform: 'none',
                        fontSize: '15px',
                        backgroundColor: '#717171',
                        '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
                        '&:disabled': { backgroundColor: '#454545', color: '#898989' },
                    }}
                    onClick={handleClaim}
                    disabled={claimMutation.isPending}
                >
                    {claimMutation.isPending ? 'Claiming...' : 'Claim'}
                </Button>
            </Box>
        </StyledBottomSheet>
    );
};
