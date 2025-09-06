import { extendedApi } from './extendedApi';
import { OrderBookWebSocketMessage, TradeWebSocketMessage } from '../types';

// WebSocket connection states
export enum WebSocketState {
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  DISCONNECTING = 'disconnecting',
  DISCONNECTED = 'disconnected',
  ERROR = 'error'
}

// WebSocket event types
export enum WebSocketEventType {
  ORDER_BOOK_UPDATE = 'orderBookUpdate',
  TRADE_UPDATE = 'tradeUpdate',
  PRICE_UPDATE = 'priceUpdate',
  CONNECTION_STATE_CHANGE = 'connectionStateChange',
  ERROR = 'error'
}

// Event listener type
export type WebSocketEventListener = (data: any) => void;

// WebSocket manager class
class WebSocketManager {
  private connections: Map<string, WebSocket> = new Map();
  private reconnectTimeouts: Map<string, any> = new Map();
  private eventListeners: Map<string, Map<string, WebSocketEventListener[]>> = new Map();
  private connectionStates: Map<string, WebSocketState> = new Map();
  private reconnectAttempts: Map<string, number> = new Map();
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // Start with 1 second

  constructor() {
    // Clean up on app state changes
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.disconnectAll();
      });
    }
  }

  // Add event listener
  addEventListener(connectionId: string, eventType: WebSocketEventType, listener: WebSocketEventListener) {
    if (!this.eventListeners.has(connectionId)) {
      this.eventListeners.set(connectionId, new Map());
    }
    
    const connectionListeners = this.eventListeners.get(connectionId)!;
    if (!connectionListeners.has(eventType)) {
      connectionListeners.set(eventType, []);
    }
    
    connectionListeners.get(eventType)!.push(listener);
  }

  // Remove event listener
  removeEventListener(connectionId: string, eventType: WebSocketEventType, listener: WebSocketEventListener) {
    const connectionListeners = this.eventListeners.get(connectionId);
    if (!connectionListeners) return;
    
    const eventListeners = connectionListeners.get(eventType);
    if (!eventListeners) return;
    
    const index = eventListeners.indexOf(listener);
    if (index > -1) {
      eventListeners.splice(index, 1);
    }
  }

  // Emit event to listeners
  private emitEvent(connectionId: string, eventType: WebSocketEventType, data: any) {
    const connectionListeners = this.eventListeners.get(connectionId);
    if (!connectionListeners) return;
    
    const eventListeners = connectionListeners.get(eventType);
    if (!eventListeners) return;
    
    eventListeners.forEach(listener => {
      try {
        listener(data);
      } catch (error) {
        console.error('WebSocket event listener error:', error);
      }
    });
  }

  // Set connection state
  private setConnectionState(connectionId: string, state: WebSocketState) {
    this.connectionStates.set(connectionId, state);
    this.emitEvent(connectionId, WebSocketEventType.CONNECTION_STATE_CHANGE, { state });
  }

  // Get connection state
  getConnectionState(connectionId: string): WebSocketState {
    return this.connectionStates.get(connectionId) || WebSocketState.DISCONNECTED;
  }

  // Connect to WebSocket
  async connect(connectionId: string, wsUrl: string, headers: Record<string, string> = {}) {
    try {
      // Close existing connection if any
      if (this.connections.has(connectionId)) {
        this.disconnect(connectionId);
      }

      this.setConnectionState(connectionId, WebSocketState.CONNECTING);

      const ws = new WebSocket(wsUrl);
      
      // Set headers if supported
      if (headers && Object.keys(headers).length > 0) {
        // Note: React Native WebSocket doesn't support custom headers directly
        // You might need to pass auth as query parameters or use a different approach
        console.log('WebSocket headers:', headers);
      }

      ws.onopen = () => {
        console.log(`WebSocket connected: ${connectionId}`);
        this.setConnectionState(connectionId, WebSocketState.CONNECTED);
        this.reconnectAttempts.set(connectionId, 0);
        
        // Clear any existing reconnect timeout
        const timeout = this.reconnectTimeouts.get(connectionId);
        if (timeout) {
          clearTimeout(timeout);
          this.reconnectTimeouts.delete(connectionId);
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(connectionId, data);
        } catch (error) {
          console.error('WebSocket message parse error:', error);
          this.emitEvent(connectionId, WebSocketEventType.ERROR, { error });
        }
      };

      ws.onclose = (event) => {
        console.log(`WebSocket closed: ${connectionId}`, event.code, event.reason);
        this.connections.delete(connectionId);
        
        if (this.getConnectionState(connectionId) !== WebSocketState.DISCONNECTING) {
          this.setConnectionState(connectionId, WebSocketState.DISCONNECTED);
          this.attemptReconnect(connectionId, wsUrl, headers);
        }
      };

      ws.onerror = (error) => {
        console.error(`WebSocket error: ${connectionId}`, error);
        this.setConnectionState(connectionId, WebSocketState.ERROR);
        this.emitEvent(connectionId, WebSocketEventType.ERROR, { error });
      };

      this.connections.set(connectionId, ws);

    } catch (error) {
      console.error('WebSocket connection error:', error);
      this.setConnectionState(connectionId, WebSocketState.ERROR);
      this.emitEvent(connectionId, WebSocketEventType.ERROR, { error });
    }
  }

  // Handle incoming messages
  private handleMessage(connectionId: string, data: any) {
    // Handle different message types based on connection
    if (connectionId.includes('orderbook')) {
      this.handleOrderBookMessage(connectionId, data as OrderBookWebSocketMessage);
    } else if (connectionId.includes('trades')) {
      this.handleTradeMessage(connectionId, data as TradeWebSocketMessage);
    } else if (connectionId.includes('account')) {
      this.handleAccountMessage(connectionId, data);
    }
  }

  // Handle order book messages
  private handleOrderBookMessage(connectionId: string, data: OrderBookWebSocketMessage) {
    this.emitEvent(connectionId, WebSocketEventType.ORDER_BOOK_UPDATE, data);
    
    // Extract price from order book for price updates
    if (data.data && data.data.a && data.data.a.length > 0) {
      const bestAsk = data.data.a[0];
      if (bestAsk && bestAsk.p) {
        this.emitEvent(connectionId, WebSocketEventType.PRICE_UPDATE, {
          price: bestAsk.p,
          timestamp: data.ts
        });
      }
    }
  }

  // Handle trade messages
  private handleTradeMessage(connectionId: string, data: TradeWebSocketMessage) {
    this.emitEvent(connectionId, WebSocketEventType.TRADE_UPDATE, data);
    
    // Extract price from latest trade
    if (data.data && data.data.length > 0) {
      const latestTrade = data.data[data.data.length - 1];
      if (latestTrade && latestTrade.p) {
        this.emitEvent(connectionId, WebSocketEventType.PRICE_UPDATE, {
          price: latestTrade.p,
          timestamp: latestTrade.T
        });
      }
    }
  }

  // Handle account messages
  private handleAccountMessage(connectionId: string, data: any) {
    // Handle different account update types
    if (data.type === 'ORDER') {
      this.emitEvent(connectionId, WebSocketEventType.ORDER_BOOK_UPDATE, data);
    } else if (data.type === 'TRADE') {
      this.emitEvent(connectionId, WebSocketEventType.TRADE_UPDATE, data);
    }
  }

  // Attempt reconnection
  private attemptReconnect(connectionId: string, wsUrl: string, headers: Record<string, string>) {
    const attempts = this.reconnectAttempts.get(connectionId) || 0;
    
    if (attempts >= this.maxReconnectAttempts) {
      console.log(`Max reconnect attempts reached for ${connectionId}`);
      this.setConnectionState(connectionId, WebSocketState.ERROR);
      return;
    }

    const delay = this.reconnectDelay * Math.pow(2, attempts); // Exponential backoff
    console.log(`Attempting to reconnect ${connectionId} in ${delay}ms (attempt ${attempts + 1})`);

    const timeout = setTimeout(() => {
      this.reconnectAttempts.set(connectionId, attempts + 1);
      this.connect(connectionId, wsUrl, headers);
    }, delay);

    this.reconnectTimeouts.set(connectionId, timeout);
  }

  // Disconnect from WebSocket
  disconnect(connectionId: string) {
    const ws = this.connections.get(connectionId);
    if (ws) {
      this.setConnectionState(connectionId, WebSocketState.DISCONNECTING);
      ws.close();
      this.connections.delete(connectionId);
    }

    // Clear reconnect timeout
    const timeout = this.reconnectTimeouts.get(connectionId);
    if (timeout) {
      clearTimeout(timeout);
      this.reconnectTimeouts.delete(connectionId);
    }

    this.setConnectionState(connectionId, WebSocketState.DISCONNECTED);
  }

  // Disconnect all connections
  disconnectAll() {
    this.connections.forEach((_, connectionId) => {
      this.disconnect(connectionId);
    });
  }

  // Send message
  send(connectionId: string, message: any) {
    const ws = this.connections.get(connectionId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    } else {
      console.warn(`WebSocket ${connectionId} is not connected`);
    }
  }

  // Check if connected
  isConnected(connectionId: string): boolean {
    const ws = this.connections.get(connectionId);
    return ws ? ws.readyState === WebSocket.OPEN : false;
  }
}

