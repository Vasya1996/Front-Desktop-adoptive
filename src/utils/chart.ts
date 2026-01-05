import { ChartData } from "@/types";

export const updateChartPnlData = (chartData?: ChartData[]): ChartData[] => {
    if(!chartData || chartData.length === 0) {
        return [];
    }

    return chartData.map((data, index) => {
        if(index === 0) {
            return data;
        }

        const pnlPercentage = Number(data.pnl_percentage) / 100;
        const pnlUsd = Number(data.pnl_usd);
        
        return {
            ...data,
            pnl_percentage: Number.isFinite(pnlPercentage) ? pnlPercentage : 0,
            pnl_usd: Number.isFinite(pnlUsd) ? pnlUsd : 0,
        }
    });
}

export const updateAssetChartPnlData = (chartData?: ChartData[]): ChartData[] => {
    if(!chartData || chartData.length === 0) {
        return [];
    }

    const firstPointNetWorth = chartData[0]?.total_price;

    if(!Number.isFinite(firstPointNetWorth)) {
        return [];
    }

    return chartData.map((data, index) => {
        if(index === 0) {
            return data;
        }
        const pointTotalPrice = data?.total_price ?? 0;

        const pnl_usd = firstPointNetWorth ? pointTotalPrice - firstPointNetWorth : pointTotalPrice;
        const pnl_percentage = (firstPointNetWorth && pnl_usd) ? pnl_usd / firstPointNetWorth  * 100 : (pnl_usd ? 100 : 0);

        return {
            ...data,
            pnl_percentage: Number.isFinite(pnl_percentage) ? pnl_percentage : 0,
            pnl_usd: Number.isFinite(pnl_usd) ? pnl_usd : 0,
        }
    });
}