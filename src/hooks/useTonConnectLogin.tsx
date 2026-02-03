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
import { ToastNotification, getToastStyle } from '@/components/ui/ToastNotification';
import { TRUST_API } from '@/api/trustApi';
import { authenticateWithTrust } from '@/utils/trustAuth';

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

    // Add loading state for connection initialization
    const [isConnectionInitialized, setIsConnectionInitialized] = useState(false);
    
    // Add ref to track if we've already created investor for this session
    const investorCreatedRef = useState(() => ({ value: false }))[0];
    const authAttemptedRef = useState(() => ({ value: false }))[0];

    const loginMutation = useMutation({
        mutationKey: ["login"],
        mutationFn: ({initData, username, ref_code}: {initData: string, username: string, ref_code?: string}) => UserServiceApi.login({initData, username, ref_code}),
    });

    const addWalletMutation = useMutation({
        mutationKey: ["add-wallet"],
        mutationFn: (params: { telegram_id: number; wallet_address: string }) =>
            API.addWallet(params.telegram_id, params.wallet_address),
    });

    const createInvestorMutation = useMutation({
        mutationKey: ["create-investor"],
        mutationFn: (params: { address: string; id: number; is_trader: boolean; publickey: string }) =>
            TRUST_API.createInvestor(params),
        onError: (error) => {
            console.error('Create investor error:', error);
        }
    });

    useEffect(() => {
        if (wallet?.account.address && wallet?.account.publicKey && userId) {
            if (!investorCreatedRef.value) {
                investorCreatedRef.value = true;
                createInvestorMutation.mutate({
                    address: wallet.account?.address,
                    id: userId,
                    is_trader: false,
                    publickey: wallet.account?.publicKey,
                });
            }

            const storedWallet = localStorage.getItem(LocalStorageKeys.user_service_wallet_address);
            if (tonConnectUI && storedWallet && !authAttemptedRef.value) {
                authAttemptedRef.value = true;

                authenticateWithTrust({
                    userId,
                    strategyId: 0,
                    tonConnectUI,
                }).catch((error) => {
                    console.error('Trust auth failed for returning user:', error);
                });
            }
        }
    }, [wallet, userId, tonConnectUI]);

    // Initialize connection state
    useEffect(() => {
        // Small delay to prevent UI flicker
        const timer = setTimeout(() => {
            setIsConnectionInitialized(true);
        }, 100);

        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        const walletAddress = localStorage.getItem(
            LocalStorageKeys.user_service_wallet_address
        );
        if (!walletAddress && !isDisconnected && !isFirstLogin) {
            tonConnectUI?.disconnect();
            localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
            localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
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
                localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
                localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
            }, 30000);
        }

        if (userFriendlyAddress && initDataRaw && isDisconnected && initData?.user?.username) {
            (async () => {
                try {
                    const refCode = initData?.startParam?.includes('ref_') ? initData?.startParam?.split("__wallet=")[0] : undefined;

                    const { token } = await loginMutation.mutateAsync({initData: initDataRaw, username: (initData!.user as unknown as { username: string }).username, ref_code: refCode});
                    if (token && userFriendlyAddress === walletAddress && isFirstLogin) {
                        setIsAuthenticated(true);
                        if (withRedirect) {
                            navigate("/");
                        }
                        return;
                    }

                    localStorage.setItem(LocalStorageKeys.userServiceToken, token);
                    
                    try {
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

                        let trustAuthSuccess = false;
                        if (userId && tonConnectUI) {
                            try {
                                await authenticateWithTrust({
                                    userId,
                                    strategyId: 0,
                                    tonConnectUI,
                                });
                                trustAuthSuccess = true;
                            } catch (trustAuthError: any) {
                                console.error('Trust authentication failed:', trustAuthError);
                                const errorMessage = trustAuthError?.message || 'Unknown error';
                                if (errorMessage.includes('ton_proof')) {
                                    console.warn('Wallet connected without ton_proof. Some features may not work.');
                                }
                            }
                        }

                        setIsAuthenticated(true);
                        
                        if (trustAuthSuccess) {
                            toast.success(
                                <ToastNotification title="Wallet connected successfully!" />,
                                { style: getToastStyle(), icon: <></> }
                            );
                        } else {
                            toast(
                                <ToastNotification title="Wallet connected. Authentication in progress..." />,
                                { style: getToastStyle(), icon: <></>, duration: 3000 }
                            );
                        }

                        if (withRedirect) {
                            navigate("/");
                        }
                    } catch (error: unknown) {
                        const is401 = (error as { response?: { status?: number } })?.response?.status === 401;
                        if (!is401) {
                            toast.error(
                                <ToastNotification title="Looks like the TON Connect is having temporary issues. Please try again shortly" />,
                                { style: getToastStyle(), icon: <></> }
                            );
                        }
                        console.error('Wallet setup error:', error);
                        throw error;
                    }
                } catch (err) {
                    tonConnectUI?.disconnect();
                    localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
                    localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
                    console.error('Login error:', err);
                }
            })();
        }

        return () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        };
    }, [userFriendlyAddress, initDataRaw, walletAddress, isDisconnected, withRedirect, navigate]);

    const connectWallet = async () => {
        try {
            GoogleAnalytics.openConnectWallet();
            
            const isReconnecting = !!tonConnectUI.wallet;
            if (isReconnecting) {
                toast(
                    <ToastNotification title="Reconnecting to refresh authentication..." />,
                    { style: getToastStyle(), icon: <></>, duration: 2000 }
                );
            }
            
            // Show loader in modal while fetching payload
            tonConnectUI.setConnectRequestParameters({ state: 'loading' });
            
            let payload: string | null = null;
            if (userId) {
                try {
                    const authResponse = await TRUST_API.auth({
                        user_id: userId,
                        strategy_id: 0,
                    });
                    if (authResponse.token) {
                        payload = authResponse.token;
                    } else {
                        console.warn('Auth response did not contain token');
                    }
                } catch (error: any) {
                    console.error('Failed to get auth payload:', error);
                    const status = error?.response?.status;
                    if (status === 401 || status === 403) {
                        console.warn('Auth endpoint returned', status, '- continuing without ton_proof');
                    }
                }
            }
            
            // Force fresh connection with ton_proof: disconnect and clear storage
            tonConnectUI.connector.disconnect();
            localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
            localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
            
            if (payload) {
                // Set ton_proof payload so wallet will request signature
                tonConnectUI.setConnectRequestParameters({
                    state: 'ready',
                    value: { tonProof: payload },
                });
            } else {
                tonConnectUI.setConnectRequestParameters(null);
            }
            
            tonConnectUI.openModal();
        } catch (error) {
            console.error('Connect wallet error:', error);
            toast.error(
                <ToastNotification title="Looks like the TON Connect is having temporary issues. Please try again shortly" />,
                { style: getToastStyle(), icon: <></> }
            );
        }
    };

    return {
        connectWallet,
        isLoading: loginMutation.isPending || addWalletMutation.isPending,
        isConnected: !!userFriendlyAddress,
        walletAddress: userFriendlyAddress,
        targetAddress,
        isConnectionInitialized,
    };
}; 