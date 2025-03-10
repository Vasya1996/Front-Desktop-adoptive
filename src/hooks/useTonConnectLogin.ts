import { useEffect, useState } from 'react';
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { retrieveLaunchParams } from "@telegram-apps/sdk-react";
import { UserServiceApi } from '@/api/userServiceApi';
import { API } from '@/api/api';
import { LocalStorageKeys } from '@/constants/localStorage';
import { useAuthStore } from '@/store/store';
import { GoogleAnalytics } from '@/services';
import toast from 'react-hot-toast';

export const useTonConnectLogin = (withRedirect = true) => {
    const [tonConnectUI] = useTonConnectUI();
    const userFriendlyAddress = useTonAddress();
    const navigate = useNavigate();
    const { initDataRaw, initData } = retrieveLaunchParams();
    const { setIsAuthenticated } = useAuthStore();
    const [isDisconnected, setIsDisconnected] = useState(false);
    const userId = initData?.user?.id;
    const targetAddress = initData?.startParam?.split("__wallet=")[1];

    const [walletAddress, setWalletAddress] = useState(() =>
        localStorage.getItem(LocalStorageKeys.user_service_wallet_address)
    );

    const [isFirstLogin, setIsFirstLogin] = useState(
        () => localStorage.getItem(LocalStorageKeys.firstLogin) === "true"
    );

    const loginMutation = useMutation({
        mutationKey: ["login"],
        mutationFn: (initData: string) => UserServiceApi.login(initData),
        onError: (error) => {
            toast.error('Failed to login. Please try again.');
            console.error('Login error:', error);
        }
    });

    const addWalletMutation = useMutation({
        mutationKey: ["add-wallet"],
        mutationFn: (params: { telegram_id: number; wallet_address: string }) =>
            API.addWallet(params.telegram_id, params.wallet_address),
        onError: (error) => {
            toast.error('Failed to add wallet. Please try again.');
            console.error('Add wallet error:', error);
        }
    });

    const userServiceAddWalletMutation = useMutation({
        mutationKey: ["user-service-add-wallet"],
        mutationFn: ({
            walletAddress,
            referrer_link,
        }: {
            walletAddress: string;
            referrer_link?: string;
        }) => UserServiceApi.addWallet(walletAddress, referrer_link),
        onError: (error) => {
            toast.error('Failed to add wallet to user service. Please try again.');
            console.error('User service add wallet error:', error);
        }
    });

    useEffect(() => {
        const walletAddress = localStorage.getItem(
            LocalStorageKeys.user_service_wallet_address
        );
        if (!walletAddress && !isDisconnected && !isFirstLogin) {
            tonConnectUI?.disconnect();
            setIsDisconnected(true);
        } else {
            setIsDisconnected(true);
        }
    }, [isDisconnected]);

    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        if (isDisconnected && !userFriendlyAddress) {
            timeoutId = setTimeout(() => {
                localStorage.removeItem(LocalStorageKeys.user_service_wallet_address);
                setWalletAddress(null);
                tonConnectUI?.disconnect();
                toast.error('Connection timeout. Please try again.');
            }, 30000);
        }

        if (userFriendlyAddress && initDataRaw && isDisconnected) {
            (async () => {
                try {
                    const { token } = await loginMutation.mutateAsync(initDataRaw);
                    if (token && userFriendlyAddress === walletAddress && isFirstLogin) {
                        setIsAuthenticated(true);
                        if (withRedirect) {
                            navigate("/");
                            toast.success('Successfully logged in!');
                        }
                        return;
                    }

                    localStorage.setItem(LocalStorageKeys.userServiceToken, token);
                    const refCode = localStorage.getItem(`${LocalStorageKeys.referral_user_Id}${userId}`) || 
                                  initData?.startParam?.split("__wallet=")[0];

                    try {
                        if (targetAddress) {
                            await Promise.all([
                                userServiceAddWalletMutation.mutateAsync({
                                    walletAddress: userFriendlyAddress,
                                    referrer_link: refCode,
                                }),
                                addWalletMutation.mutateAsync({
                                    telegram_id: userId || 0,
                                    wallet_address: userFriendlyAddress ?? walletAddress,
                                }),
                            ]);
                        }

                        setIsFirstLogin(true);
                        localStorage.setItem(
                            LocalStorageKeys.user_service_wallet_address,
                            userFriendlyAddress
                        );
                        localStorage.setItem(LocalStorageKeys.firstLogin, "true");
                        setIsAuthenticated(true);
                        toast.success('Wallet connected successfully!');

                        if (withRedirect) {
                            navigate("/");
                        }
                    } catch (error) {
                        toast.error('Failed to setup wallet. Please try again.');
                        console.error('Wallet setup error:', error);
                        throw error;
                    }
                } catch (err) {
                    tonConnectUI?.disconnect();
                    console.error('Login error:', err);
                    toast.error('Authentication failed. Please try again.');
                }
            })();
        }

        return () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        };
    }, [userFriendlyAddress, initDataRaw, walletAddress, isDisconnected, withRedirect, navigate]);

    const connectWallet = () => {
        try {
            GoogleAnalytics.openConnectWallet();
            tonConnectUI.openModal();
        } catch (error) {
            console.error('Connect wallet error:', error);
            toast.error('Failed to open wallet connection. Please try again.');
        }
    };

    return {
        connectWallet,
        isLoading: loginMutation.isPending || userServiceAddWalletMutation.isPending || addWalletMutation.isPending,
        isConnected: !!userFriendlyAddress,
        walletAddress: userFriendlyAddress,
        targetAddress,
    };
}; 