// Create singleton instance
export const webSocketManager = new WebSocketManager();

// Convenience functions for specific connection types

// Connect to order book stream
export async function connectOrderBookStream(
  symbol: string,
  onUpdate: (data: any) => void,
  onError?: (error: any) => void,
  depth?: number
) {
  const connectionId = `orderbook_${symbol}`;
  
  try {
    // Get WebSocket connection info from API
    const { wsUrl, headers } = await extendedApi.getOrderBookWebSocket(
      extendedApi.convertSymbolFormat(symbol),
      depth
    );

    // Add event listeners
    webSocketManager.addEventListener(connectionId, WebSocketEventType.ORDER_BOOK_UPDATE, onUpdate);
    
    if (onError) {
      webSocketManager.addEventListener(connectionId, WebSocketEventType.ERROR, onError);
    }

    // Connect
    await webSocketManager.connect(connectionId, wsUrl, headers);
    
    return connectionId;
  } catch (error) {
    console.error('Failed to connect to order book stream:', error);
    if (onError) onError(error);
    throw error;
  }
}

// Connect to trades stream
export async function connectTradesStream(
  symbol: string,
  onUpdate: (data: any) => void,
  onError?: (error: any) => void
) {
  const connectionId = `trades_${symbol}`;
  
  try {
    // Get WebSocket connection info from API
    const { wsUrl, headers } = await extendedApi.getTradesWebSocket(
      extendedApi.convertSymbolFormat(symbol)
    );

    // Add event listeners
    webSocketManager.addEventListener(connectionId, WebSocketEventType.TRADE_UPDATE, onUpdate);
    
    if (onError) {
      webSocketManager.addEventListener(connectionId, WebSocketEventType.ERROR, onError);
    }

    // Connect
    await webSocketManager.connect(connectionId, wsUrl, headers);
    
    return connectionId;
  } catch (error) {
    console.error('Failed to connect to trades stream:', error);
    if (onError) onError(error);
    throw error;
  }
}

