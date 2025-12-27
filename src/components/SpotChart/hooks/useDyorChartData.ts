import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';

export interface ChartDataPoint {
  time: number;
  value: number;
}

const TIMEFRAME_CONFIG = {
  '5M': { resolution: 'min1', hours: 24, label: '5M' },
  '15M': { resolution: 'min15', hours: 168, label: '15M' },
  '1H': { resolution: 'hour1', hours: 720, label: '1H' },
  '4H': { resolution: 'hour1', hours: 720, label: '4H' },
  '1D': { resolution: 'day1', hours: 365 * 24, label: '1D' },
};

type Timeframe = '5M' | '15M' | '1H' | '4H' | '1D';

export const fetchDyorChartData = async (
  tokenAddress: string,
  timeframe: Timeframe,
  customRange?: { from: Date; to: Date }
): Promise<ChartDataPoint[]> => {
  let from: Date;
  let to: Date;
  let resolution: string;
  
  if (customRange) {
    from = customRange.from;
    to = customRange.to;
    const config = TIMEFRAME_CONFIG[timeframe];
    resolution = config.resolution;
  } else {
    const config = TIMEFRAME_CONFIG[timeframe];
    to = new Date();
    from = new Date(to.getTime() - config.hours * 60 * 60 * 1000);
    resolution = config.resolution;
  }
  
  const fromISO = from.toISOString();
  const toISO = to.toISOString();
  
  const url = `https://api.dyor.io/v1/jettons/${tokenAddress}/price/chart?currency=ton&resolution=${resolution}&from=${fromISO}&to=${toISO}`;
  
  const response = await fetch(url);
  
  if (response.status === 429) {
    throw new Error('RATE_LIMIT');
  }
  
  if (!response.ok) {
    const status = response.status;
    // Don't retry for any errors except 429 (rate limit)
    if (status >= 400 && status < 500) {
      console.error(`DYOR API client error (${status}): Bad Request - chart data may not be available`);
      throw new Error(`CLIENT_ERROR:${status}`);
    }
    // For 5xx server errors, don't retry
    console.error('DYOR API server error:', status);
    throw new Error(`SERVER_ERROR:${status}`);
  }
  
  const data = await response.json();
  
  if (data?.points && Array.isArray(data.points)) {
    const processedPoints = data.points.map((point: any) => {
      const timestamp = point.time;
      const valueObj = point.value;
      
      if (!timestamp || !valueObj) {
        return null;
      }
      
      const date = new Date(timestamp);
      const timeValue = Math.floor(date.getTime() / 1000);
      
      if (isNaN(date.getTime())) {
        return null;
      }
      
      const valueNum = parseFloat(String(valueObj.value || '0'));
      const decimals = parseInt(String(valueObj.decimals || '0'), 10);
      const value = valueNum / Math.pow(10, decimals);
      
      if (isNaN(timeValue) || isNaN(value) || value <= 0 || timeValue <= 0) {
        return null;
      }
      
      return {
        time: timeValue,
        value: value
      };
    }).filter((point: ChartDataPoint | null): point is ChartDataPoint => 
      point !== null && point.value > 0 && !isNaN(point.time) && point.time > 0
    );
    
    const sortedPoints = processedPoints.sort((a: ChartDataPoint, b: ChartDataPoint) => a.time - b.time);
    const maxPoints = 2000;
    
    if (sortedPoints.length <= maxPoints) {
      return sortedPoints;
    }

    const step = Math.ceil(sortedPoints.length / maxPoints);
    const downsampled: ChartDataPoint[] = [];
    
    for (let i = 0; i < sortedPoints.length; i += step) {
      const chunk = sortedPoints.slice(i, Math.min(i + step, sortedPoints.length));
      if (chunk.length > 0) {
        const avgTime = Math.floor(chunk.reduce((sum: number, p: ChartDataPoint) => sum + p.time, 0) / chunk.length);
        const avgValue = chunk.reduce((sum: number, p: ChartDataPoint) => sum + p.value, 0) / chunk.length;
        downsampled.push({ time: avgTime, value: avgValue });
      }
    }

    if (downsampled.length > 0 && downsampled[downsampled.length - 1].time !== sortedPoints[sortedPoints.length - 1].time) {
      downsampled.push(sortedPoints[sortedPoints.length - 1]);
    }

    return downsampled;
  }
  
  return [];
};

export const useDyorChartData = (
  tokenAddress: string,
  timeframe: Timeframe,
  customRange?: { from: Date; to: Date }
) => {
  const [isDelayReady, setIsDelayReady] = useState(false);
  
  useEffect(() => {
    if (tokenAddress) {
      setIsDelayReady(false);
      const timer = setTimeout(() => {
        setIsDelayReady(true);
      }, 5000);
      return () => clearTimeout(timer);
    } else {
      setIsDelayReady(false);
    }
  }, [tokenAddress]);
  
  return useQuery<ChartDataPoint[]>({
    queryKey: ['dyorChart', tokenAddress, timeframe, customRange?.from?.toISOString(), customRange?.to?.toISOString()],
    queryFn: () => fetchDyorChartData(tokenAddress, timeframe, customRange),
    enabled: !!tokenAddress && isDelayReady,
    refetchInterval: 30000,
    staleTime: 10000,
    retry: (failureCount, error) => {
      if (error instanceof Error) {
        // Only retry for rate limits (429)
        if (error.message === 'RATE_LIMIT') {
          return failureCount < 1;
        }
        // Don't retry for any other errors
        return false;
      }
      return false;
    },
    retryDelay: (attemptIndex, error) => {
      if (error instanceof Error && error.message === 'RATE_LIMIT') {
        return 20000;
      }
      return Math.min(1000 * 2 ** attemptIndex, 30000);
    },
  });
};
