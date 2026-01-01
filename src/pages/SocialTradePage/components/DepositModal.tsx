import { FC, useState, useEffect } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { ClockIcon } from '@/components/icons';
import { DepositContent } from './DepositContent';
import { useMutation } from '@tanstack/react-query';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { SMART_API, CreateStrategyPayload } from '@/api/smartApi';
import { LocalStorageKeys } from '@/constants/localStorage';
import { useNavigate } from 'react-router-dom';
import { TRUST_API } from '@/api/trustApi';
import { sendTransactionWithTimeout } from '@/utils';

interface DepositModalProps {
    isOpen: boolean;
    onClose: () => void;
    description: string;
    collateral: string;
    protocol: string;
    telegramChannel: string;
    strategyName: string;
}

export const DepositModal: FC<DepositModalProps> = ({ 
    isOpen, 
    onClose,
    description,
    collateral,
    protocol,
    telegramChannel,
    strategyName
}) => {
    const navigate = useNavigate();
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;
    const username = initData?.user?.username as string;

    const [sendTokenAmount, setSendTokenAmount] = useState<string | null>(null);
    const [tonConnectUI] = useTonConnectUI();
    
    const [isInputFocused, setIsInputFocused] = useState(false);

    const { 
        mutateAsync: createAddress, 
        data: addressData, 
        error,
    } = useMutation({
        mutationFn: () => TRUST_API.createAddress(Number(userId))
    });

    const { mutateAsync: createStrategy } = useMutation({
        mutationFn: (payload: CreateStrategyPayload) => SMART_API.createStrategy(payload)
    });

    useEffect(() => {
        if (isOpen && userId) {
            createAddress().catch(error => console.error('Failed to create address:', error));
        }
    }, [isOpen, userId]);

    useEffect(() => {
        if (addressData) {
            setLocalStorageWithEvent('deposit_address', addressData.wallet);
        }
        if (error) {
            console.error('Failed to create address:', error);
        }
    }, [addressData, error]);

    useEffect(() => {
        console.log('DepositModal isInputFocused:', isInputFocused);
    }, [isInputFocused]);

    const handleInvest = async () => {
        try {
            if (!addressData || !addressData.wallet) throw new Error('No deposit address available');
            
            // Защита от NaN
            const cleanAmount = sendTokenAmount?.replace(/,/g, '.') ?? "0";
            const numericAmount = Number(cleanAmount);
            
            if (isNaN(numericAmount) || numericAmount <= 0) {
                toast.error(
                    <ToastNotification title="Please enter a valid amount" />,
                    { style: getToastStyle(), icon: <></> }
                );
                return;
            }
            
            const address = addressData.wallet;
            const amountNano = (BigInt(Math.round(numericAmount * 1e9))).toString();
            
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 600,
                messages: [{ address, amount: amountNano, bounce: false }]
            };
            
            const strategyPayload: CreateStrategyPayload = {
                address, 
                collateral, 
                description, 
                investor_id: userId || -1, 
                protocol, 
                trader_funds: Number(amountNano), 
                trader_name: username,
                name: strategyName,
                tg_channel: telegramChannel
            };
            const strategyResult = await createStrategy(strategyPayload);
            if (strategyResult?.payment_id) {
                setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, strategyResult.payment_id);
            }
            onClose();
            console.log('Sending transaction to wallet...');
            
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            let transactionCancelled = false;
            try {
                await sendTransactionWithTimeout(tonConnectUI, transaction);
            } catch (transactionError: any) {
                console.log('Transaction error:', transactionError);
                const errorMessage = transactionError?.message?.toLowerCase() || '';
                const errorCode = transactionError?.code;
                
                if (
                    errorCode === 3 || 
                    errorMessage.includes('rejected') || 
                    errorMessage.includes('cancelled') ||
                    errorMessage.includes('cancel') ||
                    errorMessage.includes('user rejected') ||
                    errorMessage.includes('user cancelled')
                ) {
                    transactionCancelled = true;
                    toast.error(
                        <ToastNotification title="Transaction cancelled" />,
                        { style: getToastStyle(), icon: <></> }
                    );
                    return;
                } else if (errorMessage.includes('timeout')) {
                    console.log('Transaction timeout, but likely sent');
                } else {
                    throw transactionError;
                }
            }
            
            if (transactionCancelled) {
                return;
            }
            
            if (strategyResult?.payment_id) {
                setLocalStorageWithEvent(LocalStorageKeys.createStrategy, JSON.stringify({
                    amount: numericAmount,
                    name: strategyName,
                    paymentId: strategyResult.payment_id
                }));
            }
            onClose();
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            toast.success(
                <ToastNotification 
                    title="The strategy is being created."
                    description="It will appear on the leaderboard and in your strategies within 1 minute."
                    icon={<ClockIcon size={20} color="#FFD235" />}
                />,
                { 
                    duration: 8000,
                    style: getToastStyle(),
                    icon: <></>
                }
            );
            navigate("/my-strategies");
        } catch (err) {
            console.error("Investment failed:", err);
            toast.error(
                <ToastNotification title="Looks like the TON Connect is having temporary issues. Please try again shortly" />,
                { style: getToastStyle(), icon: <></> }
            );
        }
    };

    const handleActualClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setSendTokenAmount(null);
        setIsInputFocused(false);
        onClose();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleInputFocus = () => setIsInputFocused(true);
    const handleInputBlur = () => setIsInputFocused(false);

    return (
        <StyledBottomSheet
            open={isOpen}
            onClose={handleActualClose}
        >
            <DepositContent 
                onClose={handleActualClose}
                onInvest={handleInvest}
                sendTokenAmount={sendTokenAmount}
                setSendTokenAmount={setSendTokenAmount}
                canDoSwap
                collateral={collateral}
                onInputFocus={handleInputFocus}
                onInputBlur={handleInputBlur}
                isOpen={isOpen}
            />
        </StyledBottomSheet>
    );
}; 