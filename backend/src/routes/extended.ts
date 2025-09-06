import express from 'express';
import { protect } from '../middleware/auth';
import { extendedService } from '../services/extendedService';
import { z } from 'zod';

const router = express.Router();

// Validation schemas
const marketParamSchema = z.object({
  market: z.string().min(1)
});

const createOrderSchema = z.object({
  market: z.string().min(1),
  type: z.enum(['LIMIT', 'MARKET', 'CONDITIONAL', 'TPSL']),
  side: z.enum(['BUY', 'SELL']),
  qty: z.string().min(1),
  price: z.string().min(1),
  timeInForce: z.enum(['GTT', 'FOK', 'IOC']).default('GTT'),
  expiryEpochMillis: z.number(),
  reduceOnly: z.boolean().optional(),
  postOnly: z.boolean().optional(),
  selfTradeProtectionLevel: z.enum(['DISABLED', 'ACCOUNT', 'CLIENT']).default('ACCOUNT'),
  trigger: z.object({
    triggerPrice: z.string(),
    triggerPriceType: z.enum(['LAST', 'MARK', 'INDEX']),
    triggerPriceDirection: z.enum(['UP', 'DOWN']).optional(),
    executionPriceType: z.enum(['LIMIT', 'MARKET'])
  }).optional(),
  tpSlType: z.enum(['ORDER', 'POSITION']).optional(),
  takeProfit: z.object({
    triggerPrice: z.string(),
    triggerPriceType: z.enum(['LAST', 'MARK', 'INDEX']),
    price: z.string(),
    priceType: z.enum(['MARKET', 'LIMIT'])
  }).optional(),
  stopLoss: z.object({
    triggerPrice: z.string(),
    triggerPriceType: z.enum(['LAST', 'MARK', 'INDEX']),
    price: z.string(),
    priceType: z.enum(['MARKET', 'LIMIT'])
  }).optional(),
  cancelId: z.string().optional()
});

const updateLeverageSchema = z.object({
  market: z.string().min(1),
  leverage: z.string().min(1)
});

const candlesQuerySchema = z.object({
  market: z.string().min(1),
  candleType: z.enum(['trades', 'mark-prices', 'index-prices']),
  interval: z.string().min(1),
  limit: z.string().transform(val => parseInt(val, 10)).pipe(z.number().min(1).max(10000)).default('100'),
  endTime: z.string().transform(val => parseInt(val, 10)).pipe(z.number()).optional()
});

// Market Information Routes

