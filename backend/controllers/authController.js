const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const ROLE_REDIRECTS = {
  ADMIN: '/admin/dashboard',
  BUYER: '/buyer/dashboard',
  SELLER: '/seller/dashboard',
};

function sanitizeUser(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    username: user.username,
    registerNumber: user.register_number,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    createdAt: user.created_at,
  };
}

/**
 * POST /api/auth/login
 * Authenticates Admin, Buyer, or Seller against MySQL and enforces role verification.
 */
async function login(req, res) {
  try {
    const { identifier, password, selectedRole, rememberMe } = req.body;

    if (!identifier || !identifier.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter both your login ID and password.',
      });
    }

    const validRoles = ['ADMIN', 'BUYER', 'SELLER'];
    if (!selectedRole || !validRoles.includes(selectedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid login role (Admin, Buyer, or Seller).',
      });
    }

    const cleanId = identifier.trim();

    const [rows] = await pool.query(
      `SELECT id, full_name, username, register_number, email, phone, password_hash, role, status, created_at
       FROM users
       WHERE LOWER(email) = LOWER(?)
          OR LOWER(username) = LOWER(?)
          OR UPPER(register_number) = UPPER(?)
       LIMIT 1`,
      [cleanId, cleanId, cleanId]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. No matching account was found.',
      });
    }

    const user = rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check your password and try again.',
      });
    }

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently suspended. Please contact the campus administrator.',
      });
    }

    // Enforce strict database role verification against the selected login portal
    if (selectedRole === 'ADMIN' && user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Student Buyer and Seller accounts cannot sign in through the Admin portal.',
      });
    }

    if (user.role !== selectedRole) {
      const roleLabels = {
        ADMIN: 'Admin Login',
        BUYER: 'Buyer Login',
        SELLER: 'Seller Login',
      };
      return res.status(403).json({
        success: false,
        message: `Role mismatch: This account is registered as ${user.role}. Please switch to the ${roleLabels[user.role]} tab.`,
      });
    }

    // Also ensure Admin logins only match email or username (never register_number),
    // and student logins match email or register_number.
    if (
      user.role === 'ADMIN' &&
      cleanId.toLowerCase() !== (user.email || '').toLowerCase() &&
      cleanId.toLowerCase() !== (user.username || '').toLowerCase()
    ) {
      return res.status(401).json({
        success: false,
        message: 'Please sign in using your Admin Email or Username.',
      });
    }

    const expiresIn = rememberMe ? '30d' : (process.env.JWT_EXPIRES_IN || '1d');
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'campus_marketplace_super_secret_jwt_key_2026',
      { expiresIn }
    );

    return res.json({
      success: true,
      message: `Welcome back, ${user.full_name}!`,
      token,
      user: sanitizeUser(user),
      redirectTo: ROLE_REDIRECTS[user.role],
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while signing in. Please try again.',
    });
  }
}

/**
 * POST /api/auth/register
 * Registers a new student account (BUYER or SELLER only; ADMIN self-registration is blocked).
 */
