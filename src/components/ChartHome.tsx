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
// import { Skeleton } from "./ui/skeleton";
import {
	formatIntNumber,
	formatNumber,
	getDateAndTime,
	downgradeFontSize,
	getTimelinePeriodAndIntervalKey,
	updateChartPnlData,
} from "@/utils";
import { TIMELINES_INTERVALS_SECONDS, CACHE_OPTIONS, TimelineKeys } from "@/constants";
import { PNL_API } from "@/api/pnl";
import { ChartData } from "@/types";
import { TON_CENTER_API } from "@/api/tonCenter";

interface ChartHomeProps {
	timeline: keyof typeof TIMELINES_INTERVALS_SECONDS;
	onMouseDown?: () => void;
	onMouseUp?: () => void;
	friendWalletAddress?: string;
}

// Функция для генерации пустых данных для графика
const generateEmptyChartData = (timeline: keyof typeof TIMELINES_INTERVALS_SECONDS): ChartData[] => {
	const now = new Date().getTime(); // Используем текущее время в миллисекундах
	const data: ChartData[] = [];
	
	// Определяем интервал между точками в зависимости от таймлайна
	let intervalMs = 7 * 24 * 60 * 60 * 1000; // По умолчанию 1 неделя
	let totalPoints = 52; // По умолчанию год
	
	switch (timeline) {
		case TimelineKeys.Day:
			intervalMs = 60 * 60 * 1000; // 1 час
			totalPoints = 24;
			break;
		case TimelineKeys.Week:
			intervalMs = 24 * 60 * 60 * 1000 / 7; // 1/7 дня
			totalPoints = 7;
			break;
		case TimelineKeys.Month:
			intervalMs = 24 * 60 * 60 * 1000; // 1 день
			totalPoints = 30;
			break;
		case TimelineKeys.Year:
			intervalMs = 24 * 60 * 60 * 1000 * 30; // 30 дней
			totalPoints = 12;
			break;
		case TimelineKeys.MAX:
			intervalMs = 24 * 60 * 60 * 1000 * 30; // 30 дней
			totalPoints = 36; // 3 года
			break;
	}
	
	// Генерируем точки
	for (let i = 0; i < totalPoints; i++) {
		// Вычисляем временную метку для каждой точки
		const timestamp = Math.floor(now - (totalPoints - i - 1) * intervalMs);
		
		// Проверяем, что временная метка валидна
		if (timestamp > 0 && timestamp <= now) {
			data.push({
				net_worth: 0,
				balance: 0,
				timestamp,
				pnl_usd: 0,
				pnl_percentage: 0,
				total_price: 0
			});
		}
	}
	
	// Убедимся, что у нас есть хотя бы одна точка с текущим временем
	if (data.length === 0) {
		data.push({
			net_worth: 0,
			balance: 0,
			timestamp: now,
			pnl_usd: 0,
			pnl_percentage: 0,
			total_price: 0
		});
	}
	
	return data;
};

export function ChartHome({
	timeline,
	onMouseDown,
	onMouseUp,
	friendWalletAddress,
}: ChartHomeProps) {
	const walletAddress = useTonAddress();
	const { fontSizeCounter, element1Ref, element2Ref, checkIntersection } =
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
		// isLoading: isLoadingMainChartData,
		refetch: refetchMainChartData,
	} = useQuery<ChartData[]>({
		queryKey: [
			"mainChartData",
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
		refetchOnWindowFocus: false,
		...CACHE_OPTIONS,
	});

	const updatedChartData = useMemo(() => {
		if (!mainChartData || !targetAddress) {
			return [];
		}

		return updateChartPnlData(mainChartData);
	}, [mainChartData, targetAddress]);

	// Генерируем пустые данные, если нет реальных данных
	const chartDataToUse = useMemo(() => {
		return generateEmptyChartData(timeline);
		// if (updatedChartData && updatedChartData.length > 0) {
		// 	return updatedChartData;
		// }
		// return generateEmptyChartData(timeline);
	}, [updatedChartData, timeline]);

	const lastChartData = useMemo(
		() => chartDataToUse[chartDataToUse.length - 1],
		[chartDataToUse]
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

	// if (isLoadingMainChartData) {
	// 	return (
	// 		<div className="pb-4 mb-14">
	// 			<div className="px-4">
	// 				<Skeleton className="w-20 h-4 bg-gray-700 mb-1 rounded-xl" />
	// 				<Skeleton className="w-40 h-10 bg-gray-700 rounded-xl" />
	// 				<Skeleton className="w-32 h-4 bg-gray-700 mt-1 rounded-xl" />
	// 			</div>
	// 		</div>
	// 	);
	// }

	// const hasMainChartData = updatedChartData && updatedChartData?.length > 0 && targetAddress;

	const handleSelectPoint = (data: SelectedPoint) => {
		setSelectedPoint(data);
	};

	return (
		<>
			<div className="px-5 relative z-10000">
				<p className="text-gray-400 mt-2 font-light">NetWorth</p>
				<div className="flex items-center justify-between">
					<h2
						ref={element1Ref as MutableRefObject<HTMLHeadingElement | null>}
						className={`${downgradeFontSize(
							"text-2xl",
							fontSizeCounter
						)} mb-1 text-white font-bold whitespace-nowrap`}
					>
						${formatIntNumber(Math.round(currentNetWorth ?? 0))}
					</h2>
					<div
						ref={element2Ref as MutableRefObject<HTMLDivElement | null>}
						className="flex flex-col"
					>
						{currentPnlData && (
							<span
								className={`${downgradeFontSize(
									"text-base",
									fontSizeCounter
								)} ${
									Number(currentPnlData?.pnl_percentage) >= 0 ||
									!currentPnlData.pnl_percentage
										? "text-[#35E731]"
										: "text-red-600"
								} flex justify-end whitespace-nowrap`}
							>
								{Number(currentPnlData?.pnl_percentage) > 0 ? "+" : ""}
								{formatNumber(currentPnlData.pnl_percentage, false)}% ($
								{formatNumber(currentPnlData.pnl_usd, false)})
							</span>
						)}
						{currentTimestamp && (
							<span
								className={`${downgradeFontSize(
									"text-xs",
									fontSizeCounter
								)} text-[#D1D5DB] flex justify-end leading-extra-tight whitespace-nowrap`}
							>
								{getDateAndTime(currentTimestamp)}
							</span>
						)}
					</div>
				</div>
			</div>
			<Chart
				worth_chart={chartDataToUse}
				onSelectPoint={handleSelectPoint}
				onMouseDown={onMouseDown}
				onMouseUp={onMouseUp}
			/>
		</>
	);
}
