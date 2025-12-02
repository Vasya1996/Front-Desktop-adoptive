import BigNumber from "bignumber.js";

enum DECIMALS {
    token = 4,
    usd = 2,
    small = 6
}

export const formatNumber = (value?: number, isTokenNumber = true, numberOfDecimals?: number) => {
    if(value === undefined) {
        return "0.00"
    }

    if (isNaN(value)) return value;  // Проверка на валидность числа

    if (Number(value) === 0) {
        return "0.00";
    }

    let decimals = isTokenNumber ? DECIMALS.token : DECIMALS.usd;

    if (numberOfDecimals) {
        decimals = numberOfDecimals;
    } else if (Math.abs(value) < 1) {
        decimals = DECIMALS.small;
    }

    // Форматируем число с нужным количеством десятичных знаков
    const [integerPart, decimalPart] = Number(value).toFixed(decimals).split(".");

    // Разделяем единицы, десятки и сотни запятой
    const formattedIntegerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    const slicedDecimalPart = decimalPart ? decimalPart.slice(0, decimals) : "";
    // Обрезаем десятичную часть до нужного количества знаков
    const formattedDecimalPart = slicedDecimalPart ? "." + (slicedDecimalPart !== "0000" ? slicedDecimalPart : "00") : "";

    return formattedIntegerPart + formattedDecimalPart;
}

export const formatNumberWithoutCommas = (value?: number, isTokenNumber = true, numberOfDecimals?: number) => {
    if(value === undefined) {
        return "0.00"
    }

    if (isNaN(value)) return value;  // Проверка на валидность числа

    if (Number(value) === 0) {
        return "0.00";
    }

    let decimals = isTokenNumber ? DECIMALS.token : DECIMALS.usd;

    if (numberOfDecimals) {
        decimals = numberOfDecimals;
    } else if (Math.abs(value) < 1) {
        decimals = DECIMALS.small;
    }

    // Форматируем число с нужным количеством десятичных знаков
    const [integerPart, decimalPart] = Number(value).toFixed(decimals).split(".");

    const slicedDecimalPart = decimalPart ? decimalPart.slice(0, decimals) : "";
    // Обрезаем десятичную часть до нужного количества знаков
    const formattedDecimalPart = slicedDecimalPart ? "." + (slicedDecimalPart !== "0000" ? slicedDecimalPart : "00") : "";

    return integerPart + formattedDecimalPart;
}

export const formatIntNumber = (value: number) => {
    if (isNaN(value)) return value;  // Проверка на валидность числа

    if (Number(value) === 0) {
        return "0";
    }

    // Разделяем единицы, десятки и сотни запятой
    const formattedIntegerPart = String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    return formattedIntegerPart;
}

/**
 * Форматирует число с динамическим количеством знаков после запятой
 * в зависимости от масштаба значения (без карты точности).
 * @param {number|string} value — значение позиции
 * @returns {string}
 */
export function formatPosition(value: number | string) {
  const val = new BigNumber(value);
  if (!val.isFinite()) return "0";

  const absVal = val.abs();
  let decimals;

  if (absVal.eq(0)) decimals = 2;
  else if (absVal.gt(1000)) decimals = 2;
  else if (absVal.gt(100)) decimals = 3;
  else if (absVal.gt(10)) decimals = 4;
  else if (absVal.gt(1)) decimals = 5;
  else decimals = 6;

  // Форматируем и убираем лишние нули справа
  let formatted = val.toFormat(decimals);
  
  // Удаляем хвостовые нули и точку если она осталась
  formatted = formatted.replace(/\.?0+$/, "");
  
  // Если число стало пустым (было 0.00000), возвращаем "0"
  if (formatted === "" || formatted === "-") {
    return "0";
  }

  return formatted;
}