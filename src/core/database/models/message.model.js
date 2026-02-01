// ====================================
// MESSAGE MODEL - Message Management
// ====================================

const db = require('../sqlite.client');
const logger = require('../../../services/logger.service');

class MessageModel {
  // Create new message
  static create(conversationId, messageData) {
    try {
      const {
        sender_type,
        message_text,
        intent = null,
        entities = null,
        sentiment = null,
        confidence_score = null,
        response_time_ms = null,
        metadata = {}
      } = messageData;

      const result = db.execute(
        `INSERT INTO messages (
          conversation_id, sender_type, message_text, intent, 
          entities, sentiment, confidence_score, response_time_ms, metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          conversationId,
          sender_type,
          message_text,
          intent,
          entities ? JSON.stringify(entities) : null,
          sentiment,
          confidence_score,
          response_time_ms,
          JSON.stringify(metadata)
        ]
      );

      return this.findById(result.lastInsertRowid);
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.create', conversationId });
      throw error;
    }
  }

  // Find message by ID
  static findById(id) {
    try {
      const message = db.queryOne('SELECT * FROM messages WHERE id = ?', [id]);
      if (message) {
        if (message.entities) message.entities = JSON.parse(message.entities);
        if (message.metadata) message.metadata = JSON.parse(message.metadata);
      }
      return message;
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.findById', id });
      return null;
    }
  }

  // Get messages by conversation ID
  static getByConversationId(conversationId, limit = 50, offset = 0) {
    try {
      const messages = db.queryAll(
        `SELECT * FROM messages 
         WHERE conversation_id = ? 
         ORDER BY created_at ASC 
         LIMIT ? OFFSET ?`,
        [conversationId, limit, offset]
      );

      return messages.map(msg => {
        if (msg.entities) msg.entities = JSON.parse(msg.entities);
        if (msg.metadata) msg.metadata = JSON.parse(msg.metadata);
        return msg;
      });
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.getByConversationId', conversationId });
      return [];
    }
  }

  // Get recent messages for conversation
  static getRecent(conversationId, count = 10) {
    try {
      const messages = db.queryAll(
        `SELECT * FROM messages 
         WHERE conversation_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [conversationId, count]
      );

      return messages.reverse().map(msg => {
        if (msg.entities) msg.entities = JSON.parse(msg.entities);
        if (msg.metadata) msg.metadata = JSON.parse(msg.metadata);
        return msg;
      });
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.getRecent', conversationId });
      return [];
    }
  }

  // Get conversation context (recent messages formatted for AI)
  static getContext(conversationId, maxMessages = 10) {
    try {
      const messages = this.getRecent(conversationId, maxMessages);
      
      return messages.map(msg => ({
        role: msg.sender_type === 'user' ? 'user' : 'assistant',
        content: msg.message_text,
        intent: msg.intent,
        sentiment: msg.sentiment
      }));
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.getContext', conversationId });
      return [];
    }
  }

  // Update message
  static update(id, updates) {
    try {
      const fields = [];
      const values = [];

      Object.keys(updates).forEach(key => {
        if (key !== 'id') {
          fields.push(`${key} = ?`);
          let value = updates[key];
          if (key === 'entities' || key === 'metadata') {
            value = JSON.stringify(value);
          }
          values.push(value);
        }
      });

      if (fields.length === 0) return this.findById(id);

      values.push(id);
      db.execute(
        `UPDATE messages SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      return this.findById(id);
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.update', id });
      throw error;
    }
  }

  // Get message statistics
  static getStats(conversationId) {
    try {
      return db.queryOne(
        `SELECT 
          COUNT(*) as total_messages,
          COUNT(CASE WHEN sender_type = 'user' THEN 1 END) as user_messages,
          COUNT(CASE WHEN sender_type = 'bot' THEN 1 END) as bot_messages,
          AVG(response_time_ms) as avg_response_time,
          MAX(response_time_ms) as max_response_time,
          MIN(response_time_ms) as min_response_time
        FROM messages 
        WHERE conversation_id = ?`,
        [conversationId]
      );
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.getStats', conversationId });
      return null;
    }
  }

  // Get intent distribution for conversation
  static getIntentDistribution(conversationId) {
    try {
      return db.queryAll(
        `SELECT intent, COUNT(*) as count
         FROM messages 
         WHERE conversation_id = ? AND intent IS NOT NULL
         GROUP BY intent
         ORDER BY count DESC`,
        [conversationId]
      );
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.getIntentDistribution', conversationId });
      return [];
    }
  }

  // Get sentiment timeline
  static getSentimentTimeline(conversationId) {
    try {
      return db.queryAll(
        `SELECT sentiment, created_at
         FROM messages 
         WHERE conversation_id = ? AND sentiment IS NOT NULL
         ORDER BY created_at ASC`,
        [conversationId]
      );
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.getSentimentTimeline', conversationId });
      return [];
    }
  }

  // Search messages by text
  static search(searchText, limit = 50) {
    try {
      return db.queryAll(
        `SELECT m.*, c.session_id, u.facebook_id
         FROM messages m
         JOIN conversations c ON m.conversation_id = c.id
         JOIN users u ON c.user_id = u.id
         WHERE m.message_text LIKE ?
         ORDER BY m.created_at DESC
         LIMIT ?`,
        [`%${searchText}%`, limit]
      );
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.search', searchText });
      return [];
    }
  }

  // Delete old messages (for cleanup)
  static deleteOld(days = 90) {
    try {
      const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const result = db.execute(
        'DELETE FROM messages WHERE created_at < ?',
        [cutoffDate]
      );
      
      if (result.changes > 0) {
        logger.info(`Deleted ${result.changes} old messages (older than ${days} days)`);
      }
      
      return result.changes;
    } catch (error) {
      logger.logError(error, { context: 'MessageModel.deleteOld' });
      return 0;
    }
  }
}

module.exports = MessageModel;
