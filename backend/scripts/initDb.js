const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DB_NAME = process.env.DB_NAME || 'campus_marketplace';

async function initDatabase() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.query(`USE \`${DB_NAME}\`;`);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(120) NOT NULL,
        username VARCHAR(60) UNIQUE NULL,
        register_number VARCHAR(40) UNIQUE NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        phone VARCHAR(20) NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('ADMIN', 'BUYER', 'SELLER') NOT NULL,
        status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
        reset_code VARCHAR(10) NULL,
        reset_expires_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;

      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        seller_id INT NOT NULL,
        title VARCHAR(160) NOT NULL,
        category ENUM('Books', 'Electronics', 'Stationery', 'Clothing', 'Accessories') NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        product_condition ENUM('New', 'Like New', 'Good', 'Fair') NOT NULL DEFAULT 'Good',
        description TEXT,
        image_url VARCHAR(255) NULL,
        availability ENUM('AVAILABLE', 'RESERVED', 'SOLD') NOT NULL DEFAULT 'AVAILABLE',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_products_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;

      CREATE TABLE IF NOT EXISTS wishlists (
        id INT AUTO_INCREMENT PRIMARY KEY,
        buyer_id INT NOT NULL,
        product_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_wishlist (buyer_id, product_id),
        CONSTRAINT fk_wishlists_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_wishlists_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;

      CREATE TABLE IF NOT EXISTS purchase_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        buyer_id INT NOT NULL,
        seller_id INT NOT NULL,
        offer_price DECIMAL(10, 2) NULL,
        message TEXT NOT NULL,
        status ENUM('PENDING', 'ACCEPTED', 'DECLINED') NOT NULL DEFAULT 'PENDING',
        seller_reply TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_requests_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        CONSTRAINT fk_requests_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_requests_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    const [existingUsers] = await connection.query('SELECT COUNT(*) AS count FROM users');

    if (existingUsers[0].count === 0) {
      const adminHash = await bcrypt.hash('Admin@123', 10);
      const buyerHash = await bcrypt.hash('Buyer@123', 10);
      const sellerHash = await bcrypt.hash('Seller@123', 10);

      const [adminResult] = await connection.query(
        `INSERT INTO users (full_name, username, register_number, email, phone, password_hash, role, status)
         VALUES (?, ?, NULL, ?, ?, ?, 'ADMIN', 'ACTIVE')`,
        ['Campus Administrator', 'admin', 'admin@campusmarket.edu', '9876543210', adminHash]
      );

      const [buyerResult] = await connection.query(
        `INSERT INTO users (full_name, username, register_number, email, phone, password_hash, role, status)
         VALUES (?, NULL, ?, ?, ?, ?, 'BUYER', 'ACTIVE')`,
        ['Aarav Menon', 'REG2026001', 'aarav.menon@campus.edu', '9845012345', buyerHash]
      );

      const [sellerResult] = await connection.query(
        `INSERT INTO users (full_name, username, register_number, email, phone, password_hash, role, status)
         VALUES (?, NULL, ?, ?, ?, ?, 'SELLER', 'ACTIVE')`,
        ['Priya Nair', 'REG2026002', 'priya.nair@campus.edu', '9845067890', sellerHash]
      );

      const sellerId = sellerResult.insertId;
      const buyerId = buyerResult.insertId;

      const sampleProducts = [
        [
          sellerId,
          'Data Structures & Algorithms in C++ (4th Ed.)',
          'Books',
          380.00,
          'Like New',
          'Clean paperback copy with zero markings. Ideal for 3rd semester CS/IT students.',
          null,
          'AVAILABLE',
        ],
        [
          sellerId,
          'Casio FX-991EX ClassWiz Scientific Calculator',
          'Electronics',
          950.00,
          'Good',
          'Fully working engineering calculator with slide-on protective case.',
          null,
          'AVAILABLE',
        ],
        [
          sellerId,
          'Engineering Drawing Kit & Mini Drafter',
          'Stationery',
          450.00,
          'Good',
          'Complete drafter set with compass box and A2 drawing tube.',
          null,
          'AVAILABLE',
        ],
        [
          sellerId,
          'Official Campus Tech Fest Hoodie (Size M)',
          'Clothing',
          520.00,
          'New',
          'Unworn navy cotton fleece hoodie from annual fest.',
          null,
          'AVAILABLE',
        ],
        [
          sellerId,
          '15.6" Padded Laptop Backpack (Water Resistant)',
          'Accessories',
          790.00,
          'Like New',
          'Multiple compartments, USB pass-through port, used for two months.',
          null,
          'AVAILABLE',
        ],
      ];

      const [prodResult] = await connection.query(
        `INSERT INTO products (seller_id, title, category, price, product_condition, description, image_url, availability)
         VALUES ?`,
        [sampleProducts]
      );

      const firstProductId = prodResult.insertId;
      await connection.query(
        'INSERT INTO wishlists (buyer_id, product_id) VALUES (?, ?)',
        [buyerId, firstProductId]
      );

      await connection.query(
        `INSERT INTO purchase_requests (product_id, buyer_id, seller_id, offer_price, message, status)
         VALUES (?, ?, ?, ?, ?, 'PENDING')`,
        [
          firstProductId + 1,
          buyerId,
          sellerId,
          900.00,
          'Hi! Is the calculator still available? Can pick up near the Main Library at 4 PM.',
        ]
      );

      console.log('Seeded Campus Marketplace database with initial accounts and sample products.');
      console.log(`Admin ID: ${adminResult.insertId}, Buyer ID: ${buyerId}, Seller ID: ${sellerId}`);
    }

    console.log('Database initialization completed successfully.');
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Failed to initialize database:', err);
      process.exit(1);
    });
}

module.exports = initDatabase;
