import { FC, useEffect, useState, useMemo, useCallback } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { TRUST_API } from '@/api/trustApi';
import { useLocalStorageSubscription, setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { LocalStorageKeys } from '@/constants/localStorage';
import SuccessIcon from '@/assets/images/SuccessIcon.png';
import { CloseIcon } from '@/components/icons';
import { safeRetrieveLaunchParams as retrieveLaunchParams } from '@/utils/launchParams';
import { useTonConnectModal } from '@tonconnect/ui-react';

export const DepositSuccessModal: FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [modalText, setModalText] = useState('Start a successful trade to attract followers');
    const paymentId = useLocalStorageSubscription(LocalStorageKeys.paymentCreated);
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id;

    const queryClient = useQueryClient();

    const addLiquidityData = useLocalStorageSubscription(LocalStorageKeys.addLiquidity);
    const createStrategyData = useLocalStorageSubscription(LocalStorageKeys.createStrategy);

    // Memoized parsing of addLiquidityData and createStrategyData with error handling
    const { addLiquidityStrategyId, addLiquidityPaymentId, addLiquidityAmount, addLiquidityName, isCreator } = useMemo(() => {
        let strategyId: string | null = null;
        let paymentId: string | null = null;
        let amount: string | null = null;
        let name: string | null = null;
        let creator: boolean = false;

        // Try to get data from addLiquidity first, then from createStrategy
        const dataSource = addLiquidityData || createStrategyData;

        if (dataSource) {
            try {
                const parsed = typeof dataSource === 'string'
                    ? JSON.parse(dataSource)
                    : dataSource;

                // Handle both old format (string) and new format (object)
                if (typeof parsed === 'object' && parsed !== null) {
                    strategyId = parsed.strategyId || null;
                    paymentId = parsed.paymentId || null;
                    amount = parsed.amount || null;
                    name = parsed.name || null;
                    creator = parsed.isCreator || false;
                } else if (typeof parsed === 'string') {
                    strategyId = parsed;
                }
            } catch (error) {
                // Fallback to old behavior if parsing fails
                strategyId = typeof dataSource === 'string' ? dataSource : null;
            }
        }

        return { addLiquidityStrategyId: strategyId, addLiquidityPaymentId: paymentId, addLiquidityAmount: amount, addLiquidityName: name, isCreator: creator };
    }, [addLiquidityData, createStrategyData]);

    const paymentIdForQuery = addLiquidityPaymentId || paymentId;


    const { data: paymentStatus } = useQuery({
        queryKey: useMemo(() => ['paymentStatus', paymentIdForQuery], [paymentIdForQuery]),
        queryFn: useCallback(() => TRUST_API.getPaymentStatus(paymentIdForQuery || ''), [paymentIdForQuery]),
        enabled: !!paymentIdForQuery,
        refetchInterval: 10000,
        staleTime: 0,
    });
    const { state } = useTonConnectModal();

    useEffect(() => {
        if (paymentStatus?.status === 'confirmed' && state.status === 'closed') {
            setIsOpen(true);
            // Устанавливаем правильный текст на основе addLiquidityStrategyId и isCreator
            setModalText(addLiquidityStrategyId && !isCreator ? 'Just wait for the trader to start a new trade' : 'Start a successful trade to attract followers');
        }
    }, [paymentStatus, state.status, addLiquidityStrategyId, isCreator]);

    useEffect(() => {
        if (isOpen && state.status === 'closed') {
            setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ['investorData'] });
                queryClient.invalidateQueries({ queryKey: ['strategyList'] });
                queryClient.invalidateQueries({ queryKey: ['strategy', addLiquidityStrategyId] });
                queryClient.invalidateQueries({ queryKey: ['investorStrategyData', userId, addLiquidityStrategyId] });
                queryClient.invalidateQueries({ queryKey: ['withdrawBalance', userId, addLiquidityStrategyId] });
            }, 10000);
        }
    }, [isOpen, addLiquidityStrategyId, queryClient, userId, state.status]);

    const handleClose = useCallback(() => {
        setIsOpen(false);
        setModalText('Start a successful trade to attract followers');
        // Сбрасываем кэш только после успешного payment — при закрытии модалки инвaалидируем ключи для актуальных данных
        if (addLiquidityStrategyId) {
            queryClient.invalidateQueries({ queryKey: ['investorData'] });
            queryClient.invalidateQueries({ queryKey: ['strategyList'] });
            queryClient.invalidateQueries({ queryKey: ['strategy', addLiquidityStrategyId] });
            if (userId != null) {
                queryClient.invalidateQueries({ queryKey: ['investorStrategyData', userId, addLiquidityStrategyId] });
                queryClient.invalidateQueries({ queryKey: ['withdrawBalance', userId, addLiquidityStrategyId] });
            }
        }
        setLocalStorageWithEvent(LocalStorageKeys.addLiquidity, '');
        setLocalStorageWithEvent(LocalStorageKeys.createStrategy, '');
        setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, '');
    }, [addLiquidityStrategyId, userId, queryClient]);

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
                    <><span style={{ color: '#0097EA'}}>{addLiquidityAmount}</span>{' TON deposited to '}<span style={{ color: '#0097EA'}}>{addLiquidityName}</span>{'!'}</><br/>{modalText}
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