import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi, CandlestickData, CandlestickSeries } from 'lightweight-charts';
import { Box, Typography, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';

interface TradingViewChartProps {
  symbol?: string;
  height?: number;
  width?: number;
}

interface ChartData extends CandlestickData {
  volume: number;
}

interface MarketData {
  price: number;
  volume: number;
  funding: number;
  countdown: string;
  nextFundingTime?: number; // Unix timestamp of next funding
}

export const TradingViewChart: React.FC<TradingViewChartProps> = ({ 
  symbol = 'TON', 
  height = 400, 
  width 
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('5M');
  const [currentCountdown, setCurrentCountdown] = useState('00:00:00');
  const [visibleRange, setVisibleRange] = useState<{ from: number; to: number } | null>(null);
  const lastLoadedRangeRef = useRef<{ from: number; to: number } | null>(null);
  const isLoadingMoreRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Function to calculate next funding time (every 8 hours)
  const getNextFundingTime = (): number => {
    const now = new Date();
    const currentHour = now.getUTCHours();
    
    // Funding happens at 00:00, 08:00, 16:00 UTC
    const fundingHours = [0, 8, 16];
    let nextFundingHour = fundingHours.find(hour => hour > currentHour);
    
    if (!nextFundingHour) {
      // If no funding hour found today, next is tomorrow at 00:00
      nextFundingHour = 0;
      now.setUTCDate(now.getUTCDate() + 1);
    }
    
    const nextFunding = new Date(now);
    nextFunding.setUTCHours(nextFundingHour, 0, 0, 0);
    
    return Math.floor(nextFunding.getTime() / 1000);
  };

  // Function to format countdown time
  const formatCountdown = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // React Query for market data
  const { data: marketData } = useQuery<MarketData>({
    queryKey: ['marketData', symbol],
    queryFn: async (): Promise<MarketData> => {
      // Mock data for now - replace with actual API calls
      const nextFundingTime = getNextFundingTime();
      return {
        price: 5.25604,
        volume: 311000,
        funding: 0.00318,
        countdown: '00:00:00', // Will be updated dynamically
        nextFundingTime
      };
    },
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 10000, // Consider data stale after 10 seconds
  });

  // React Query for chart data
  const { data: chartData, isLoading, isFetching } = useQuery<ChartData[]>({
    queryKey: ['chartData', symbol, selectedTimeframe, visibleRange],
    queryFn: () => fetchChartData(selectedTimeframe, visibleRange),
    refetchInterval: false, // Disable automatic refetching
    staleTime: Infinity, // Never consider data stale
    enabled: !!symbol, // Only fetch when symbol is available
  });

  // Fetch chart data from Storm API
  const fetchChartData = async (timeframe: string = '5M', range?: { from: number; to: number } | null): Promise<ChartData[]> => {
    try {
      const now = Math.floor(Date.now() / 1000);
      
      // Map timeframe to resolution and time range
      const timeframeConfig: { [key: string]: { resolution: string | number; hours: number; countback: number } } = {
        '5M': { resolution: 5, hours: 24, countback: 300 },
        '15M': { resolution: 15, hours: 48, countback: 200 },
        '1H': { resolution: 60, hours: 168, countback: 168 }, // 7 days
        '4H': { resolution: 240, hours: 720, countback: 180 }, // 30 days
        '1D': { resolution: '1D', hours: 8760, countback: 365 } // 1 year
      };
      
      const config = timeframeConfig[timeframe] || timeframeConfig['5M'];
      
      // Use provided range or default to current time
      let from: number, to: number;
      if (range) {
        from = Math.floor(range.from);
        to = Math.floor(range.to);
        console.log('📊 Loading range:', new Date(from * 1000).toISOString(), 'to', new Date(to * 1000).toISOString());
      } else {
        from = now - (config.hours * 60 * 60);
        to = now;
      }
      
      const url = `https://api5.storm.tg/datafeed-api/history?symbol=${symbol}&resolution=${config.resolution}&from=${from}&to=${to}&countback=${config.countback}&unitId=`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        console.error('❌ API error:', response.status);
        return [];
      }
      
      const data = await response.json();
      
      if (data.s === 'ok' && data.t && data.o && data.h && data.l && data.c && data.v) {
        const chartData = data.t.map((time: number, index: number) => ({
          time: time, // Keep as seconds (lightweight-charts expects seconds)
          open: data.o[index],
          high: data.h[index],
          low: data.l[index],
          close: data.c[index],
          volume: data.v[index]
        }));
        console.log('✅ Loaded', chartData.length, 'candles');
        return chartData;
      }
      
      return [];
    } catch (error) {
      console.error('❌ Error fetching chart data:', error);
      return [];
    }
  };

  // Handle visible range changes for infinite scroll
  const handleVisibleRangeChange = useCallback((newVisibleRange: any) => {
    if (!newVisibleRange || isLoadingMoreRef.current) return;
    
    // Clear previous debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    // Debounce the scroll event
    debounceTimerRef.current = setTimeout(() => {
      const { from } = newVisibleRange;
      const currentTime = Math.floor(Date.now() / 1000);
      
      // Calculate timeframe in seconds
      const timeframeSeconds: { [key: string]: number } = {
        '5M': 300,
        '15M': 900,
        '1H': 3600,
        '4H': 14400,
        '1D': 86400
      };
      
      const timeframeSec = timeframeSeconds[selectedTimeframe] || 300;
      const leftBoundary = Math.floor(from);
      
      // Check if we need to load more historical data (scrolling left)
      // Only trigger when we're viewing old data and close to the left edge
      const shouldLoadMore = leftBoundary < currentTime - (3 * 60 * 60); // More than 3 hours in the past
      
      if (shouldLoadMore) {
        // Check if we haven't loaded this range yet
        if (!lastLoadedRangeRef.current || leftBoundary < lastLoadedRangeRef.current.from - (timeframeSec * 20)) {
          console.log('⬅️ Loading more historical data');
          isLoadingMoreRef.current = true;
          
          const newFrom = leftBoundary - (timeframeSec * 100);
          const newTo = leftBoundary;
          
          lastLoadedRangeRef.current = { from: newFrom, to: newTo };
          setVisibleRange({ from: newFrom, to: newTo });
          
          // Reset loading flag after a delay
          setTimeout(() => {
            isLoadingMoreRef.current = false;
          }, 2000);
        }
      }
    }, 500); // Debounce for 500ms
  }, [selectedTimeframe]);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;
    
    console.log('🎨 Initializing chart');

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a1a' },
        textColor: '#ffffff',
        fontSize: 12,
        fontFamily: 'Roboto, sans-serif',
      },
      grid: {
        vertLines: { color: '#333333', style: 0 },
        horzLines: { color: '#333333', style: 0 },
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: '#666666',
          width: 1,
          style: 2,
        },
        horzLine: {
          color: '#666666',
          width: 1,
          style: 2,
        },
      },
      rightPriceScale: {
        borderColor: '#333333',
        textColor: '#ffffff',
        scaleMargins: {
          top: 0.1,
          bottom: 0.1,
        },
      },
      timeScale: {
        borderColor: '#333333',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 12,
        barSpacing: 6,
        minBarSpacing: 0.5,
        fixLeftEdge: false,
        fixRightEdge: false,
        lockVisibleTimeRangeOnResize: false,
        shiftVisibleRangeOnNewBar: true,
        visible: true,
        borderVisible: true,
      },
      width: width || chartContainerRef.current.clientWidth,
      height: 307, // Fixed height to match container
      autoSize: true, // Auto-resize to fit container
    });

    // Create candlestick series
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00B92D',
      downColor: '#FF3333',
      borderDownColor: '#FF3333',
      borderUpColor: '#00B92D',
      wickDownColor: '#FF3333',
      wickUpColor: '#00B92D',
    });

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;

    // Subscribe to visible range changes
    chart.timeScale().subscribeVisibleTimeRangeChange(handleVisibleRangeChange);

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chart) {
        chart.applyOptions({
          width: width || chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.timeScale().unsubscribeVisibleTimeRangeChange(handleVisibleRangeChange);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (chart) {
        chart.remove();
      }
    };
  }, [symbol, height, width, selectedTimeframe, handleVisibleRangeChange]);

  // Update chart when data changes
  useEffect(() => {
    if (chartData && Array.isArray(chartData) && chartData.length > 0 && seriesRef.current) {
      const existingData = seriesRef.current.data();
      
      // If we have existing data and loading more, merge them
      if (existingData && existingData.length > 0 && visibleRange) {
        console.log('🔄 Merging:', existingData.length, '+', chartData.length);
        
        // Create a map for faster lookup
        const dataMap = new Map<number, ChartData>();
        
        // Add existing data
        existingData.forEach(candle => {
          dataMap.set(candle.time as number, candle as ChartData);
        });
        
        // Add/update with new data
        chartData.forEach(candle => {
          dataMap.set(candle.time as number, candle);
        });
        
        // Convert back to array and sort
        const mergedData = Array.from(dataMap.values()).sort((a, b) => (a.time as number) - (b.time as number));
        
        console.log('✅ Total:', mergedData.length, 'candles');
        seriesRef.current.setData(mergedData);
      } else {
        seriesRef.current.setData(chartData);
        chartRef.current?.timeScale().fitContent();
      }
    }
  }, [chartData, visibleRange]);

  // Update countdown every second
  useEffect(() => {
    if (!marketData?.nextFundingTime) return;

    const updateCountdown = () => {
      const now = Math.floor(Date.now() / 1000);
      const nextFundingTime = marketData?.nextFundingTime;
      
      if (!nextFundingTime) return;
      
      const timeLeft = nextFundingTime - now;
      
      if (timeLeft > 0) {
        setCurrentCountdown(formatCountdown(timeLeft));
      } else {
        // If time has passed, recalculate next funding time
        const newNextFundingTime = getNextFundingTime();
        const newTimeLeft = newNextFundingTime - now;
        setCurrentCountdown(formatCountdown(newTimeLeft));
      }
    };

    // Update immediately
    updateCountdown();

    // Set up interval to update every second
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [marketData?.nextFundingTime]);

  // Handle timeframe change
  const handleTimeframeChange = (timeframe: string) => {
    setSelectedTimeframe(timeframe);
    setVisibleRange(null); // Reset visible range when timeframe changes
    lastLoadedRangeRef.current = null; // Reset loaded range tracking
    isLoadingMoreRef.current = false; // Reset loading flag
  };

  return (
    <Box
      sx={{
        width: '100%',
        backgroundColor: '#1a1a1a',
        borderRadius: '12px',
        overflow: 'hidden',
        position: 'relative',
        border: '1px solid #333333',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
      }}
    >
      {/* Market Data Header */}
      {marketData && (
        <Box
          sx={{
            padding: '16px 20px',
            borderBottom: '1px solid #333333',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <Box>
              <Typography sx={{ color: '#ffffff', fontSize: '24px', fontWeight: 'bold' }}>
                ${marketData.price.toFixed(5)}
              </Typography>
              <Typography sx={{ color: '#A3A3A3', fontSize: '14px' }}>
                Market Price
              </Typography>
            </Box>
            <Box>
              <Typography sx={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>
                ${(marketData.volume / 1000).toFixed(0)}k
              </Typography>
              <Typography sx={{ color: '#A3A3A3', fontSize: '14px' }}>
                Volume
              </Typography>
            </Box>
            <Box>
              <Typography sx={{ color: '#00B92D', fontSize: '16px', fontWeight: '600' }}>
                +{marketData.funding.toFixed(5)}%
              </Typography>
              <Typography sx={{ color: '#A3A3A3', fontSize: '14px' }}>
                Funding / {currentCountdown}
              </Typography>
            </Box>
          </Box>
        </Box>
      )}

      {/* Timeframe Selector */}
      <Box
        sx={{
          padding: '12px 20px',
          borderBottom: '1px solid #333333',
          display: 'flex',
          gap: '8px',
        }}
      >
        {['5M', '15M', '1H', '4H', '1D'].map((timeframe) => (
          <Button
            key={timeframe}
            onClick={() => handleTimeframeChange(timeframe)}
            sx={{
              minWidth: '40px',
              height: '32px',
              fontSize: '12px',
              fontWeight: '600',
              color: selectedTimeframe === timeframe ? '#ffffff' : '#A3A3A3',
              backgroundColor: selectedTimeframe === timeframe ? '#454545' : 'transparent',
              border: '1px solid #333333',
              borderRadius: '6px',
              textTransform: 'none',
              '&:hover': {
                backgroundColor: selectedTimeframe === timeframe ? '#454545' : '#333333',
              },
            }}
          >
            {timeframe}
          </Button>
        ))}
      </Box>

      {/* Chart Container */}
      <Box
        sx={{
          height: 307, // Fixed height for chart area
          backgroundColor: '#1a1a1a',
          position: 'relative',
          '@media (max-width: 768px)': {
            height: 307, // Keep 307px on mobile too
          },
        }}
      >
        {(isLoading || isFetching) && (
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: '#ffffff',
              fontSize: '14px',
              zIndex: 10,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Box
              sx={{
                width: '20px',
                height: '20px',
                border: '2px solid #333333',
                borderTop: '2px solid #00B92D',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                '@keyframes spin': {
                  '0%': { transform: 'rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg)' },
                },
              }}
            />
            {isLoading ? 'Loading chart...' : 'Updating chart...'}
          </Box>
        )}
        <div
          ref={chartContainerRef}
          style={{
            width: '100%',
            height: '100%',
          }}
        />
      </Box>
    </Box>
  );
};
