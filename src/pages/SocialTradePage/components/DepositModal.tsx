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
import { TRUST_API } from '@/api/trustApi';

interface DepositModalProps {
    isOpen: boolean;
    onClose: () => void;
    onOpen: () => void;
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
    onOpen,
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
    
    // Упрощенная логика клавиатуры - только фокус и fixed значение
    const [isInputFocused, setIsInputFocused] = useState(false);
    const keyboardHeight = isInputFocused ? 280 : 0;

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
            setLocalStorageWithEvent('deposit_address', addressData.wallet);
        }
        if (error) {
            console.error('Failed to create address:', error);
        }
    }, [addressData, error]);

    // Для отладки
    useEffect(() => {
        console.log('DepositModal isInputFocused:', isInputFocused, 'keyboardHeight:', keyboardHeight);
    }, [isInputFocused, keyboardHeight]);

    const { canDoSwap } = useMemo(() => {
        const sendToken = externalData?.assets?.find(asset => 
            asset.address === TOKEN_ADDRESSES[collateral as keyof typeof TOKEN_ADDRESSES]
        );
        const canDoSwap = sendToken?.amount ? sendToken.amount >= Number(sendTokenAmount): false;
        return { canDoSwap };
    }, [externalData?.assets, sendTokenAmount, collateral]);

    const handleInvest = async () => {
        try {
            if (!addressData || !addressData.wallet) {
                throw new Error('No deposit address available');
            }
            
            // Сохраняем необходимые данные для использования после закрытия модального окна
            const address = addressData.wallet;
            const amount = sendTokenAmount;
            const amountNano = (BigInt(Math.round(Number(amount?.replace(/,/g, '.') ?? "0") * 1000000000))).toString();
            
            // Формируем транзакцию заранее
            const transaction = {
                validUntil: Math.floor(Date.now() / 1000) + 600,
                messages: [
                    {
                        address,
                        amount: amountNano,
                        bounce: false
                    }
                ]
            };
            
            // Сохраняем данные для создания стратегии
            const strategyPayload: CreateStrategyPayload = {
                address,
                collateral: collateral,
                description: description,
                investor_id: userId || -1,
                protocol: protocol,
                trader_funds: Number(amount) || 0,
                trader_name: username
            };
            
            // Сначала закрываем текущее модальное окно, чтобы избежать перекрытия
            onClose();
            
            // Задержка перед открытием окна кошелька
            await new Promise(resolve => setTimeout(resolve, 300));
            
            console.log('Opening TonConnect wallet...');
            // Если не подключен - открываем модальное окно подключения
            if (!tonConnectUI.connected) {
                await tonConnectUI.openModal();
                // Даем время на подключение
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                // Проверяем, успешно ли подключились
                if (!tonConnectUI.connected) {
                    throw new Error('Wallet connection failed. Please try again.');
                }
            }
            
            // Отправляем транзакцию
            console.log('Sending transaction to wallet...');
            const txResult = await tonConnectUI.sendTransaction(transaction);
            console.log('Transaction sent:', txResult);
            
            // Создаем стратегию
            const strategyResult = await createStrategy(strategyPayload);
            toast.success(`Deposit successful`, { duration: 5000 });
            if (strategyResult && strategyResult.payment_id) {
                setLocalStorageWithEvent(LocalStorageKeys.paymentCreated, strategyResult.payment_id);
            }
            
            // Переходим на страницу социальной торговли
            navigate("/social-trade");
        } catch (error) {
            console.error("Investment failed:", error);
            toast.error(`Failed to invest. Please try again ${JSON.stringify(error)}`, { duration: 5000 });
            onOpen();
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
        setIsInputFocused(true);
    };
    
    const handleInputBlur = () => {
        setIsInputFocused(false);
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
                    height: 'auto',
                    transition: 'bottom 0.3s ease, max-height 0.3s ease',
                    overflow: 'hidden',
                    overscrollBehavior: 'none',
                    position: 'fixed',
                    bottom: keyboardHeight,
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
                onInputFocus={handleInputFocus}
                onInputBlur={handleInputBlur}
            />
        </Drawer>
    );
}; 