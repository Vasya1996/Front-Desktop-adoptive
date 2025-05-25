import { FC, useState, useMemo, useEffect } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { BottomSheet } from 'react-spring-bottom-sheet';
import 'react-spring-bottom-sheet/dist/style.css';
import { DepositContent } from './DepositContent';
import { API } from '@/api/api';
import { useQuery, useMutation } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from "@/constants";
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { SMART_API, CreateStrategyPayload } from '@/api/smartApi';
import { LocalStorageKeys } from '@/constants/localStorage';
import { useNavigate } from 'react-router-dom';
import { TRUST_API } from '@/api/trustApi';

// Global styles for react-spring-bottom-sheet customization
const bottomSheetStyles = `
  :root {
    --rsbs-bg: #1C1C1E; /* Your desired background color */
    --rsbs-handle-bg: hsla(0, 0%, 0%, 0.14); /* Default or your preference */
    --rsbs-overlay-rounded: 30px; /* Set desired border radius */
  }
  [data-rsbs-overlay] {
    border-top: 1px solid #FFD235 !important; /* Apply top border */
    /* Ensure background is applied if not already through --rsbs-bg on this element */
    /* background-color: var(--rsbs-bg) !important; */ /* Usually not needed if --rsbs-bg is respected */
  }
`;

interface DepositModalProps {
    isOpen: boolean;
    onClose: () => void;
    description: string;
    collateral: string;
    protocol: string;
}

const TOKEN_ADDRESSES = {
    'USDT': '0:b113a994b5024a16719f69139328eb759596c38a25f59028b146fecdc3621dfe',
    'TON': 'native',
    'NOT': '0:2f956143c461769579baef2e32cc2d7bc18283f40d20bb03e432cd603ac33ffc'
} as const;

export const DepositModal: FC<DepositModalProps> = ({ 
    isOpen, 
    onClose,
    description,
    collateral,
    protocol 
}) => {
    const navigate = useNavigate();
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;
    const username = initData?.user?.username as string;

    const [sendTokenAmount, setSendTokenAmount] = useState<string | null>(null);
    const userFriendlyAddress = useTonAddress();
    const [tonConnectUI] = useTonConnectUI();
    
    const [isInputFocused, setIsInputFocused] = useState(false);

    const { data: externalData } = useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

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

    const { canDoSwap } = useMemo(() => {
        const sendToken = externalData?.assets?.find(asset => 
            asset.address === TOKEN_ADDRESSES[collateral as keyof typeof TOKEN_ADDRESSES]
        );
        return { canDoSwap: sendToken?.amount ? sendToken.amount >= Number(sendTokenAmount): false };
    }, [externalData?.assets, sendTokenAmount, collateral]);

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
                trader_name: username
            };
            const strategyResult = await createStrategy(strategyPayload);
            
            if (strategyResult?.payment_id) {
                setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, strategyResult.payment_id);
            }
            onClose();
            console.log('Sending transaction to wallet...');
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
        <>
            <style>{bottomSheetStyles}</style>
            <BottomSheet
                open={isOpen}
                onDismiss={handleActualClose}
            >
                <DepositContent 
                    onClose={handleActualClose}
                    onInvest={handleInvest}
                    sendTokenAmount={sendTokenAmount}
                    setSendTokenAmount={setSendTokenAmount}
                    canDoSwap={canDoSwap}
                    collateral={collateral}
                    onInputFocus={handleInputFocus}
                    onInputBlur={handleInputBlur}
                />
            </BottomSheet>
        </>
    );
}; 