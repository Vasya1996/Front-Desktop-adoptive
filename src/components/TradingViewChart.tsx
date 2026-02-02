import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi, CandlestickData, CandlestickSeries } from 'lightweight-charts';
import { Box, Typography, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';

interface TradingViewChartProps {
  symbol?: string;
  timeframe?: string;
  height?: number;
  width?: number;
  marketData?: {
    price: number;
    volume: number;
    funding: number;
    nextFundingTime: number;
  };
  headerType?: 'market' | 'metrics';
  metricsData?: {
    mcap?: number;
    fdv?: number;
    liquidity?: number;
    volume24h?: number;
  };
  showHeader?: boolean;
}

interface ChartData extends CandlestickData {
  volume: number;
}

const TIMEFRAME_CONFIG = {
  '5M': { resolution: 5, hours: 48, countback: 1000 },
  '15M': { resolution: 15, hours: 168, countback: 800 },
  '1H': { resolution: 60, hours: 720, countback: 600 },
  '4H': { resolution: 240, hours: 2160, countback: 500 },
  '1D': { resolution: '1D', hours: 8760, countback: 100 } // Reduced countback for 1D to get more recent data
};

const TIMEFRAME_SECONDS = {
  '5M': 300,
  '15M': 900,
  '1H': 3600,
  '4H': 14400,
  '1D': 86400
};

// Normalize symbol for API requests (e.g., USD₮ -> USDT)
const normalizeSymbol = (symbol: string): string => {
  const symbolMap: Record<string, string> = {
    'USD₮': 'USDT',
  };
  
  return symbolMap[symbol] || symbol;
};

const formatMetricValue = (value: number): string => {
  if (value >= 1000000000) {
    return `$${(value / 1000000000).toFixed(2)}b`;
  }
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(2)}m`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}k`;
  }
  return `$${value.toFixed(2)}`;
};

