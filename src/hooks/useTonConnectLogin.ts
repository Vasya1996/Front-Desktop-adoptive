import { useEffect, useState } from 'react';
import { useTonAddress, useTonConnectUI, useTonWallet } from '@tonconnect/ui-react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { retrieveLaunchParams } from "@telegram-apps/sdk-react";
import { UserServiceApi } from '@/api/userServiceApi';
import { API } from '@/api/api';
import { LocalStorageKeys } from '@/constants/localStorage';
import { useAuthStore } from '@/store/store';
import { GoogleAnalytics } from '@/services';
import toast from 'react-hot-toast';
import { TRUST_API } from '@/api/trustApi';

export const useTonConnectLogin = (withRedirect = true) => {
    const [tonConnectUI] = useTonConnectUI();
    const userFriendlyAddress = useTonAddress();
    const navigate = useNavigate();
    const { initDataRaw, initData } = retrieveLaunchParams();
    const { setIsAuthenticated } = useAuthStore();
    const [isDisconnected, setIsDisconnected] = useState(false);
    const wallet = useTonWallet();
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
        mutationFn: ({initData, username}: {initData: string, username: string}) => UserServiceApi.login({initData, username}),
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

    const createInvestorMutation = useMutation({
        mutationKey: ["create-investor"],
        mutationFn: (params: { address: string; id: number; is_trader: boolean; publickey: string }) =>
            TRUST_API.createInvestor(params),
        onError: (error) => {
            toast.error('Failed to create investor. Please try again.');
            console.error('Create investor error:', error);
        }
    });

    useEffect(() => {
        if (wallet?.account.address && wallet?.account.publicKey && userId) {
            createInvestorMutation.mutate({
                address: wallet.account?.address,
                id: userId,
                is_trader: false,
                publickey: wallet.account?.publicKey,
            });
        }
    }, [wallet, userId]);

    const userServiceConnectReferralMutation = useMutation({
        mutationKey: ["user-service-connect-referral"],
        mutationFn: ({
            referrer_link,
        }: {
            referrer_link?: string;
        }) => UserServiceApi.connectReferral(referrer_link ?? ""),
        onError: (error) => {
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
                    const { token } = await loginMutation.mutateAsync({initData: initDataRaw, username: (initData!.user as unknown as { username: string }).username});
                    if (token && userFriendlyAddress === walletAddress && isFirstLogin) {
                        setIsAuthenticated(true);
                        if (withRedirect) {
                            navigate("/");
                        }
                        return;
                    }

                    localStorage.setItem(LocalStorageKeys.userServiceToken, token);
                    const refCode = localStorage.getItem(`${LocalStorageKeys.referral_user_Id}${userId}`) || 
                                  initData?.startParam?.split("__wallet=")[0];

                    
                    try {
                        if(refCode && refCode.includes('ref_')) {
                            userServiceConnectReferralMutation.mutateAsync({
                                referrer_link: refCode,
                            });
                        }

                        if (targetAddress) {
                            await addWalletMutation.mutateAsync({
                                telegram_id: userId || 0,
                                wallet_address: userFriendlyAddress ?? walletAddress,
                            });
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
        isLoading: loginMutation.isPending || addWalletMutation.isPending,
        isConnected: !!userFriendlyAddress,
        walletAddress: userFriendlyAddress,
        targetAddress,
    };
}; 