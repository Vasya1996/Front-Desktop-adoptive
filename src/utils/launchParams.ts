import { retrieveLaunchParams } from '@telegram-apps/sdk-react';

/**
 * Safe wrapper around retrieveLaunchParams().
 * Returns null fields when called outside Telegram (desktop dev mode).
 */
export const safeRetrieveLaunchParams = () => {
    try {
        return retrieveLaunchParams();
    } catch {
        return {
            initDataRaw: '' as string | undefined,
            initData: undefined,
            startParam: undefined,
        };
    }
};
