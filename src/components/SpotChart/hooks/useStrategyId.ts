import { useCallback } from 'react';
import { useLocation } from 'react-router-dom';

export const useStrategyId = () => {
  const location = useLocation();

  const getStrategyId = useCallback((): string | null => {
    const searchParams = new URLSearchParams(location.search);
    
    const fromState = (location.state as { strategyId?: string } | null)?.strategyId;
    if (fromState) return fromState;
    
    const fromQuery = searchParams.get('strategyId');
    if (fromQuery) return fromQuery;
    
    const fromSessionStorage = sessionStorage.getItem('currentStrategyId');
    if (fromSessionStorage) return fromSessionStorage;
    
    const referrer = document.referrer;
    if (referrer) {
      try {
        const referrerUrl = new URL(referrer);
        if (referrerUrl.pathname.includes('/social-trade/strategy')) {
          const referrerParams = new URLSearchParams(referrerUrl.search);
          const referrerStrategyId = referrerParams.get('id');
          if (referrerStrategyId) return referrerStrategyId;
        }
      } catch (e) {
        console.warn('Failed to parse referrer URL:', e);
      }
    }
    
    return null;
  }, [location.state, location.search]);

  return getStrategyId();
};
