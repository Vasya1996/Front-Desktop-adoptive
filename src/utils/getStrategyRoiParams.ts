import { TIMELINES_INTERVALS_SECONDS } from "@/constants";

interface StrategyRoiParams {
    count: number;
    start: number;
    end: number;
}

export const getStrategyRoiParams = (
    timeline: keyof typeof TIMELINES_INTERVALS_SECONDS,
    timelineData?: { period: number; interval: number } | null
): StrategyRoiParams => {
    const now = Math.floor(Date.now() / 1000);
    let startTime: number, endTime: number, count: number;
    
    // Определяем параметры в зависимости от timeline
    switch (timeline) {
        case '1H':
            startTime = now - (60 * 60); // 1 час назад
            endTime = now;
            count = 12; // 12 точек (по 5 минут)
            break;
        case '1D':
            startTime = now - (24 * 60 * 60); // 1 день назад
            endTime = now;
            count = 48; // 48 точек (по 30 минут)
            break;
        case '1W':
            startTime = now - (7 * 24 * 60 * 60); // 1 неделя назад
            endTime = now;
            count = 84; // 84 точки (по 2 часа)
            break;
        case '1M':
            startTime = now - (30 * 24 * 60 * 60); // 1 месяц назад
            endTime = now;
            count = 120; // 120 точек (по 6 часов)
            break;
        case '1Y':
            startTime = now - (365 * 24 * 60 * 60); // 1 год назад
            endTime = now;
            count = 365; // 365 точек (по дню)
            break;
        case 'MAX':
            // Для MAX используем период с момента создания кошелька
            const walletCreationTime = timelineData?.period ? now - timelineData.period : now - (7 * 24 * 60 * 60);
            startTime = walletCreationTime;
            endTime = now;
            count = Math.min(1000, Math.floor((endTime - startTime) / 3600)); // максимум 1000 точек, по часу
            break;
        default:
            startTime = now - (7 * 24 * 60 * 60); // по умолчанию 1 неделя
            endTime = now;
            count = 84;
    }
    
    return {
        count,
        start: startTime,
        end: endTime
    };
};
