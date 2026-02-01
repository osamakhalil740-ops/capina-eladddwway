// السيرفر الرئيسي لشات بوت كابينة العدوي
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const {
  handleMessage,
  handlePostback,
  handleQuickReply,
  sendWelcomeMessage
} = require('./handlers');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());

// الصفحة الرئيسية
app.get('/', (req, res) => {
  res.send(`
    <html dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>شات بوت كابينة العدوي</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-align: center;
            padding: 50px;
          }
          h1 { font-size: 48px; margin-bottom: 20px; }
          p { font-size: 20px; }
          .emoji { font-size: 60px; margin: 20px; }
        </style>
      </head>
      <body>
        <div class="emoji">🎨🚗</div>
        <h1>شات بوت كابينة العدوي</h1>
        <p>السيرفر شغال تمام ✅</p>
        <p>جاهز لاستقبال الرسائل من ماسنجر 📱</p>
      </body>
    </html>
  `);
});

// Webhook Verification (للتحقق من Facebook)
app.get('/webhook', (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
  
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  
  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('✅ Webhook verified!');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

// Webhook - استقبال الرسائل
app.post('/webhook', async (req, res) => {
  const body = req.body;
  
  if (body.object === 'page') {
    // معالجة كل event
    for (const entry of body.entry) {
      const webhookEvent = entry.messaging[0];
      const senderId = webhookEvent.sender.id;
      
      // رسالة نصية
      if (webhookEvent.message && webhookEvent.message.text) {
        const messageText = webhookEvent.message.text;
        
        // التحقق من Quick Reply
        if (webhookEvent.message.quick_reply) {
          const payload = webhookEvent.message.quick_reply.payload;
          await handleQuickReply(senderId, payload);
        } else {
          await handleMessage(senderId, messageText);
        }
      }
      
      // Postback (من الأزرار الثابتة)
      else if (webhookEvent.postback) {
        const payload = webhookEvent.postback.payload;
        
        // إذا كان Get Started button
        if (payload === 'GET_STARTED') {
          await sendWelcomeMessage(senderId);
        } else {
          await handlePostback(senderId, payload);
        }
      }
    }
    
    res.status(200).send('EVENT_RECEIVED');
  } else {
    res.sendStatus(404);
  }
});

// بدء السيرفر
app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════╗
  ║   🎨 شات بوت كابينة العدوي 🚗        ║
  ╠════════════════════════════════════════╣
  ║   السيرفر شغال على البورت: ${PORT}      ║
  ║   جاهز لاستقبال الرسائل ✅             ║
  ╚════════════════════════════════════════╝
  `);
});

module.exports = app;
