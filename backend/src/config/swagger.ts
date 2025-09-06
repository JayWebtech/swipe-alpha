import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SwipeAlpha API',
      version: '1.0.0',
      description: 'Backend API for SwipeAlpha - TikTok for Crypto Trading with Extended.finance integration',
      contact: {
        name: 'SwipeAlpha Team',
        email: 'support@swipealpha.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: 'Development server'
      },
      {
        url: 'https://api.swipealpha.com/api',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token for authentication'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            error: {
              type: 'string',
              example: 'Error message'
            }
          }
        },
        Success: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object'
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: '123e4567-e89b-12d3-a456-426614174000'
            },
            username: {
              type: 'string',
              example: 'johndoe'
            },
            display_name: {
              type: 'string',
              example: 'John Doe'
            },
            email: {
              type: 'string',
              example: 'john@example.com'
            },
            avatar: {
              type: 'string',
              example: 'https://example.com/avatar.jpg'
            },
            verified: {
              type: 'boolean',
              example: true
            },
            bio: {
              type: 'string',
              example: 'Crypto trader and content creator'
            },
            total_pnl: {
              type: 'number',
              example: 1500.50
            },
            win_rate: {
              type: 'number',
              example: 0.75
            },
            total_trades: {
              type: 'number',
              example: 100
            },
            followers: {
              type: 'number',
              example: 1000
            },
            following: {
              type: 'number',
              example: 500
            },
            created_at: {
              type: 'string',
              format: 'date-time'
            },
            updated_at: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        Market: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              example: 'BTC-USD'
            },
            assetName: {
              type: 'string',
              example: 'BTC'
            },
            assetPrecision: {
              type: 'number',
              example: 6
            },
            collateralAssetName: {
              type: 'string',
              example: 'USD'
            },
            collateralAssetPrecision: {
              type: 'number',
              example: 6
            },
            active: {
              type: 'boolean',
              example: true
            },
            status: {
              type: 'string',
              enum: ['ACTIVE', 'REDUCE_ONLY', 'DELISTED', 'PRELISTED', 'DISABLED'],
              example: 'ACTIVE'
            },
            marketStats: {
              type: 'object',
              properties: {
                dailyVolume: {
                  type: 'string',
                  example: '39659164065'
                },
                lastPrice: {
                  type: 'string',
                  example: '42000'
                },
                askPrice: {
                  type: 'string',
                  example: '42005'
                },
                bidPrice: {
                  type: 'string',
                  example: '39998'
                }
              }
            }
          }
        },
        Order: {
          type: 'object',
          properties: {
            id: {
              type: 'number',
              example: 123456789
            },
            externalId: {
              type: 'string',
              example: 'order_123456789'
            },
            market: {
              type: 'string',
              example: 'BTC-USD'
            },
            type: {
              type: 'string',
              enum: ['LIMIT', 'MARKET', 'CONDITIONAL', 'TPSL', 'TWAP'],
              example: 'LIMIT'
            },
            side: {
              type: 'string',
              enum: ['BUY', 'SELL'],
              example: 'BUY'
            },
            status: {
              type: 'string',
              enum: ['NEW', 'PARTIALLY_FILLED', 'FILLED', 'UNTRIGGERED', 'CANCELLED', 'REJECTED', 'EXPIRED', 'TRIGGERED'],
              example: 'NEW'
            },
            price: {
              type: 'string',
              example: '42000'
            },
            qty: {
              type: 'string',
              example: '0.1'
            },
            createdTime: {
              type: 'number',
              example: 1701563440000
            }
          }
        },
        Position: {
          type: 'object',
          properties: {
            id: {
              type: 'number',
              example: 123456789
            },
            market: {
              type: 'string',
              example: 'BTC-USD'
            },
            side: {
              type: 'string',
              enum: ['LONG', 'SHORT'],
              example: 'LONG'
            },
            leverage: {
              type: 'string',
              example: '10'
            },
            size: {
              type: 'string',
              example: '0.1'
            },
            value: {
              type: 'string',
              example: '4200'
            },
            openPrice: {
              type: 'string',
              example: '42000'
            },
            markPrice: {
              type: 'string',
              example: '42500'
            },
            unrealisedPnl: {
              type: 'string',
              example: '50'
            }
          }
        },
        Balance: {
          type: 'object',
          properties: {
            collateralName: {
              type: 'string',
              example: 'USD'
            },
            balance: {
              type: 'string',
              example: '10000'
            },
            equity: {
              type: 'string',
              example: '10500'
            },
            availableForTrade: {
              type: 'string',
              example: '8000'
            },
            unrealisedPnl: {
              type: 'string',
              example: '500'
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication endpoints'
      },
      {
        name: 'Users',
        description: 'User management endpoints'
      },
      {
        name: 'Posts',
        description: 'Social media posts endpoints'
      },
      {
        name: 'Trades',
        description: 'Trading history endpoints'
      },
      {
        name: 'Comments',
        description: 'Post comments endpoints'
      },
      {
        name: 'Portfolio',
        description: 'User portfolio endpoints'
      },
      {
        name: 'Notifications',
        description: 'User notifications endpoints'
      },
      {
        name: 'Search',
        description: 'Search functionality endpoints'
      },
      {
        name: 'Upload',
        description: 'File upload endpoints'
      },
      {
        name: 'Settings',
        description: 'User settings endpoints'
      },
      {
        name: 'Extended Markets',
        description: 'Extended.finance market information endpoints'
      },
      {
        name: 'Extended Account',
        description: 'Extended.finance account management endpoints'
      },
      {
        name: 'Extended WebSocket',
        description: 'Extended.finance WebSocket connection endpoints'
      },
      {
        name: 'Social Trading',
        description: 'Social trading and copy trading functionality'
      }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/routes/**/*.ts'
  ]
};

export const specs = swaggerJsdoc(options);
