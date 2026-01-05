import { useState, useEffect, useRef } from "react";
import { useTonAddress } from "@tonconnect/ui-react";
import { LineChart, Line, ResponsiveContainer, Tooltip, ReferenceLine, XAxis, YAxis } from "recharts";
// import { LineChart, Line, ResponsiveContainer, Tooltip, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartData } from "@/types";
import { GoogleAnalytics } from "@/services";

interface ChartMouseEvent {
    activeTooltipIndex?: number;
    activeLabel?: string | number;  // Use more specific type if known
    activeCoordinate?: { x: number; y: number };
    // Add other properties you expect
}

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
    onMouseMove?: (data: ChartMouseEvent) => void;
    onMouseDown?: () => void;
    onMouseUp?: () => void;
    onSelectPoint: (point: SelectedPoint) => void;
    chartHeight?: number | string;
}

export default function Chart({ worth_chart, onMouseMove, onMouseDown, onMouseUp, onSelectPoint, chartHeight = '100%' }: ChartProps) {
    const walletAddress = useTonAddress();

    const [isMouseDown, setIsMouseDown] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState<number | undefined>(undefined);
    const [activeX, setActiveX] = useState<number | null>(null);
    const [activeY, setActiveY] = useState<number | null>(null);
    

    const mouseDownTimeRef = useRef<number | null>(null);

    const transformed_chart = worth_chart.map((item, index) => ({
        timestamp: item.timestamp,
        // Prefer PnL percentage for ROI chart; fallback to total_price/net_worth
        price: (typeof item.pnl_percentage === 'number' ? item.pnl_percentage : undefined) ?? (item.total_price ?? item.net_worth),
        isHighlighted: index === highlightedIndex,
        pnlUsd: item.pnl_usd,
        pnl_percentage: item.pnl_percentage,
        totalPrice: item.total_price
    }));

    // const hasPercentage = worth_chart.some((i) => typeof i.pnl_percentage === 'number' && !Number.isNaN(i.pnl_percentage));
    // const yTicks = hasPercentage ? [-10, 0, 10, 20, 30, 40] : undefined;
    // const formatPercent = (num: number) =>
    //     `${new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num)}%`;

    useEffect(() => {
        if (isMouseDown) {
            document.body.classList.add("no-scroll");
        } else {
            document.body.classList.remove("no-scroll");
        }

        return () => {
            document.body.classList.remove("no-scroll");
        };
    }, [isMouseDown]);

    const handleChartMouseMove = (data: ChartMouseEvent) => {
        if (data && data.activeLabel !== undefined) {
            const index = data.activeTooltipIndex;
            if (index !== undefined && worth_chart) {

                const chartData = worth_chart[index];
                const pointTimestamp = chartData?.timestamp;
                // Use same Y metric as the line (pnl_percentage when available)
                const updatedValue =
                    (typeof chartData?.pnl_percentage === 'number' && !Number.isNaN(chartData?.pnl_percentage))
                        ? chartData!.pnl_percentage
                        : (chartData?.total_price ?? chartData?.net_worth ?? 0);
                const updatedPnlData = {
                    pnl_percentage: chartData.pnl_percentage,
                    pnl_usd: chartData.pnl_usd
                };

                setHighlightedIndex(index);

                setActiveX(pointTimestamp);
                setActiveY(updatedValue);

                onSelectPoint({
                    balance: chartData.balance,
                    totalPrice: chartData.total_price,
                    netWorth: (chartData?.total_price ?? chartData?.net_worth ?? 0),
                    pnlData: updatedPnlData,
                    timestamp: pointTimestamp,
                });

                onMouseMove && onMouseMove(data);
            }
        }
    };

    const handleMouseDown = () => {
        mouseDownTimeRef.current = Date.now();
        setIsMouseDown(true);
        onMouseDown && onMouseDown();
    };

    const handleMouseUp = () => {
        const mouseUpTime = Date.now();
        const elapsedTime = mouseDownTimeRef.current
            ? mouseUpTime - mouseDownTimeRef.current
            : 0;

        // Reset mouseDownTimeRef
        mouseDownTimeRef.current = null;
        GoogleAnalytics.chartUsage(elapsedTime);
        
        setIsMouseDown(false);
        onMouseUp && onMouseUp();
    };

    const maxValue = transformed_chart.length > 0 
        ? Math.max(...transformed_chart.map(item => item.price || 0))
        : 0;
    const minValue = transformed_chart.length > 0 
        ? Math.min(...transformed_chart.map(item => item.price || 0))
        : 0;
    const range = maxValue - minValue;
    const paddingTop = range * 0.1;
    const domainTop = maxValue + paddingTop;
    const domainBottom = minValue - (range > 0 ? paddingTop : 0);

    return (
        <ResponsiveContainer className="pb-2 px-4" width="100%" height={chartHeight}>
            <LineChart
                data={transformed_chart}
                onMouseMove={handleChartMouseMove}
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
                margin={{ top: 20, right: 8, bottom: walletAddress ? 0 : 83, left: 0 }}
            >
                <Line
                    type="monotone"
                    dataKey="price"
                    yAxisId="0"
                    dot={false}
                    stroke="#00B92D"
                    strokeWidth={2}
                    strokeOpacity={highlightedIndex !== undefined ? 0.7 : 1}
                />

                <XAxis
                    dataKey="timestamp"
                    domain={['dataMin', 'dataMax']}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#9CA3AF', fontSize: 10 }}
                    tickFormatter={() => ''}
                />
                <YAxis
                    yAxisId="0"
                    dataKey="price"
                    domain={[domainBottom, domainTop]}
                    axisLine={false}
                    tickLine={false}
                    tick={false}
                    width={0}
                />

                {activeX !== null && (
                    <ReferenceLine x={activeX} stroke="#4B5563" strokeDasharray="6 4" />
                )}
                {activeY !== null && (
                    <ReferenceLine y={activeY} stroke="#4B5563" strokeDasharray="6 4" />
                )}
                {/* Horizontal line follows cursor via activeY */}
                <Tooltip cursor={false} content={<div></div>} />
            </LineChart>
        </ResponsiveContainer>
    );
}
