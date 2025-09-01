import { FC, useEffect, useState } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { useLocalStorageSubscription, setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { LocalStorageKeys } from '@/constants/localStorage';
import SuccessIcon from '@/assets/images/SuccessIcon.png';
import { CloseIcon } from '@/components/icons';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useTonConnectModal } from '@tonconnect/ui-react';

export const DepositSuccessModal: FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const paymentId = useLocalStorageSubscription(LocalStorageKeys.paymentCreated);
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id;

    const queryClient = useQueryClient();

    const addLiquidityStrategyId = useLocalStorageSubscription(LocalStorageKeys.addLiquidity);

    const { data: paymentStatus } = useQuery({
        queryKey: ['paymentStatus', paymentId],
        queryFn: () => TRUST_API.getPaymentStatus(paymentId || ''),
        enabled: !!paymentId,
        refetchInterval: 10000,
        staleTime: 0,
    });
    const { state } = useTonConnectModal();

    useEffect(() => {
        if (paymentStatus?.status === 'confirmed' && state.status === 'closed') {
            setIsOpen(true);
        }
    }, [paymentStatus, state.status]);

    useEffect(() => {
        if (isOpen && state.status === 'closed') {
            setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, '');
            setLocalStorageWithEvent(LocalStorageKeys.addLiquidity, '');
            setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ['investorData'] });
                queryClient.invalidateQueries({ queryKey: ['strategyList'] });
                queryClient.invalidateQueries({ queryKey: ['strategy', addLiquidityStrategyId] });
                queryClient.invalidateQueries({ queryKey: ['investorStrategyData', userId, addLiquidityStrategyId] });
            }, 10000);
        }
    }, [isOpen, addLiquidityStrategyId, queryClient, userId, state.status]);

    const handleClose = () => {
        setIsOpen(false);
        setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, '');
        setLocalStorageWithEvent(LocalStorageKeys.addLiquidity, '');
    };

    return (
        <StyledBottomSheet
            open={isOpen}
            onClose={handleClose}
        >
        <Box className="p-5" sx={{ maxHeight: '85vh', overflowY: 'auto'}}>
            <Box className="relative flex flex-col items-center mb-4">
                <img 
                    src={SuccessIcon}
                    alt="Success Icon" 
                    width={100} 
                    height={100}
                    className="mb-[10px]"
                />
                <IconButton 
                    onClick={handleClose} 
                    sx={{ 
                        p: 0, 
                        color: 'white',
                        position: 'absolute',
                        right: "12px",
                        top: "-4px",
                    }}
                >
                    <CloseIcon withCircle={false} />
                </IconButton>
            </Box>

            <Box className="mb-[50px]">
                <Typography 
                    sx={{ 
                        color: 'white',
                        fontSize: '15px',
                        textAlign: 'center',
                        fontWeight: 500,
                        fontFamily: 'Roboto, sans-serif'
                    }}
                >
                    All ready to go!<br/>{addLiquidityStrategyId ? 'Just wait for the trader to start a new trade' : 'Start a successful trade to attract followers'}
                </Typography>
            </Box>
                <button 
                    className="w-full h-[40px] bg-[#FFD235] text-black rounded-xl font-medium text-[17px] mb-[20px] disabled:opacity-50"
                    onClick={handleClose}
                >
                    Yeah!
                </button>
            </Box>
        </StyledBottomSheet>
    );
}; 