/**
 * @swagger
 * /extended/markets:
 *   get:
 *     summary: Get available markets
 *     description: Retrieve a list of all available trading markets with their configurations and trading statistics
 *     tags: [Extended Markets]
 *     parameters:
 *       - in: query
 *         name: market
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: List of market names to filter by (e.g., BTC-USD, ETH-USD)
 *         example: ["BTC-USD", "ETH-USD"]
 *     responses:
 *       200:
 *         description: List of markets retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Market'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/markets', async (req, res) => {
  try {
    const { market } = req.query;
    const markets = market ? (Array.isArray(market) ? market.map(m => String(m)) : [String(market)]) : undefined;
    
    const data = await extendedService.getMarkets(markets);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching markets:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch markets' 
    });
  }
});

/**
 * @swagger
 * /extended/markets/{market}/stats:
 *   get:
 *     summary: Get market statistics
 *     description: Get detailed statistics for a specific trading market
 *     tags: [Extended Markets]
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Market identifier (e.g., BTC-USD)
 *         example: "BTC-USD"
 *     responses:
 *       200:
 *         description: Market statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Market'
 *       400:
 *         description: Invalid market parameter
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/markets/:market/stats', async (req, res) => {
  try {
    const { market } = marketParamSchema.parse(req.params);
    const data = await extendedService.getMarketStats(market);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching market stats:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch market stats' 
    });
  }
});

/**
 * @swagger
 * /extended/markets/{market}/orderbook:
 *   get:
 *     summary: Get order book for a market
 *     description: Get the current order book (bids and asks) for a specific market
 *     tags: [Extended Markets]
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Market identifier (e.g., BTC-USD)
 *         example: "BTC-USD"
 *     responses:
 *       200:
 *         description: Order book retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     bids:
 *                       type: array
 *                       items:
 *                         type: array
 *                         items:
 *                           type: string
 *                         example: ["42000", "0.5"]
 *                     asks:
 *                       type: array
 *                       items:
 *                         type: array
 *                         items:
 *                           type: string
 *                         example: ["42100", "0.3"]
 *       400:
 *         description: Invalid market parameter
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/markets/:market/orderbook', async (req, res) => {
  try {
    const { market } = marketParamSchema.parse(req.params);
    const data = await extendedService.getOrderBook(market);
    console.log(data, market)
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching order book:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch order book' 
    });
  }
});

/**
 * @swagger
 * /extended/markets/{market}/trades:
 *   get:
 *     summary: Get recent trades for a market
 *     description: Get a list of recent trades executed in a specific market
 *     tags: [Extended Markets]
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Market identifier (e.g., BTC-USD)
 *         example: "BTC-USD"
 *     responses:
 *       200:
 *         description: Recent trades retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: "123456"
 *                       price:
 *                         type: string
 *                         example: "42000"
 *                       qty:
 *                         type: string
 *                         example: "0.1"
 *                       side:
 *                         type: string
 *                         enum: [BUY, SELL]
 *                         example: "BUY"
 *                       timestamp:
 *                         type: number
 *                         example: 1640995200000
 *       400:
 *         description: Invalid market parameter
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/markets/:market/trades', async (req, res) => {
  try {
    const { market } = marketParamSchema.parse(req.params);
    const data = await extendedService.getTrades(market);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching trades:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch trades' 
    });
  }
});

/**
 * @swagger
 * /extended/markets/{market}/candles/{candleType}:
 *   get:
 *     summary: Get candles for a market
 *     description: Get OHLCV candlestick data for a specific market and candle type
 *     tags: [Extended Markets]
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Market identifier (e.g., BTC-USD)
 *         example: "BTC-USD"
 *       - in: path
 *         name: candleType
 *         required: true
 *         schema:
 *           type: string
 *           enum: [trades, mark-prices, index-prices]
 *         description: Type of candle data
 *         example: "trades"
 *       - in: query
 *         name: interval
 *         required: true
 *         schema:
 *           type: string
 *         description: Time interval for candles (e.g., 1m, 5m, 1h, 1d)
 *         example: "1h"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 10000
 *           default: 100
 *         description: Number of candles to return
 *       - in: query
 *         name: endTime
 *         schema:
 *           type: integer
 *         description: End timestamp in milliseconds
 *     responses:
 *       200:
 *         description: Candles retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       timestamp:
 *                         type: number
 *                         example: 1640995200000
 *                       open:
 *                         type: string
 *                         example: "42000"
 *                       high:
 *                         type: string
 *                         example: "42500"
 *                       low:
 *                         type: string
 *                         example: "41800"
 *                       close:
 *                         type: string
 *                         example: "42200"
 *                       volume:
 *                         type: string
 *                         example: "150.5"
 *       400:
 *         description: Invalid parameters
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/markets/:market/candles/:candleType', async (req, res) => {
  try {
    const { market, candleType } = req.params;
    const { interval, limit, endTime } = candlesQuerySchema.parse({
      market,
      candleType,
      ...req.query
    });

    // Convert timeframe to Extended API interval format
    const apiInterval = extendedService.convertTimeframeToInterval(interval);

    const data = await extendedService.getCandles(
      market,
      candleType as 'trades' | 'mark-prices' | 'index-prices',
      apiInterval,
      limit,
      endTime
    );
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching candles:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch candles' 
    });
  }
});

// Account Routes (Protected)

/**
 * @swagger
 * /extended/account/balance:
 *   get:
 *     summary: Get account balance
 *     description: Get the current account balance and equity information
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Account balance retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Balance'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/account/balance', protect, async (_, res) => {
  try {
    const data = await extendedService.getBalance();
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching balance:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch balance' 
    });
  }
});

/**
 * @swagger
 * /extended/account/positions:
 *   get:
 *     summary: Get open positions
 *     description: Get all open trading positions for the authenticated user
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: market
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Filter positions by specific markets
 *         example: ["BTC-USD", "ETH-USD"]
 *       - in: query
 *         name: side
 *         schema:
 *           type: string
 *           enum: [LONG, SHORT]
 *         description: Filter positions by side
 *     responses:
 *       200:
 *         description: Open positions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Position'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/account/positions', protect, async (req, res) => {
  try {
    const { market, side } = req.query;
    const markets = market ? (Array.isArray(market) ? market.map(m => String(m)) : [String(market)]) : undefined;
    const sideParam = side as 'LONG' | 'SHORT' | undefined;
    
    const data = await extendedService.getPositions(markets, sideParam);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching positions:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch positions' 
    });
  }
});

/**
 * @swagger
 * /extended/account/orders:
 *   get:
 *     summary: Get open orders
 *     description: Get all open orders for the authenticated user
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: market
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Filter orders by specific markets
 *         example: ["BTC-USD", "ETH-USD"]
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [LIMIT, CONDITIONAL, TPSL, TWAP]
 *         description: Filter orders by type
 *       - in: query
 *         name: side
 *         schema:
 *           type: string
 *           enum: [BUY, SELL]
 *         description: Filter orders by side
 *     responses:
 *       200:
 *         description: Open orders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/account/orders', protect, async (req, res) => {
  try {
    const { market, type, side } = req.query;
    const markets = market ? (Array.isArray(market) ? market.map(m => String(m)) : [String(market)]) : undefined;
    const typeParam = type as 'LIMIT' | 'CONDITIONAL' | 'TPSL' | 'TWAP' | undefined;
    const sideParam = side as 'BUY' | 'SELL' | undefined;
    
    const data = await extendedService.getOrders(markets, typeParam, sideParam);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch orders' 
    });
  }
});

/**
 * @swagger
 * /extended/account/orders/{orderId}:
 *   get:
 *     summary: Get order by ID
 *     description: Get details of a specific order by its ID
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID
 *         example: 123456
 *     responses:
 *       200:
 *         description: Order retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         description: Invalid order ID
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Order not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/account/orders/:orderId', protect, async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId!);
    if (isNaN(orderId)) {
      return res.status(400).json({ success: false, error: 'Invalid order ID' });
    }
    
    const data = await extendedService.getOrderById(orderId);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching order:', error);
   return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch order' 
    });
  }
});

/**
 * @swagger
 * /extended/account/orders:
 *   post:
 *     summary: Create or edit order
 *     description: Create a new trading order or edit an existing one
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - market
 *               - type
 *               - side
 *               - qty
 *               - price
 *               - expiryEpochMillis
 *             properties:
 *               market:
 *                 type: string
 *                 description: Market identifier
 *                 example: "BTC-USD"
 *               type:
 *                 type: string
 *                 enum: [LIMIT, MARKET, CONDITIONAL, TPSL]
 *                 description: Order type
 *                 example: "LIMIT"
 *               side:
 *                 type: string
 *                 enum: [BUY, SELL]
 *                 description: Order side
 *                 example: "BUY"
 *               qty:
 *                 type: string
 *                 description: Order quantity
 *                 example: "0.1"
 *               price:
 *                 type: string
 *                 description: Order price
 *                 example: "42000"
 *               timeInForce:
 *                 type: string
 *                 enum: [GTT, FOK, IOC]
 *                 default: GTT
 *                 description: Time in force
 *               expiryEpochMillis:
 *                 type: number
 *                 description: Order expiry timestamp in milliseconds
 *                 example: 1701563440000
 *               reduceOnly:
 *                 type: boolean
 *                 description: Reduce only order
 *               postOnly:
 *                 type: boolean
 *                 description: Post only order
 *               selfTradeProtectionLevel:
 *                 type: string
 *                 enum: [DISABLED, ACCOUNT, CLIENT]
 *                 default: ACCOUNT
 *                 description: Self trade protection level
 *     responses:
 *       200:
 *         description: Order created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     orderId:
 *                       type: string
 *                       example: "order_1640995200000_abc123"
 *       400:
 *         description: Invalid order data
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/account/orders', protect, async (req, res) => {
  try {
    const orderData = createOrderSchema.parse(req.body);
    
    // Generate order ID if not provided
    const orderId = orderData.cancelId || extendedService.generateOrderId();
    
    // Calculate fee if not provided
    const fee = await extendedService.calculateOrderFee(
      orderData.market, 
      orderData.postOnly || false
    );
    
    // Create order request
    const createOrderRequest = {
      id: orderId,
      market: orderData.market,
      type: orderData.type,
      side: orderData.side,
      qty: orderData.qty,
      price: orderData.price,
      timeInForce: orderData.timeInForce,
      expiryEpochMillis: orderData.expiryEpochMillis,
      fee,
      nonce: Date.now().toString(),
      settlement: {
        signature: {
          r: '0x0', // Placeholder - should be generated with proper Starknet signing
          s: '0x0'
        },
        starkKey: '0x0', // Placeholder - should be user's Starknet key
        collateralPosition: '0'
      },
      reduceOnly: orderData.reduceOnly,
      postOnly: orderData.postOnly,
      selfTradeProtectionLevel: orderData.selfTradeProtectionLevel,
      trigger: orderData.trigger && orderData.trigger.triggerPriceDirection ? {
        ...orderData.trigger,
        triggerPriceDirection: orderData.trigger.triggerPriceDirection
      } : undefined,
      tpSlType: orderData.tpSlType,
      takeProfit: orderData.takeProfit,
      stopLoss: orderData.stopLoss,
      cancelId: orderData.cancelId
    };
    
    const data = await extendedService.createOrder(createOrderRequest);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to create order' 
    });
  }
});

/**
 * @swagger
 * /extended/account/orders/{orderId}:
 *   delete:
 *     summary: Cancel order by ID
 *     description: Cancel a specific order by its ID
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID to cancel
 *         example: 123456
 *     responses:
 *       200:
 *         description: Order cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Order cancelled successfully"
 *       400:
 *         description: Invalid order ID
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Order not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.delete('/account/orders/:orderId', protect, async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId!);
    if (isNaN(orderId)) {
      return res.status(400).json({ success: false, error: 'Invalid order ID' });
    }
    
    await extendedService.cancelOrderById(orderId);
    return res.json({ success: true, message: 'Order cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling order:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to cancel order' 
    });
  }
});

/**
 * @swagger
 * /extended/account/orders/mass-cancel:
 *   post:
 *     summary: Mass cancel orders
 *     description: Cancel multiple orders at once based on various criteria
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               orderIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: Array of order IDs to cancel
 *                 example: [123456, 789012]
 *               externalOrderIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of external order IDs to cancel
 *                 example: ["ext_123", "ext_456"]
 *               markets:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Cancel all orders in specified markets
 *                 example: ["BTC-USD", "ETH-USD"]
 *               cancelAll:
 *                 type: boolean
 *                 description: Cancel all orders
 *                 example: false
 *     responses:
 *       200:
 *         description: Orders cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Orders cancelled successfully"
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/account/orders/mass-cancel', protect, async (req, res) => {
  try {
    const { orderIds, externalOrderIds, markets, cancelAll } = req.body;
    
    await extendedService.massCancelOrders({
      orderIds,
      externalOrderIds,
      markets,
      cancelAll
    });
    
    return res.json({ success: true, message: 'Orders cancelled successfully' });
  } catch (error) {
    console.error('Error mass cancelling orders:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to cancel orders' 
    });
  }
});

/**
 * @swagger
 * /extended/account/leverage:
 *   get:
 *     summary: Get current leverage
 *     description: Get the current leverage settings for specified markets
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: market
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Filter leverage by specific markets
 *         example: ["BTC-USD", "ETH-USD"]
 *     responses:
 *       200:
 *         description: Leverage retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Leverage'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/account/leverage', protect, async (req, res) => {
  try {
    const { market } = req.query;
    const markets = market ? (Array.isArray(market) ? market.map(m => String(m)) : [String(market)]) : undefined;
    
    const data = await extendedService.getLeverage(markets);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching leverage:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch leverage' 
    });
  }
});

/**
 * @swagger
 * /extended/account/leverage:
 *   patch:
 *     summary: Update leverage
 *     description: Update the leverage setting for a specific market
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - market
 *               - leverage
 *             properties:
 *               market:
 *                 type: string
 *                 description: Market identifier
 *                 example: "BTC-USD"
 *               leverage:
 *                 type: string
 *                 description: New leverage value
 *                 example: "10"
 *     responses:
 *       200:
 *         description: Leverage updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Leverage'
 *       400:
 *         description: Invalid leverage data
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.patch('/account/leverage', protect, async (req, res) => {
  try {
    const leverageData = updateLeverageSchema.parse(req.body);
    const data = await extendedService.updateLeverage(leverageData);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error updating leverage:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to update leverage' 
    });
  }
});

/**
 * @swagger
 * /extended/account/fees:
 *   get:
 *     summary: Get fees
 *     description: Get trading fees for specified markets
 *     tags: [Extended Account]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: market
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Filter fees by specific markets
 *         example: ["BTC-USD", "ETH-USD"]
 *     responses:
 *       200:
 *         description: Fees retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       market:
 *                         type: string
 *                         example: "BTC-USD"
 *                       makerFeeRate:
 *                         type: string
 *                         example: "0.0002"
 *                       takerFeeRate:
 *                         type: string
 *                         example: "0.0005"
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/account/fees', protect, async (req, res) => {
  try {
    const { market } = req.query;
    const markets = market ? (Array.isArray(market) ? market.map(m => String(m)) : [String(market)]) : undefined;
    
    const data = await extendedService.getFees(markets);
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching fees:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch fees' 
    });
  }
});

// WebSocket Routes

/**
 * @swagger
 * /extended/ws/orderbook/{market}:
 *   get:
 *     summary: Get WebSocket connection info for order book
 *     description: Get WebSocket connection details for real-time order book updates
 *     tags: [Extended WebSocket]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Market identifier
 *         example: "BTC-USD"
 *       - in: query
 *         name: depth
 *         schema:
 *           type: integer
 *         description: Order book depth
 *         example: 20
 *     responses:
 *       200:
 *         description: WebSocket connection info retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     wsUrl:
 *                       type: string
 *                       description: WebSocket URL
 *                       example: "wss://api.extended.exchange/stream.extended.exchange/v1/orderbooks/BTC-USD"
 *                     headers:
 *                       type: object
 *                       properties:
 *                         X-Api-Key:
 *                           type: string
 *                           description: API key for authentication
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/ws/orderbook/:market', protect, (req, res) => {
  try {
    const { market } = marketParamSchema.parse(req.params);
    const { depth } = req.query;
    
    // For WebSocket connections, we'll return connection info
    // The actual WebSocket connection should be handled by the client
    const wsUrl = `${process.env.EXTENDED_STREAM_URL}/orderbooks/${market}${depth ? `?depth=${depth}` : ''}`;
    
    return res.json({ 
      success: true, 
      data: { 
        wsUrl,
        headers: { 'X-Api-Key': process.env.EXTENDED_API_KEY }
      }
    });
  } catch (error) {
    console.error('Error setting up WebSocket:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to setup WebSocket' 
    });
  }
});

/**
 * @swagger
 * /extended/ws/trades/{market}:
 *   get:
 *     summary: Get WebSocket connection info for trades
 *     description: Get WebSocket connection details for real-time trade updates
 *     tags: [Extended WebSocket]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Market identifier
 *         example: "BTC-USD"
 *     responses:
 *       200:
 *         description: WebSocket connection info retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     wsUrl:
 *                       type: string
 *                       description: WebSocket URL
 *                       example: "wss://api.extended.exchange/stream.extended.exchange/v1/publicTrades/BTC-USD"
 *                     headers:
 *                       type: object
 *                       properties:
 *                         X-Api-Key:
 *                           type: string
 *                           description: API key for authentication
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/ws/trades/:market', protect, (req, res) => {
  try {
    const { market } = marketParamSchema.parse(req.params);
    
    const wsUrl = `${process.env.EXTENDED_STREAM_URL}/publicTrades/${market}`;
    
    return res.json({ 
      success: true, 
      data: { 
        wsUrl,
        headers: { 'X-Api-Key': process.env.EXTENDED_API_KEY }
      }
    });
  } catch (error) {
    console.error('Error setting up WebSocket:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to setup WebSocket' 
    });
  }
});

/**
 * @swagger
 * /extended/ws/candles/{market}/{candleType}:
 *   get:
 *     summary: Get WebSocket connection info for candles stream
 *     description: Get WebSocket connection details for real-time candle updates
 *     tags: [Extended WebSocket]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: market
 *         required: true
 *         schema:
 *           type: string
 *         description: Market identifier
 *         example: "BTC-USD"
 *       - in: path
 *         name: candleType
 *         required: true
 *         schema:
 *           type: string
 *           enum: [trades, mark-prices, index-prices]
 *         description: Candle type
 *         example: "trades"
 *       - in: query
 *         name: interval
 *         required: true
 *         schema:
 *           type: string
 *         description: Time interval in Extended API format
 *         example: "PT1H"
 *     responses:
 *       200:
 *         description: WebSocket connection info retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     wsUrl:
 *                       type: string
 *                       description: WebSocket URL
 *                       example: "wss://api.extended.exchange/stream.extended.exchange/v1/candles/BTC-USD/trades?interval=PT1H"
 *                     headers:
 *                       type: object
 *                       properties:
 *                         X-Api-Key:
 *                           type: string
 *                           description: API key for authentication
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/ws/candles/:market/:candleType', (req, res) => {
  console.log('req.params', req.params);
  try {
    const { market, candleType } = req.params;
    const { interval } = req.query;
    
    if (!interval) {
      return res.status(400).json({ 
        success: false, 
        error: 'Interval parameter is required' 
      });
    }
    
    const wsUrl = `${process.env.EXTENDED_STREAM_URL}/candles/${market}/${candleType}?interval=${interval}`;
    
    return res.json({ 
      success: true, 
      data: { 
        wsUrl,
        headers: { 
          'X-Api-Key': process.env.EXTENDED_API_KEY,
          'User-Agent': 'StarkTok-MobileApp/1.0'
        }
      }
    });
  } catch (error) {
    console.error('Error setting up candles WebSocket:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to setup candles WebSocket' 
    });
  }
});

/**
 * @swagger
 * /extended/ws/account:
 *   get:
 *     summary: Get WebSocket connection info for account updates
 *     description: Get WebSocket connection details for real-time account updates
 *     tags: [Extended WebSocket]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: WebSocket connection info retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     wsUrl:
 *                       type: string
 *                       description: WebSocket URL
 *                       example: "wss://api.extended.exchange/stream.extended.exchange/v1/account"
 *                     headers:
 *                       type: object
 *                       properties:
 *                         X-Api-Key:
 *                           type: string
 *                           description: API key for authentication
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/ws/account', protect, (_, res) => {
  try {
    const wsUrl = `${process.env.EXTENDED_STREAM_URL}/account`;
    
    return res.json({ 
      success: true, 
      data: { 
        wsUrl,
        headers: { 'X-Api-Key': process.env.EXTENDED_API_KEY }
      }
    });
  } catch (error) {
    console.error('Error setting up WebSocket:', error);
    return res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to setup WebSocket' 
    });
  }
});

export default router;
