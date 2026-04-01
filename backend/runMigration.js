/**
 * Migration Runner Script
 * Executes SQL migration to add issueType column to tickets table
 */

const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
});

db.connect((err) => {
  if (err) {
    console.error('MySQL connection error:', err.message);
    process.exit(1);
  } else {
    console.log('✓ MySQL connected');
    runMigration();
  }
});

function runMigration() {
  const migrationFile = path.join(__dirname, 'migrations/002_remodel_table_tickets.sql');
  
  try {
    const sql = fs.readFileSync(migrationFile, 'utf8');
    
    // Split by semicolon and execute each statement
    const statements = sql.split(';').filter(stmt => stmt.trim());
    
    let completed = 0;
    
    statements.forEach((statement, index) => {
      db.query(statement.trim(), (err) => {
        if (err) {
          console.error(`✗ Migration statement ${index + 1} failed:`, err.message);
        } else {
          console.log(`✓ Migration statement ${index + 1} completed`);
          completed++;
          
          if (completed === statements.length) {
            console.log('\n✓ All migrations completed successfully!');
            db.end();
            process.exit(0);
          }
        }
      });
    });
  } catch (err) {
    console.error('Error reading migration file:', err.message);
    db.end();
    process.exit(1);
  }
}