async function register(req, res) {
  try {
    const {
      fullName,
      registerNumber,
      email,
      phone,
      password,
      confirmPassword,
      role,
    } = req.body;

    if (!fullName || fullName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full Name must be at least 2 characters.',
      });
    }

    if (!registerNumber || !/^[A-Za-z0-9_-]{4,40}$/.test(registerNumber.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid Register Number (4-40 alphanumeric characters).',
      });
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid College Email address.',
      });
    }

    if (!phone || !/^[0-9+\-\s()]{7,20}$/.test(phone.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid Phone Number.',
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and Confirm Password do not match.',
      });
    }

    const chosenRole = (role || 'BUYER').toUpperCase();
    if (chosenRole === 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Admin accounts cannot be self-registered. They are created separately by an authorized administrator.',
      });
    }

    if (!['BUYER', 'SELLER'].includes(chosenRole)) {
      return res.status(400).json({
        success: false,
        message: 'Student accounts must be registered as either BUYER or SELLER.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanRegNo = registerNumber.trim().toUpperCase();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    const [existing] = await pool.query(
      'SELECT id, email, register_number FROM users WHERE LOWER(email) = ? OR UPPER(register_number) = ? LIMIT 1',
      [cleanEmail, cleanRegNo]
    );

    if (existing.length > 0) {
      const dup = existing[0];
      if (dup.email.toLowerCase() === cleanEmail) {
        return res.status(409).json({
          success: false,
          message: 'An account with this College Email already exists.',
        });
      }
      return res.status(409).json({
        success: false,
        message: 'An account with this Register Number already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO users (full_name, username, register_number, email, phone, password_hash, role, status)
       VALUES (?, NULL, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [cleanName, cleanRegNo, cleanEmail, cleanPhone, passwordHash, chosenRole]
    );

    const [createdRows] = await pool.query(
      'SELECT id, full_name, username, register_number, email, phone, role, status, created_at FROM users WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: `Account created successfully as ${chosenRole}. You can now sign in.`,
      user: sanitizeUser(createdRows[0]),
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during registration. Please try again.',
    });
  }
}

/**
 * GET /api/auth/me
 * Returns current authenticated user details verified from MySQL.
 */
async function getMe(req, res) {
  return res.json({
    success: true,
    user: sanitizeUser(req.user),
    redirectTo: ROLE_REDIRECTS[req.user.role],
  });
}

/**
 * POST /api/auth/forgot-password
 * Generates a short-lived 6-digit password reset verification code for the user.
 */
async function forgotPassword(req, res) {
  try {
    const { identifier, selectedRole } = req.body;

    if (!identifier || !identifier.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your registered email, username, or register number.',
      });
    }

    const cleanId = identifier.trim();
    const [rows] = await pool.query(
      `SELECT id, full_name, email, role, status
       FROM users
       WHERE LOWER(email) = LOWER(?)
          OR LOWER(username) = LOWER(?)
          OR UPPER(register_number) = UPPER(?)
       LIMIT 1`,
      [cleanId, cleanId, cleanId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No account matched that email, username, or register number.',
      });
    }

    const user = rows[0];
    if (selectedRole && user.role !== selectedRole) {
      return res.status(403).json({
        success: false,
        message: `That account belongs to the ${user.role} role. Switch to the matching role tab to reset your password.`,
      });
    }

    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query(
      'UPDATE users SET reset_code = ?, reset_expires_at = ? WHERE id = ?',
      [resetCode, expiresAt, user.id]
    );

    return res.json({
      success: true,
      message: `A 6-digit verification code has been generated for ${user.email}. Enter it below to reset your password.`,
      devResetCode: resetCode,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process password reset request.',
    });
  }
}

/**
 * POST /api/auth/reset-password
 * Verifies the 6-digit code and updates the user's password securely.
 */
async function resetPassword(req, res) {
  try {
    const { identifier, resetCode, newPassword, confirmPassword } = req.body;

    if (!identifier || !resetCode || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required to reset your password.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.',
      });
    }

    const cleanId = identifier.trim();
    const [rows] = await pool.query(
      `SELECT id, reset_code, reset_expires_at
       FROM users
       WHERE LOWER(email) = LOWER(?)
          OR LOWER(username) = LOWER(?)
          OR UPPER(register_number) = UPPER(?)
       LIMIT 1`,
      [cleanId, cleanId, cleanId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
    }

    const user = rows[0];
    if (!user.reset_code || user.reset_code !== resetCode.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code.',
      });
    }

    if (!user.reset_expires_at || new Date(user.reset_expires_at) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new one.',
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password_hash = ?, reset_code = NULL, reset_expires_at = NULL WHERE id = ?',
      [passwordHash, user.id]
    );

    return res.json({
      success: true,
      message: 'Your password has been updated. You can now sign in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset password.',
    });
  }
}

module.exports = {
  login,
  register,
  getMe,
  forgotPassword,
  resetPassword,
};
