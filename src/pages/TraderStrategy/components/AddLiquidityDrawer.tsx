import { FC, useState } from 'react';
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { Box } from '@mui/material';
import { DepositContent } from '@/pages/SocialTradePage/components/DepositContent';
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { useQuery, useMutation } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from "@/constants";
import { TRUST_API, PaymentKind, CreatePaymentPayload } from '@/api/trustApi';
// import { isMobileDevice } from '@/utils/deviceCheck'; // Uncomment import
import { LocalStorageKeys } from '@/constants/localStorage';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { retrieveLaunchParams } from '@telegram-apps/sdk';
import { StyledBottomSheet } from '@/components/ui/StyledBottomSheet';
import { sendTransactionWithTimeout } from '@/utils';

interface AddLiquidityDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    collateral: string;
    strategyAddress: string | undefined;
    strategyId: string | undefined;
    strategyName: string | undefined;
}

export const AddLiquidityDrawer: FC<AddLiquidityDrawerProps> = ({ 
    isOpen, 
    onClose, 
    collateral,
    strategyAddress,
    strategyId,
    strategyName,
}: AddLiquidityDrawerProps): JSX.Element => {
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id;

    const [sendTokenAmount, setSendTokenAmount] = useState<string | null>(null);
    const userFriendlyAddress = useTonAddress();
    const [tonConnectUI] = useTonConnectUI();
    
    // Упрощенная логика клавиатуры - только фокус и fixed значение
    // const [isInputFocused, setIsInputFocused] = useState(false);
    // const keyboardHeight = isMobileDevice() && isInputFocused ? 280 : 0;
    // const keyboardHeight = 0;

    const { data: balanceData } = useQuery({
        queryKey: ["balance", userFriendlyAddress],
        queryFn: () => TRUST_API.getBalance(userFriendlyAddress),
        enabled: !!userFriendlyAddress,
        ...CACHE_OPTIONS_FAST
    });

    // Setup mutation for createPayment
    const createPaymentMutation = useMutation({
        mutationFn: (payload: CreatePaymentPayload) => TRUST_API.createPayment(payload),
        onSuccess: (data) => {
            console.log("Payment created successfully:", data);
            toast.success(
                <ToastNotification title="Payment request created!" />,
                { style: getToastStyle(), icon: <></> }
            );
            // Optionally store payment ID or handle next steps
            // onClose(); // Close drawer on success - Now handled after transaction
        },
        onError: (error) => {
            console.error("Payment creation failed:", error);
            toast.error(
                <ToastNotification title="Failed to create payment request" description="Please try again" />,
                { style: getToastStyle(), icon: <></> }
            );
        }
    });

    const handleInvest = async () => {
        // Validate inputs
        if (!userFriendlyAddress || !userId) {
            toast.error(
                <ToastNotification title="Wallet not connected" />,
                { style: getToastStyle(), icon: <></> }
            );
            return;
        }
        if (!strategyAddress || !strategyId) {
            toast.error(
                <ToastNotification title="Strategy address not found" />,
                { style: getToastStyle(), icon: <></> }
            );
            return;
        }
        // Защита от NaN
        const cleanAmount = sendTokenAmount?.replace(/,/g, '.') ?? "0";
        const numericAmount = Number(cleanAmount);
        
        if (!sendTokenAmount || isNaN(numericAmount) || numericAmount <= 0) {
            toast.error(
                <ToastNotification title="Please enter a valid amount" />,
                { style: getToastStyle(), icon: <></> }
            );
            return;
        }
        if (!balanceData?.balance) {
            toast.error(
                <ToastNotification title="Insufficient balance" />,
                { style: getToastStyle(), icon: <></> }
            );
            return;
        }

        try {
            // Construct payload for createPayment (can be done early)
            const paymentPayload: CreatePaymentPayload = {
                address_from: userFriendlyAddress,
                address_to: strategyAddress, 
                amount: numericAmount.toString(), // API expects string
                data: {
                    strategy_id: Number(strategyId),
                    investor_id: userId as number
                }, 
                token: "TON", // Assuming TON for now, adjust if needed based on collateral
                kind: PaymentKind.STRATEGY_REFILL_DEPOSIT
            };

            // Construct transaction for TonConnect
            const amountNano = (BigInt(Math.round(numericAmount * 1e9))).toString();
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

            // Send the transaction via TonConnect with timeout
            try {
                const txResult = await sendTransactionWithTimeout(tonConnectUI, transaction);
                console.log('Transaction sent:', txResult);
                toast.success(
                    <ToastNotification title="Transaction sent successfully!" description="Processing deposit..." />,
                    { style: getToastStyle(), icon: <></> }
                );
            } catch (timeoutError) {
                // If timeout occurs, assume transaction was sent (common Telegram wallet issue)
                console.log('Transaction timeout, but likely sent');
                toast.success(
                    <ToastNotification title="Transaction sent!" description="Processing deposit..." />,
                    { style: getToastStyle(), icon: <></> }
                );
            }

            // If transaction is successful, call createPayment mutation
            const paymentResult = await createPaymentMutation.mutateAsync(paymentPayload);

            if (paymentResult && paymentResult.id) {
                setLocalStorageWithEvent(LocalStorageKeys.addLiquidity, JSON.stringify({
                    strategyId,
                    paymentId: paymentResult.id,
                    amount: numericAmount,
                    strategyName
                }));
            }
            // Success/error of createPayment is handled by its own callbacks

        } catch (error: unknown) { 
            // Handle potential errors from sendTransaction or other issues
            let errorMessage = "Looks like the TON Connect is having temporary issues. Please try again shortly";
            if (error instanceof Error) {
                // Check for common TonConnectUI error codes if available
                // Note: error structure might vary, this is an example
                if ('code' in error && typeof error.code === 'number') {
                    if (error.code === 3) { // User rejected
                        errorMessage = "Transaction rejected by user.";
                    } else if (error.code === 4) { // Insufficient funds
                        errorMessage = "Insufficient funds for transaction.";
                    }
                }
            }
            toast.error(
                <ToastNotification title={errorMessage} />,
                { style: getToastStyle(), icon: <></> }
            );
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

    return (
        <StyledBottomSheet
            open={isOpen}
            onClose={handleClose}
        >
            <Box sx={{ maxHeight: '85vh', overflowY: 'auto', overscrollBehavior: 'none' }}>
                <DepositContent 
                    onClose={handleClose}
                    onInvest={handleInvest}
                    sendTokenAmount={sendTokenAmount}
                    setSendTokenAmount={setSendTokenAmount}
                    canDoSwap
                    collateral={collateral}
                    isAddLiquidity={true}
                    isOpen={isOpen}
                />
            </Box>
        </StyledBottomSheet>
    );
};
