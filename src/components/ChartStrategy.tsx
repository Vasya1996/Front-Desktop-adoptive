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
import { TIMELINES_INTERVALS_SECONDS, CACHE_OPTIONS } from "@/constants";
import { PNL_API } from "@/api/pnl";
import { ChartData } from "@/types";
import { TON_CENTER_API } from "@/api/tonCenter";

interface ChartStrategyProps {
	timeline: keyof typeof TIMELINES_INTERVALS_SECONDS;
	onMouseDown?: () => void;
	onMouseUp?: () => void;
	friendWalletAddress?: string;
}

export function ChartStrategy({
	timeline,
	onMouseDown,
	onMouseUp,
	friendWalletAddress,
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

	// Generate mock chart data if API data is unavailable
	const generateMockChartData = (
		periodSec: number | undefined,
		intervalSec: number | undefined
	): ChartData[] => {
		const now = Math.floor(Date.now() / 1000);
		const period = periodSec ?? 7 * 24 * 60 * 60; // default 1W
		const interval = intervalSec ?? 60 * 60; // default 1h
		const points = Math.max(10, Math.floor(period / interval));

		const startTs = now - period;
		const data: ChartData[] = [];
		for (let i = 0; i < points; i += 1) {
			const t = i / (points - 1);
			// Upward-trending ROI from -8% to ~40% with slight noise
			const basePct = -8 + 48 * t;
			const noise = (Math.sin(i * 0.7) + Math.cos(i * 0.13)) * 0.8;
			const pct = Math.max(-12, Math.min(42, basePct + noise));

			const pnlUsd = Math.round(800 + pct * 20 + Math.sin(i * 0.3) * 50);
			const netWorth = 10000 * (1 + pct / 100);

			data.push({
				timestamp: startTs + i * interval,
				pnl_usd: pnlUsd,
				pnl_percentage: Number(pct.toFixed(2)),
				net_worth: Number(netWorth.toFixed(2)),
			});
		}
		return data;
	};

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

	const updatedChartData = useMemo(() => {
		const source = (mainChartData && mainChartData.length > 0)
			? mainChartData
			: generateMockChartData(timelineData?.period, timelineData?.interval);
		return updateChartPnlData(source);
	}, [mainChartData, timelineData?.period, timelineData?.interval]);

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

	if (isLoadingMainChartData) {
		return (
			<div className="my-[10px] min-h-[320px]">
				<div className="px-4 flex justify-end">
					<div className="flex flex-col items-end mt-[10px]">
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
		<div className="mb-[10px]" style={{ height: 'calc(100vh - 360px)' }}>
			<div className="px-5 mt-[10px] mb-[27px]">
                <div
                    ref={element2Ref as MutableRefObject<HTMLDivElement | null>}
                    className="flex flex-col items-end"
                >
                        <span className="text-[12px] text-[#00B92D] leading-[22px] flex justify-end whitespace-nowrap">
                            <span className="text-[12px] text-[#9CA3AF] leading-[22px]">ROI/PnL:</span>{" "}+12.32% ($1,021.04)
                        </span>
                        <span
                            className="text-[10px] text-[#9CA3AF]"
                        >
                            Sep 4, 2024, 9:10 am
                        </span>
                </div>
			</div>
			<div className="h-full">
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
