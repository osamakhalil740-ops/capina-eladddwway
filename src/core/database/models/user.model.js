// ====================================
// USER MODEL - User Management
// ====================================

const db = require('../sqlite.client');
const logger = require('../../../services/logger.service');

class UserModel {
  // Create or update user
  static upsert(facebookId, userData = {}) {
    try {
      const existing = this.findByFacebookId(facebookId);
      
      if (existing) {
        // Update existing user
        return this.update(existing.id, {
          ...userData,
          last_active: new Date().toISOString()
        });
      } else {
        // Create new user
        return this.create(facebookId, userData);
      }
    } catch (error) {
      logger.logError(error, { context: 'UserModel.upsert', facebookId });
      throw error;
    }
  }

  // Create new user
  static create(facebookId, userData = {}) {
    try {
      const result = db.execute(
        `INSERT INTO users (
          facebook_id, first_name, last_name, profile_pic, 
          locale, timezone, gender, metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          facebookId,
          userData.first_name || null,
          userData.last_name || null,
          userData.profile_pic || null,
          userData.locale || null,
          userData.timezone || null,
          userData.gender || null,
          JSON.stringify(userData.metadata || {})
        ]
      );

      logger.info(`User created: ${facebookId}`);
      return this.findById(result.lastInsertRowid);
    } catch (error) {
      logger.logError(error, { context: 'UserModel.create', facebookId });
      throw error;
    }
  }

  // Find user by ID
  static findById(id) {
    try {
      const user = db.queryOne('SELECT * FROM users WHERE id = ?', [id]);
      if (user && user.metadata) {
        user.metadata = JSON.parse(user.metadata);
      }
      return user;
    } catch (error) {
      logger.logError(error, { context: 'UserModel.findById', id });
      return null;
    }
  }

  // Find user by Facebook ID
  static findByFacebookId(facebookId) {
    try {
      const user = db.queryOne('SELECT * FROM users WHERE facebook_id = ?', [facebookId]);
      if (user && user.metadata) {
        user.metadata = JSON.parse(user.metadata);
      }
      return user;
    } catch (error) {
      logger.logError(error, { context: 'UserModel.findByFacebookId', facebookId });
      return null;
    }
  }

  // Update user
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
        `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      return this.findById(id);
    } catch (error) {
      logger.logError(error, { context: 'UserModel.update', id });
      throw error;
    }
  }

  // Increment conversation count
  static incrementConversations(id) {
    try {
      db.execute(
        'UPDATE users SET total_conversations = total_conversations + 1 WHERE id = ?',
        [id]
      );
    } catch (error) {
      logger.logError(error, { context: 'UserModel.incrementConversations', id });
    }
  }

  // Increment message count
  static incrementMessages(id) {
    try {
      db.execute(
        'UPDATE users SET total_messages = total_messages + 1 WHERE id = ?',
        [id]
      );
    } catch (error) {
      logger.logError(error, { context: 'UserModel.incrementMessages', id });
    }
  }

  // Get user statistics
  static getStats(id) {
    try {
      return db.queryOne(
        `SELECT 
          u.total_conversations,
          u.total_messages,
          COUNT(DISTINCT c.id) as active_conversations,
          MAX(u.last_active) as last_active
        FROM users u
        LEFT JOIN conversations c ON u.id = c.user_id AND c.status = 'active'
        WHERE u.id = ?
        GROUP BY u.id`,
        [id]
      );
    } catch (error) {
      logger.logError(error, { context: 'UserModel.getStats', id });
      return null;
    }
  }

  // Get all users (with pagination)
  static getAll(limit = 100, offset = 0) {
    try {
      const users = db.queryAll(
        'SELECT * FROM users ORDER BY last_active DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      return users.map(user => {
        if (user.metadata) user.metadata = JSON.parse(user.metadata);
        return user;
      });
    } catch (error) {
      logger.logError(error, { context: 'UserModel.getAll' });
      return [];
    }
  }

  // Get active users (active in last 24 hours)
  static getActiveUsers(hours = 24) {
    try {
      const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
      return db.queryAll(
        'SELECT * FROM users WHERE last_active > ? ORDER BY last_active DESC',
        [cutoffTime]
      );
    } catch (error) {
      logger.logError(error, { context: 'UserModel.getActiveUsers' });
      return [];
    }
  }
}

module.exports = UserModel;
