// ====================================
// CONTEXT MANAGER - Conversation Context
// ====================================

const MessageModel = require('../database/models/message.model');
const sessionStore = require('./session.store');
const logger = require('../../services/logger.service');
const { SESSION } = require('../../config/constants');

class ContextManager {
  // Get conversation context
  static getContext(userId, conversationId) {
    try {
      // Try to get from session cache first
      const session = sessionStore.get(userId);
      if (session && session.context) {
        return session.context;
      }

      // If not in cache, load from database
      const messages = MessageModel.getRecent(conversationId, SESSION.MAX_CONTEXT);
      const context = this.buildContext(messages);

      // Store in session cache
      sessionStore.update(userId, { context });

      return context;
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.getContext', userId });
      return [];
    }
  }

  // Build context from messages
  static buildContext(messages) {
    return messages.map(msg => ({
      role: msg.sender_type === 'user' ? 'user' : 'assistant',
      content: msg.message_text,
      intent: msg.intent,
      sentiment: msg.sentiment,
      timestamp: msg.created_at
    }));
  }

  // Add message to context
  static addToContext(userId, conversationId, message) {
    try {
      const context = this.getContext(userId, conversationId);
      
      // Add new message
      context.push({
        role: message.sender_type === 'user' ? 'user' : 'assistant',
        content: message.message_text,
        intent: message.intent,
        sentiment: message.sentiment,
        timestamp: new Date().toISOString()
      });

      // Keep only MAX_CONTEXT messages
      if (context.length > SESSION.MAX_CONTEXT) {
        context.shift();
      }

      // Update session cache
      sessionStore.update(userId, { context });

      return context;
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.addToContext', userId });
      return [];
    }
  }

  // Get context summary
  static getContextSummary(userId, conversationId) {
    try {
      const context = this.getContext(userId, conversationId);
      
      if (context.length === 0) {
        return {
          messageCount: 0,
          intents: [],
          sentiments: [],
          summary: 'New conversation'
        };
      }

      // Extract intents and sentiments
      const intents = context
        .filter(msg => msg.intent)
        .map(msg => msg.intent);

      const sentiments = context
        .filter(msg => msg.sentiment)
        .map(msg => msg.sentiment);

      // Count occurrences
      const intentCounts = this._countOccurrences(intents);
      const sentimentCounts = this._countOccurrences(sentiments);

      return {
        messageCount: context.length,
        intents: intentCounts,
        sentiments: sentimentCounts,
        primaryIntent: this._getMostCommon(intentCounts),
        overallSentiment: this._getMostCommon(sentimentCounts),
        lastMessage: context[context.length - 1]
      };
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.getContextSummary', userId });
      return null;
    }
  }

  // Format context for AI prompt
  static formatForAI(userId, conversationId) {
    try {
      const context = this.getContext(userId, conversationId);
      
      if (context.length === 0) {
        return '';
      }

      // Format as conversation history
      return context.map(msg => {
        const role = msg.role === 'user' ? 'العميل' : 'الكابينة';
        return `${role}: ${msg.content}`;
      }).join('\n');
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.formatForAI', userId });
      return '';
    }
  }

  // Extract entities from context
  static extractEntitiesFromContext(userId, conversationId) {
    try {
      const context = this.getContext(userId, conversationId);
      const entities = {};

      context.forEach(msg => {
        if (msg.entities) {
          Object.assign(entities, msg.entities);
        }
      });

      return entities;
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.extractEntitiesFromContext', userId });
      return {};
    }
  }

  // Check if topic changed
  static hasTopicChanged(userId, conversationId, newIntent) {
    try {
      const summary = this.getContextSummary(userId, conversationId);
      
      if (!summary.primaryIntent) return false;
      
      // Check if new intent is significantly different
      return newIntent !== summary.primaryIntent;
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.hasTopicChanged', userId });
      return false;
    }
  }

  // Clear context
  static clearContext(userId) {
    try {
      sessionStore.update(userId, { context: [] });
      logger.info(`Context cleared for user: ${userId}`);
      return true;
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.clearContext', userId });
      return false;
    }
  }

  // Get conversation flow
  static getConversationFlow(userId, conversationId) {
    try {
      const context = this.getContext(userId, conversationId);
      
      return context.map((msg, index) => ({
        step: index + 1,
        role: msg.role,
        intent: msg.intent,
        sentiment: msg.sentiment,
        timestamp: msg.timestamp
      }));
    } catch (error) {
      logger.logError(error, { context: 'ContextManager.getConversationFlow', userId });
      return [];
    }
  }

  // Private: Count occurrences
  static _countOccurrences(array) {
    return array.reduce((acc, item) => {
      acc[item] = (acc[item] || 0) + 1;
      return acc;
    }, {});
  }

  // Private: Get most common item
  static _getMostCommon(counts) {
    let maxCount = 0;
    let mostCommon = null;

    Object.entries(counts).forEach(([item, count]) => {
      if (count > maxCount) {
        maxCount = count;
        mostCommon = item;
      }
    });

    return mostCommon;
  }
}

module.exports = ContextManager;
