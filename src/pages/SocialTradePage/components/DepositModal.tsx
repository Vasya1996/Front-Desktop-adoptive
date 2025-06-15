import { FC, useState, useEffect } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { DepositContent } from './DepositContent';
import { useMutation } from '@tanstack/react-query';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { SMART_API, CreateStrategyPayload } from '@/api/smartApi';
import { LocalStorageKeys } from '@/constants/localStorage';
import { useNavigate } from 'react-router-dom';
import { TRUST_API } from '@/api/trustApi';

interface DepositModalProps {
    isOpen: boolean;
    onClose: () => void;
    description: string;
    collateral: string;
    protocol: string;
    telegramChannel: string;
}

export const DepositModal: FC<DepositModalProps> = ({ 
    isOpen, 
    onClose,
    description,
    collateral,
    protocol,
    telegramChannel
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
            const address = addressData.wallet;
            const amountNano = (BigInt(Math.round(Number(sendTokenAmount?.replace(/,/g, '.') ?? "0") * 1e9))).toString();
            
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 600,
                messages: [{ address, amount: amountNano, bounce: false }]
            };
            
            const strategyPayload: CreateStrategyPayload = {
                address, collateral, description, 
                investor_id: userId || -1, protocol, 
                trader_funds: Number(sendTokenAmount) || 0, 
                trader_name: username,
                telegram_channel: telegramChannel
            };
            toast.success(`Deposit successful : ${JSON.stringify(strategyPayload)}`, { duration: 10000 });
            const strategyResult = await createStrategy(strategyPayload);
            
            toast.success(`Deposit-- : ${JSON.stringify(strategyResult)}`, { duration: 10000 });
            toast.success(`address-- : ${JSON.stringify(address)}`, { duration: 10000 });
            if (strategyResult?.payment_id) {
                setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, strategyResult.payment_id);
            }
            onClose();
            console.log('Sending transaction to wallet...');
            
            // Add a 3-second delay
            await new Promise(resolve => setTimeout(resolve, 3000));

            await tonConnectUI.sendTransaction(transaction);
            toast.success(`Deposit successful`, { duration: 5000 });
            navigate("/social-trade");
        } catch (err) {
            console.error("Investment failed:", err);
            toast.error(`Failed to invest. Please try again ${JSON.stringify(err)}`, { duration: 5000 });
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
            />
        </StyledBottomSheet>
    );
}; 