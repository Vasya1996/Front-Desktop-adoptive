import { FC, useState, useEffect } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { Drawer } from '@mui/material';
import { WithdrawContent } from './WithdrawContent';
import { useMutation } from '@tanstack/react-query';
// import { TRUST_API } from '@/api/trustApi';
// import { PaymentKind } from '@/api/trustApi';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { SMART_API } from '@/api/smartApi';
// import { LocalStorageKeys } from '@/constants/localStorage';
import { Address } from 'ton';
import { LocalStorageKeys } from '@/constants/localStorage';

interface WithdrawDrawerProps {
    isOpen: boolean;
    onClose: () => void;
}

export const WithdrawDrawer: FC<WithdrawDrawerProps> = ({ 
    isOpen, 
    onClose, 
}) => {
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;

    const [withdrawalTokenAmount, setWithdrawalTokenAmount] = useState("xs");
    const [tonConnectUI] = useTonConnectUI();
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    const { 
        mutateAsync: createAddress, 
        data: addressData, 
        error,
    } = useMutation({
        mutationFn: () => SMART_API.createAddress(userId?.toString())
    });

    // const { mutateAsync: createStrategy } = useMutation({
    //     mutationFn: (payload: CreateStrategyPayload) => SMART_API.createStrategy(payload)
    // });

    console.log('addressData', addressData);

    useEffect(() => {
        if (isOpen && userId) {
            createAddress()
                .catch(error => {
                    console.error('Failed to create address:', error);
                });
        }
    }, [isOpen, userId]);

    useEffect(() => {
        if (addressData) {
            setLocalStorageWithEvent('deposit_address', addressData.address);
        }
        if (error) {
            console.error('Failed to create address:', error);
        }
    }, [addressData, error]);

    useEffect(() => {
        const handleResize = () => {
            const isKeyboardOpen = window.innerHeight < window.outerHeight;
            if (isKeyboardOpen) {
                setKeyboardHeight(window.outerHeight - window.innerHeight);
            } else {
                setKeyboardHeight(0);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // const createPaymentMutation = useMutation({
    //     mutationFn: TRUST_API.createPayment,
    //     onSuccess: (data) => {
    //         setLocalStorageWithEvent('paymentCreated', data.id);
    //         onClose();
    //     },
    //     onError: (error) => {
    //         console.error('Failed to create payment:', error);
    //     }
    // });

    const handleWithdraw = async () => {
        try {
            // Вызываем API для создания адреса и ждем результата
            const addressResult = await createAddress();
            toast.success(`Address created successfully: ${addressResult?.address}`, { duration: 5000 });
            
            const address = Address.parse("0:" + addressResult.address).toString();
            toast.success(`Address : ${address}`, { duration: 5000 });
            // Продолжаем выполнение только после успешного создания адреса
            if (address) {
                toast.success(`Transaction creation started: ${userId}`, { duration: 5000 });
                const sendTransactionResult = await sendTransaction(address, withdrawalTokenAmount);
                toast.success(`Transaction sent successfully: ${JSON.stringify(sendTransactionResult)}`, { duration: 5000 });
                // Создаем стратегию с правильными параметрами
                // const strategyPayload: CreateStrategyPayload = {
                //     address,
                //     investor_id: userId || -1,
                //     trader_funds: Number(withdrawalTokenAmount) || 0,
                //     trader_name: ""
                // };
                
                // Вызываем API для создания стратегии
                // const strategyResult = await createStrategy(strategyPayload);
                // console.log("Strategy created successfully:", strategyResult);
                // toast.success(`Strategy created successfully: ${strategyResult.payment_id}`, { duration: 5000 });
                // if (strategyResult && strategyResult.payment_id) {
                setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, '10');
                //     toast.success(`Payment created successfully, saved to local storage: ${strategyResult.payment_id}`, { duration: 5000 });
                // }
                
                
                // Закрываем модальное окно после успешного инвестирования
                onClose();
                toast.success("Investment successful!", { duration: 5000 });
            }
        } catch (error) {
            console.error("Investment failed:", error);
            toast.error(`Failed to invest. Please try again. ${error}`, { duration: 5000 });
        }
    };

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setWithdrawalTokenAmount("0");
        setTimeout(() => {
            onClose();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 30);
    };

    const sendTransaction = async (toAddress: string, amount: string) => {
        try {
            const amountNano = (BigInt(Math.round(Number(amount) * 1000000000))).toString();
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 600, // 10 минут
                messages: [
                    {
                        address: toAddress,
                        amount: amountNano, // конвертация в нано TON
                    }
                ]
            };
            toast.success(`Transaction sending 123 ${amount}`, { duration: 5000 });
            toast.success(`Transaction sending started ${transaction.messages[0].amount}, ${transaction.messages[0].address}`, { duration: 5000 });
            const result = await tonConnectUI.sendTransaction(transaction);
            toast.success(`Transaction sent successfully: ${result}`, { duration: 5000 });
            return result;
        } catch (error: unknown) {
            if (error instanceof Error && 'code' in error && typeof error.code === 'number') {
                if (error.code === 3) {
                    toast.error(`User rejected the transaction: ${JSON.stringify(error)}`, { duration: 5000 });
                }
                else if (error.code === 4) {
                    toast.error(`Insufficient funds: ${JSON.stringify(error)}`, { duration: 5000 });
                }
                else {
                    toast.error(`Transaction error: ${JSON.stringify(error)}`, { duration: 5000 });
                }
            } else {
                toast.error(`Transaction error: ${JSON.stringify(error)}`, { duration: 5000 });
            }
            throw error;
        }
    };

    return (
        <Drawer
            anchor="bottom"
            open={isOpen}
            onClose={handleClose}
            disableScrollLock
            PaperProps={{
                sx: {
                    backgroundColor: '#1C1C1E',
                    borderTopLeftRadius: '30px',
                    borderTopRightRadius: '30px',
                    borderTop: '1px solid #FFD235',
                    WebkitTransform: 'translate3d(0,0,0)',
                    maxHeight: `calc(100% - ${keyboardHeight}px)`,
                    position: 'fixed',
                    bottom: keyboardHeight,
                    transition: 'bottom 0.3s, max-height 0.3s'
                }
            }}
        >
            <WithdrawContent 
                onClose={onClose}
                onWithdraw={handleWithdraw}
                withdrawalTokenAmount={withdrawalTokenAmount}
                setWithdrawalTokenAmount={setWithdrawalTokenAmount}
            />
        </Drawer>
    );
}; 