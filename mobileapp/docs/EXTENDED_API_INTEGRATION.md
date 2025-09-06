# Extended API Integration for Mobile App

This document explains how to use the Extended API integration for live trading charts and real-time data in the Stark-Tok mobile app.

## Overview

The Extended API integration provides:
- Live trading charts with real-time data
- Market data (prices, volume, order books)
- Trading functionality (place orders, manage positions)
- WebSocket connections for real-time updates
- Account management (balance, positions, orders)

## Architecture

### Services

1. **`services/extendedApi.ts`** - Main API client for HTTP requests
2. **`services/websocketService.ts`** - WebSocket manager for real-time data
3. **`config/extendedApi.ts`** - Configuration and constants

### Hooks

1. **`hooks/useExtendedTrading.ts`** - React hooks for trading functionality:
   - `useMarketData()` - Market information and statistics
   - `useCandleData()` - OHLCV candlestick data
   - `useTradeData()` - Recent trades
   - `useOrderBook()` - Order book data
   - `useAccountData()` - Account balance and positions
   - `usePlaceOrder()` - Place trading orders
   - `useLivePrice()` - Real-time price updates
   - `useTradingPairs()` - Available trading pairs with search

### Components

1. **`components/ui/TradingChart.tsx`** - Enhanced trading chart with live data

## Usage Examples

### Basic Market Data

```typescript
import { useMarketData, useLivePrice } from '@/hooks/useExtendedTrading';

function MarketComponent() {
  const { markets, loading, error } = useMarketData();
  const { price, priceChangePercent, formatPrice, formatPriceChange } = useLivePrice('BTC/USD');

  return (
    <View>
      <Text>BTC/USD: ${formatPrice(2)}</Text>
      <Text style={{ color: parseFloat(priceChangePercent) >= 0 ? 'green' : 'red' }}>
        {formatPriceChange()}
      </Text>
    </View>
  );
}
```

### Live Trading Chart

```typescript
import TradingChart from '@/components/ui/TradingChart';

function ChartComponent() {
  const handlePriceUpdate = (price: string, change: string) => {
    console.log('Price updated:', price, change);
  };

  return (
    <TradingChart
      symbol="BTC/USD"
      interval="1h"
      candleType="trades"
      height={300}
      showLivePrice={true}
      onPriceUpdate={handlePriceUpdate}
    />
  );
}
```

### Place Trading Order

```typescript
import { usePlaceOrder } from '@/hooks/useExtendedTrading';

function TradingComponent() {
  const { placeOrder, loading, error } = usePlaceOrder();

  const handlePlaceOrder = async () => {
    try {
      const result = await placeOrder({
        symbol: 'BTC/USD',
        side: 'BUY',
        type: 'MARKET',
        quantity: '0.001',
        price: '43000',
        leverage: 10,
      });
      console.log('Order placed:', result);
    } catch (error) {
      console.error('Order failed:', error);
    }
  };

  return (
    <TouchableOpacity onPress={handlePlaceOrder} disabled={loading}>
      <Text>{loading ? 'Placing...' : 'Place Order'}</Text>
    </TouchableOpacity>
  );
}
```

### Real-time WebSocket Updates

```typescript
import { connectPriceStream, disconnectStream } from '@/services/websocketService';

function useRealtimePrice(symbol: string) {
  const [price, setPrice] = useState('0');

  useEffect(() => {
    let connectionId: string;

    const startPriceStream = async () => {
      connectionId = await connectPriceStream(
        symbol,
        (newPrice, timestamp) => {
          setPrice(newPrice);
        },
        (error) => {
          console.error('Price stream error:', error);
        }
      );
    };

    startPriceStream();

    return () => {
      if (connectionId) {
        disconnectStream(connectionId);
      }
    };
  }, [symbol]);

  return price;
}
```

## Configuration

### Backend Setup

Make sure your backend is running and the Extended API routes are available:

```bash
cd backend
npm install
npm run dev
```

