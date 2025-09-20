interface ChartDataPoint {
  value: number;
}

export interface TraderData {
    id: number;
    trader_name: string;
    name: string;
    collateral: string;
    followers_amount: number;
    rating: number;
    roi_percentage: number;
    roi: number;
    profit: number;
    roi_chart: ChartDataPoint[];
    strategy_id?: string;
  }