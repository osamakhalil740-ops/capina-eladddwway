// ====================================
// MESSAGE HANDLER - Core Message Processing
// ====================================

const UserModel = require('../core/database/models/user.model');
const ConversationModel = require('../core/database/models/conversation.model');
const MessageModel = require('../core/database/models/message.model');
const intentClassifier = require('../core/nlp/intent.classifier');
const entityExtractor = require('../core/nlp/entity.extractor');
const sentimentAnalyzer = require('../core/nlp/sentiment.analyzer');
const ResponseGenerator = require('../core/llm/response.generator');
const ContextManager = require('../core/conversation/context.manager');
const StateMachine = require('../core/conversation/state.machine');
const sessionStore = require('../core/conversation/session.store');
const messengerService = require('../services/messenger.service');
const analyticsService = require('../services/analytics.service');
const logger = require('../services/logger.service');

class MessageHandler {
  // Handle incoming message
  async handleMessage(senderId, messageText) {
    const startTime = Date.now();

    try {
      logger.logMessage(senderId, messageText, 'received');

      // Send typing indicator
      await messengerService.sendTypingOn(senderId);

      // Get or create user
      const user = await this._getOrCreateUser(senderId);

      // Get or create conversation
      const conversation = await this._getOrCreateConversation(user.id);

      // Classify intent
      const classification = intentClassifier.classify(messageText);
      const { intent, confidence } = classification;

      // Extract entities
      const entities = entityExtractor.extract(messageText);

      // Analyze sentiment
      const sentiment = sentimentAnalyzer.analyze(messageText);

      // Save user message
      await MessageModel.create(conversation.id, {
        sender_type: 'user',
        message_text: messageText,
        intent,
        entities,
        sentiment: sentiment.sentiment,
        confidence_score: confidence
      });

      // Update context
      ContextManager.addToContext(senderId, conversation.id, {
        sender_type: 'user',
        message_text: messageText,
        intent,
        sentiment: sentiment.sentiment
      });

      // Update conversation state
      const nextState = StateMachine.determineNextState(senderId, intent, messageText);
      StateMachine.transition(senderId, nextState, { intent, entities });

      // Generate response
      const responseData = await ResponseGenerator.generate(
        senderId,
        conversation.id,
        messageText,
        intent,
        {
          sentiment: sentiment.sentiment,
          entities,
          confidence
        }
      );

      const responseTime = Date.now() - startTime;

      // Save bot response
      await MessageModel.create(conversation.id, {
        sender_type: 'bot',
        message_text: responseData.response,
        intent,
        confidence_score: confidence,
        response_time_ms: responseTime
      });

      // Send response
      await messengerService.sendTextMessage(senderId, responseData.response);

      // Update analytics
      analyticsService.trackMessage(user.id, conversation.id, 'received', intent);
      analyticsService.trackMessage(user.id, conversation.id, 'sent', intent);

      // Update conversation metrics
      ConversationModel.incrementMessages(conversation.id);
      ConversationModel.updateIntent(conversation.id, intent);
      ConversationModel.updateSentiment(conversation.id, sentiment.score);

      // Update user metrics
      UserModel.incrementMessages(user.id);

      logger.info('Message processed successfully', {
        senderId,
        intent,
        confidence,
        sentiment: sentiment.sentiment,
        responseTime,
        source: responseData.source
      });

      return true;
    } catch (error) {
      logger.logError(error, { context: 'MessageHandler.handleMessage', senderId });
      
      // Send error message
      await messengerService.sendTextMessage(
        senderId,
        'عذراً، حصل خطأ. ممكن تحاول تاني؟ 🙏'
      );

      return false;
    } finally {
      await messengerService.sendTypingOff(senderId);
    }
  }

  // Get or create user
  async _getOrCreateUser(senderId) {
    try {
      let user = UserModel.findByFacebookId(senderId);

      if (!user) {
        // Fetch user profile from Facebook
        const profile = await messengerService.getUserProfile(senderId);
        
        user = UserModel.upsert(senderId, {
          first_name: profile?.first_name,
          last_name: profile?.last_name,
          profile_pic: profile?.profile_pic,
          locale: profile?.locale,
          timezone: profile?.timezone,
          gender: profile?.gender
        });
      } else {
        // Update last active
        user = UserModel.update(user.id, {
          last_active: new Date().toISOString()
        });
      }

      return user;
    } catch (error) {
      logger.logError(error, { context: 'MessageHandler._getOrCreateUser', senderId });
      throw error;
    }
  }

  // Get or create conversation
  async _getOrCreateConversation(userId) {
    try {
      let conversation = ConversationModel.getActiveByUserId(userId);

      if (!conversation) {
        conversation = ConversationModel.create(userId);
        UserModel.incrementConversations(userId);
      }

      return conversation;
    } catch (error) {
      logger.logError(error, { context: 'MessageHandler._getOrCreateConversation', userId });
      throw error;
    }
  }

  // Handle postback (button clicks)
  async handlePostback(senderId, payload) {
    try {
      logger.info('Postback received', { senderId, payload });

      // Handle GET_STARTED
      if (payload === 'GET_STARTED') {
        return await this.handleMessage(senderId, 'مرحباً');
      }

      // Handle other payloads as messages
      return await this.handleMessage(senderId, payload);
    } catch (error) {
      logger.logError(error, { context: 'MessageHandler.handlePostback', senderId });
      return false;
    }
  }

  // Handle quick reply
  async handleQuickReply(senderId, payload) {
    try {
      logger.info('Quick reply received', { senderId, payload });
      return await this.handleMessage(senderId, payload);
    } catch (error) {
      logger.logError(error, { context: 'MessageHandler.handleQuickReply', senderId });
      return false;
    }
  }
}

module.exports = new MessageHandler();
