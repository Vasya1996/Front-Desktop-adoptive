import { useIntegration } from "@telegram-apps/react-router-integration";
import { BottomNavigation, BottomNavigationAction } from "@mui/material";
import {
    bindMiniAppCSSVars,
    bindThemeParamsCSSVars,
    bindViewportCSSVars,
    initNavigator,
    useInitData,
    useMiniApp,
    useThemeParams,
    useViewport,
    retrieveLaunchParams
} from "@telegram-apps/sdk-react";
import React, { type FC, useEffect, useMemo, useState } from "react";
import {  Navigate, Route, Router, Routes } from "react-router-dom";
import { postEvent } from "@telegram-apps/sdk";
import { QueryClient, QueryClientProvider, useMutation, useQuery } from "@tanstack/react-query";
import { TonConnectUIProvider, useTonAddress } from "@tonconnect/ui-react";
import { Toaster } from "react-hot-toast";
import { routes } from "@/navigation/routes.tsx";
import { SocialCap, AssetsOff, SocialTrade } from "./icons";
import { useAuthStore } from "@/store/store";
import { GoogleAnalytics } from "@/services";
import bottomImage from '@/assets/images/bottom.png';
import { DepositSuccessModal } from "@/pages/SocialTradePage/components/DepositSuccessModal";
// import { WithdrawSuccessDrawer } from "@/pages/TraderStrategy/components/WithdrawSuccessDrawer";
import { LocalStorageKeys } from "@/constants/localStorage";
import { UserServiceApi } from "@/api/userServiceApi";
import { CACHE_OPTIONS_FAST } from "@/constants/cache";
import { API } from "@/api/api";

const queryClient = new QueryClient();