export const TradingViewChart: React.FC<TradingViewChartProps> = ({ 
  symbol = 'TON', 
  timeframe: propTimeframe,
  height = 400, 
  width,
  marketData: propMarketData,
  headerType = 'market',
  metricsData,
  showHeader = true
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState(propTimeframe || '5M');
  const [currentCountdown, setCurrentCountdown] = useState('00:00:00');

  // Update selectedTimeframe when prop changes
  useEffect(() => {
    if (propTimeframe && propTimeframe !== selectedTimeframe) {
      setSelectedTimeframe(propTimeframe);
    }
  }, [propTimeframe, selectedTimeframe]);
  const [visibleRange, setVisibleRange] = useState<{ from: number; to: number } | null>(null);
  const lastLoadedRangeRef = useRef<{ from: number; to: number } | null>(null);
  const isLoadingMoreRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const getNextFundingTime = (): number => {
    const now = new Date();
    const currentHour = now.getUTCHours();
    const fundingHours = [0, 8, 16];
    let nextFundingHour = fundingHours.find(hour => hour > currentHour);
    
    if (!nextFundingHour) {
      nextFundingHour = 0;
      now.setUTCDate(now.getUTCDate() + 1);
    }
    
    const nextFunding = new Date(now);
    nextFunding.setUTCHours(nextFundingHour, 0, 0, 0);
    return Math.floor(nextFunding.getTime() / 1000);
  };

  const formatCountdown = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const marketData = propMarketData || {
    price: 0,
    volume: 0,
    funding: 0,
    nextFundingTime: getNextFundingTime()
  };

  console.log('symbol', symbol);
  const fetchChartData = async (timeframe: string = '5M', range?: { from: number; to: number } | null): Promise<ChartData[]> => {
    try {
      const now = Math.floor(Date.now() / 1000);
      const config = TIMEFRAME_CONFIG[timeframe as keyof typeof TIMEFRAME_CONFIG] || TIMEFRAME_CONFIG['5M'];
      
      let from: number, to: number;
      if (range) {
        from = Math.floor(range.from);
        to = Math.floor(range.to);
      } else {
        from = now - (config.hours * 60 * 60);
        to = now;
      }
      
      // Normalize symbol before using in URL
      const normalizedSymbol = normalizeSymbol(symbol);
      const url = `https://api5.storm.tg/datafeed-api/history?symbol=${encodeURIComponent(normalizedSymbol)}&resolution=${config.resolution}&from=${from}&to=${to}&countback=${config.countback}&unitId=`;
      const response = await fetch(url);
      
      if (!response.ok) return [];
      
      const data = await response.json();
      console.log('response', data);
      
      if (data.s === 'ok' && data.t && data.o && data.h && data.l && data.c && data.v) {
        return data.t.map((time: number, index: number) => ({
          time,
          open: data.o[index],
          high: data.h[index],
          low: data.l[index],
          close: data.c[index],
          volume: data.v[index]
        }));
      }
      
      return [];
    } catch (error) {
      return [];
    }
  };

  const { data: chartData } = useQuery<ChartData[]>({
    queryKey: ['chartData', symbol, selectedTimeframe, visibleRange],
    queryFn: () => fetchChartData(selectedTimeframe, visibleRange),
    refetchInterval: 15000,
    staleTime: 2000,
    enabled: !!symbol,
  });

  const handleVisibleRangeChange = useCallback((newVisibleRange: any) => {
    if (!newVisibleRange || isLoadingMoreRef.current) return;
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      const { from } = newVisibleRange;
      const currentTime = Math.floor(Date.now() / 1000);
      const timeframeSec = TIMEFRAME_SECONDS[selectedTimeframe as keyof typeof TIMEFRAME_SECONDS] || 300;
      const leftBoundary = Math.floor(from);
      
      const shouldLoadMore = leftBoundary < currentTime - (2 * 60 * 60);
      
      if (shouldLoadMore) {
        isLoadingMoreRef.current = true;
        const newFrom = leftBoundary - (timeframeSec * 200);
        const newTo = leftBoundary;
        
        lastLoadedRangeRef.current = { from: newFrom, to: newTo };
        setVisibleRange({ from: newFrom, to: newTo });
        
        setTimeout(() => {
          isLoadingMoreRef.current = false;
        }, 1000);
      }
    }, 500);
  }, [selectedTimeframe]);

  useEffect(() => {
    if (!chartContainerRef.current) return;
    
    // Force reset all state
    setVisibleRange(null);
    lastLoadedRangeRef.current = null;
    isLoadingMoreRef.current = false;
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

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
        barSpacing: 8,
        minBarSpacing: 1,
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
      // Price formatting - 4 decimal places for values > 1000
      priceFormat: {
        type: 'price',
        precision: 4, // 4 decimal places for values > 1000
        minMove: 0.0001, // Minimum price movement
      },
    });

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;

    // Set price scale options
    chart.priceScale('right').applyOptions({
      autoScale: true,
      scaleMargins: {
        top: 0.1,
        bottom: 0.1,
      },
    });

    // Subscribe to visible range changes
    chart.timeScale().subscribeVisibleTimeRangeChange(handleVisibleRangeChange);

    // Set initial scale after chart creation with multiple attempts
    const setInitialScale = () => {
      const now = Math.floor(Date.now() / 1000);
      let hoursBack = 12;
      
      switch (selectedTimeframe) {
        case '5M': hoursBack = 2; break;
        case '15M': hoursBack = 6; break;
        case '1H': hoursBack = 24; break;
        case '4H': hoursBack = 48; break;
        case '1D': hoursBack = 7; break;
      }
      
      const fromTime = now - (hoursBack * 60 * 60);
      try {
        if (chart && chart.timeScale) {
          chart.timeScale().setVisibleRange({
            from: fromTime,
            to: now
          } as any);
        }
      } catch (error) {
        // Retry after delay
        setTimeout(() => {
          try {
            if (chart && chart.timeScale) {
              chart.timeScale().setVisibleRange({
                from: fromTime,
                to: now
              } as any);
            }
          } catch (retryError) {
            // Final attempt
            setTimeout(() => {
              try {
                if (chart && chart.timeScale) {
                  chart.timeScale().setVisibleRange({
                    from: fromTime,
                    to: now
                  } as any);
                }
              } catch (finalError) {
                // Ignore final error
              }
            }, 500);
          }
        }, 100);
      }
    };
    
    // Try multiple times to ensure chart is ready
    setTimeout(setInitialScale, 100);
    setTimeout(setInitialScale, 300);
    setTimeout(setInitialScale, 500);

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

  useEffect(() => {
    if (!chartData?.length || !seriesRef.current) return;
    
    const existingData = seriesRef.current.data();
    
    if (existingData?.length && visibleRange) {
      const dataMap = new Map<number, ChartData>();
      existingData.forEach(candle => dataMap.set(candle.time as number, candle as ChartData));
      chartData.forEach(candle => dataMap.set(candle.time as number, candle));
      
      const mergedData = Array.from(dataMap.values()).sort((a, b) => (a.time as number) - (b.time as number));
      seriesRef.current.setData(mergedData);
    } else {
      seriesRef.current.setData(chartData);
      
      if (chartData.length > 0) {
        const firstPrice = chartData[0].close;
        let precision = 4;
        
        if (firstPrice < 0.001) precision = 8;
        else if (firstPrice < 0.1) precision = 6;
        else if (firstPrice < 1) precision = 6;
        else if (firstPrice < 1000) precision = 4;
        else if (firstPrice < 100000) precision = 2;
        else precision = 1;
        
        seriesRef.current.applyOptions({
          priceFormat: {
            type: 'price',
            precision,
            minMove: precision >= 8 ? 0.00000001 : precision >= 6 ? 0.000001 : precision >= 4 ? 0.0001 : 0.01,
          },
        });
        
      }
      
      // Always set scale when data loads, regardless of existing data
      if (chartData.length > 0) {
        const now = Math.floor(Date.now() / 1000);
        let hoursBack = 12; // Default for 1D timeframe
        
        // Adjust hours based on timeframe
        switch (selectedTimeframe) {
          case '5M':
            hoursBack = 2; // Show last 2 hours for 5M
            break;
          case '15M':
            hoursBack = 6; // Show last 6 hours for 15M
            break;
          case '1H':
            hoursBack = 24; // Show last 24 hours for 1H
            break;
          case '4H':
            hoursBack = 48; // Show last 48 hours for 4H
            break;
          case '1D':
            hoursBack = 7; // Show last 7 days for 1D
            break;
        }
        
        const fromTime = now - (hoursBack * 60 * 60);
        
        // Force scale update when data loads with multiple attempts
        const setScale = () => {
          try {
            if (chartRef.current) {
              chartRef.current.timeScale().setVisibleRange({
                from: fromTime,
                to: now
              } as any);
            }
          } catch (error) {
            // Retry after a short delay if failed
            setTimeout(() => {
              try {
                if (chartRef.current) {
                  chartRef.current.timeScale().setVisibleRange({
                    from: fromTime,
                    to: now
                  } as any);
                }
              } catch (retryError) {
                // Final attempt after longer delay
                setTimeout(() => {
                  try {
                    if (chartRef.current) {
                      chartRef.current.timeScale().setVisibleRange({
                        from: fromTime,
                        to: now
                      } as any);
                    }
                  } catch (finalError) {
                    // Ignore final error
                  }
                }, 500);
              }
            }, 100);
          }
        };
        
        // Try immediately
        setScale();
        
        // Also try after a delay to ensure chart is ready
        setTimeout(setScale, 100);
        setTimeout(setScale, 300);
      }
    }
  }, [chartData, visibleRange, selectedTimeframe]);

  useEffect(() => {
    if (seriesRef.current) {
      seriesRef.current.setData([]);
    }
    
    // Reset scale and state when symbol changes
    setVisibleRange(null);
    lastLoadedRangeRef.current = null;
    isLoadingMoreRef.current = false;
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
  }, [symbol]);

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
        const newNextFundingTime = getNextFundingTime();
        const newTimeLeft = newNextFundingTime - now;
        setCurrentCountdown(formatCountdown(newTimeLeft));
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [marketData?.nextFundingTime]);

  const handleTimeframeChange = (timeframe: string) => {
    setSelectedTimeframe(timeframe);
    setVisibleRange(null);
    lastLoadedRangeRef.current = null;
    isLoadingMoreRef.current = false;
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    // Reset chart data when timeframe changes
    if (seriesRef.current) {
      seriesRef.current.setData([]);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Header */}
      {showHeader && headerType === 'metrics' && metricsData ? (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '16px 0px 0px',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <Box sx={{ flex: 1 }}>
              <Typography
                sx={{
                  color: '#A3A3A3',
                  fontSize: '12px',
                  fontWeight: '500',
                  marginBottom: '4px',
                }}
              >
                Mcap
              </Typography>
              <Typography
                sx={{
                  color: '#ffffff',
                  fontSize: '15px',
                  fontWeight: '500',
                }}
              >
                {metricsData.mcap !== undefined ? formatMetricValue(metricsData.mcap) : '$0.00'}
              </Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography
                sx={{
                  color: '#A3A3A3',
                  fontSize: '12px',
                  fontWeight: '500',
                  marginBottom: '4px',
                }}
              >
                FDV
              </Typography>
              <Typography
                sx={{
                  color: '#ffffff',
                  fontSize: '15px',
                  fontWeight: '500',
                }}
              >
                {metricsData.fdv !== undefined ? formatMetricValue(metricsData.fdv) : '$0.00'}
              </Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography
                sx={{
                  color: '#A3A3A3',
                  fontSize: '12px',
                  fontWeight: '500',
                  marginBottom: '4px',
                }}
              >
                LIQ
              </Typography>
              <Typography
                sx={{
                  color: '#ffffff',
                  fontSize: '15px',
                  fontWeight: '500',
                }}
              >
                {metricsData.liquidity !== undefined ? formatMetricValue(metricsData.liquidity) : '$0.00'}
              </Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography
                sx={{
                  color: '#A3A3A3',
                  fontSize: '12px',
                  fontWeight: '500',
                  marginBottom: '4px',
                }}
              >
                Volume 24h
              </Typography>
              <Typography
                sx={{
                  color: '#ffffff',
                  fontSize: '15px',
                  fontWeight: '500',
                }}
              >
                {metricsData.volume24h !== undefined ? formatMetricValue(metricsData.volume24h) : '$0.00'}
              </Typography>
            </Box>
          </Box>
        </Box>
      ) : showHeader && marketData ? (
        <Box
          sx={{
            padding: '16px 0px 0px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <Box>
              <Typography sx={{ color: '#A3A3A3', fontSize: '12px', fontWeight: '500' }}>
                Market Price
              </Typography>
              <Typography sx={{ color: '#ffffff', fontSize: '15px', fontWeight: '500' }}>
                ${marketData.price.toFixed(4)}
              </Typography>
            </Box>
            <Box>
              <Typography sx={{ color: '#A3A3A3', fontSize: '12px', fontWeight: '500' }}>
                Volume
              </Typography>
              <Typography sx={{ color: '#ffffff', fontSize: '15px', fontWeight: '500' }}>
                ${typeof marketData.volume === 'number' && !isNaN(marketData.volume) ? 
                  (marketData.volume >= 1000000000 ? (marketData.volume / 1000000000).toFixed(1) + 'B' :
                   marketData.volume >= 1000000 ? (marketData.volume / 1000000).toFixed(1) + 'M' :
                   marketData.volume >= 1000 ? (marketData.volume / 1000).toFixed(0) + 'k' :
                   marketData.volume.toFixed(2)) : '0.00'}
              </Typography>
            </Box>
            <Box>
              <Typography sx={{ color: '#A3A3A3', fontSize: '12px', fontWeight: '500' }}>
                Funding / Countdown
              </Typography>
              <Typography 
                sx={{ 
                  color: marketData.funding >= 0 ? '#00B92D' : '#FF3333', 
                  fontSize: '15px', 
                  fontWeight: '500' 
                }}
              >
                {marketData.funding >= 0 ? '+' : ''}{marketData.funding.toFixed(5)}% / <span style={{color: '#fff'}}>{currentCountdown}</span>
              </Typography>
            </Box>
          </Box>
        </Box>
      ) : null}

      {/* Timeframe Selector */}
      <Box
        sx={{
          padding: '16px 0px',
          display: 'flex',
          gap: '8px',
        }}
      >
        {['5M', '15M', '1H', '4H', '1D'].map((timeframe) => (
          <Button
            key={timeframe}
            onClick={() => handleTimeframeChange(timeframe)}
            sx={{
              minWidth: '46px',
              height: '26px',
              fontSize: '15px',
              lineHeight: '22px',
              fontWeight: '600',
              color: selectedTimeframe === timeframe ? '#ffffff' : '#A3A3A3',
              backgroundColor: selectedTimeframe === timeframe ? '#454545' : 'transparent',
              border: selectedTimeframe === timeframe ? '1px solid #333333' : 'none',
              borderRadius: '7px',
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
