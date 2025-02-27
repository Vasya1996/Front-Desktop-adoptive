import {
	useState,
	useLayoutEffect,
	MutableRefObject,
	useMemo,
	useEffect,
} from "react";
import { useQuery } from "@tanstack/react-query";
import Chart, { SelectedPoint } from "./Chart";
// import { useTonAddress } from "@tonconnect/ui-react";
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
	const walletAddress = 'UQAINHiKgQMi0BQ-Y4C5AMFiZm_2dgvf-KPxdWJImKWArNwM';//useTonAddress();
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
		if (!mainChartData) {
			return [];
		}

		return updateChartPnlData(mainChartData);
	}, [mainChartData]);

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
			<div className="pb-4 mb-14 min-h-[310px]">
				<div className="px-4 flex justify-end">
					<div className="flex flex-col items-end mt-[10px]">
						<Skeleton className="w-[170px] h-4 bg-gray-700 mb-1 rounded-xl" />
						<Skeleton className="w-[100px] h-4 bg-gray-700 rounded-xl" />
					</div>
				</div>
			</div>
		);
	}

	const hasMainChartData = updatedChartData && updatedChartData?.length > 0;

	const handleSelectPoint = (data: SelectedPoint) => {
		setSelectedPoint(data);
	};

	if (!hasMainChartData) {
		return null;
	}

	return (
		<div className="h-[370px]">
			<div className="px-5 mt-[10px] mb-[27px]">
                <div
                    ref={element2Ref as MutableRefObject<HTMLDivElement | null>}
                    className="flex flex-col items-end"
                >
                        <span className="text-[12px] text-[#16A34A] leading-[22px] flex justify-end whitespace-nowrap">
                            <span className="text-[12px] text-[#9CA3AF] leading-[22px]">ROI/PnL:</span>+ 12.32% ($1,021.04)
                        </span>
                        <span
                            className="text-[10px] text-[#9CA3AF]"
                        >
                            Sep 4, 2024, 9:10 am
                        </span>
                </div>
			</div>
			<div className="min-h-[310px]">
				<Chart
					worth_chart={updatedChartData}
					onSelectPoint={handleSelectPoint}
					onMouseDown={onMouseDown}
					onMouseUp={onMouseUp}
					chartHeight={310}
				/>
			</div>
		</div>
	);
}
