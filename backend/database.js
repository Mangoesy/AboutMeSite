const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create/connect to database
const db = new sqlite3.Database(path.join(__dirname, 'views.db'), (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initDatabase();
  }
});

// Initialize database tables
function initDatabase() {
  db.serialize(() => {
    // Create views table to track each visit
    db.run(`
      CREATE TABLE IF NOT EXISTS views (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip_address TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        user_agent TEXT
      )
    `);

    // Create index for faster IP lookups
    db.run(`
      CREATE INDEX IF NOT EXISTS idx_ip_address 
      ON views(ip_address)
    `);

    console.log('Database tables initialized');
  });
}

// Track a new view
function trackView(ipAddress, userAgent = null) {
  return new Promise((resolve, reject) => {
    const query = 'INSERT INTO views (ip_address, user_agent) VALUES (?, ?)';
    db.run(query, [ipAddress, userAgent], function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({ id: this.lastID });
      }
    });
  });
}

// Get total view count
function getTotalViews() {
  return new Promise((resolve, reject) => {
    db.get('SELECT COUNT(*) as count FROM views', (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row.count);
      }
    });
  });
}

// Get unique visitor count
function getUniqueVisitors() {
  return new Promise((resolve, reject) => {
    db.get('SELECT COUNT(DISTINCT ip_address) as count FROM views', (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row.count);
      }
    });
  });
}

// Get all views with pagination
function getViews(limit = 100, offset = 0) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT id, ip_address, timestamp, user_agent 
      FROM views 
      ORDER BY timestamp DESC 
      LIMIT ? OFFSET ?
    `;
    db.all(query, [limit, offset], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

// Get views by IP address
function getViewsByIP(ipAddress) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT id, ip_address, timestamp, user_agent 
      FROM views 
      WHERE ip_address = ? 
      ORDER BY timestamp DESC
    `;
    db.all(query, [ipAddress], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

// Get recent views (last 24 hours)
function getRecentViews(hours = 24) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT COUNT(*) as count 
      FROM views 
      WHERE timestamp >= datetime('now', '-${hours} hours')
    `;
    db.get(query, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row.count);
      }
    });
  });
}

// Check if IP visited recently (to prevent spam)
function hasRecentVisit(ipAddress, minutesAgo = 5) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT COUNT(*) as count 
      FROM views 
      WHERE ip_address = ? 
      AND timestamp >= datetime('now', '-${minutesAgo} minutes')
    `;
    db.get(query, [ipAddress], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row.count > 0);
      }
    });
  });
}

// Close database connection
function closeDatabase() {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        reject(err);
      } else {
        console.log('Database connection closed');
        resolve();
      }
    });
  });
}

module.exports = {
  db,
  trackView,
  getTotalViews,
  getUniqueVisitors,
  getViews,
  getViewsByIP,
  getRecentViews,
  hasRecentVisit,
  closeDatabase
};