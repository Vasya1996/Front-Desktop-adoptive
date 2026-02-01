import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi, LineData, LineSeries } from 'lightweight-charts';
import { Box, Typography, Button } from '@mui/material';
import { DyorIcon } from '../icons';
import { useDyorChartData, fetchDyorChartData, ChartDataPoint } from './hooks/useDyorChartData';
import { useDyorTokenInfo } from './hooks/useDyorTokenInfo';

interface DyorChartProps {
  tokenAddress: string;
  tokenSymbol?: string;
  height?: number;
  width?: number;
  tonPrice?: number;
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
  height = 307,
  width,
  tonPrice,
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'5M' | '15M' | '1H' | '4H' | '1D'>('4H');
  const [currency, setCurrency] = useState<'TON' | 'USD'>('TON');
  const [priceData, setPriceData] = useState<{ price: number; change24h: number } | null>(null);
  const [allChartData, setAllChartData] = useState<ChartDataPoint[]>([]);
  const [visibleRange, setVisibleRange] = useState<{ from: number; to: number } | null>(null);
  const isLoadingMoreRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const loadedRangesRef = useRef<Array<{ from: number; to: number }>>([]);

  // Use shared hook for DYOR token info (cached, updates once per minute)
  const { data: dyorTokenInfo } = useDyorTokenInfo(tokenAddress);

  const { data: initialChartData } = useDyorChartData(tokenAddress, selectedTimeframe);

  const downsampleData = useCallback((data: ChartDataPoint[], maxPoints: number = 2000): ChartDataPoint[] => {
    if (!data || data.length === 0) {
      return [];
    }

    const sortedData = [...data].sort((a, b) => a.time - b.time);
    
    if (sortedData.length <= maxPoints) {
      return sortedData;
    }

    const step = Math.ceil(sortedData.length / maxPoints);
    const downsampled: ChartDataPoint[] = [];
    
    for (let i = 0; i < sortedData.length; i += step) {
      const chunk = sortedData.slice(i, Math.min(i + step, sortedData.length));
      if (chunk.length > 0) {
        const avgTime = Math.floor(chunk.reduce((sum, p) => sum + p.time, 0) / chunk.length);
        const avgValue = chunk.reduce((sum, p) => sum + p.value, 0) / chunk.length;
        downsampled.push({ time: avgTime, value: avgValue });
      }
    }

    if (downsampled.length > 0 && downsampled[downsampled.length - 1].time !== sortedData[sortedData.length - 1].time) {
      downsampled.push(sortedData[sortedData.length - 1]);
    }

    return downsampled;
  }, []);

  const valueMultiplier = currency === 'USD' && tonPrice && tonPrice > 0 ? tonPrice : 1;

  useLayoutEffect(() => {
    if (initialChartData && initialChartData.length > 0 && seriesRef.current && chartRef.current) {
      const formattedData: LineData[] = initialChartData.map(point => ({
        time: point.time as any,
        value: point.value * valueMultiplier
      }));
      
      seriesRef.current.setData(formattedData);
      
      requestAnimationFrame(() => {
        if (chartRef.current) {
          try {
            chartRef.current.priceScale('right').applyOptions({ autoScale: true });
            chartRef.current.timeScale().fitContent();
          } catch (_) { /* ignore */ }
        }
      });
    }
  }, [initialChartData, selectedTimeframe, valueMultiplier]);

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
      
      const newData = await fetchDyorChartData(tokenAddress, selectedTimeframe, {
        from: fromDate,
        to: toDate
      });
      
