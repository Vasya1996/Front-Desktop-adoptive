import { FC, useState, useMemo } from 'react';
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { Drawer } from '@mui/material';
import { DepositContent } from '@/pages/SocialTradePage/components/DepositContent';
import { API } from '@/api/api';
import { useQuery, useMutation } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from "@/constants";
import { TRUST_API, PaymentKind, CreatePaymentPayload } from '@/api/trustApi';
// import { isMobileDevice } from '@/utils/deviceCheck'; // Uncomment import
import { LocalStorageKeys } from '@/constants/localStorage';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { retrieveLaunchParams } from '@telegram-apps/sdk';

interface AddLiquidityDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    collateral: string;
    strategyAddress: string | undefined;
    strategyId: string | undefined;
}

const TOKEN_ADDRESSES = {
    'USDT': '0:b113a994b5024a16719f69139328eb759596c38a25f59028b146fecdc3621dfe',
    'TON': 'native',
    'NOT': '0:2f956143c461769579baef2e32cc2d7bc18283f40d20bb03e432cd603ac33ffc'
} as const;

export const AddLiquidityDrawer: FC<AddLiquidityDrawerProps> = ({ 
    isOpen, 
    onClose, 
    collateral,
    strategyAddress,
    strategyId,
}: AddLiquidityDrawerProps): JSX.Element => {
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id;

    const [sendTokenAmount, setSendTokenAmount] = useState<string | null>(null);
    const userFriendlyAddress = useTonAddress();
    const [tonConnectUI] = useTonConnectUI();
    
    // Упрощенная логика клавиатуры - только фокус и fixed значение
    // const [isInputFocused, setIsInputFocused] = useState(false);
    // const keyboardHeight = isMobileDevice() && isInputFocused ? 280 : 0;
    const keyboardHeight = 0;

    const { data: externalData } = useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

    const { canDoSwap } = useMemo(() => {
        const sendToken = externalData?.assets?.find(asset => 
            asset.address === TOKEN_ADDRESSES[collateral as keyof typeof TOKEN_ADDRESSES]
        );
        const canDoSwap = sendToken?.amount ? sendToken.amount >= Number(sendTokenAmount): false;
        return { canDoSwap };
    }, [externalData?.assets, sendTokenAmount, collateral]);

    // Setup mutation for createPayment
    const createPaymentMutation = useMutation({
        mutationFn: (payload: CreatePaymentPayload) => TRUST_API.createPayment(payload),
        onSuccess: (data) => {
            console.log("Payment created successfully:", data);
            toast.success("Payment request created!", { duration: 5000 });
            // Optionally store payment ID or handle next steps
            // onClose(); // Close drawer on success - Now handled after transaction
        },
        onError: (error) => {
            console.error("Payment creation failed:", error);
            toast.error(`Failed to create payment request. ${error}`, { duration: 5000 });
        }
    });

    const handleInvest = async () => {
        // Validate inputs
        if (!userFriendlyAddress || !userId) {
            toast.error("Wallet not connected.");
            return;
        }
        if (!strategyAddress || !strategyId) {
            toast.error("Strategy address not found.");
            return;
        }
        if (!sendTokenAmount || Number(sendTokenAmount) <= 0) {
            toast.error("Please enter a valid amount.");
            return;
        }
        if (!canDoSwap) {
            toast.error("Insufficient balance.");
            return;
        }

        try {
            // Construct payload for createPayment (can be done early)
            const paymentPayload: CreatePaymentPayload = {
                address_from: userFriendlyAddress,
                address_to: strategyAddress, 
                amount: sendTokenAmount, // API expects string
                data: {
                    strategy_id: Number(strategyId),
                    investor_id: userId as number
                }, 
                token: "TON", // Assuming TON for now, adjust if needed based on collateral
                kind: PaymentKind.STRATEGY_REFILL_DEPOSIT
            };

            // Construct transaction for TonConnect
            const amountNano = (BigInt(Math.round(Number(sendTokenAmount.replace(/,/g, '.')) * 1e9))).toString();
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 600, // 10 minutes
                messages: [
                    {
                        address: strategyAddress, // Send to strategy deposit address
                        amount: amountNano, 
                        // bounce: false // Optional: consider if bounce is needed
                    }
                ]
            };

            // Close the drawer first (like in DepositModal)
            onClose();

            // Send the transaction via TonConnect
            console.log('Sending transaction to wallet...', transaction);
            const txResult = await tonConnectUI.sendTransaction(transaction);
            console.log('Transaction sent:', txResult);
            toast.success("Transaction sent successfully! Processing deposit...", { duration: 4000 });

            // If transaction is successful, call createPayment mutation
            const paymentResult = await createPaymentMutation.mutateAsync(paymentPayload);

            if (paymentResult && paymentResult.id) {
                setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, paymentResult.id);
                setLocalStorageWithEvent(LocalStorageKeys.addLiquidity, strategyId);
            }
            // Success/error of createPayment is handled by its own callbacks

        } catch (error: unknown) { 
            // Handle potential errors from sendTransaction or other issues
            console.error("Investment process failed:", error);
            let errorMessage = "Failed to process deposit.";
            if (error instanceof Error) {
                // Check for common TonConnectUI error codes if available
                // Note: error structure might vary, this is an example
                if ('code' in error && typeof error.code === 'number') {
                    if (error.code === 3) { // User rejected
                        errorMessage = "Transaction rejected by user.";
                    } else if (error.code === 4) { // Insufficient funds
                        errorMessage = "Insufficient funds for transaction.";
                    }
                } else {
                   errorMessage = `Error: ${error.message}`; 
                }
            }
            toast.error(`${errorMessage} Please try again.`, { duration: 5000 });
            // Consider reopening the drawer if the transaction fails? 
            // Reopening is not done in DepositModal example, so skipping here too.
        }
    };

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setSendTokenAmount(null);
        setTimeout(() => {
            onClose();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 30);
    };

    const handleInputFocus = () => {
        // setIsInputFocused(true);
    };
    
    const handleInputBlur = () => {
        // setIsInputFocused(false);
    };

    return (
        <Drawer
            anchor="bottom"
            open={isOpen}
            onClose={handleClose}
            disableScrollLock
            BackdropProps={{
                style: {
                    overscrollBehavior: 'contain', // Запрещаем скролл на Backdrop
                    touchAction: 'none'
                },
                onTouchMove: (event) => {
                    event.preventDefault() // Отменяем стандартное поведение скролла на Backdrop
                }
            }}
            PaperProps={{
                sx: {
                    backgroundColor: '#1C1C1E',
                    borderTopLeftRadius: '30px',
                    borderTopRightRadius: '30px',
                    borderTop: '1px solid #FFD235',
                    WebkitTransform: 'translate3d(0,0,0)',
                    height: 'auto',
                    position: 'fixed',
                    bottom: keyboardHeight,
                    transition: 'bottom 0.3s ease, max-height 0.3s ease',
                    overflow: 'hidden',
                    overscrollBehavior: 'none'
                }
            }}
        >
            <DepositContent 
                onClose={onClose}
                onInvest={handleInvest}
                sendTokenAmount={sendTokenAmount}
                setSendTokenAmount={setSendTokenAmount}
                canDoSwap={canDoSwap}
                collateral={collateral}
                isAddLiquidity={true}
                onInputFocus={handleInputFocus}
                onInputBlur={handleInputBlur}
            />
        </Drawer>
    );
};
