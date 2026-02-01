// ====================================
// MESSENGER SERVICE - Facebook Messenger API
// ====================================

const axios = require('axios');
const logger = require('./logger.service');
const { FACEBOOK } = require('../config/constants');

class MessengerService {
  constructor() {
    this.pageAccessToken = process.env.PAGE_ACCESS_TOKEN;
    this.apiUrl = `${FACEBOOK.GRAPH_URL}/${FACEBOOK.API_VERSION}/me/messages`;
  }

  // Send text message
  async sendTextMessage(recipientId, text, quickReplies = null) {
    try {
      const messageData = {
        recipient: { id: recipientId },
        message: { text }
      };

      if (quickReplies) {
        messageData.message.quick_replies = quickReplies;
      }

      await this._sendRequest(messageData);
      logger.logMessage(recipientId, text, 'sent');

      return true;
    } catch (error) {
      logger.logError(error, { context: 'MessengerService.sendTextMessage', recipientId });
      return false;
    }
  }

  // Send typing indicator
  async sendTypingOn(recipientId) {
    try {
      await this._sendRequest({
        recipient: { id: recipientId },
        sender_action: 'typing_on'
      });
      return true;
    } catch (error) {
      logger.logError(error, { context: 'MessengerService.sendTypingOn' });
      return false;
    }
  }

  // Send typing indicator off
  async sendTypingOff(recipientId) {
    try {
      await this._sendRequest({
        recipient: { id: recipientId },
        sender_action: 'typing_off'
      });
      return true;
    } catch (error) {
      logger.logError(error, { context: 'MessengerService.sendTypingOff' });
      return false;
    }
  }

  // Send quick replies
  async sendQuickReplies(recipientId, text, options) {
    const quickReplies = options.map((option, index) => ({
      content_type: 'text',
      title: option.title || option,
      payload: option.payload || `option_${index}`
    }));

    return await this.sendTextMessage(recipientId, text, quickReplies);
  }

  // Get user profile
  async getUserProfile(userId) {
    try {
      const url = `${FACEBOOK.GRAPH_URL}/${FACEBOOK.API_VERSION}/${userId}`;
      const response = await axios.get(url, {
        params: {
          fields: 'first_name,last_name,profile_pic,locale,timezone,gender',
          access_token: this.pageAccessToken
        }
      });

      logger.info('User profile fetched', { userId });
      return response.data;
    } catch (error) {
      logger.logError(error, { context: 'MessengerService.getUserProfile', userId });
      return null;
    }
  }

  // Private: Send API request
  async _sendRequest(data) {
    try {
      const response = await axios.post(this.apiUrl, data, {
        params: { access_token: this.pageAccessToken },
        timeout: 10000
      });

      return response.data;
    } catch (error) {
      if (error.response) {
        logger.error('Messenger API error', {
          status: error.response.status,
          data: error.response.data
        });
      }
      throw error;
    }
  }

  // Verify webhook
  verifyWebhook(mode, token, challenge) {
    const verifyToken = process.env.VERIFY_TOKEN;

    if (mode === 'subscribe' && token === verifyToken) {
      logger.info('Webhook verified successfully');
      return challenge;
    }

    logger.warn('Webhook verification failed');
    return null;
  }
}

module.exports = new MessengerService();
