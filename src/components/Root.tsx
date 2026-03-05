import { SDKProvider } from '@telegram-apps/sdk-react';
import { safeRetrieveLaunchParams as retrieveLaunchParams } from '@/utils/launchParams';
import { TonConnectUIProvider } from '@tonconnect/ui-react';
import { OmnistonProvider } from "@ston-fi/omniston-sdk-react";
import {  type FC } from 'react';

import { App } from '@/components/App.tsx';
import { ErrorBoundary } from '@/components/ErrorBoundary.tsx';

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

const Inner: FC = () => {
  const debug = (() => {
    try {
      return retrieveLaunchParams().startParam === 'debug';
    } catch {
      return false;
    }
  })();

  return (
    <OmnistonProvider apiUrl="wss://omni-ws.ston.fi">
      <TonConnectUIProvider manifestUrl="https://test.tractioneye.xyz/tonconnect-manifest.json">
          <SDKProvider acceptCustomStyles debug={debug}>
            <App/>
          </SDKProvider>
      </TonConnectUIProvider>
    </OmnistonProvider>
  );
};

export const Root: FC = () => (
  <ErrorBoundary fallback={ErrorBoundaryError}>
    <Inner/>
  </ErrorBoundary>
);
