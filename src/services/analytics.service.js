// ====================================
// ANALYTICS SERVICE - Track and Analyze Metrics
// ====================================

const db = require('../core/database/sqlite.client');
const logger = require('./logger.service');

class AnalyticsService {
  // Track event
  static track(eventType, eventData, userId = null, conversationId = null) {
    try {
      db.execute(
        `INSERT INTO analytics (event_type, event_data, user_id, conversation_id)
         VALUES (?, ?, ?, ?)`,
        [
          eventType,
          JSON.stringify(eventData),
          userId,
          conversationId
        ]
      );

      logger.info(`Analytics event tracked: ${eventType}`, { userId, conversationId });
    } catch (error) {
      logger.logError(error, { context: 'AnalyticsService.track', eventType });
    }
  }

  // Track message
  static trackMessage(userId, conversationId, direction, intent = null) {
    this.track('message', {
      direction,
      intent
    }, userId, conversationId);
  }

  // Track intent distribution
  static getIntentDistribution(days = 7) {
    try {
      const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      
      return db.queryAll(
        `SELECT 
          json_extract(event_data, '$.intent') as intent,
          COUNT(*) as count
         FROM analytics
         WHERE event_type = 'message' 
           AND json_extract(event_data, '$.direction') = 'received'
           AND created_at > ?
         GROUP BY intent
         ORDER BY count DESC`,
        [cutoffDate]
      );
    } catch (error) {
      logger.logError(error, { context: 'AnalyticsService.getIntentDistribution' });
      return [];
    }
  }

  // Get conversation stats
  static getConversationStats(days = 7) {
    try {
      const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      
      return db.queryOne(
        `SELECT 
          COUNT(DISTINCT user_id) as total_users,
          COUNT(DISTINCT conversation_id) as total_conversations,
          COUNT(*) as total_messages,
          CAST(COUNT(*) AS FLOAT) / COUNT(DISTINCT conversation_id) as avg_messages_per_conversation
         FROM analytics
         WHERE created_at > ?`,
        [cutoffDate]
      );
    } catch (error) {
      logger.logError(error, { context: 'AnalyticsService.getConversationStats' });
      return null;
    }
  }

  // Get response time stats
  static getResponseTimeStats() {
    try {
      return db.queryOne(
        `SELECT 
          AVG(response_time_ms) as avg_response_time,
          MAX(response_time_ms) as max_response_time,
          MIN(response_time_ms) as min_response_time
         FROM messages
         WHERE sender_type = 'bot' AND response_time_ms IS NOT NULL`
      );
    } catch (error) {
      logger.logError(error, { context: 'AnalyticsService.getResponseTimeStats' });
      return null;
    }
  }

  // Get daily message count
  static getDailyMessageCount(days = 30) {
    try {
      return db.queryAll(
        `SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
         FROM analytics
         WHERE event_type = 'message'
           AND created_at > datetime('now', '-${days} days')
         GROUP BY DATE(created_at)
         ORDER BY date DESC`
      );
    } catch (error) {
      logger.logError(error, { context: 'AnalyticsService.getDailyMessageCount' });
      return [];
    }
  }

  // Get peak hours
  static getPeakHours() {
    try {
      return db.queryAll(
        `SELECT 
          CAST(strftime('%H', created_at) AS INTEGER) as hour,
          COUNT(*) as count
         FROM analytics
         WHERE event_type = 'message'
         GROUP BY hour
         ORDER BY count DESC`
      );
    } catch (error) {
      logger.logError(error, { context: 'AnalyticsService.getPeakHours' });
      return [];
    }
  }

  // Generate report
  static generateReport(days = 7) {
    try {
      const stats = this.getConversationStats(days);
      const intents = this.getIntentDistribution(days);
      const responseTime = this.getResponseTimeStats();
      const peakHours = this.getPeakHours();

      return {
        period: `Last ${days} days`,
        generatedAt: new Date().toISOString(),
        overview: stats,
        intents,
        responseTime,
        peakHours: peakHours.slice(0, 5)
      };
    } catch (error) {
      logger.logError(error, { context: 'AnalyticsService.generateReport' });
      return null;
    }
  }
}

module.exports = AnalyticsService;