// Connect to price updates (uses order book or trades)
export async function connectPriceStream(
  symbol: string,
  onPriceUpdate: (price: string, timestamp: number) => void,
  onError?: (error: any) => void
) {
  const connectionId = `price_${symbol}`;
  
  try {
    // Use trades stream for price updates (more frequent)
    const { wsUrl, headers } = await extendedApi.getTradesWebSocket(
      extendedApi.convertSymbolFormat(symbol)
    );

    // Add event listeners
    webSocketManager.addEventListener(connectionId, WebSocketEventType.PRICE_UPDATE, (data) => {
      onPriceUpdate(data.price, data.timestamp);
    });
    
    if (onError) {
      webSocketManager.addEventListener(connectionId, WebSocketEventType.ERROR, onError);
    }

    // Connect
    await webSocketManager.connect(connectionId, wsUrl, headers);
    
    return connectionId;
  } catch (error) {
    console.error('Failed to connect to price stream:', error);
    if (onError) onError(error);
    throw error;
  }
}

// Disconnect from stream
export function disconnectStream(connectionId: string) {
  webSocketManager.disconnect(connectionId);
}

// Get connection state
export function getStreamConnectionState(connectionId: string): WebSocketState {
  return webSocketManager.getConnectionState(connectionId);
}

// Export default
export default webSocketManager;