export const App: FC = () => {
    const miniApp = useMiniApp();
    const themeParams = useThemeParams();
    const viewport = useViewport();
    const userFriendlyAddress = useTonAddress();
    const initData = useInitData();
    const { initDataRaw } = retrieveLaunchParams();

    useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        retry: 2,
        ...CACHE_OPTIONS_FAST,
    });

    const loginMutation = useMutation({
        mutationKey: ["login"],
        mutationFn: ({initData, username}: {initData: string, username: string}) => UserServiceApi.login({initData, username}),
        onError: (error) => {
            console.error("Login mutation failed during initial call:", error);
        }
    });

    const connectReferralMutation = useMutation({
        mutationKey: ["connectReferral"],
        mutationFn: (refLink: string) => UserServiceApi.connectReferral(refLink),
        onSuccess: () => {
            console.log("Referral connected successfully.");
        },
        onError: (error) => {
            console.error("Connect referral mutation failed:", error);
        }
    });

    useEffect(() => {
        const existingToken = localStorage.getItem(LocalStorageKeys.userServiceToken);
        if (initDataRaw && !existingToken) {
            loginMutation.mutateAsync({initData: initDataRaw, username: (initData!.user as unknown as { username: string }).username})
                .then(data => {
                    if (data?.token) {
                        localStorage.setItem(LocalStorageKeys.userServiceToken, data.token);
                        const refLink = initData?.startParam?.split("__wallet=")[0];
                        if(refLink?.includes('ref_')) {
                            console.log("Attempting to connect referral link after login:", refLink);
                            connectReferralMutation.mutateAsync(refLink);
                        }
                    }
                })
                .catch(error => {
                    console.error("Login mutation failed:", error);
                });
        }
    }, [initDataRaw, initData?.startParam, loginMutation, connectReferralMutation]);

    const userId = initData?.user?.id;
    const username = initData?.user?.username;

    useEffect(() => {
        if (userId && username) {
            GoogleAnalytics.init({
                user_id: userId,
                username,
            });
            GoogleAnalytics.openMiniApp();
        }
    }, [userId, username]);

    useEffect(() => {
        return bindMiniAppCSSVars(miniApp, themeParams);
    }, [miniApp, themeParams]);

    useEffect(() => {
        return bindThemeParamsCSSVars(themeParams);
    }, [themeParams]);

    useEffect(() => {
        return viewport && bindViewportCSSVars(viewport);
    }, [viewport]);

    postEvent("web_app_expand");
    postEvent("web_app_setup_swipe_behavior", { allow_vertical_swipe: false });

    const navigator = useMemo(() => initNavigator("app-navigation-state"), []);
    const [location, reactNavigator] = useIntegration(navigator);
    const { setIsAuthenticated, isAuthenticated } = useAuthStore();

    const [navigationPerformed, setNavigationPerformed] = useState(false);
    const [navigationPath, setNavigationPath] = useState<string | null>(null);

    const navigateSafely = (path: string) => {
        if (navigationPath !== path) {
            setNavigationPath(path);
            setNavigationPerformed(true);
            navigator.push(path);
        }
    };

    useEffect(() => {
        if (userFriendlyAddress) {
            setIsAuthenticated(true);
            if (navigationPath !== null) {
                setNavigationPath(null);
                setNavigationPerformed(false);
            }
        } else if (!navigationPerformed) {
            const startParam = initData?.startParam;
            if (startParam) {
                if (startParam.includes("__leaderboard=true")) {
                    navigateSafely("/social-trade");
                } else {
                    const strategyMatch = startParam.split("__strategyId=");
                    const walletMatch = startParam.split("__wallet=");
                    const refLink = walletMatch.length > 1 ? walletMatch[0] : (strategyMatch.length > 1 ? strategyMatch[0] : null);
                    
                    if (refLink?.includes('ref_') && userId) {
                        console.log("Storing refLink from startParam:", refLink);
                        localStorage.setItem(`${LocalStorageKeys.referral_user_Id}${userId}`, refLink);
                        connectReferralMutation.mutateAsync(refLink);
                    }
    
                    if (strategyMatch.length > 1) {
                        const strategyId = strategyMatch[1];
                        navigateSafely(`/social-trade/strategy?id=${strategyId}`);
                    }
                }
            } else {
                const walletAddressLS = localStorage.getItem(LocalStorageKeys.user_service_wallet_address);
                if (!walletAddressLS) {
                    console.log("Navigating to default /social-trade");
                    navigateSafely("/social-trade"); 
                }
            }
        }
    }, [userFriendlyAddress, initData?.startParam, userId, navigationPerformed, setIsAuthenticated]);

    useEffect(() => {
        switch (true) {
            case location.pathname === "/":
                postEvent("web_app_setup_back_button", { is_visible: false });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/friend":
                if (isAuthenticated) {
                    postEvent("web_app_setup_back_button", { is_visible: true });
                }
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/profiles":
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/nfts":
            case location.pathname.startsWith("/nft"):
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname.startsWith("/asset"):
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/premium":
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/social-trade/create-strategy":
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/social-trade":
                postEvent("web_app_setup_back_button", { is_visible: false });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/trader-code":
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/social-trade/open-position":
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
            case location.pathname === "/social-trade/strategy":
                postEvent("web_app_setup_back_button", { is_visible: true });
                miniApp.setHeaderColor("#000000");
                miniApp.setBgColor("#000000");
                break;
        }
    }, [location, miniApp, isAuthenticated]);

    useEffect(() => {
        navigator.attach();
        return () => navigator.detach();
    }, [navigator]);

    const [value, setValue] = useState(0);
    const handleNavigationChange = (event: React.ChangeEvent<unknown>, newValue: number) => {
        event.preventDefault();
        setValue(newValue);
        if (newValue === 0) {
            navigator.push("/");
        } else if (newValue === 1) {
            navigator.push("/social-trade");
        } else if (newValue === 2) {
            GoogleAnalytics.socialCapClick();
            navigator.push("/referral");
        }
    };

    useEffect(() => {
        if (location?.pathname === "/referral") {
            setValue(2);
        } else if (location?.pathname.includes("/social-trade") || location?.pathname == '/trader-code') {
            setValue(1);
        } else {
            setValue(0);
        }
    }, [location?.pathname]);

    return (
        <div 
            className="fixed inset-0 overflow-hidden overscroll-none"
            style={{
                height: '100dvh',
                touchAction: 'none',
                margin: 0,
                padding: 0,
            }}
        >
            <TonConnectUIProvider>
                <QueryClientProvider client={queryClient}>
                    <Toaster position="top-right" reverseOrder={false} />
                    <Router location={location} navigator={reactNavigator}>
                        <Routes>
                            {routes.map((route) => (
                                <Route key={route.path} {...route} />
                            ))}
                            <Route path="*" element={<Navigate to="/" />} />
                        </Routes>
                        {(!location?.pathname.includes("/social-trade/open-position") && !location?.pathname.includes("/friend")) && (
                            <>
                                <img 
                                    src={bottomImage} 
                                    alt="bottom" 
                                    className="fixed bottom-[88px] left-1/2 -translate-x-1/2 w-[53px] h-auto z-40 touch-none"
                                    style={{ aspectRatio: 'auto' }}
                                />
                                <BottomNavigation
                                    value={value}
                                    onChange={handleNavigationChange}
                                    showLabels
                                    className="fixed bottom-0 w-full z-50 pb-safe"
                                    sx={{
                                        height: 90,
                                        background: 'linear-gradient(90deg, #494433 0%, #33332E 50%, #2E2E2E 100%)',
                                        padding: 0,
                                        margin: 0,
                                        border: "none",
                                        '& .MuiBottomNavigationAction-root': {
                                            padding: 0,
                                            minWidth: 'auto'
                                        }
                                    }}
                                >
                                    <BottomNavigationAction icon={<AssetsOff isActive={value === 0} />} />
                                    <BottomNavigationAction 
                                        disableRipple
                                        icon={<SocialTrade isActive={value === 1} />}
                                        onClick={() => {
                                            navigator.push("/social-trade");
                                        }}
                                        sx={{
                                            position: 'relative',
                                            top: '-12px',
                                            outline: 'none',
                                            border: 'none',
                                            '&:focus': {
                                                outline: 'none',
                                            },
                                            '& .MuiSvgIcon-root': {
                                                fontSize: '2rem',
                                                transform: 'scale(1.5)',
                                                marginBottom: '1rem'
                                            }
                                        }}
                                    />
                                    <BottomNavigationAction icon={<SocialCap isActive={value === 2} />} />
                                </BottomNavigation>
                            </>
                        )}
                        <DepositSuccessModal />
                        {/* <WithdrawSuccessDrawer /> */}
                    </Router>
                </QueryClientProvider>
            </TonConnectUIProvider>
        </div>
    );
};
