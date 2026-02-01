// ====================================
// RESPONSE GENERATOR - AI Response Generation
// ====================================

const ollamaService = require('./ollama.service');
const logger = require('../../services/logger.service');
const { SYSTEM_PROMPT, QUICK_RESPONSES, FALLBACK_RESPONSES } = require('../../config/prompts');
const ContextManager = require('../conversation/context.manager');

class ResponseGenerator {
  // Generate response for user message
  static async generate(userId, conversationId, userMessage, intent, context = {}) {
    try {
      const startTime = Date.now();

      // Check if we should use quick response
      if (this.shouldUseQuickResponse(intent)) {
        const quickResponse = this.getQuickResponse(intent, context);
        logger.info('Using quick response', { intent });
        return {
          response: quickResponse,
          source: 'template',
          responseTime: Date.now() - startTime
        };
      }

      // Try to generate AI response
      try {
        const aiResponse = await this.generateAIResponse(
          userId,
          conversationId,
          userMessage,
          intent,
          context
        );

        return {
          response: aiResponse.response,
          source: 'ai',
          responseTime: Date.now() - startTime,
          model: aiResponse.model
        };
      } catch (aiError) {
        logger.warn('AI generation failed, using fallback', { error: aiError.message });
        
        // Fallback to template response
        const fallbackResponse = this.getFallbackResponse(intent, context);
        return {
          response: fallbackResponse,
          source: 'fallback',
          responseTime: Date.now() - startTime
        };
      }
    } catch (error) {
      logger.logError(error, { context: 'ResponseGenerator.generate', userId });
      
      // Ultimate fallback
      return {
        response: 'عذراً، حصل خطأ. ممكن تحاول تاني؟',
        source: 'error',
        responseTime: 0
      };
    }
  }

  // Generate AI response using Ollama
  static async generateAIResponse(userId, conversationId, userMessage, intent, context) {
    try {
      // Get conversation context
      const conversationHistory = ContextManager.getContext(userId, conversationId);

      // Build context-aware prompt
      const systemPrompt = this.buildSystemPrompt(intent, context);

      // Generate response
      const result = await ollamaService.generateWithContext(
        systemPrompt,
        conversationHistory.slice(-5), // Last 5 messages
        userMessage,
        {
          maxTokens: 150,
          temperature: 0.7
        }
      );

      // Post-process response
      const cleanedResponse = this.cleanResponse(result.response);

      return {
        response: cleanedResponse,
        model: result.model,
        tokensUsed: result.tokensUsed
      };
    } catch (error) {
      logger.logError(error, { context: 'ResponseGenerator.generateAIResponse', userId });
      throw error;
    }
  }

  // Build system prompt based on intent and context
  static buildSystemPrompt(intent, context = {}) {
    let prompt = SYSTEM_PROMPT;

    // Add context-specific instructions
    if (context.sentiment === 'negative' || context.sentiment === 'very_negative') {
      prompt += '\n\nملحوظة: العميل مش مبسوط. كن حذر ومهذب جداً في الرد.';
    }

    if (context.isUrgent) {
      prompt += '\n\nملحوظة: العميل محتاج رد سريع ومباشر.';
    }

    if (context.entities && Object.keys(context.entities).length > 0) {
      prompt += `\n\nمعلومات متاحة عن العميل: ${JSON.stringify(context.entities)}`;
    }

    return prompt;
  }

  // Check if should use quick response
  static shouldUseQuickResponse(intent) {
    const quickIntents = [
      'greeting',
      'thanks',
      'goodbye',
      'hours',
      'contact'
    ];

    return quickIntents.includes(intent);
  }

  // Get quick response
  static getQuickResponse(intent, context = {}) {
    const response = QUICK_RESPONSES[intent];

    if (!response) {
      return FALLBACK_RESPONSES[0];
    }

    // Add personalization if available
    if (context.userName) {
      return response.replace('بيك', `بيك يا ${context.userName}`);
    }

    return response;
  }

  // Get fallback response
  static getFallbackResponse(intent, context = {}) {
    // Try to get quick response first
    if (QUICK_RESPONSES[intent]) {
      return QUICK_RESPONSES[intent];
    }

    // Return random fallback
    const randomIndex = Math.floor(Math.random() * FALLBACK_RESPONSES.length);
    return FALLBACK_RESPONSES[randomIndex];
  }

  // Clean and format response
  static cleanResponse(response) {
    if (!response) return '';

    let cleaned = response.trim();

    // Remove any system prompts that leaked through
    cleaned = cleaned.replace(/^(العميل:|الكابينة:|User:|Assistant:)/gi, '');

    // Remove excessive newlines
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

    // Ensure it's not too long (max 500 chars for messenger)
    if (cleaned.length > 500) {
      cleaned = cleaned.substring(0, 497) + '...';
    }

    // Ensure it ends properly
    if (!cleaned.match(/[.!?؟]$/)) {
      cleaned += ' 👍';
    }

    return cleaned.trim();
  }

  // Generate response with multiple options
  static async generateMultipleOptions(userId, conversationId, userMessage, intent, count = 3) {
    try {
      const options = [];

      for (let i = 0; i < count; i++) {
        const result = await this.generate(userId, conversationId, userMessage, intent, {
          temperature: 0.7 + (i * 0.1) // Vary temperature for diversity
        });
        options.push(result.response);
      }

      return options;
    } catch (error) {
      logger.logError(error, { context: 'ResponseGenerator.generateMultipleOptions', userId });
      return [this.getFallbackResponse(intent)];
    }
  }

  // Generate clarification question
  static generateClarification(userMessage, ambiguousIntent) {
    const clarifications = {
      'pricing': 'قصدك تعرف سعر إيه بالظبط؟ (رش كامل، تلميع، رش جنط، ...)',
      'services': 'عايز تعرف عن خدمة معينة؟ قولي إيه اللي يهمك',
      'booking': 'تمام! عايز تحجز إيه؟ نوع العربية إيه؟',
      'unclear': 'ممكن توضح أكتر؟ مش متأكد فهمت قصدك',
      'paint_types': 'عايز تعرف عن نوع دهان معين؟ (متراليك، بيرل، سوليد، ميكا)'
    };

    return clarifications[ambiguousIntent] || clarifications['unclear'];
  }

  // Generate follow-up question
  static generateFollowUp(intent, context = {}) {
    const followUps = {
      'pricing': 'تحب تعرف تفاصيل أكتر عن الأسعار؟',
      'services': 'في خدمة تانية تحب تعرف عنها؟',
      'booking': 'تمام! حابب تحجز معاد؟',
      'location': 'تحب نبعتلك اللوكيشن؟',
      'default': 'في حاجة تانية أقدر أساعدك فيها؟'
    };

    return followUps[intent] || followUps['default'];
  }

  // Test AI generation
  static async test() {
    try {
      const testMessage = 'عايز أعرف أسعار الدهانات';
      const result = await this.generate('test-user', 'test-conv', testMessage, 'pricing');
      
      logger.info('Response generator test', result);
      return result;
    } catch (error) {
      logger.logError(error, { context: 'ResponseGenerator.test' });
      return { success: false, error: error.message };
    }
  }
}

module.exports = ResponseGenerator;
