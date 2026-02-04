import { SDKProvider, useLaunchParams } from '@telegram-apps/sdk-react';
import { TonConnectUIProvider, useTonConnectUI } from '@tonconnect/ui-react';
import { OmnistonProvider } from "@ston-fi/omniston-sdk-react";
import { useEffect, type FC } from 'react';

import { App } from '@/components/App.tsx';
import { ErrorBoundary } from '@/components/ErrorBoundary.tsx';
import { LocalStorageKeys } from '@/constants/localStorage';
import { toast } from 'react-hot-toast';
import { ToastNotification, getToastStyle } from './ui/ToastNotification';

const ErrorBoundaryError: FC<{ error: unknown }> = ({ error }) => (
  <div>
    <p>An unhandled error occurred:</p>
    <blockquote>
      <code>
        {error instanceof Error
          ? error.message
          : typeof error === 'string'
            ? error
            : JSON.stringify(error)}
      </code>
    </blockquote>
  </div>
);

const TRUST_API_401_EVENT = 'trust-api-401';

const TrustApi401Handler: FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tonConnectUI] = useTonConnectUI();

  useEffect(() => {
    const handle401 = () => {
      localStorage.removeItem(LocalStorageKeys.userServiceToken);
      localStorage.removeItem(LocalStorageKeys.user_service_wallet_address);
      localStorage.removeItem(LocalStorageKeys.tonConnectStorageBridgeConnection);
      localStorage.removeItem(LocalStorageKeys.tonConnectUIPreferredWallet);
      tonConnectUI.disconnect();
      toast.error(
        <ToastNotification title="Your session has expired. Please login again" />,
        { style: getToastStyle(), icon: <></> }
      );
    };
    window.addEventListener(TRUST_API_401_EVENT, handle401);
    return () => window.removeEventListener(TRUST_API_401_EVENT, handle401);
  }, [tonConnectUI]);

  return <>{children}</>;
};

const Inner: FC = () => {
  const debug = useLaunchParams().startParam === 'debug';

  return (
    <OmnistonProvider apiUrl="wss://omni-ws.ston.fi">
      <TonConnectUIProvider manifestUrl="https://prod.tractioneye.xyz/tonconnect-manifest.json">
        <TrustApi401Handler>
          <SDKProvider acceptCustomStyles debug={debug}>
            <App/>
          </SDKProvider>
        </TrustApi401Handler>
      </TonConnectUIProvider>
    </OmnistonProvider>
  );
};

export const Root: FC = () => (
  <ErrorBoundary fallback={ErrorBoundaryError}>
    <Inner/>
  </ErrorBoundary>
);
