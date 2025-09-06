// Extended API Configuration for Mobile App

export const EXTENDED_API_CONFIG = {
  // Development settings
  development: {
    baseURL: 'http://192.168.0.101:3000/api/extended',
    wsBaseURL: 'ws://192.168.0.102:3000',
    timeout: 30000,
  },
  // Production settings
  production: {
    baseURL: 'https://your-production-api.com/api/extended',
    wsBaseURL: 'wss://your-production-api.com',
    timeout: 30000,
  },
  // Common settings
  common: {
    retryAttempts: 3,
    retryDelay: 1000,
    wsReconnectAttempts: 5,
    wsReconnectDelay: 1000,
  },
};

// Get current environment config
export const getCurrentConfig = () => {
  const isDev = __DEV__;
  return {
    ...EXTENDED_API_CONFIG.common,
    ...(isDev ? EXTENDED_API_CONFIG.development : EXTENDED_API_CONFIG.production),
  };
};

// Popular trading pairs for quick access
export const POPULAR_TRADING_PAIRS = [
  'BTC-USD',
  'ETH-USD',
  'SOL-USD',
  'AAVE-USD',
  'UNI-USD',
  'LINK-USD',
  'MATIC-USD',
  'ADA-USD',
  'DOT-USD',
  'BLUR-USD',
];

// Available timeframes for charts
export const CHART_TIMEFRAMES = [
  { label: '1M', value: '1m' },
  { label: '5M', value: '5m' },
  { label: '15M', value: '15m' },
  { label: '30M', value: '30m' },
  { label: '1H', value: '1h' },
  { label: '4H', value: '4h' },
  { label: '1D', value: '1d' },
  { label: '1W', value: '1w' },
];

// Trading strategies
export const TRADING_STRATEGIES = [
  'Breakout',
  'Technical Analysis',
  'Fundamental',
  'DeFi',
  'NFT Correlation',
  'On-chain Analysis',
  'Scalping',
  'Swing Trading',
  'News Trading',
  'Arbitrage',
  'Grid Trading',
  'Mean Reversion',
];

// Leverage options
export const LEVERAGE_OPTIONS = [1, 2, 3, 5, 10, 20, 25, 50, 75, 100];

// Order types
export const ORDER_TYPES = [
  { label: 'Market', value: 'MARKET' },
  { label: 'Limit', value: 'LIMIT' },
  { label: 'Conditional', value: 'CONDITIONAL' },
  { label: 'TP/SL', value: 'TPSL' },
];

// Time in force options
export const TIME_IN_FORCE_OPTIONS = [
  { label: 'Good Till Time', value: 'GTT' },
  { label: 'Fill or Kill', value: 'FOK' },
  { label: 'Immediate or Cancel', value: 'IOC' },
];

export default {
  EXTENDED_API_CONFIG,
  getCurrentConfig,
  POPULAR_TRADING_PAIRS,
  CHART_TIMEFRAMES,
  TRADING_STRATEGIES,
  LEVERAGE_OPTIONS,
  ORDER_TYPES,
  TIME_IN_FORCE_OPTIONS,
};
