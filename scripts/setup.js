// ====================================
// SETUP SCRIPT - Initialize Project
// ====================================

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('\n╔════════════════════════════════════════════════════════╗');
console.log('║   🤖 KABINA ELADAWY CHATBOT - SETUP WIZARD           ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

// Check if .env file exists
const envExists = fs.existsSync('.env');

if (envExists) {
  console.log('⚠️  .env file already exists!');
  rl.question('Do you want to overwrite it? (y/N): ', (answer) => {
    if (answer.toLowerCase() === 'y') {
      runSetup();
    } else {
      console.log('Setup cancelled.');
      rl.close();
    }
  });
} else {
  runSetup();
}

function runSetup() {
  console.log('\n📝 Please provide the following information:\n');

  const questions = [
    { key: 'PAGE_ACCESS_TOKEN', prompt: 'Facebook Page Access Token: ', required: true },
    { key: 'VERIFY_TOKEN', prompt: 'Facebook Verify Token (create your own): ', required: true },
    { key: 'APP_SECRET', prompt: 'Facebook App Secret: ', required: false },
    { key: 'PHONE_NUMBER', prompt: 'Business Phone Number (default: 01144003490): ', default: '01144003490' },
    { key: 'OLLAMA_HOST', prompt: 'Ollama Host (default: http://localhost:11434): ', default: 'http://localhost:11434' },
    { key: 'OLLAMA_MODEL', prompt: 'Ollama Model (default: qwen2.5:7b): ', default: 'qwen2.5:7b' }
  ];

  const config = {};
  let currentQuestion = 0;

  function askQuestion() {
    if (currentQuestion >= questions.length) {
      createEnvFile(config);
      return;
    }

    const q = questions[currentQuestion];
    rl.question(q.prompt, (answer) => {
      if (!answer && q.required) {
        console.log('❌ This field is required!');
        askQuestion();
      } else {
        config[q.key] = answer || q.default || '';
        currentQuestion++;
        askQuestion();
      }
    });
  }

  askQuestion();
}

function createEnvFile(config) {
  const envContent = `# Facebook Messenger Configuration
PAGE_ACCESS_TOKEN=${config.PAGE_ACCESS_TOKEN}
VERIFY_TOKEN=${config.VERIFY_TOKEN}
APP_SECRET=${config.APP_SECRET}

# Server Configuration
PORT=3000
NODE_ENV=production

# Business Information
PHONE_NUMBER=${config.PHONE_NUMBER}
BUSINESS_NAME=كابينة العدوي

# Ollama LLM Configuration
OLLAMA_HOST=${config.OLLAMA_HOST}
OLLAMA_MODEL=${config.OLLAMA_MODEL}
OLLAMA_TEMPERATURE=0.7
OLLAMA_MAX_TOKENS=500

# Database Configuration
DB_PATH=./data/database/kabina.db

# Session Configuration
SESSION_TTL=3600
MAX_CONTEXT_MESSAGES=10

# Features Toggle
ENABLE_ANALYTICS=true
ENABLE_SENTIMENT_ANALYSIS=true
ENABLE_CONTEXT_TRACKING=true
ENABLE_AI_RESPONSES=true

# Logging
LOG_LEVEL=info
LOG_DIR=./logs
`;

  fs.writeFileSync('.env', envContent);

  console.log('\n✅ .env file created successfully!\n');
  console.log('📂 Creating required directories...\n');

  // Create directories
  const dirs = [
    './data/database',
    './data/embeddings',
    './logs'
  ];

  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`  ✅ Created: ${dir}`);
    }
  });

  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║   ✅ SETUP COMPLETE!                                  ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  console.log('Next steps:\n');
  console.log('1. Install dependencies:');
  console.log('   npm install\n');
  console.log('2. (Optional) Install and start Ollama:');
  console.log('   Download from: https://ollama.ai');
  console.log('   ollama pull qwen2.5:7b\n');
  console.log('3. Start the server:');
  console.log('   npm start\n');
  console.log('4. Configure Facebook webhook:');
  console.log('   Webhook URL: https://your-domain.com/webhook');
  console.log(`   Verify Token: ${config.VERIFY_TOKEN}\n`);

  rl.close();
}
