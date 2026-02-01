// ====================================
// SESSION STORE - In-Memory Session Management
// ====================================

const NodeCache = require('node-cache');
const logger = require('../../services/logger.service');
const { SESSION } = require('../../config/constants');

class SessionStore {
  constructor() {
    // Initialize cache with TTL
    this.cache = new NodeCache({
      stdTTL: SESSION.TTL,
      checkperiod: 120, // Check for expired keys every 2 minutes
      useClones: false
    });

    // Track statistics
    this.stats = {
      created: 0,
      deleted: 0,
      hits: 0,
      misses: 0
    };

    // Listen to cache events
    this.cache.on('expired', (key, value) => {
      logger.info(`Session expired: ${key}`);
      this.stats.deleted++;
    });

    this.cache.on('del', (key, value) => {
      this.stats.deleted++;
    });
  }

  // Create or update session
  set(userId, sessionData) {
    try {
      const key = this._getKey(userId);
      const success = this.cache.set(key, {
        ...sessionData,
        userId,
        lastActivity: Date.now(),
        createdAt: sessionData.createdAt || Date.now()
      });

      if (success) {
        this.stats.created++;
        logger.info(`Session stored: ${userId}`);
      }

      return success;
    } catch (error) {
      logger.logError(error, { context: 'SessionStore.set', userId });
      return false;
    }
  }

  // Get session
  get(userId) {
    try {
      const key = this._getKey(userId);
      const session = this.cache.get(key);

      if (session) {
        this.stats.hits++;
        // Update last activity
        session.lastActivity = Date.now();
        this.cache.set(key, session);
        return session;
      } else {
        this.stats.misses++;
        return null;
      }
    } catch (error) {
      logger.logError(error, { context: 'SessionStore.get', userId });
      return null;
    }
  }

  // Check if session exists
  has(userId) {
    const key = this._getKey(userId);
    return this.cache.has(key);
  }

  // Delete session
  delete(userId) {
    try {
      const key = this._getKey(userId);
      const success = this.cache.del(key);
      
      if (success) {
        logger.info(`Session deleted: ${userId}`);
      }
      
      return success > 0;
    } catch (error) {
      logger.logError(error, { context: 'SessionStore.delete', userId });
      return false;
    }
  }

  // Update session field
  update(userId, updates) {
    try {
      const session = this.get(userId);
      if (!session) return false;

      const updatedSession = {
        ...session,
        ...updates,
        lastActivity: Date.now()
      };

      return this.set(userId, updatedSession);
    } catch (error) {
      logger.logError(error, { context: 'SessionStore.update', userId });
      return false;
    }
  }

  // Get all active sessions
  getAll() {
    try {
      const keys = this.cache.keys();
      return keys.map(key => this.cache.get(key)).filter(Boolean);
    } catch (error) {
      logger.logError(error, { context: 'SessionStore.getAll' });
      return [];
    }
  }

  // Get session count
  getCount() {
    return this.cache.keys().length;
  }

  // Clear all sessions
  clear() {
    try {
      this.cache.flushAll();
      logger.info('All sessions cleared');
      return true;
    } catch (error) {
      logger.logError(error, { context: 'SessionStore.clear' });
      return false;
    }
  }

  // Get statistics
  getStats() {
    return {
      ...this.stats,
      activeSessions: this.getCount(),
      hitRate: this.stats.hits / (this.stats.hits + this.stats.misses) || 0
    };
  }

  // Clean up idle sessions
  cleanupIdle(maxIdleTime = SESSION.IDLE_TIMEOUT * 1000) {
    try {
      const now = Date.now();
      const sessions = this.getAll();
      let cleaned = 0;

      sessions.forEach(session => {
        if (now - session.lastActivity > maxIdleTime) {
          this.delete(session.userId);
          cleaned++;
        }
      });

      if (cleaned > 0) {
        logger.info(`Cleaned up ${cleaned} idle sessions`);
      }

      return cleaned;
    } catch (error) {
      logger.logError(error, { context: 'SessionStore.cleanupIdle' });
      return 0;
    }
  }

  // Get session TTL
  getTTL(userId) {
    const key = this._getKey(userId);
    return this.cache.getTtl(key);
  }

  // Refresh session TTL
  refreshTTL(userId) {
    const key = this._getKey(userId);
    return this.cache.ttl(key, SESSION.TTL);
  }

  // Private: Generate cache key
  _getKey(userId) {
    return `session:${userId}`;
  }
}

// Export singleton instance
module.exports = new SessionStore();
