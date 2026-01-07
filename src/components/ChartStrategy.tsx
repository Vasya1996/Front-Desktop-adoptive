import {
	useState,
	useLayoutEffect,
	MutableRefObject,
	useMemo,
	useEffect,
} from "react";
import { useQuery } from "@tanstack/react-query";
import Chart, { SelectedPoint } from "./Chart";
import { useTonAddress } from "@tonconnect/ui-react";
import { useElementIntersection } from "@/hooks";
import { Skeleton } from "./ui/skeleton";
import {
	getTimelinePeriodAndIntervalKey,
	updateChartPnlData,
} from "@/utils";
import { getStrategyRoiParams } from "@/utils/getStrategyRoiParams";
import { TIMELINES_INTERVALS_SECONDS, CACHE_OPTIONS } from "@/constants";
import { PNL_API } from "@/api/pnl";
import { ChartData } from "@/types";
import { TON_CENTER_API } from "@/api/tonCenter";
import { TRUST_API } from "@/api/trustApi";

interface ChartStrategyProps {
	timeline: keyof typeof TIMELINES_INTERVALS_SECONDS;
	onMouseDown?: () => void;
	onMouseUp?: () => void;
	friendWalletAddress?: string;
	strategyId?: string;
}

export function ChartStrategy({
	timeline,
	onMouseDown,
	onMouseUp,
	friendWalletAddress,
	strategyId,
}: ChartStrategyProps) {
	const walletAddress = useTonAddress();
	const { element2Ref, checkIntersection } =
		useElementIntersection();

	const [targetAddress, setTargetAddress] = useState(
		friendWalletAddress || walletAddress
	);

	useEffect(() => {
		setTargetAddress(friendWalletAddress || walletAddress);
	}, [friendWalletAddress, walletAddress]);

	const { data: userWalletCreationDate } = useQuery({
		queryKey: ["userWalletCreationDate", targetAddress],
		queryFn: () => TON_CENTER_API.getUserWalletCreationDate(targetAddress!),
		enabled: !!targetAddress,
		staleTime: Infinity,
	});

	const timelineData = useMemo(
		() =>
			getTimelinePeriodAndIntervalKey(Number(userWalletCreationDate), timeline),
		[userWalletCreationDate, timeline]
	);

	const [selectedPoint, setSelectedPoint] = useState<SelectedPoint | null>(
		null
	);


	const {
		data: mainChartData,
		isLoading: isLoadingMainChartData,
		refetch: refetchMainChartData,
	} = useQuery<ChartData[]>({
		queryKey: [
			"strategyChartData",
			timelineData?.period,
			timelineData?.interval,
			targetAddress,
		],
		queryFn: () =>
			PNL_API.getPnlByAddress({
				wallet_address: targetAddress,
				interval: timelineData!.interval,
				period: timelineData!.period,
			}),
		enabled:
			!!targetAddress && !!timelineData?.period && !!timelineData?.interval,
		refetchOnWindowFocus: true,
		...CACHE_OPTIONS,
	});

	const {
		data: strategyRoiData,
		isLoading: isLoadingStrategyRoi,
	} = useQuery({
		queryKey: ["strategyRoi", strategyId, timeline],
		queryFn: () => {
			const roiParams = getStrategyRoiParams(timeline, timelineData || undefined);
			return TRUST_API.getStrategyRoi({ 
				strategy_id: Number(strategyId!),
				count: roiParams.count,
				end: roiParams.end,
				start: roiParams.start
			});
		},
		enabled: !!strategyId,
		retry: false,
		staleTime: 30000,
		refetchInterval: 15000,
		refetchOnWindowFocus: false,
	});

	const updatedChartData = useMemo(() => {
		// Если есть данные ROI стратегии и они валидны, используем их
		if (strategyRoiData && Array.isArray(strategyRoiData) && strategyRoiData.length > 0) {
			// Преобразуем данные ROI в формат ChartData
			const baseValue = 10000;
			const roiData: ChartData[] = strategyRoiData.map(item => {
				let timestamp: number;
				if (typeof item.timestamp === 'string') {
					timestamp = Math.floor(new Date(item.timestamp).getTime() / 1000);
				} else {
					timestamp = Number(item.timestamp);
				}
				const roiPercent = item.roi || 0;
				return {
					timestamp: timestamp,
					pnl_usd: item.pnl ?? 0,
					pnl_percentage: roiPercent, // ROI уже в процентах
					net_worth: baseValue * (1 + roiPercent / 100), // Базовая стоимость * (1 + ROI%)
				};
			});
			return roiData;
		}
		
		// Иначе используем только PnL данные (убираем мок)
		if (mainChartData && mainChartData.length > 0) {
			return updateChartPnlData(mainChartData);
		}
		
		// Если нет данных, возвращаем пустой массив
		return [];
	}, [mainChartData, strategyRoiData]);

	const lastChartData = useMemo(
		() => updatedChartData?.[updatedChartData?.length - 1],
		[updatedChartData]
	);

	useEffect(() => {
		if (timelineData?.interval && timelineData?.period && walletAddress) {
			refetchMainChartData();
			setSelectedPoint(null);
		}
	}, [timelineData?.interval, timelineData?.period, walletAddress]);

	const currentNetWorth = selectedPoint
		? selectedPoint.netWorth
		: lastChartData?.net_worth;
	const currentPnlData = selectedPoint
		? selectedPoint.pnlData
		: {
			pnl_percentage: lastChartData?.pnl_percentage,
			pnl_usd: lastChartData?.pnl_usd,
		};
	const currentTimestamp = selectedPoint
		? selectedPoint.timestamp
		: lastChartData?.timestamp;

	useLayoutEffect(() => {
		checkIntersection();
	}, [currentNetWorth, currentPnlData, currentTimestamp]);

	const isLoading = strategyId 
		? isLoadingStrategyRoi 
		: isLoadingMainChartData;

	if (isLoading && updatedChartData.length === 0) {
		return (
			<div className="mb-[10px]" style={{ height: '300px' }}>
				<div className="px-5 mt-[20px] mb-[27px]">
					<div className="flex flex-col items-end">
						<Skeleton className="w-[170px] h-4 bg-gray-700 mb-1 rounded-xl" />
						<Skeleton className="w-[100px] h-4 bg-gray-700 rounded-xl" />
					</div>
				</div>
			</div>
		);
	}

	const handleSelectPoint = (data: SelectedPoint) => {
		setSelectedPoint(data);
	};

	return (
		<div className="mb-[10px]" style={{ height: '300px' }}>
			<div className="px-5 mt-[20px] mb-[27px]">
                <div
                    ref={element2Ref as MutableRefObject<HTMLDivElement | null>}
                    className="flex flex-col items-end"
                >
                        {(() => {
                            let roiValue = 0;
                            let pnlValue = 0;
                            
                            if (strategyRoiData && Array.isArray(strategyRoiData) && strategyRoiData.length > 0) {
                                if (selectedPoint) {
                                    roiValue = selectedPoint.pnlData?.pnl_percentage || 0;
                                    pnlValue = selectedPoint.pnlData?.pnl_usd || 0;
                                } else {
                                    const latestRoi = strategyRoiData[strategyRoiData.length - 1];
                                    roiValue = latestRoi.roi || 0;
                                    pnlValue = latestRoi.pnl ?? 0;
                                }
                            } else {
                                roiValue = currentPnlData?.pnl_percentage || 0;
                                pnlValue = currentPnlData?.pnl_usd || 0;
                            }
                            
                            const isPositive = roiValue >= 0 || pnlValue >= 0;
                            const colorClass = isPositive ? 'text-[#00B92D]' : 'text-[#FF4444]';
                            
                            return (
                                <span className={`text-[12px] ${colorClass} leading-[22px] flex justify-end whitespace-nowrap`}>
                                    <span className="text-[12px] text-[#9CA3AF] leading-[22px] mr-1">ROI/PnL:</span>
                                    {(() => {
                                        if (strategyRoiData && Array.isArray(strategyRoiData) && strategyRoiData.length > 0) {
                                            if (selectedPoint) {
                                                return (
                                                    <>
                                                        {roiValue > 0 ? '+' : ''}{Number(roiValue).toFixed(2)}% ({pnlValue > 0 ? '+' : ''}{Number(pnlValue).toFixed(2)} TON)
                                                    </>
                                                );
                                            } else {
                                                return (
                                                    <>
                                                        {roiValue > 0 ? '+' : ''}{Number(roiValue).toFixed(2)}% ({pnlValue > 0 ? '+' : ''}{Number(pnlValue).toFixed(2)} TON)
                                                    </>
                                                );
                                            }
                                        } else {
                                            return (
                                                <>
                                                    {roiValue > 0 ? '+' : ''}{Number(roiValue).toFixed(2)}% ({pnlValue > 0 ? '+' : ''}{Number(pnlValue).toFixed(2)} TON)
                                                </>
                                            );
                                        }
                                    })()}
                                </span>
                            );
                        })()}
                        <span
                            className="text-[10px] text-[#9CA3AF]"
                        >
                            {currentTimestamp ? new Date(currentTimestamp * 1000).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                                hour12: true
                            }) : 'Sep 4, 2024, 9:10 am'}
                        </span>
                </div>
			</div>
			<div className="h-full pb-[50px]">
				<Chart
					worth_chart={updatedChartData}
					onSelectPoint={handleSelectPoint}
					onMouseDown={onMouseDown}
					onMouseUp={onMouseUp}
					chartHeight={'100%'}
				/>
			</div>
		</div>
	);
}
