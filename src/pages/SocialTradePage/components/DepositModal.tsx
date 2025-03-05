import { FC, useState, useMemo, useEffect } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { Drawer } from '@mui/material';
import { DepositContent } from './DepositContent';
import { API } from '@/api/api';
import { useQuery, useMutation } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from "@/constants";
// import { TRUST_API } from '@/api/trustApi';
// import { PaymentKind } from '@/api/trustApi';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { SMART_API, CreateStrategyPayload } from '@/api/smartApi';
import { LocalStorageKeys } from '@/constants/localStorage';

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
    const { initData } = retrieveLaunchParams();
    const userId = initData?.user?.id as number;
    const username = initData?.user?.username as string;

    const [sendTokenAmount, setSendTokenAmount] = useState("");
    const userFriendlyAddress = useTonAddress();
    const [tonConnectUI] = useTonConnectUI();

    const { data: externalData } = useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        ...CACHE_OPTIONS_FAST
    });

    const { 
        mutateAsync: createAddress, 
        data: addressData, 
        error,
    } = useMutation({
        mutationFn: () => SMART_API.createAddress(userId?.toString())
    });

    const { mutateAsync: createStrategy } = useMutation({
        mutationFn: (payload: CreateStrategyPayload) => SMART_API.createStrategy(payload)
    });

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

    const { amount, canDoSwap, price } = useMemo(() => {
        const sendToken = externalData?.assets?.find(asset => 
            asset.address === TOKEN_ADDRESSES[collateral as keyof typeof TOKEN_ADDRESSES]
        );
        const amount = sendToken?.amount ? +sendToken.amount / Math.pow(10, +(sendToken?.decimals ?? 0)) : 0;
        const canDoSwap = amount ? amount >= Number(sendTokenAmount): false;
        const price = sendToken?.price_usd;
        return { amount, canDoSwap, price };
    }, [externalData?.assets, sendTokenAmount, collateral]);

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

    const handleInvest = async () => {
        try {
            // Вызываем API для создания адреса и ждем результата
            const addressResult = await createAddress();
            toast.success(`Address created successfully: ${addressResult?.address}`);
            
            // Продолжаем выполнение только после успешного создания адреса
            if (addressResult) {
                const sendTransactionResult = await sendTransaction(addressResult.address, sendTokenAmount);
                toast.success(`Transaction sent successfully: ${JSON.stringify(sendTransactionResult)}`);
                // Создаем стратегию с правильными параметрами
                const strategyPayload: CreateStrategyPayload = {
                    address: addressData?.address || "",
                    collateral: collateral,
                    description: description,
                    investor_id: userId || -1,
                    protocol: protocol,
                    trader_funds: Number(sendTokenAmount) || 0,
                    trader_name: ""
                };
                
                // Вызываем API для создания стратегии
                const strategyResult = await createStrategy(strategyPayload);
                console.log("Strategy created successfully:", strategyResult);
                toast.success(`Strategy created successfully: ${strategyResult.payment_id}`);
                if (strategyResult && strategyResult.payment_id) {
                    setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, strategyResult.payment_id);
                    toast.success(`Payment created successfully, saved to local storage: ${strategyResult.payment_id}`);
                }
                
                
                // Закрываем модальное окно после успешного инвестирования
                onClose();
                toast.success("Investment successful!");
            }
        } catch (error) {
            console.error("Investment failed:", error);
            toast.error(`Failed to invest. Please try again. ${error}`);
        }
    };

    const handleClose = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setSendTokenAmount("0");
        setTimeout(() => {
            onClose();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 30);
    };

    const sendTransaction = async (toAddress: string, amount: string) => {
        try {
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 600, // 10 минут
                messages: [
                    {
                        address: toAddress,
                        amount: (Number(amount) * 1_000_000_000).toString(), // конвертация в нано TON
                    }
                ]
            };

            const result = await tonConnectUI.sendTransaction(transaction);
            toast.success(`Transaction sent successfully: ${result}`);
            return result;
        } catch (error: unknown) {
            if (error instanceof Error && 'code' in error && typeof error.code === 'number') {
                if (error.code === 3) {
                    toast.error('User rejected the transaction');
                }
                else if (error.code === 4) {
                    toast.error('Insufficient funds');
                }
                else {
                    toast.error('Transaction error');
                }
            } else {
                toast.error('Transaction error');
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
                    WebkitTransform: 'translate3d(0,0,0)'
                }
            }}
        >
            <DepositContent 
                onClose={onClose}
                onInvest={handleInvest}
                amount={amount}
                sendTokenAmount={sendTokenAmount}
                setSendTokenAmount={setSendTokenAmount}
                canDoSwap={canDoSwap}
                description={description}
                collateral={collateral}
                protocol={protocol}
                price={price ?? 0}
                isLoadingAddress={!addressData?.address}
            />
        </Drawer>
    );
}; 