      if (newData.length > 0) {
        setAllChartData(prevData => {
          const dataMap = new Map<number, ChartDataPoint>();
          
          prevData.forEach(point => {
            dataMap.set(point.time, point);
          });
          
          newData.forEach((point: ChartDataPoint) => {
            dataMap.set(point.time, point);
          });
          
          const merged = Array.from(dataMap.values()).sort((a, b) => a.time - b.time);
          return downsampleData(merged, 2000);
        });
        
        loadedRangesRef.current.push({ from: fromTime, to: toTime });
        loadedRangesRef.current.sort((a, b) => a.from - b.from);
      }
    } catch (error) {
      console.error('Error loading historical data:', error);
    } finally {
      isLoadingMoreRef.current = false;
    }
  }, [selectedTimeframe, tokenAddress, downsampleData]);

  const handleVisibleRangeChange = useCallback((newVisibleRange: any) => {
    if (!newVisibleRange || isLoadingMoreRef.current || loadedRangesRef.current.length === 0) return;
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      const { from } = newVisibleRange;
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

  // Update price data when DYOR token info is available
  useEffect(() => {
    if (dyorTokenInfo) {
      setPriceData({
        price: dyorTokenInfo.price,
        change24h: dyorTokenInfo.change24h,
      });
    }
  }, [dyorTokenInfo]);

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
      localization: {
        priceFormatter: (price: number) => {
          const abs = Math.abs(price);
          if (abs > 0 && abs < 0.01) return price.toFixed(6);
          return price.toFixed(4);
        },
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
          top: 0.2,
          bottom: 0.2,
        },
        autoScale: true,
        ticksVisible: true,
        alignLabels: false,
        entireTextOnly: false,
      },
      timeScale: {
        borderColor: '#333333',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 12,
        barSpacing: 8,
        minBarSpacing: 1,
      },
      handleScroll: {
        mouseWheel: false,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: true,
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
        precision: 6,
        minMove: 0.000001,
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
    if (!seriesRef.current || !allChartData || allChartData.length === 0 || !visibleRange) {
      return;
    }
    
    const formattedData: LineData[] = allChartData
      .map(point => ({
        time: point.time as any,
        value: point.value * valueMultiplier
      }));
    
    try {
      const existingData = seriesRef.current.data();
      
      if (existingData && existingData.length > 0) {
        const dataMap = new Map<number, LineData>();
        
        existingData.forEach(point => {
          if ('value' in point && typeof (point as any).value === 'number') {
            dataMap.set(point.time as number, point as LineData);
          }
        });
        
        formattedData.forEach(point => {
          dataMap.set(point.time as number, point);
        });
        
        const merged = Array.from(dataMap.values()).sort((a, b) => 
          (a.time as number) - (b.time as number)
        );
        
        const mergedChartPoints: ChartDataPoint[] = merged.map(p => ({
          time: p.time as number,
          value: (p as LineData).value
        }));
        
        const optimizedMerged = downsampleData(mergedChartPoints, 2000);
        const optimizedFormatted = optimizedMerged.map(point => ({
          time: point.time as any,
          value: point.value
        }));
        
        seriesRef.current.setData(optimizedFormatted);
        
        requestAnimationFrame(() => {
          if (chartRef.current) {
            try {
              chartRef.current.priceScale('right').applyOptions({ autoScale: true });
            } catch (_) { /* ignore */ }
          }
        });
      }
    } catch (error) {
      console.error('Error setting chart data:', error);
    }
  }, [allChartData, visibleRange, downsampleData, valueMultiplier]);

  return (
    <Box sx={{  borderRadius: '10px', padding: '16px 0px', }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <Box>
          <Box sx={{ display: 'flex', gap: '8px', marginTop: '8px', }}>
            {(['5M', '15M', '1H', '4H', '1D'] as const).map((tf) => (
              <Button
                key={tf}
                onClick={() => setSelectedTimeframe(tf)}
                sx={{
                  minWidth: '46px',
                  '@media (max-width: 400px)': { minWidth: '32px' },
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
        <Box sx={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          {(['TON', 'USD'] as const).map((c) => (
            <Button
              key={c}
              onClick={() => setCurrency(c)}
              sx={{
                minWidth: '46px',
                '@media (max-width: 400px)': { minWidth: '32px' },
                height: '26px',
                fontSize: '15px',
                lineHeight: '22px',
                fontWeight: '600',
                color: currency === c ? '#ffffff' : '#A3A3A3',
                backgroundColor: currency === c ? '#454545' : 'transparent',
                border: currency === c ? '1px solid #333333' : 'none',
                borderRadius: '7px',
                textTransform: 'none',
                '&:hover': {
                  backgroundColor: currency === c ? '#454545' : '#333333',
                },
              }}
            >
              {c}
            </Button>
          ))}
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
