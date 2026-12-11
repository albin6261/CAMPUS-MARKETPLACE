const bcrypt = require('bcryptjs');
const pool = require('../config/db');

/**
 * GET /api/admin/overview
 * Returns platform metrics, all users, and all product listings for the Admin Dashboard.
 */
async function getOverview(req, res) {
  try {
    const [[userStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalUsers,
        SUM(role = 'ADMIN') AS adminCount,
        SUM(role = 'BUYER') AS buyerCount,
        SUM(role = 'SELLER') AS sellerCount
      FROM users
    `);

    const [[productStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalProducts,
        SUM(availability = 'AVAILABLE') AS availableProducts
      FROM products
    `);

    const [[requestStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalRequests,
        SUM(status = 'PENDING') AS pendingRequests
      FROM purchase_requests
    `);

    const [users] = await pool.query(`
      SELECT id, full_name, username, register_number, email, phone, role, status, created_at
      FROM users
      ORDER BY created_at DESC
    `);

    const [products] = await pool.query(`
      SELECT p.*, u.full_name AS seller_name, u.register_number AS seller_reg_no
      FROM products p
      JOIN users u ON u.id = p.seller_id
      ORDER BY p.created_at DESC
    `);

    return res.json({
      success: true,
      stats: {
        totalUsers: Number(userStats.totalUsers) || 0,
        adminCount: Number(userStats.adminCount) || 0,
        buyerCount: Number(userStats.buyerCount) || 0,
        sellerCount: Number(userStats.sellerCount) || 0,
        totalProducts: Number(productStats.totalProducts) || 0,
        availableProducts: Number(productStats.availableProducts) || 0,
        totalRequests: Number(requestStats.totalRequests) || 0,
        pendingRequests: Number(requestStats.pendingRequests) || 0,
      },
      users,
      products,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load admin overview.',
    });
  }
}

/**
 * PATCH /api/admin/users/:id/status
 * Activates or suspends a user account (cannot suspend self).
 */
async function toggleUserStatus(req, res) {
  try {
    const targetId = Number(req.params.id);
    const { status } = req.body;

    if (!['ACTIVE', 'SUSPENDED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account status.',
      });
    }

    if (targetId === req.user.id && status === 'SUSPENDED') {
      return res.status(400).json({
        success: false,
        message: 'You cannot suspend your own active admin account.',
      });
    }

    const [result] = await pool.query(
      'UPDATE users SET status = ? WHERE id = ?',
      [status, targetId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    return res.json({
      success: true,
      message: `User status updated to ${status}.`,
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update user status.',
    });
  }
}

/**
 * POST /api/admin/admins
 * Allows an authorized Admin to create another Admin account.
 */
async function createAdminAccount(req, res) {
  try {
    const { fullName, username, email, phone, password } = req.body;

    if (!fullName || !username || !email || !password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Full name, username, email, and a password of at least 6 characters are required.',
      });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1',
      [email.trim(), username.trim()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or username already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      `INSERT INTO users (full_name, username, register_number, email, phone, password_hash, role, status)
       VALUES (?, ?, NULL, ?, ?, ?, 'ADMIN', 'ACTIVE')`,
      [fullName.trim(), username.trim().toLowerCase(), email.trim().toLowerCase(), phone?.trim() || null, passwordHash]
    );

    return res.status(201).json({
      success: true,
      message: 'New Administrator account created successfully.',
      adminId: result.insertId,
    });
  } catch (error) {
    console.error('Create admin error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create admin account.',
    });
  }
}

/**
 * DELETE /api/admin/products/:id
 * Removes a flagged or policy-violating product listing.
 */
async function deleteProductByAdmin(req, res) {
  try {
    const productId = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [productId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    return res.json({
      success: true,
      message: 'Product listing removed by administrator.',
    });
  } catch (error) {
    console.error('Admin delete product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove product.',
    });
  }
}

module.exports = {
  getOverview,
  toggleUserStatus,
  createAdminAccount,
  deleteProductByAdmin,
};
