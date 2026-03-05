import { useIntegration } from "@telegram-apps/react-router-integration";
import { BottomNavigation, BottomNavigationAction, Box } from "@mui/material";
import { DesktopTopNav } from "@/components/DesktopTopNav";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import {
    bindMiniAppCSSVars,
    bindThemeParamsCSSVars,
    bindViewportCSSVars,
    initNavigator,
    useInitData,
    useMiniApp,
    useThemeParams,
    useViewport,
    retrieveLaunchParams,
} from "@telegram-apps/sdk-react";
import React, { type FC, useEffect, useLayoutEffect, useMemo, useState, useRef } from "react";
import {  Navigate, Route, Router, Routes } from "react-router-dom";
import { postEvent } from "@telegram-apps/sdk";
import { QueryClient, QueryClientProvider, useMutation, useQuery } from "@tanstack/react-query";
import { useTonAddress, useTonConnectModal } from "@tonconnect/ui-react";
import { Toaster } from "react-hot-toast";
import { routes } from "@/navigation/routes.tsx";
import { StrategiesIcon, MyStrategiesIcon, ProfileIcon } from "./icons";
import { useAuthStore } from "@/store/store";
import { GoogleAnalytics } from "@/services";
import bottomImage from '@/assets/images/bottom.png';
import { DepositSuccessModal } from "@/pages/SocialTradePage/components/DepositSuccessModal";
// import { WithdrawSuccessDrawer } from "@/pages/TraderStrategy/components/WithdrawSuccessDrawer";
import { LocalStorageKeys } from "@/constants/localStorage";
import { UserServiceApi } from "@/api/userServiceApi";
import { CACHE_OPTIONS_FAST } from "@/constants/cache";
import { API } from "@/api/api";
import { TRUST_API } from "@/api/trustApi";
import { WithdrawSuccessDrawer } from "./WithdrawSuccessDrawer";

const queryClient = new QueryClient();

