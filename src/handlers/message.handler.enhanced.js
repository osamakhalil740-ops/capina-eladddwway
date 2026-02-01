// ====================================
// ENHANCED MESSAGE HANDLER - Advanced Features
// ====================================

const messageHandler = require('./message.handler');
const multiQuestionHandler = require('../core/nlp/multi.question.handler');
const complaintHandler = require('../core/nlp/complaint.handler');
const clarificationSystem = require('../core/nlp/clarification.system');
const intentClassifier = require('../core/nlp/intent.classifier');
const sentimentAnalyzer = require('../core/nlp/sentiment.analyzer');
const entityExtractor = require('../core/nlp/entity.extractor');
const ResponseGenerator = require('../core/llm/response.generator');
const messengerService = require('../services/messenger.service');
const logger = require('../services/logger.service');

class EnhancedMessageHandler {
  // Handle message with advanced features
  async handleMessage(senderId, messageText) {
    try {
      // Check for multiple questions
      const multiQuestionAnalysis = multiQuestionHandler.detectMultipleQuestions(messageText);

      if (multiQuestionAnalysis.isMultiple) {
        return await this._handleMultipleQuestions(senderId, multiQuestionAnalysis);
      }

      // Analyze sentiment first
      const sentiment = sentimentAnalyzer.analyze(messageText);

      // Check for complaints
      if (sentiment.sentiment === 'negative' || sentiment.sentiment === 'very_negative') {
        const isComplaint = messageText.match(/(شكوى|مشكلة|زعلان|مش راضي)/i);
        
        if (isComplaint) {
          return await this._handleComplaint(senderId, messageText, sentiment);
        }
      }

      // Classify intent
      const classification = intentClassifier.classify(messageText);

      // Check if needs clarification
      if (clarificationSystem.needsClarification(classification.confidence, classification.intent)) {
        return await this._handleClarification(senderId, messageText, classification);
      }

      // Use standard handler for normal messages
      return await messageHandler.handleMessage(senderId, messageText);
    } catch (error) {
      logger.logError(error, { context: 'EnhancedMessageHandler.handleMessage', senderId });
      return await messageHandler.handleMessage(senderId, messageText);
    }
  }

  // Handle multiple questions
  async _handleMultipleQuestions(senderId, analysis) {
    try {
      logger.info('Handling multiple questions', {
        senderId,
        count: analysis.count
      });

      await messengerService.sendTypingOn(senderId);

      const responses = [];

      // Generate response for each question
      for (const question of analysis.questions) {
        const entities = entityExtractor.extract(question.text);
        
        const responseData = await ResponseGenerator.generate(
          senderId,
          'temp', // We'll use temp conversation ID
          question.text,
          question.intent,
          { entities }
        );

        responses.push(responseData.response);
      }

      // Combine responses
      const combinedResponse = multiQuestionHandler.generateCombinedResponse(
        analysis.questions,
        responses
      );

      await messengerService.sendTextMessage(senderId, combinedResponse);
      await messengerService.sendTypingOff(senderId);

      logger.info('Multiple questions handled', { senderId, questionCount: analysis.count });

      return true;
    } catch (error) {
      logger.logError(error, { context: 'EnhancedMessageHandler._handleMultipleQuestions' });
      return false;
    }
  }

  // Handle complaint
  async _handleComplaint(senderId, messageText, sentiment) {
    try {
      logger.warn('COMPLAINT DETECTED', { senderId, text: messageText.substring(0, 50) });

      await messengerService.sendTypingOn(senderId);

      // Analyze complaint severity
      const severityAnalysis = complaintHandler.analyzeSeverity(messageText, sentiment);

      // Extract complaint details
      const details = complaintHandler.extractDetails(messageText);

      // Log complaint
      complaintHandler.logComplaint(senderId, severityAnalysis.severity, details);

      // Generate empathetic response
      const response = complaintHandler.generateResponse(severityAnalysis.severity, messageText);

      // Send response
      await messengerService.sendTextMessage(senderId, response);
      await messengerService.sendTypingOff(senderId);

      // If critical, notify admin (future feature)
      if (severityAnalysis.severity === 'critical') {
        logger.error('CRITICAL COMPLAINT - REQUIRES IMMEDIATE ATTENTION', {
          senderId,
          severity: severityAnalysis.severity,
          text: messageText
        });
      }

      return true;
    } catch (error) {
      logger.logError(error, { context: 'EnhancedMessageHandler._handleComplaint' });
      return false;
    }
  }

  // Handle clarification
  async _handleClarification(senderId, messageText, classification) {
    try {
      logger.info('Clarification needed', {
        senderId,
        intent: classification.intent,
        confidence: classification.confidence
      });

      await messengerService.sendTypingOn(senderId);

      const entities = entityExtractor.extract(messageText);

      // Generate clarification question
      const clarificationQuestion = clarificationSystem.generateClarification(
        classification.intent,
        messageText,
        entities
      );

      await messengerService.sendTextMessage(senderId, clarificationQuestion);
      await messengerService.sendTypingOff(senderId);

      return true;
    } catch (error) {
      logger.logError(error, { context: 'EnhancedMessageHandler._handleClarification' });
      return false;
    }
  }

  // Handle postback
  async handlePostback(senderId, payload) {
    return await messageHandler.handlePostback(senderId, payload);
  }

  // Handle quick reply
  async handleQuickReply(senderId, payload) {
    return await messageHandler.handleQuickReply(senderId, payload);
  }
}

module.exports = new EnhancedMessageHandler();
