export * from "./getDateAndTime";
export * from "./formatNumber";
export * from "./downgradeFontSize";
export * from "./parseQueryString";
export * from "./getTimelinePeriodAndIntervalKey";
export * from "./chart";
export * from "./apy";
export * from "./calculatePoolSum";
export * from "./validateImageUrl";
export * from "./cookie";
export * from "./tonConnect";

export const getDateAndTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  
  // Проверка на валидность даты
  if (isNaN(date.getTime())) {
    return "Invalid date";
  }
  
  // Форматирование даты в локальном формате
  const options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  };
  
  return new Intl.DateTimeFormat('en-US', options).format(date);
};