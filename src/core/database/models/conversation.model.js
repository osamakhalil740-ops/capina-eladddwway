// ====================================
// CONVERSATION MODEL - Conversation Management
// ====================================

const db = require('../sqlite.client');
const logger = require('../../../services/logger.service');
const { v4: uuidv4 } = require('uuid');

class ConversationModel {
  // Create new conversation
  static create(userId, metadata = {}) {
    try {
      const sessionId = uuidv4();
      
      const result = db.execute(
        `INSERT INTO conversations (
          user_id, session_id, status, metadata
        ) VALUES (?, ?, ?, ?)`,
        [userId, sessionId, 'active', JSON.stringify(metadata)]
      );

      logger.info(`Conversation created: ${sessionId} for user ${userId}`);
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.create', userId });
      throw error;
    }
  }

  // Find conversation by ID
  static findById(id) {
    try {
      const conversation = db.queryOne(
        'SELECT * FROM conversations WHERE id = ?',
        [id]
      );
      if (conversation && conversation.metadata) {
        conversation.metadata = JSON.parse(conversation.metadata);
      }
      return conversation;
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.findById', id });
      return null;
    }
  }

  // Find conversation by session ID
  static findBySessionId(sessionId) {
    try {
      const conversation = db.queryOne(
        'SELECT * FROM conversations WHERE session_id = ?',
        [sessionId]
      );
      if (conversation && conversation.metadata) {
        conversation.metadata = JSON.parse(conversation.metadata);
      }
      return conversation;
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.findBySessionId', sessionId });
      return null;
    }
  }

  // Get active conversation for user
  static getActiveByUserId(userId) {
    try {
      const conversation = db.queryOne(
        `SELECT * FROM conversations 
         WHERE user_id = ? AND status = 'active' 
         ORDER BY started_at DESC LIMIT 1`,
        [userId]
      );
      if (conversation && conversation.metadata) {
        conversation.metadata = JSON.parse(conversation.metadata);
      }
      return conversation;
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.getActiveByUserId', userId });
      return null;
    }
  }

  // Update conversation
  static update(id, updates) {
    try {
      const fields = [];
      const values = [];

      Object.keys(updates).forEach(key => {
        if (key !== 'id') {
          fields.push(`${key} = ?`);
          values.push(
            key === 'metadata' ? JSON.stringify(updates[key]) : updates[key]
          );
        }
      });

      if (fields.length === 0) return this.findById(id);

      values.push(id);
      db.execute(
        `UPDATE conversations SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      return this.findById(id);
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.update', id });
      throw error;
    }
  }

  // End conversation
  static end(id, resolved = false) {
    try {
      db.execute(
        `UPDATE conversations 
         SET status = 'ended', ended_at = ?, resolved = ?
         WHERE id = ?`,
        [new Date().toISOString(), resolved ? 1 : 0, id]
      );
      logger.info(`Conversation ended: ${id}`);
      return this.findById(id);
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.end', id });
      throw error;
    }
  }

  // Increment message count
  static incrementMessages(id) {
    try {
      db.execute(
        'UPDATE conversations SET total_messages = total_messages + 1 WHERE id = ?',
        [id]
      );
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.incrementMessages', id });
    }
  }

  // Update primary intent
  static updateIntent(id, intent) {
    try {
      db.execute(
        'UPDATE conversations SET primary_intent = ? WHERE id = ?',
        [intent, id]
      );
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.updateIntent', id });
    }
  }

  // Update sentiment score
  static updateSentiment(id, score) {
    try {
      db.execute(
        'UPDATE conversations SET sentiment_score = ? WHERE id = ?',
        [score, id]
      );
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.updateSentiment', id });
    }
  }

  // Get conversation history with messages
  static getWithMessages(id, limit = 50) {
    try {
      const conversation = this.findById(id);
      if (!conversation) return null;

      const messages = db.queryAll(
        `SELECT * FROM messages 
         WHERE conversation_id = ? 
         ORDER BY created_at ASC 
         LIMIT ?`,
        [id, limit]
      );

      conversation.messages = messages.map(msg => {
        if (msg.entities) msg.entities = JSON.parse(msg.entities);
        if (msg.metadata) msg.metadata = JSON.parse(msg.metadata);
        return msg;
      });

      return conversation;
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.getWithMessages', id });
      return null;
    }
  }

  // Get all conversations for user
  static getAllByUserId(userId, limit = 10, offset = 0) {
    try {
      const conversations = db.queryAll(
        `SELECT * FROM conversations 
         WHERE user_id = ? 
         ORDER BY started_at DESC 
         LIMIT ? OFFSET ?`,
        [userId, limit, offset]
      );
      return conversations.map(conv => {
        if (conv.metadata) conv.metadata = JSON.parse(conv.metadata);
        return conv;
      });
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.getAllByUserId', userId });
      return [];
    }
  }

  // Get conversation statistics
  static getStats(id) {
    try {
      return db.queryOne(
        `SELECT 
          c.total_messages,
          c.primary_intent,
          c.sentiment_score,
          c.resolved,
          COUNT(m.id) as message_count,
          AVG(m.response_time_ms) as avg_response_time
        FROM conversations c
        LEFT JOIN messages m ON c.id = m.conversation_id
        WHERE c.id = ?
        GROUP BY c.id`,
        [id]
      );
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.getStats', id });
      return null;
    }
  }

  // Close idle conversations (older than specified hours)
  static closeIdle(hours = 2) {
    try {
      const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
      const result = db.execute(
        `UPDATE conversations 
         SET status = 'ended', ended_at = ?
         WHERE status = 'active' AND started_at < ?`,
        [new Date().toISOString(), cutoffTime]
      );
      
      if (result.changes > 0) {
        logger.info(`Closed ${result.changes} idle conversations`);
      }
      
      return result.changes;
    } catch (error) {
      logger.logError(error, { context: 'ConversationModel.closeIdle' });
      return 0;
    }
  }
}

module.exports = ConversationModel;
