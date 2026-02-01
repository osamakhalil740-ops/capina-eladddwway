// ====================================
// SERVER V2 - Main Application Server
// ====================================

require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

// Import services
const logger = require('./services/logger.service');
const messengerService = require('./services/messenger.service');
const db = require('./core/database/sqlite.client');
const ollamaService = require('./core/llm/ollama.service');

// Import handlers
const messageHandler = require('./handlers/message.handler.enhanced');

// Import configuration
const { RATE_LIMIT, FEATURES } = require('./config/constants');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// MIDDLEWARE
// ==========================================

// Security
app.use(helmet());

// CORS
app.use(cors());

// Body parser
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: RATE_LIMIT.WINDOW_MS,
  max: RATE_LIMIT.MAX_REQUESTS,
  message: 'Too many requests, please try again later.'
});
app.use('/webhook', limiter);

// Request logging
app.use((req, res, next) => {
  logger.logRequest(req);
  next();
});

// ==========================================
// ROUTES
// ==========================================

// Home route
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>كابينة العدوي - Chatbot V2</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
          }
          .container {
            text-align: center;
            max-width: 800px;
          }
          .emoji {
            font-size: 80px;
            margin-bottom: 20px;
            animation: bounce 2s infinite;
          }
          h1 {
            font-size: 48px;
            margin-bottom: 20px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
          }
          .status {
            font-size: 24px;
            margin: 20px 0;
            padding: 15px;
            background: rgba(255,255,255,0.1);
            border-radius: 10px;
            backdrop-filter: blur(10px);
          }
          .features {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin: 30px 0;
          }
          .feature {
            background: rgba(255,255,255,0.1);
            padding: 20px;
            border-radius: 10px;
            backdrop-filter: blur(10px);
          }
          .feature-icon {
            font-size: 40px;
            margin-bottom: 10px;
          }
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-20px); }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="emoji">🤖🎨🚗</div>
          <h1>شات بوت كابينة العدوي V2</h1>
          <div class="status">✅ السيرفر شغال تمام</div>
          <div class="status">🚀 جاهز لاستقبال الرسائل من ماسنجر</div>
          
          <div class="features">
            <div class="feature">
              <div class="feature-icon">🧠</div>
              <div>ذكاء اصطناعي</div>
            </div>
            <div class="feature">
              <div class="feature-icon">💬</div>
              <div>فهم اللغة الطبيعية</div>
            </div>
            <div class="feature">
              <div class="feature-icon">📊</div>
              <div>تحليل المشاعر</div>
            </div>
            <div class="feature">
              <div class="feature-icon">⚡</div>
              <div>ردود سريعة</div>
            </div>
          </div>
        </div>
      </body>
    </html>
  `);
});

// Health check
app.get('/health', async (req, res) => {
  try {
    const dbHealth = db.healthCheck();
    const ollamaHealth = await ollamaService.checkAvailability();

    const health = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        database: dbHealth ? 'connected' : 'disconnected',
        ollama: ollamaHealth ? 'available' : 'unavailable',
        messenger: messengerService ? 'ready' : 'not ready'
      },
      features: FEATURES
    };

    res.json(health);
  } catch (error) {
    logger.logError(error, { context: 'health-check' });
    res.status(500).json({
      status: 'error',
      error: error.message
    });
  }
});

// Webhook verification (Facebook)
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const result = messengerService.verifyWebhook(mode, token, challenge);

  if (result) {
    res.status(200).send(result);
  } else {
    res.sendStatus(403);
  }
});

// Webhook - Receive messages
app.post('/webhook', async (req, res) => {
  const body = req.body;

  // Respond quickly to Facebook
  res.status(200).send('EVENT_RECEIVED');

  // Process webhook events
  if (body.object === 'page') {
    try {
      for (const entry of body.entry) {
        const webhookEvent = entry.messaging[0];
        const senderId = webhookEvent.sender.id;

        // Skip echo messages
        if (webhookEvent.message && webhookEvent.message.is_echo) {
          continue;
        }

        // Handle text message
        if (webhookEvent.message && webhookEvent.message.text) {
          const messageText = webhookEvent.message.text;

          // Handle quick reply
          if (webhookEvent.message.quick_reply) {
            const payload = webhookEvent.message.quick_reply.payload;
            await messageHandler.handleQuickReply(senderId, payload);
          } else {
            await messageHandler.handleMessage(senderId, messageText);
          }
        }
        // Handle postback
        else if (webhookEvent.postback) {
          const payload = webhookEvent.postback.payload;
          await messageHandler.handlePostback(senderId, payload);
        }
      }
    } catch (error) {
      logger.logError(error, { context: 'webhook-processing' });
    }
  }
});

// ==========================================
// ERROR HANDLING
// ==========================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.logError(err, { context: 'global-error-handler' });
  
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// ==========================================
// STARTUP
// ==========================================

async function startServer() {
  try {
    // Connect to database
    logger.info('Connecting to database...');
    db.connect();
    logger.info('✅ Database connected');

    // Check Ollama availability
    logger.info('Checking Ollama service...');
    const ollamaAvailable = await ollamaService.checkAvailability();
    if (ollamaAvailable) {
      logger.info('✅ Ollama service available');
    } else {
      logger.warn('⚠️  Ollama service not available - using fallback responses');
    }

    // Start server
    app.listen(PORT, () => {
      console.log('\n');
      console.log('╔════════════════════════════════════════════════════════╗');
      console.log('║                                                        ║');
      console.log('║   🤖 KABINA ELADAWY AI CHATBOT V2.0                  ║');
      console.log('║                                                        ║');
      console.log('╠════════════════════════════════════════════════════════╣');
      console.log(`║   Port: ${PORT}                                           ║`);
      console.log('║   Status: ✅ RUNNING                                   ║');
      console.log(`║   Database: ✅ Connected                               ║`);
      console.log(`║   Ollama: ${ollamaAvailable ? '✅' : '⚠️ '} ${ollamaAvailable ? 'Available' : 'Fallback Mode'}                        ║`);
      console.log('║                                                        ║');
      console.log('║   Features:                                            ║');
      console.log(`║   - AI Responses: ${FEATURES.AI_RESPONSES ? '✅' : '❌'}                            ║`);
      console.log(`║   - Sentiment Analysis: ${FEATURES.SENTIMENT_ANALYSIS ? '✅' : '❌'}                    ║`);
      console.log(`║   - Context Tracking: ${FEATURES.CONTEXT_TRACKING ? '✅' : '❌'}                      ║`);
      console.log(`║   - Analytics: ${FEATURES.ANALYTICS ? '✅' : '❌'}                                ║`);
      console.log('║                                                        ║');
      console.log('╚════════════════════════════════════════════════════════╝');
      console.log('\n');
      
      logger.info('Server started successfully');
    });
  } catch (error) {
    logger.logError(error, { context: 'server-startup' });
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

process.on('SIGINT', () => {
  logger.info('Shutting down gracefully...');
  db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Shutting down gracefully...');
  db.close();
  process.exit(0);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
});

process.on('uncaughtException', (error) => {
  logger.logError(error, { context: 'uncaught-exception' });
  process.exit(1);
});

// Start the server
startServer();

module.exports = app;
