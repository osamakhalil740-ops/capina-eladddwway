// ====================================
// SQLITE CLIENT - Database Connection
// ====================================

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const logger = require('../../services/logger.service');

class SQLiteClient {
  constructor() {
    this.db = null;
    this.dbPath = process.env.DB_PATH || './data/database/kabina.db';
  }

  // Initialize database connection
  connect() {
    try {
      // Ensure database directory exists
      const dbDir = path.dirname(this.dbPath);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      // Create database connection
      this.db = new Database(this.dbPath, {
        verbose: process.env.NODE_ENV === 'development' ? console.log : null
      });

      // Enable WAL mode for better concurrency
      this.db.pragma('journal_mode = WAL');
      
      logger.info(`SQLite database connected: ${this.dbPath}`);
      
      // Initialize tables
      this.initializeTables();
      
      return this.db;
    } catch (error) {
      logger.logError(error, { context: 'SQLiteClient.connect' });
      throw error;
    }
  }

  // Initialize database tables
  initializeTables() {
    try {
      // Users table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          facebook_id TEXT UNIQUE NOT NULL,
          first_name TEXT,
          last_name TEXT,
          profile_pic TEXT,
          locale TEXT,
          timezone INTEGER,
          gender TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_active DATETIME DEFAULT CURRENT_TIMESTAMP,
          total_conversations INTEGER DEFAULT 0,
          total_messages INTEGER DEFAULT 0,
          metadata TEXT
        )
      `);

      // Conversations table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS conversations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          session_id TEXT UNIQUE NOT NULL,
          started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          ended_at DATETIME,
          status TEXT DEFAULT 'active',
          total_messages INTEGER DEFAULT 0,
          primary_intent TEXT,
          sentiment_score REAL,
          resolved BOOLEAN DEFAULT 0,
          metadata TEXT,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `);

      // Messages table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          conversation_id INTEGER NOT NULL,
          sender_type TEXT NOT NULL,
          message_text TEXT,
          intent TEXT,
          entities TEXT,
          sentiment TEXT,
          confidence_score REAL,
          response_time_ms INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          metadata TEXT,
          FOREIGN KEY (conversation_id) REFERENCES conversations(id)
        )
      `);

      // Analytics table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS analytics (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          event_type TEXT NOT NULL,
          event_data TEXT,
          user_id INTEGER,
          conversation_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id),
          FOREIGN KEY (conversation_id) REFERENCES conversations(id)
        )
      `);

      // Create indexes for performance
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_users_facebook_id ON users(facebook_id);
        CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
        CREATE INDEX IF NOT EXISTS idx_conversations_session_id ON conversations(session_id);
        CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
        CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics(created_at);
      `);

      logger.info('Database tables initialized successfully');
    } catch (error) {
      logger.logError(error, { context: 'SQLiteClient.initializeTables' });
      throw error;
    }
  }

  // Get database instance
  getDb() {
    if (!this.db) {
      this.connect();
    }
    return this.db;
  }

  // Execute query with parameters
  execute(sql, params = []) {
    try {
      const db = this.getDb();
      const stmt = db.prepare(sql);
      return stmt.run(params);
    } catch (error) {
      logger.logError(error, { context: 'SQLiteClient.execute', sql });
      throw error;
    }
  }

  // Query single row
  queryOne(sql, params = []) {
    try {
      const db = this.getDb();
      const stmt = db.prepare(sql);
      return stmt.get(params);
    } catch (error) {
      logger.logError(error, { context: 'SQLiteClient.queryOne', sql });
      throw error;
    }
  }

  // Query multiple rows
  queryAll(sql, params = []) {
    try {
      const db = this.getDb();
      const stmt = db.prepare(sql);
      return stmt.all(params);
    } catch (error) {
      logger.logError(error, { context: 'SQLiteClient.queryAll', sql });
      throw error;
    }
  }

  // Close database connection
  close() {
    if (this.db) {
      this.db.close();
      logger.info('Database connection closed');
    }
  }

  // Health check
  healthCheck() {
    try {
      const result = this.queryOne('SELECT 1 as health');
      return result.health === 1;
    } catch (error) {
      logger.logError(error, { context: 'SQLiteClient.healthCheck' });
      return false;
    }
  }
}

// Export singleton instance
module.exports = new SQLiteClient();
