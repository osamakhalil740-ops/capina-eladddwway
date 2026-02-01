// ====================================
// OLLAMA SERVICE - LLM Integration
// ====================================

const axios = require('axios');
const logger = require('../../services/logger.service');

class OllamaService {
  constructor() {
    this.host = process.env.OLLAMA_HOST || 'http://localhost:11434';
    this.model = process.env.OLLAMA_MODEL || 'qwen2.5:7b';
    this.temperature = parseFloat(process.env.OLLAMA_TEMPERATURE) || 0.7;
    this.maxTokens = parseInt(process.env.OLLAMA_MAX_TOKENS) || 500;
    this.isAvailable = false;
    
    // Check availability on init
    this.checkAvailability();
  }

  // Check if Ollama is available
  async checkAvailability() {
    try {
      const response = await axios.get(`${this.host}/api/tags`, { timeout: 5000 });
      this.isAvailable = response.status === 200;
      
      if (this.isAvailable) {
        logger.info(`Ollama service is available at ${this.host}`);
        logger.info(`Using model: ${this.model}`);
      }
      
      return this.isAvailable;
    } catch (error) {
      this.isAvailable = false;
      logger.warn(`Ollama service not available: ${error.message}`);
      return false;
    }
  }

  // Generate response
  async generate(prompt, options = {}) {
    try {
      // Check availability
      if (!this.isAvailable) {
        await this.checkAvailability();
        if (!this.isAvailable) {
          throw new Error('Ollama service not available');
        }
      }

      const startTime = Date.now();

      const response = await axios.post(
        `${this.host}/api/generate`,
        {
          model: this.model,
          prompt: prompt,
          stream: false,
          options: {
            temperature: options.temperature || this.temperature,
            num_predict: options.maxTokens || this.maxTokens,
            stop: options.stopSequences || ['\n\n\n', 'User:', 'العميل:', 'Human:']
          }
        },
        { timeout: 30000 } // 30 second timeout
      );

      const responseTime = Date.now() - startTime;

      logger.info('Ollama response generated', {
        model: this.model,
        responseTime,
        promptLength: prompt.length,
        responseLength: response.data.response?.length
      });

      return {
        response: response.data.response?.trim() || '',
        model: this.model,
        responseTime,
        tokensUsed: response.data.eval_count || 0
      };
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.generate' });
      throw error;
    }
  }

  // Generate with conversation context
  async generateWithContext(systemPrompt, conversationHistory, userMessage, options = {}) {
    try {
      // Build full prompt
      let fullPrompt = `${systemPrompt}\n\n`;

      // Add conversation history
      if (conversationHistory && conversationHistory.length > 0) {
        fullPrompt += 'المحادثة السابقة:\n';
        conversationHistory.forEach(msg => {
          const role = msg.role === 'user' ? 'العميل' : 'الكابينة';
          fullPrompt += `${role}: ${msg.content}\n`;
        });
        fullPrompt += '\n';
      }

      // Add current user message
      fullPrompt += `العميل الآن: ${userMessage}\n\n`;
      fullPrompt += 'الكابينة:';

      return await this.generate(fullPrompt, options);
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.generateWithContext' });
      throw error;
    }
  }

  // Chat completion (for more structured conversations)
  async chat(messages, options = {}) {
    try {
      if (!this.isAvailable) {
        await this.checkAvailability();
        if (!this.isAvailable) {
          throw new Error('Ollama service not available');
        }
      }

      const startTime = Date.now();

      const response = await axios.post(
        `${this.host}/api/chat`,
        {
          model: this.model,
          messages: messages,
          stream: false,
          options: {
            temperature: options.temperature || this.temperature,
            num_predict: options.maxTokens || this.maxTokens
          }
        },
        { timeout: 30000 }
      );

      const responseTime = Date.now() - startTime;

      return {
        response: response.data.message?.content?.trim() || '',
        model: this.model,
        responseTime,
        tokensUsed: response.data.eval_count || 0
      };
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.chat' });
      throw error;
    }
  }

  // Get available models
  async getModels() {
    try {
      const response = await axios.get(`${this.host}/api/tags`, { timeout: 5000 });
      return response.data.models || [];
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.getModels' });
      return [];
    }
  }

  // Pull/download a model
  async pullModel(modelName) {
    try {
      logger.info(`Pulling model: ${modelName}`);
      
      const response = await axios.post(
        `${this.host}/api/pull`,
        { name: modelName, stream: false },
        { timeout: 600000 } // 10 minute timeout for downloading
      );

      logger.info(`Model pulled successfully: ${modelName}`);
      return response.data;
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.pullModel', modelName });
      throw error;
    }
  }

  // Get model info
  async getModelInfo(modelName = null) {
    try {
      const model = modelName || this.model;
      const response = await axios.post(
        `${this.host}/api/show`,
        { name: model },
        { timeout: 5000 }
      );
      return response.data;
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.getModelInfo', modelName });
      return null;
    }
  }

  // Health check
  async healthCheck() {
    try {
      const available = await this.checkAvailability();
      const models = available ? await this.getModels() : [];
      
      return {
        available,
        host: this.host,
        model: this.model,
        modelsAvailable: models.length,
        models: models.map(m => m.name)
      };
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.healthCheck' });
      return {
        available: false,
        error: error.message
      };
    }
  }

  // Test generation
  async test() {
    try {
      const testPrompt = 'قول مرحبا بالعربي';
      const result = await this.generate(testPrompt, { maxTokens: 50 });
      
      logger.info('Ollama test successful', { response: result.response });
      return {
        success: true,
        response: result.response,
        responseTime: result.responseTime
      };
    } catch (error) {
      logger.logError(error, { context: 'OllamaService.test' });
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Export singleton instance
module.exports = new OllamaService();
