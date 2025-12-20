import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi, LineData, LineSeries } from 'lightweight-charts';
import { Box, Typography, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { DyorIcon } from '../icons';

interface DyorChartProps {
  tokenAddress: string;
  tokenSymbol?: string;
  height?: number;
  width?: number;
}

interface ChartDataPoint {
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

export const DyorChart: React.FC<DyorChartProps> = ({
  tokenAddress,
  tokenSymbol = 'TON',
  height = 307,
  width
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'5M' | '15M' | '1H' | '4H' | '1D'>('1D');
  const [priceData, setPriceData] = useState<{ price: number; change24h: number } | null>(null);
  const [liquidity, setLiquidity] = useState<number>(0);
  const [trustScore, setTrustScore] = useState<number>(100);
  const [allChartData, setAllChartData] = useState<ChartDataPoint[]>([]);
  const [visibleRange, setVisibleRange] = useState<{ from: number; to: number } | null>(null);
  const lastLoadedRangeRef = useRef<{ from: number; to: number } | null>(null);
  const isLoadingMoreRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const loadedRangesRef = useRef<Array<{ from: number; to: number }>>([]);

  const fetchChartData = async (
    timeframe: '5M' | '15M' | '1H' | '4H' | '1D',
    customRange?: { from: Date; to: Date }
  ): Promise<ChartDataPoint[]> => {
    try {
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
      
      if (!response.ok) {
        console.error('DYOR API error:', response.status);
        return [];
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
        
        return processedPoints;
      }
      
      return [];
    } catch (error) {
      console.error('Error fetching DYOR chart data:', error);
      return [];
    }
  };

  const fetchTokenInfo = async () => {
    try {
      const response = await fetch(`https://api.dyor.io/v1/jettons/${tokenAddress}`);
      
      if (response.ok) {
        const data = await response.json();
        
        if (data?.price) {
          const priceValue = parseFloat(data.price.value || '0');
          const priceDecimals = data.price.decimals || 6;
          const price = priceValue / Math.pow(10, priceDecimals);
          
          const change24h = data.price_change_24h ? parseFloat(data.price_change_24h) : 0;
          
          setPriceData({ price, change24h });
        }
        
        if (data?.details?.liquidity) {
          const liquidityValue = parseFloat(data.details.liquidity.value || '0');
          const liquidityDecimals = data.details.liquidity.decimals || 6;
          setLiquidity(liquidityValue / Math.pow(10, liquidityDecimals));
        }
        
        if (data?.trust_score !== undefined) {
          setTrustScore(data.trust_score);
        }
      }
    } catch (error) {
      console.error('Error fetching token info:', error);
    }
  };

  const { data: initialChartData } = useQuery<ChartDataPoint[]>({
    queryKey: ['dyorChart', tokenAddress, selectedTimeframe],
    queryFn: () => fetchChartData(selectedTimeframe),
    refetchInterval: 30000,
    staleTime: 10000,
    enabled: !!tokenAddress,
  });

  useEffect(() => {
    if (initialChartData && initialChartData.length > 0) {
      setAllChartData(initialChartData);
      loadedRangesRef.current = [];
      const config = TIMEFRAME_CONFIG[selectedTimeframe];
      const to = Math.floor(Date.now() / 1000);
      const from = to - (config.hours * 60 * 60);
      loadedRangesRef.current.push({ from, to });
      setVisibleRange(null);
      isLoadingMoreRef.current = false;
      
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    }
  }, [initialChartData, selectedTimeframe]);

  const loadHistoricalData = useCallback(async (fromTime: number, toTime: number) => {
    if (isLoadingMoreRef.current || !tokenAddress) return;
    
    const alreadyLoaded = loadedRangesRef.current.some(range => 
      range.from <= fromTime && range.to >= toTime
    );
    
    if (alreadyLoaded) {
      return;
    }

    isLoadingMoreRef.current = true;
    
    try {
      const fromDate = new Date(fromTime * 1000);
      const toDate = new Date(toTime * 1000);
      const config = TIMEFRAME_CONFIG[selectedTimeframe];
      
      const newData = await fetchChartData(selectedTimeframe, {
        from: fromDate,
        to: toDate
      });
      
      if (newData.length > 0) {
        setAllChartData(prevData => {
          const dataMap = new Map<number, ChartDataPoint>();
          
          prevData.forEach(point => {
            dataMap.set(point.time, point);
          });
          
          newData.forEach(point => {
            dataMap.set(point.time, point);
          });
          
          const merged = Array.from(dataMap.values()).sort((a, b) => a.time - b.time);
          return merged;
        });
        
        loadedRangesRef.current.push({ from: fromTime, to: toTime });
        loadedRangesRef.current.sort((a, b) => a.from - b.from);
      }
    } catch (error) {
      console.error('Error loading historical data:', error);
    } finally {
      isLoadingMoreRef.current = false;
    }
  }, [selectedTimeframe, tokenAddress]);

  const handleVisibleRangeChange = useCallback((newVisibleRange: any) => {
    if (!newVisibleRange || isLoadingMoreRef.current || loadedRangesRef.current.length === 0) return;
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      const { from } = newVisibleRange;
      const currentTime = Math.floor(Date.now() / 1000);
      const leftBoundary = Math.floor(from);
      
      const earliestLoaded = Math.min(...loadedRangesRef.current.map(r => r.from));
      
      if (leftBoundary < earliestLoaded - 3600) {
        const config = TIMEFRAME_CONFIG[selectedTimeframe];
        const hoursToLoad = Math.min(720, config.hours);
        const newFrom = Math.max(leftBoundary - (hoursToLoad * 60 * 60), 0);
        const newTo = leftBoundary;
        
        loadHistoricalData(newFrom, newTo);
      }
      
      setVisibleRange({ from: leftBoundary, to: Math.floor(newVisibleRange.to) });
    }, 500);
  }, [selectedTimeframe, loadHistoricalData]);

  useEffect(() => {
    if (tokenAddress) {
      fetchTokenInfo();
    }
  }, [tokenAddress]);

  useEffect(() => {
    if (!chartContainerRef.current || !tokenAddress) return;

    if (chartRef.current) {
      chartRef.current.remove();
    }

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
      },
      width: width || chartContainerRef.current.clientWidth,
      height: height,
      autoSize: true,
    });

    const lineColor = priceData?.change24h && priceData.change24h < 0 ? '#FF3333' : '#00B92D';
    
    const lineSeries = chart.addSeries(LineSeries, {
      color: lineColor,
      lineWidth: 2,
      priceFormat: {
        type: 'price',
        precision: 4,
        minMove: 0.0001,
      },
    });

    chartRef.current = chart;
    seriesRef.current = lineSeries;

    chart.timeScale().subscribeVisibleTimeRangeChange(handleVisibleRangeChange);

    return () => {
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
        seriesRef.current = null;
      }
    };
  }, [tokenAddress, height, width, handleVisibleRangeChange]);

  useEffect(() => {
    if (!seriesRef.current || !allChartData || allChartData.length === 0) {
      return;
    }

    const formattedData: LineData[] = allChartData
      .sort((a, b) => a.time - b.time)
      .map(point => ({
        time: point.time as any,
        value: point.value
      }));
    
    try {
      const existingData = seriesRef.current.data();
      
      if (existingData && existingData.length > 0 && visibleRange) {
        const dataMap = new Map<number, LineData>();
        
        existingData.forEach(point => {
          dataMap.set(point.time as number, point);
        });
        
        formattedData.forEach(point => {
          dataMap.set(point.time as number, point);
        });
        
        const merged = Array.from(dataMap.values()).sort((a, b) => 
          (a.time as number) - (b.time as number)
        );
        
        seriesRef.current.setData(merged);
      } else {
        seriesRef.current.setData(formattedData);
        
        if (chartRef.current && !visibleRange) {
          setTimeout(() => {
            if (chartRef.current) {
              chartRef.current.timeScale().fitContent();
            }
          }, 200);
        }
      }
    } catch (error) {
      console.error('Error setting chart data:', error);
    }
  }, [allChartData, visibleRange]);

  const formatPrice = (value: number): string => {
    if (value >= 1000) {
      return `$${value.toFixed(2)}`;
    }
    if (value >= 1) {
      return `$${value.toFixed(2)}`;
    }
    return `$${value.toFixed(4)}`;
  };

  const formatLiquidity = (value: number): string => {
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

  return (
    <Box sx={{  borderRadius: '10px', padding: '16px' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <Box>
          {priceData && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Typography sx={{ color: '#fff', fontSize: '16px', fontWeight: 500 }}>
                {formatPrice(priceData.price)} USD
              </Typography>
              <Typography sx={{ 
                color: priceData.change24h >= 0 ? '#00B92D' : '#FF3333', 
                fontSize: '14px' 
              }}>
                {priceData.change24h >= 0 ? '+' : ''}{priceData.change24h.toFixed(2)}%
              </Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            {(['5M', '15M', '1H', '4H', '1D'] as const).map((tf) => (
              <Button
                key={tf}
                onClick={() => setSelectedTimeframe(tf)}
                sx={{
                  minWidth: '46px',
                  height: '26px',
                  fontSize: '15px',
                  lineHeight: '22px',
                  fontWeight: '600',
                  color: selectedTimeframe === tf ? '#ffffff' : '#A3A3A3',
                  backgroundColor: selectedTimeframe === tf ? '#454545' : 'transparent',
                  border: selectedTimeframe === tf ? '1px solid #333333' : 'none',
                  borderRadius: '7px',
                  textTransform: 'none',
                  '&:hover': {
                    backgroundColor: selectedTimeframe === tf ? '#454545' : '#333333',
                  },
                }}
              >
                {TIMEFRAME_CONFIG[tf].label}
              </Button>
            ))}
          </Box>
        </Box>
      </Box>
      
      <Box 
        ref={chartContainerRef} 
        sx={{ 
          width: '100%', 
          height: `${height}px`,
          position: 'relative'
        }} 
      />
      
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
        <DyorIcon size={20} />
        <Typography sx={{ color: '#A3A3A3', fontSize: '10px' }}>
          Charts by TradingView, data provided by DYOR.io
        </Typography>
      </Box>
    </Box>
  );
};
