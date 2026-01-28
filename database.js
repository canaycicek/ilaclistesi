const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbPath = process.env.DB_PATH || './database.sqlite';
const db = new sqlite3.Database(dbPath);

// Initialize database tables
function initializeDatabase() {
  console.log('Veritabanı başlatılıyor...');

  db.serialize(() => {
    // Medicines table
    db.run(`
      CREATE TABLE IF NOT EXISTS medicines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        box_count INTEGER NOT NULL DEFAULT 0,
        pills_per_box INTEGER NOT NULL DEFAULT 0,
        pills_in_current_box INTEGER NOT NULL DEFAULT 0,
        expiration_date TEXT NOT NULL,
        status TEXT DEFAULT 'normal',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Logs table
    db.run(`
      CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        medicine_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        quantity INTEGER DEFAULT 1,
        timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
        notes TEXT,
        FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
      )
    `);

    // Notifications table
    db.run(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        medicine_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        message TEXT NOT NULL,
        is_read INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
      )
    `);

    // Users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'doctor',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('❌ Tablo oluşturma hatası:', err);
        return;
      }

      // Create default user (username: doktor, password: doktor123)
      db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
        if (err) {
          console.error('❌ Kullanıcı kontrol hatası:', err);
          return;
        }

        if (row.count === 0) {
          const hashedPassword = bcrypt.hashSync('doktor123', 10);
          db.run('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
            ['doktor', hashedPassword, 'doctor'],
            (err) => {
              if (err) {
                console.error('❌ Varsayılan kullanıcı oluşturma hatası:', err);
              } else {
                console.log('✅ Varsayılan kullanıcı oluşturuldu (username: doktor, password: doktor123)');
              }
            }
          );
        }

        console.log('✅ Veritabanı başarıyla başlatıldı');

        // Close database if this file is run directly
        if (require.main === module) {
          db.close((err) => {
            if (err) {
              console.error('❌ Veritabanı kapatma hatası:', err);
            }
            process.exit(0);
          });
        }
      });
    });
  });
}

// Export database instance
module.exports = {
  db,
  initializeDatabase
};

// Initialize database if this file is run directly
if (require.main === module) {
  initializeDatabase();
}
