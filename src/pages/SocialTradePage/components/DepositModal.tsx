import { FC, useState, useMemo, useEffect } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import toast from "react-hot-toast";
import { Drawer } from '@mui/material';
import { DepositContent } from './DepositContent';
import { API } from '@/api/api';
import { useQuery, useMutation } from '@tanstack/react-query';
import { CACHE_OPTIONS_FAST } from "@/constants";
// import { Address } from '@ton/core';
// import { TRUST_API } from '@/api/trustApi';
// import { PaymentKind } from '@/api/trustApi';
import { setLocalStorageWithEvent } from '@/hooks/useLocalStorageSubscription';
import { SMART_API, CreateStrategyPayload } from '@/api/smartApi';
import { LocalStorageKeys } from '@/constants/localStorage';
import { useNavigate } from 'react-router-dom';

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

    const [sendTokenAmount, setSendTokenAmount] = useState("0");
    const userFriendlyAddress = useTonAddress();
    const [tonConnectUI] = useTonConnectUI();
    
    // Состояния для обработки клавиатуры
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const [initialHeight] = useState(window.innerHeight);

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
        mutationFn: () => SMART_API.createAddress(userId?.toString())
    });

    const { mutateAsync: createStrategy } = useMutation({
        mutationFn: (payload: CreateStrategyPayload) => SMART_API.createStrategy(payload)
    });

    // Создание адреса при открытии модального окна
    useEffect(() => {
        if (isOpen && userId) {
            createAddress()
                .catch(error => {
                    console.error('Failed to create address:', error);
                });
        }
    }, [isOpen, userId]);

    // Сохранение адреса в localStorage
    useEffect(() => {
        if (addressData) {
            setLocalStorageWithEvent('deposit_address', addressData.address);
        }
        if (error) {
            console.error('Failed to create address:', error);
        }
    }, [addressData, error]);

    // Отслеживаем клавиатуру через стандартное window API
    useEffect(() => {
        // Проверяем доступность Visual Viewport API
        if (window.visualViewport) {
            const handleResize = () => {
                // Используем Visual Viewport API для более точного определения клавиатуры
                const viewportHeight = window.visualViewport?.height || 0;
                const windowHeight = window.innerHeight;
                
                // Если viewport меньше window И инпут в фокусе, считаем что клавиатура открыта
                const heightDiff = windowHeight - viewportHeight;
                const isKeyboardVisible = heightDiff > 100;
                
                console.log('Keyboard detection:', { 
                    heightDiff,
                    viewportHeight,
                    windowHeight,
                    isVisible: isKeyboardVisible 
                });
                
                // Устанавливаем высоту клавиатуры с дополнительным отступом
                setKeyboardHeight(isKeyboardVisible ? heightDiff + 20 : 0);
            };
            
            window.visualViewport.addEventListener('resize', handleResize);
            return () => window.visualViewport?.removeEventListener('resize', handleResize);
        } else {
            // Запасной вариант если Visual Viewport API не доступен
            const handleResize = () => {
                
                const heightDiff = initialHeight - window.innerHeight;
                const isKeyboardVisible = heightDiff > 100;
                
                setKeyboardHeight(isKeyboardVisible ? heightDiff + 20 : 0);
            };
            
            window.addEventListener('resize', handleResize);
            return () => window.removeEventListener('resize', handleResize);
        }
    }, [initialHeight]);

    const { canDoSwap } = useMemo(() => {
        const sendToken = externalData?.assets?.find(asset => 
            asset.address === TOKEN_ADDRESSES[collateral as keyof typeof TOKEN_ADDRESSES]
        );
        const canDoSwap = sendToken?.amount ? sendToken.amount >= Number(sendTokenAmount): false;
        return { canDoSwap };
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
            if (!addressData || !addressData.address) {
                throw new Error('No deposit address available');
            }
            
            // Преобразуем адрес в правильный формат
            const rawAddress = addressData.address;
            
            console.log('rawAddress', rawAddress);
            // let formattedAddress;
            // try {
            //     // const addr = Address.parse(rawAddress);
            //     // formattedAddress = `${addr.workChain}:${addr.hash.toString('hex')}`;
            // } catch (e) {
            //     console.error('Address parsing error:', e);
            //     throw new Error('Invalid address format');
            // }

            const amountNano = (BigInt(Math.round(Number(sendTokenAmount.replace(/,/g, '.')) * 1000000000))).toString();
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 600,
                messages: [
                    {
                        address: "0QCgeDsxICBlAVGThm2vDt2fRHaE-WMvJbGDJq10JiRXXf__",
                        amount: amountNano,
                        bounce: false
                    }
                ]
            };

            const txResult = await tonConnectUI.sendTransaction(transaction);
            console.log('Transaction sent:', txResult);

            // Создаем стратегию только после успешной транзакции
            const strategyPayload: CreateStrategyPayload = {
                address: "0QCgeDsxICBlAVGThm2vDt2fRHaE-WMvJbGDJq10JiRXXf__",
                collateral: collateral,
                description: description,
                investor_id: userId || -1,
                protocol: protocol,
                trader_funds: Number(sendTokenAmount) || 0,
                trader_name: ""
            };
            
            const strategyResult = await createStrategy(strategyPayload);
            if (strategyResult && strategyResult.payment_id) {
                setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, strategyResult.payment_id);
            }
            
            onClose();
            navigate("/social-trade");
        } catch (error) {
            console.error("Investment failed:", error);
            toast.error(`Failed to invest. Please try again.`, { duration: 5000 });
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


    return (
        <Drawer
            anchor="bottom"
            open={isOpen}
            onClose={handleClose}
            BackdropProps={{
                style: {
                    overscrollBehavior: 'contain', // Запрещаем скролл на Backdrop
                    touchAction: 'none'
                },
                onTouchMove: (event) => {
                    event.preventDefault(); // Отменяем стандартное поведение скролла на Backdrop
                }
            }}
            PaperProps={{
                sx: {
                    backgroundColor: '#1C1C1E',
                    borderTopLeftRadius: '30px',
                    borderTopRightRadius: '30px',
                    borderTop: '1px solid #FFD235',
                    WebkitTransform: 'translate3d(0,0,0)',
                    maxHeight: 350,
                    height: 'auto',
                    position: 'fixed',
                    bottom: keyboardHeight > 0 ? keyboardHeight - 100 : 0,
                    transition: 'bottom 0.5s cubic-bezier(0.17, 0.67, 0.16, 0.99), max-height 0.4s ease-out, padding-bottom 0.4s ease-out',
                    overflow: 'hidden',
                    overscrollBehavior: 'none',
                    touchAction: 'none'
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
                keyboardHeight={keyboardHeight}
            />
        </Drawer>
    );
}; 