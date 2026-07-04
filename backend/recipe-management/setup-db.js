const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '2005'
});

connection.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    process.exit(1);
  }
  console.log('Connected to MySQL server.');

  connection.query('CREATE DATABASE IF NOT EXISTS recipe_db;', (err) => {
    if (err) {
      console.error('Error creating database:', err);
      process.exit(1);
    }
    console.log('Database recipe_db created or already exists.');

    connection.changeUser({ database: 'recipe_db' }, (err) => {
      if (err) {
        console.error('Error switching database:', err);
        process.exit(1);
      }

      const createUsersTable = `
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          username VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL UNIQUE,
          password VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `;

      connection.query(createUsersTable, (err) => {
        if (err) {
          console.error('Error creating users table:', err);
          process.exit(1);
        }
        console.log('Users table created or already exists.');

        const createRecipesTable = `
          CREATE TABLE IF NOT EXISTS recipes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            ingredients TEXT NOT NULL,
            instructions TEXT NOT NULL,
            image_path VARCHAR(255) DEFAULT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `;

        connection.query(createRecipesTable, (err) => {
          if (err) {
            console.error('Error creating recipes table:', err);
            process.exit(1);
          }
          console.log('Recipes table created or already exists.');
          connection.end();
          console.log('Database setup complete.');
        });
      });
    });
  });
});
