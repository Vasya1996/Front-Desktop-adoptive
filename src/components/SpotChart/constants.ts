import { Token } from './types';

export const MOCK_TOKENS: Token[] = [
  {
    id: '1',
    symbol: 'TON',
    name: 'Toncoin',
    icon: 'https://static.storm.tg/ton.png',
    address: 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c'
  },
  {
    id: '2',
    symbol: 'REDO',
    name: 'Redo',
    icon: 'https://static.storm.tg/redo.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '3',
    symbol: 'USDT',
    name: 'Tether USD',
    icon: 'https://static.storm.tg/usdt.png',
    address: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs'
  },
  {
    id: '4',
    symbol: 'USDC',
    name: 'USD Coin',
    icon: 'https://static.storm.tg/usdc.png',
    address: 'EQBynBO23ywHy_CgarY9NK9FTz0yDsG82fqJlR8kYETiu5A4'
  },
  {
    id: '5',
    symbol: 'JUSDT',
    name: 'JetTon USDT',
    icon: 'https://static.storm.tg/jusdt.png',
    address: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs'
  },
  {
    id: '6',
    symbol: 'JUSDC',
    name: 'JetTon USDC',
    icon: 'https://static.storm.tg/jusdc.png',
    address: 'EQBynBO23ywHy_CgarY9NK9FTz0yDsG82fqJlR8kYETiu5A4'
  },
  {
    id: '7',
    symbol: 'PUMP',
    name: 'Pump Fun',
    icon: 'https://static.storm.tg/c1f7557d63ddfc05f5d5cb09424e3ff6.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '8',
    symbol: 'NOT',
    name: 'Notcoin',
    icon: 'https://static.storm.tg/not.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '9',
    symbol: 'STON',
    name: 'STON',
    icon: 'https://static.storm.tg/ston.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '10',
    symbol: 'BTC',
    name: 'Bitcoin',
    icon: 'https://static.storm.tg/btc.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '11',
    symbol: 'ETH',
    name: 'Ethereum',
    icon: 'https://static.storm.tg/eth.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  },
  {
    id: '12',
    symbol: 'DOGE',
    name: 'Dogecoin',
    icon: 'https://static.storm.tg/doge.png',
    address: 'EQD0vdSA_NedR9uvbgN9EikRX-suesDxGeFg69XQMavfLqIo'
  }
];

export const FEE_AMOUNT = 0.25;
export const DEFAULT_SLIPPAGE = 1;
export const SLIPPAGE_OPTIONS = [1, 5, 10] as const;

