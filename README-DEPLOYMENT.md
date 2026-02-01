# 🚀 Deployment Guide - Kabina Eladawy Chatbot V2

## ✅ Pre-Deployment Checklist

### Files Created (30 files)
- ✅ Configuration: `src/config/constants.js`, `src/config/prompts.js`
- ✅ Database: `src/core/database/sqlite.client.js` + 3 models
- ✅ Conversation: 3 files (session, context, state)
- ✅ LLM: 2 files (ollama service, response generator)
- ✅ NLP: 6 files (intent, entity, sentiment, clarification, multi-question, complaint)
- ✅ Knowledge: `knowledge.base.json`, `rag.engine.js`
- ✅ Services: 3 files (logger, analytics, messenger)
- ✅ Handlers: 2 files (message handler, enhanced handler)
- ✅ Main: `src/server-v2.js`, `scripts/setup.js`
- ✅ Config: `.replit`, `replit.nix`, `.gitignore`, `.env-v2.example`

---

## 📋 Step 1: GitHub Upload

### Initialize Git Repository
```bash
cd "C:\Users\lenovo\Downloads\chat aca eladawy"
git init
git add .
git commit -m "Initial commit: AI Chatbot V2 - Complete system"
git branch -M main
git remote add origin https://github.com/ffgghhj779-cell/chat-aca-eladawy.git
git push -u origin main
```

### Verify Upload
- Go to: https://github.com/ffgghhj779-cell/chat-aca-eladawy
- Check all files are present
- Verify no `.env` file was uploaded

---

## 🔧 Step 2: Deploy to Replit

### Option A: Import from GitHub
1. Go to https://replit.com
2. Click "Create Repl"
3. Choose "Import from GitHub"
4. Enter: `https://github.com/ffgghhj779-cell/chat-aca-eladawy`
5. Click "Import from GitHub"

### Option B: Manual Setup
1. Create new Node.js Repl
2. Upload files manually
3. Ensure `.replit` file is present

### Configure Replit Secrets
Go to "Tools" → "Secrets" and add:
```
PAGE_ACCESS_TOKEN=your_facebook_page_access_token
VERIFY_TOKEN=your_custom_verify_token
APP_SECRET=your_facebook_app_secret
PHONE_NUMBER=01144003490
NODE_ENV=production
```

### Install Dependencies
Replit will auto-install, or run:
```bash
npm install
```

### Start the Server
Click "Run" button or:
```bash
npm start
```

---

## 📱 Step 3: Connect to Meta/Facebook

### Get Replit URL
Your Repl URL will be: `https://your-repl-name.your-username.repl.co`

### Configure Facebook App
1. Go to: https://developers.facebook.com
2. Select your app
3. Go to "Messenger" → "Settings"

### Setup Webhook
1. **Callback URL**: `https://your-repl-name.your-username.repl.co/webhook`
2. **Verify Token**: (same as in Replit Secrets)
3. **Webhook Fields**: Select:
   - ✅ messages
   - ✅ messaging_postbacks
   - ✅ messaging_optins
   - ✅ message_deliveries
   - ✅ message_reads

4. Click "Verify and Save"

### Subscribe to Page
1. In Facebook Developer Console
2. Go to "Webhooks" section
3. Subscribe your Page to the webhook

### Test the Bot
1. Go to your Facebook Page
2. Send a message via Messenger
3. Bot should respond automatically

---

## ⚠️ Important Notes for Replit

### Ollama Limitation
- **Ollama CANNOT run on Replit** (requires local installation)
- The bot will automatically use **fallback template responses**
- All other features work perfectly (NLP, sentiment analysis, database, etc.)

### For Full AI Features
Deploy on a VPS with Ollama support:
- **Railway.app** (Recommended)
- **Render.com**
- **Oracle Cloud** (Free tier)
- **DigitalOcean**

### Keep Replit Alive
Replit free tier sleeps after inactivity. Options:
1. **UptimeRobot**: Ping your URL every 5 minutes
2. **Replit Always On**: Paid feature ($7/month)
3. **Deploy to production VPS**

---

## 🧪 Step 4: Testing

### Test Webhook Verification
```bash
curl "https://your-repl.repl.co/webhook?hub.mode=subscribe&hub.verify_token=YOUR_VERIFY_TOKEN&hub.challenge=test"
```

Should return: `test`

### Test Health Check
```bash
curl https://your-repl.repl.co/health
```

Should return JSON with service status.

### Test Messages
Send these test messages to your page:
1. "مرحباً" (greeting)
2. "عايز اعرف الأسعار" (pricing)
3. "رقم التليفون" (contact)
4. "محتاج احجز" (booking)

---

## 📊 Monitoring

### Check Logs
In Replit console:
- Green messages = Info
- Yellow messages = Warnings
- Red messages = Errors

### View Analytics
Access: `https://your-repl.repl.co/health`

Shows:
- Database status
- Ollama status (will be "unavailable" on Replit)
- Messenger service status
- Feature toggles

---

## 🐛 Troubleshooting

### Webhook Verification Fails
- Check `VERIFY_TOKEN` in Replit Secrets matches Facebook
- Ensure server is running
- Check Replit URL is correct

### Bot Not Responding
1. Check server is running (no errors in console)
2. Verify `PAGE_ACCESS_TOKEN` is correct
3. Check webhook is subscribed to your page
4. View logs for error messages

### Database Errors
- First run creates database automatically
- Check `./data/database/` folder exists
- Restart Repl if needed

### Ollama Not Available
- **This is normal on Replit**
- Bot uses template responses instead
- All other features work fine

---

## 🎯 Production Recommendations

### For Best Performance
1. **Deploy on VPS** (Railway, Render, or Oracle Cloud)
2. **Install Ollama** for full AI responses
3. **Use PostgreSQL** instead of SQLite for scale
4. **Setup Redis** for session storage
5. **Add monitoring** (Sentry, LogRocket)
6. **Setup CI/CD** with GitHub Actions

### Environment Variables for Production
```env
NODE_ENV=production
PORT=3000
PAGE_ACCESS_TOKEN=your_token
VERIFY_TOKEN=your_verify_token
APP_SECRET=your_app_secret

# Ollama (if available)
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=qwen2.5:7b

# Database
DB_PATH=./data/database/kabina.db

# Features
ENABLE_AI_RESPONSES=true
ENABLE_ANALYTICS=true
ENABLE_SENTIMENT_ANALYSIS=true
ENABLE_CONTEXT_TRACKING=true
```

---

## ✅ Success Criteria

Your deployment is successful when:
- ✅ Server starts without errors
- ✅ Webhook verification succeeds
- ✅ Bot responds to Facebook messages
- ✅ Health check endpoint returns OK
- ✅ Database is created and working
- ✅ Logs show message processing

---

## 📞 Need Help?

### Common Issues
1. **"Webhook verification failed"** → Check verify token
2. **"Database error"** → Check folder permissions
3. **"Page access token invalid"** → Generate new token
4. **"Bot not responding"** → Check webhook subscription

### Resources
- Facebook Messenger API: https://developers.facebook.com/docs/messenger-platform
- Replit Docs: https://docs.replit.com
- Node.js Docs: https://nodejs.org/docs

---

**✨ Your chatbot is now ready for production! ✨**