The backend should be running on `http://localhost:3001` with Extended API routes at `/api/extended/*`.

### Environment Variables

Add these environment variables to your backend `.env` file:

```env
EXTENDED_USE_TESTNET=true
EXTENDED_API_URL=https://api.extended.exchange
EXTENDED_TESTNET_API_URL=https://api.testnet.extended.exchange
EXTENDED_STREAM_URL=wss://stream.extended.exchange/v1
EXTENDED_TESTNET_STREAM_URL=wss://stream.testnet.extended.exchange/v1
EXTENDED_API_KEY=your_extended_api_key_here
```

### Mobile App Configuration

Update the API configuration in `config/extendedApi.ts`:

```typescript
export const EXTENDED_API_CONFIG = {
  development: {
    baseURL: 'http://localhost:3001/api/extended', // Your backend URL
    wsBaseURL: 'ws://localhost:3001',
    timeout: 30000,
  },
  production: {
    baseURL: 'https://your-production-api.com/api/extended',
    wsBaseURL: 'wss://your-production-api.com',
    timeout: 30000,
  },
};
```

## Available API Endpoints

### Market Data
- `GET /api/extended/markets` - Get available markets
- `GET /api/extended/markets/:market/stats` - Get market statistics
- `GET /api/extended/markets/:market/orderbook` - Get order book
- `GET /api/extended/markets/:market/trades` - Get recent trades
- `GET /api/extended/markets/:market/candles/:candleType` - Get OHLCV data

### Account (Protected)
- `GET /api/extended/account/balance` - Get account balance
- `GET /api/extended/account/positions` - Get open positions
- `GET /api/extended/account/orders` - Get open orders
- `POST /api/extended/account/orders` - Place new order
- `DELETE /api/extended/account/orders/:orderId` - Cancel order

### WebSocket
- `GET /api/extended/ws/orderbook/:market` - Get order book WebSocket info
- `GET /api/extended/ws/trades/:market` - Get trades WebSocket info
- `GET /api/extended/ws/account` - Get account WebSocket info

## Error Handling

The integration includes comprehensive error handling:

```typescript
const { data, loading, error, refetch } = useMarketData();

if (loading) return <ActivityIndicator />;
if (error) return <Text>Error: {error}</Text>;
```

## Performance Considerations

1. **Auto-refresh intervals**: Candle data refreshes every 30 seconds, trades every 5 seconds
2. **WebSocket reconnection**: Automatic reconnection with exponential backoff
3. **Data caching**: Market data is cached to reduce API calls
4. **Memory management**: WebSocket connections are properly cleaned up

## Troubleshooting

### Common Issues

1. **API Connection Failed**
   - Check backend is running on correct port
   - Verify API endpoint URLs in configuration
   - Check network connectivity

2. **WebSocket Connection Issues**
   - Ensure WebSocket URLs are correct
   - Check firewall/proxy settings
   - Verify authentication tokens

3. **Chart Not Loading**
   - Check if TradingChart component has required props
   - Verify symbol format (use 'BTC/USD' not 'BTCUSD')
   - Check browser console for JavaScript errors

4. **No Market Data**
   - Verify Extended API credentials
   - Check if markets are active
   - Ensure proper symbol formatting

### Debug Mode

Enable debug logging by setting:

```typescript
// In your app's debug configuration
console.log('Extended API Debug Mode Enabled');
```

## Security Notes

1. **API Keys**: Never expose API keys in client-side code
2. **Authentication**: Use proper JWT tokens for protected endpoints
3. **Rate Limiting**: Respect API rate limits
4. **WebSocket Security**: Use WSS in production

## Next Steps

1. Add more chart indicators (RSI, MACD, Bollinger Bands)
2. Implement advanced order types (Stop Loss, Take Profit)
3. Add portfolio tracking and analytics
4. Implement social trading features
5. Add push notifications for price alerts

## Support

For issues or questions:
1. Check the backend API documentation
2. Review the Extended.finance API docs
3. Check the mobile app logs for errors
4. Test with sample data first
