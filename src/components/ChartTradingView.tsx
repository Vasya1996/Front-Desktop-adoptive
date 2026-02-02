import { useEffect, useRef, useMemo } from "react";
import { createChart, ColorType, IChartApi, ISeriesApi, LineData, CrosshairMode, LineSeries } from 'lightweight-charts';
import { ChartData } from "@/types";
import { GoogleAnalytics } from "@/services";

interface PnlData {
    pnl_percentage: number;
    pnl_usd: number;
}

export interface SelectedPoint { 
    balance?: number;
    netWorth: number;
    pnlData: PnlData;
    timestamp: number;
    totalPrice?: number;
}

export interface ChartProps {
    worth_chart: Array<ChartData>;
    onSelectPoint: (point: SelectedPoint) => void;
    chartHeight?: number | string;
}

export default function ChartTradingView({ worth_chart, onSelectPoint, chartHeight = '100%' }: ChartProps) {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
    const mouseDownTimeRef = useRef<number | null>(null);
    const mountedRef = useRef(true);
    const onSelectPointRef = useRef(onSelectPoint);
    const chartDataMapRef = useRef<Map<number, ChartData>>(new Map());
    onSelectPointRef.current = onSelectPoint;

    // Transform data to TradingView format: strictly ascending time, no duplicates.
    // Y-axis is ROI % only — never mix total_price/net_worth (TON) with pnl_percentage, so tooltip ROI always matches vertical position.
    // Memoize so effect doesn't run on every parent re-render (e.g. onSelectPoint → setState → re-render → new array ref → infinite loop).
    const { transformed_chart, timestampToChartData } = useMemo(() => {
        const sorted = [...worth_chart].sort((a, b) => a.timestamp - b.timestamp);
        const byTime = new Map<number, number>();
        const timestampToChartData = new Map<number, ChartData>();
        for (const item of sorted) {
            const pct = item.pnl_percentage;
            const value = typeof pct === 'number' && !Number.isNaN(pct) ? pct : 0;
            byTime.set(item.timestamp, value);
            timestampToChartData.set(item.timestamp, item);
        }
        const transformed_chart: LineData[] = Array.from(byTime.entries())
            .sort(([t1], [t2]) => t1 - t2)
            .map(([time, value]) => ({ time: time as any, value }));
        return { transformed_chart, timestampToChartData };
    }, [worth_chart]);
    chartDataMapRef.current = timestampToChartData;

    const chartHeightNum = typeof chartHeight === 'number' ? chartHeight : 300;

    // Create chart once (like DyorChart) — only on mount / resize, NOT when data changes
    useEffect(() => {
        mountedRef.current = true;
        if (!chartContainerRef.current) return;

        if (chartRef.current) {
            try {
                chartRef.current.remove();
            } catch (_) { /* already disposed */ }
            chartRef.current = null;
            seriesRef.current = null;
        }

        // Same options as DyorChart for identical crosshair and smoothness
        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: '#222222' },
                textColor: '#ffffff',
                fontSize: 10,
                fontFamily: 'Roboto, sans-serif',
            },
            grid: {
                vertLines: { color: 'transparent', style: 0 },
                horzLines: { color: 'transparent', style: 0 },
            },
            crosshair: {
                mode: 1 as CrosshairMode,
                vertLine: {
                    color: '#666666',
                    width: 1,
                    style: 2,
                    labelVisible: false,
                },
                horzLine: {
                    color: '#666666',
                    width: 1,
                    style: 2,
                    labelVisible: false,
                },
            },
            leftPriceScale: {
                visible: true,
                borderVisible: false,
                textColor: '#9CA3AF',
                scaleMargins: { top: 0.1, bottom: 0.1 },
                minimumWidth: 40,
            },
            rightPriceScale: {
                visible: false,
            },
            timeScale: {
                visible: false,
                borderColor: '#333333',
                timeVisible: false,
                secondsVisible: false,
                rightOffset: 0,
                barSpacing: 8,
                minBarSpacing: 1,
                ticksVisible: false,
            },
            handleScroll: {
                mouseWheel: false,
                pressedMouseMove: false,
                horzTouchDrag: false,
                vertTouchDrag: false,
            },
            width: chartContainerRef.current.clientWidth,
            height: chartHeightNum,
            autoSize: true,
        });

        const lineSeries = chart.addSeries(LineSeries, {
            color: '#00B92D',
            lineWidth: 2,
            priceScaleId: 'left',
            priceFormat: {
                type: 'custom',
                formatter: (price: number) => `${Number(price).toFixed(2)}%`,
            },
            lastValueVisible: false,
            priceLineVisible: false,
        });

        chartRef.current = chart;
        seriesRef.current = lineSeries;

        // Force left price scale to 40px (library only has minimumWidth and expands for labels)
        const setWidth40 = (el: HTMLElement) => {
            el.style.width = '56px';
            el.style.minWidth = '56px';
            el.style.maxWidth = '56px';
        };
        const forceLeftScaleWidth = () => {
            const container = chartContainerRef.current;
            if (!container || chartRef.current !== chart) return;
            const canvases = container.querySelectorAll('canvas');
            for (const canvas of canvases) {
                const el = canvas as HTMLElement;
                const left = parseFloat(el.style.left) || parseFloat(getComputedStyle(el).left);
                if (left === 0) {
                    setWidth40(el);
                    if (el.parentElement) setWidth40(el.parentElement as HTMLElement);
                    break;
                }
            }
            const chartRoot = container.firstElementChild;
            const firstPane = chartRoot?.firstElementChild as HTMLElement | null;
            if (firstPane && firstPane.style?.position === 'absolute') setWidth40(firstPane);
        };
        requestAnimationFrame(forceLeftScaleWidth);
        const rafId = setTimeout(forceLeftScaleWidth, 100);

        // Subscribe to crosshair move — use the same ChartData we plotted for this timestamp
        chart.subscribeCrosshairMove((param) => {
            if (!mountedRef.current || chartRef.current !== chart) return;
            try {
                if (!param || !param.time || !param.seriesData.get(lineSeries)) return;
                const rawTime = param.time;
                const timestamp = typeof rawTime === 'number' ? rawTime : (typeof rawTime === 'string' ? parseInt(rawTime, 10) : Number(rawTime));
                const chartData = chartDataMapRef.current.get(timestamp);
                if (chartData) {
                    onSelectPointRef.current({
                        balance: chartData.balance,
                        totalPrice: chartData.total_price,
                        netWorth: (chartData?.total_price ?? chartData?.net_worth ?? 0),
                        pnlData: {
                            pnl_percentage: chartData.pnl_percentage,
                            pnl_usd: chartData.pnl_usd
                        },
                        timestamp: chartData.timestamp,
                    });
                }
            } catch (_) { /* chart disposed */ }
        });

        const handleMouseDown = () => { mouseDownTimeRef.current = Date.now(); };
        const handleMouseUp = () => {
            const elapsedTime = mouseDownTimeRef.current ? Date.now() - mouseDownTimeRef.current : 0;
            mouseDownTimeRef.current = null;
            GoogleAnalytics.chartUsage(elapsedTime);
        };

        const container = chartContainerRef.current;
        container.addEventListener('mousedown', handleMouseDown);
        container.addEventListener('mouseup', handleMouseUp);
        container.addEventListener('touchstart', handleMouseDown);
        container.addEventListener('touchend', handleMouseUp);

        return () => {
            clearTimeout(rafId);
            mountedRef.current = false;
            container.removeEventListener('mousedown', handleMouseDown);
            container.removeEventListener('mouseup', handleMouseUp);
            container.removeEventListener('touchstart', handleMouseDown);
            container.removeEventListener('touchend', handleMouseUp);
            try { chart.remove(); } catch (_) { /* already disposed */ }
            chartRef.current = null;
            seriesRef.current = null;
        };
    }, [chartHeightNum]);

    // Update data only via setData (like DyorChart) — chart is never recreated when data changes
    useEffect(() => {
        const chart = chartRef.current;
        const series = seriesRef.current;
        if (!chart || !series) return;
        try {
            if (transformed_chart.length > 0) {
                series.setData(transformed_chart);
                const values = transformed_chart.map(p => p.value);
                const minV = Math.min(...values);
                const maxV = Math.max(...values);
                const range = maxV - minV;
                const hasNegatives = minV < 0;
                const rangeHuge = range > 500 || (maxV > 0 && minV < 0 && maxV / Math.max(1, Math.abs(minV)) > 10);
                if (hasNegatives && rangeHuge) {
                    try {
                        chart.priceScale('left').applyOptions({ scaleMargins: { top: 0.1, bottom: 0.25 } });
                    } catch (_) { /* ignore */ }
                } else {
                    try {
                        chart.priceScale('left').applyOptions({ scaleMargins: { top: 0.1, bottom: 0.1 } });
                    } catch (_) { /* ignore */ }
                }
                requestAnimationFrame(() => {
                    if (chartRef.current === chart) {
                        try { chartRef.current?.timeScale().fitContent(); } catch (_) { /* disposed */ }
                    }
                });
            }
        } catch (_) { /* chart disposed */ }
    }, [transformed_chart]);

    return (
        <div 
            ref={chartContainerRef}
            className="pb-2 px-4"
            style={{ width: '100%', height: chartHeight, position: 'relative' }}
        />
    );
}