const AppContent: FC = () => {
    const miniApp = useMiniApp();
    const themeParams = useThemeParams();
    const viewport = useViewport();
    const userFriendlyAddress = useTonAddress();
    const initData = useInitData();
    const initDataRaw = (() => {
        try {
            return retrieveLaunchParams().initDataRaw;
        } catch {
            return '';
        }
    })();
    const { state: tonConnectModalState } = useTonConnectModal();

    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const debounceTimeoutRef = useRef<NodeJS.Timeout>();
    const showDelayTimeoutRef = useRef<NodeJS.Timeout>();

    const isInputElement = (element: HTMLElement | null): boolean => {
        if (!element) return false;
        return element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.contentEditable === 'true';
    };

    const smoothSetKeyboardVisible = (visible: boolean) => {
        if (visible !== isKeyboardVisible) {
            // Clear any pending show/hide operations
            clearTimeout(debounceTimeoutRef.current);
            clearTimeout(showDelayTimeoutRef.current);
            
            if (visible) {
                // Hide immediately when keyboard opens
                requestAnimationFrame(() => {
                    setIsKeyboardVisible(true);
                });
            } else {
                // Show with delay when keyboard closes, but check if focus moved to another input
                showDelayTimeoutRef.current = setTimeout(() => {
                    // Check if any input is currently focused
                    const activeElement = document.activeElement as HTMLElement;
                    const isStillOnInput = isInputElement(activeElement);
                    
                    if (!isStillOnInput) {
                        requestAnimationFrame(() => {
                            setIsKeyboardVisible(false);
                        });
                    }
                }, 300); // More comfortable delay for showing BottomNavigation
            }
        }
    };

    useQuery({
        queryKey: ["assets", userFriendlyAddress],
        queryFn: () => API.getAssetsByWallet(userFriendlyAddress),
        retry: 2,
        ...CACHE_OPTIONS_FAST,
    });

    const loginMutation = useMutation({
        mutationKey: ["login"],
        mutationFn: ({initData, username, ref_code}: {initData: string, username: string, ref_code?: string}) => UserServiceApi.login({initData, username, ref_code}),
        onError: (error) => {
            console.error("Login mutation failed during initial call:", error);
        }
    });

    const loginAttemptedRef = useRef(false);

    useEffect(() => {
        const existingToken = localStorage.getItem(LocalStorageKeys.userServiceToken);
        if (initDataRaw && !existingToken && initData?.user?.username && !loginAttemptedRef.current) {
            loginAttemptedRef.current = true;
            const refLink = initData?.startParam?.includes('ref_') ? initData?.startParam?.split("__wallet=")[0] : undefined;
            loginMutation.mutateAsync({initData: initDataRaw, username: (initData!.user as unknown as { username: string }).username, ref_code: refLink})
                .then(data => {
                    if (data?.token) {
                        localStorage.setItem(LocalStorageKeys.userServiceToken, data.token);
                    }
                })
                .catch(error => {
                    console.error("Login mutation failed:", error);
                    loginAttemptedRef.current = false;
                });
        }
    }, [initDataRaw, initData?.startParam, initData?.user?.username]);

    const userId = initData?.user?.id;
    const username = initData?.user?.username;

    useQuery({
        queryKey: ['investorData'],
        queryFn: () => TRUST_API.getInvestor({ id: userId as number }),
        refetchOnWindowFocus: false,
        enabled: !!userId,
        ...CACHE_OPTIONS_FAST
    });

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

    useEffect(() => {
        let isInitialized = false;
        
        // Primary method: Focus/Blur events (most reliable)
        const handleFocusIn = (e: FocusEvent) => {
            const target = e.target as HTMLElement;
            if (isInputElement(target)) {
                smoothSetKeyboardVisible(true);
            }
        };
        
        const handleFocusOut = (e: FocusEvent) => {
            const target = e.target as HTMLElement;
            if (isInputElement(target)) {
                // Check if focus is moving to another input immediately
                setTimeout(() => {
                    const newActiveElement = document.activeElement as HTMLElement;
                    if (!isInputElement(newActiveElement)) {
                        smoothSetKeyboardVisible(false);
                    }
                }, 10); // Very short delay to let focus events complete
            }
        };
        
        // Fallback: Visual Viewport API (only if focus events don't work)
        let viewportCleanup: (() => void) | undefined;
        if (window.visualViewport) {
            const handleViewportChange = () => {
                if (isInitialized) {
                    const isKeyboardOpen = window.visualViewport!.height < window.innerHeight - 100;
                    smoothSetKeyboardVisible(isKeyboardOpen);
                }
            };
            
            window.visualViewport.addEventListener('resize', handleViewportChange);
            viewportCleanup = () => window.visualViewport?.removeEventListener('resize', handleViewportChange);
        }
        
        document.addEventListener('focusin', handleFocusIn);
        document.addEventListener('focusout', handleFocusOut);
        
        // Mark as initialized after a short delay
        setTimeout(() => {
            isInitialized = true;
        }, 1000);
        
        return () => {
            document.removeEventListener('focusin', handleFocusIn);
            document.removeEventListener('focusout', handleFocusOut);
            viewportCleanup?.();
            clearTimeout(debounceTimeoutRef.current);
            clearTimeout(showDelayTimeoutRef.current);
        };
    }, [isKeyboardVisible]);

    useEffect(() => {
        const hasTelegramWebApp = typeof window !== 'undefined' && !!(window as any)?.Telegram?.WebApp;
        if (!hasTelegramWebApp) return;

        postEvent("web_app_expand");
        postEvent("web_app_setup_swipe_behavior", { allow_vertical_swipe: false });
    }, []);

    const isLocalDesktop = typeof window !== 'undefined' && window.location.hostname === 'localhost';
    const isDesktop = useIsDesktop();

    const navigator = useMemo(() => {
        const host = typeof window !== 'undefined' ? window.location.host : 'unknown-host';
        return initNavigator(`app-navigation-state-${host}`);
    }, []);
    const [tgLocation, reactNavigator] = useIntegration(navigator);

    const [browserLocation, setBrowserLocation] = useState(() => ({
        pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
        search: typeof window !== 'undefined' ? window.location.search : '',
        hash: typeof window !== 'undefined' ? window.location.hash : '',
    }));

    useEffect(() => {
        if (!isLocalDesktop) return;
        const onPopState = () => {
            setBrowserLocation({
                pathname: window.location.pathname,
                search: window.location.search,
                hash: window.location.hash,
            });
        };
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, [isLocalDesktop]);

    const normalizeRoute = (to: unknown): string => {
        if (typeof to === 'string') return to;
        if (to && typeof to === 'object') {
            const t = to as { pathname?: string; search?: string; hash?: string };
            return `${t.pathname ?? window.location.pathname}${t.search ?? ''}${t.hash ?? ''}`;
        }
        return '/';
    };

    const pushRoute = (to: unknown) => {
        const path = normalizeRoute(to);
        if (isLocalDesktop) {
            window.history.pushState({}, '', path);
            setBrowserLocation({
                pathname: window.location.pathname,
                search: window.location.search,
                hash: window.location.hash,
            });
            return;
        }
        navigator.push(path);
    };

    const location = isLocalDesktop ? (browserLocation as any) : tgLocation;
    const routerNavigator = isLocalDesktop
        ? ({
            push: (to: unknown) => pushRoute(to),
            replace: (to: unknown) => {
                const path = normalizeRoute(to);
                window.history.replaceState({}, '', path);
                setBrowserLocation({
                    pathname: window.location.pathname,
                    search: window.location.search,
                    hash: window.location.hash,
                });
            },
            go: (delta: number) => window.history.go(delta),
            createHref: (to: unknown) => normalizeRoute(to),
          } as any)
        : reactNavigator;

    const { setIsAuthenticated, isAuthenticated } = useAuthStore();

    const [navigationPerformed, setNavigationPerformed] = useState(false);
    const [navigationPath, setNavigationPath] = useState<string | null>(null);

    const navigateSafely = (path: string) => {
        if (navigationPath !== path) {
            setNavigationPath(path);
            setNavigationPerformed(true);
            pushRoute(path);
        }
    };

    useEffect(() => {
        if (isLocalDesktop) {
            if (userFriendlyAddress) setIsAuthenticated(true);
            return;
        }

        if (userFriendlyAddress) {
            setIsAuthenticated(true);
            if (navigationPath !== null) {
                setNavigationPath(null);
            }
        } else if (!navigationPerformed) {
            const startParam = initData?.startParam;
            if (startParam) {
                if (startParam.includes("__leaderboard=true")) {
                    navigateSafely("/leaderboard");
                } else {
                    const strategyMatch = startParam.split("__strategyId=");
                    const walletMatch = startParam.split("__wallet=");
                    const refLink = walletMatch.length > 1 ? walletMatch[0] : (strategyMatch.length > 1 ? strategyMatch[0] : null);
                    
                    if (refLink?.includes('ref_') && userId) {
                        console.log("Storing refLink from startParam:", refLink);
                        localStorage.setItem(`${LocalStorageKeys.referral_user_Id}${userId}`, refLink);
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
                    navigateSafely("/leaderboard"); 
                }
            }
        }
    }, [userFriendlyAddress, initData?.startParam, userId, navigationPerformed, setIsAuthenticated, navigationPath, isLocalDesktop]);

    const isTonConnectModalOpen = tonConnectModalState.status === "opened";

    useEffect(() => {
        if (isTonConnectModalOpen) {
            postEvent("web_app_setup_back_button", { is_visible: false });
            miniApp.setHeaderColor("#000000");
            miniApp.setBgColor("#000000");
        }
    }, [isTonConnectModalOpen, miniApp]);

    useLayoutEffect(() => {
        if (!isTonConnectModalOpen) {
            switch (true) {
                case location.pathname === "/":
                    postEvent("web_app_setup_back_button", { is_visible: false });
                    miniApp.setHeaderColor("#000000");
                    miniApp.setBgColor("#000000");
                    break;
                case location.pathname === "/friend":
                    if (isAuthenticated) {
                        postEvent("web_app_setup_back_button", { is_visible: true });
                    } else {
                        postEvent("web_app_setup_back_button", { is_visible: false });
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
                case location.pathname === "/social-trade/edit-strategy":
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
                default:
                    postEvent("web_app_setup_back_button", { is_visible: true });
                    miniApp.setHeaderColor("#000000");
                    miniApp.setBgColor("#000000");
                    break;
            }
        }
    }, [location, miniApp, isAuthenticated, isTonConnectModalOpen]);

    useEffect(() => {
        if (isLocalDesktop) return;
        navigator.attach();
        return () => navigator.detach();
    }, [navigator, isLocalDesktop]);

    const [value, setValue] = useState(0);
    const handleNavigationChange = (event: React.ChangeEvent<unknown>, newValue: number) => {
        event.preventDefault();
        setValue(newValue);
        if (newValue === 0) {
            pushRoute("/");
        } else if (newValue === 1) {
            pushRoute("/leaderboard");
        } else if (newValue === 2) {
            GoogleAnalytics.socialCapClick();
            pushRoute("/referral");
        }
    };

    useEffect(() => {
        if (location?.pathname === "/referral") {
            setValue(2);
        } else if (location?.pathname === "/leaderboard" || location?.pathname.includes("/social-trade") && ! location.pathname.includes("/social-trade/create-strategy") && ! location.pathname.includes("/social-trade/edit-strategy")) {
            setValue(1);
        } else if (location?.pathname === "/" || location?.pathname == '/trader-code' || location?.pathname.includes("/social-trade/create-strategy") || location?.pathname.includes("/social-trade/edit-strategy")) {
            setValue(0);
        } else {
            setValue(0);
        }
    }, [location?.pathname]);

    // Pages that need scrolling
    const scrollablePages = [
        '/social-trade/create-strategy',
        '/social-trade/edit-strategy',
        '/trading',
        '/spot',
    ];

    const needsScrolling = scrollablePages.some(path => location.pathname.startsWith(path));

    // Pages that hide bottom nav / top nav
    const hideNav = location?.pathname.includes("/social-trade/open-position") || location?.pathname.includes("/friend");

    if (isDesktop) {
        return (
            <Box sx={{ minHeight: '100vh', background: '#060606' }}>
                <Toaster
                    position="top-right"
                    reverseOrder={false}
                    toastOptions={{ style: { zIndex: 2147483647 } }}
                    containerStyle={{ zIndex: 2147483647 }}
                />
                <Router location={location} navigator={routerNavigator}>
                    <DesktopTopNav onNavigate={pushRoute} />
                    {/* Main content area — padded below top nav */}
                    <Box
                        sx={{
                            paddingTop: '64px',
                            minHeight: '100vh',
                            background: '#060606',
                        }}
                    >
                        <Routes>
                            {routes.map((route) => (
                                <Route key={route.path} {...route} />
                            ))}
                            <Route path="*" element={<Navigate to="/" />} />
                        </Routes>
                    </Box>
                    <DepositSuccessModal />
                    <WithdrawSuccessDrawer />
                </Router>
            </Box>
        );
    }

    return (
        <Box
            className={`fixed inset-0 overflow-y-auto`}
            sx={{
                height: '100dvh',
                touchAction: needsScrolling ? 'pan-y pinch-zoom' : 'none',
                margin: 0,
                padding: 0,
                WebkitOverflowScrolling: needsScrolling ? 'touch' : 'auto',
            }}
        >
            {isTonConnectModalOpen && (
                <Box
                    sx={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        backgroundColor: 'rgba(0, 0, 0, 0.1)',
                        zIndex: 9998,
                    }}
                />
            )}
            <Toaster
                position="top-right"
                reverseOrder={false}
                toastOptions={{ style: { zIndex: 2147483647 } }}
                containerStyle={{ zIndex: 2147483647 }}
            />
            <Router location={location} navigator={routerNavigator}>
                <Routes>
                    {routes.map((route) => (
                        <Route key={route.path} {...route} />
                    ))}
                    <Route path="*" element={<Navigate to="/" />} />
                </Routes>
                <>
                    <img
                        src={bottomImage}
                        alt="bottom"
                        className="fixed bottom-[88px] left-1/2 -translate-x-1/2 w-[53px] h-auto z-[60] touch-none"
                        style={{
                            aspectRatio: 'auto',
                            transition: 'opacity 0.3s ease-in-out, transform 0.3s ease-in-out',
                            opacity: (isKeyboardVisible || hideNav) ? 0 : 1,
                            transform: `translateX(-50%) ${(isKeyboardVisible || hideNav) ? 'translateY(20px)' : 'translateY(0)'}`,
                            visibility: (isKeyboardVisible || hideNav) ? 'hidden' : 'visible',
                            pointerEvents: (isKeyboardVisible || hideNav) ? 'none' : 'auto'
                        }}
                    />
                    <BottomNavigation
                        value={value}
                        onChange={handleNavigationChange}
                        showLabels
                        className="fixed bottom-0 w-full z-50 pb-safe"
                        sx={{
                            height: 90,
                            background: '#161616',
                            backdropFilter: 'blur(100px)',
                            padding: 0,
                            margin: 0,
                            border: "none",
                            transition: 'opacity 0.3s ease-in-out, transform 0.3s ease-in-out',
                            opacity: (isKeyboardVisible || hideNav) ? 0 : 1,
                            transform: (isKeyboardVisible || hideNav) ? 'translateY(100%)' : 'translateY(0)',
                            visibility: (isKeyboardVisible || hideNav) ? 'hidden' : 'visible',
                            pointerEvents: (isKeyboardVisible || hideNav) ? 'none' : 'auto',
                            '& .MuiBottomNavigationAction-root': {
                                padding: 0,
                                minWidth: 'auto'
                            }
                        }}
                    >
                        <BottomNavigationAction icon={<MyStrategiesIcon isActive={value === 0} />} />
                        <BottomNavigationAction
                            disableRipple
                            icon={<StrategiesIcon isActive={value === 1} />}
                        />
                        <BottomNavigationAction icon={<ProfileIcon isActive={value === 2} />} />
                    </BottomNavigation>
                </>
                <DepositSuccessModal />
                <WithdrawSuccessDrawer />
            </Router>
        </Box>
    );
};


export const App: FC = () => {
    return (
        <QueryClientProvider client={queryClient}>
            <AppContent />
        </QueryClientProvider>
    );
};
