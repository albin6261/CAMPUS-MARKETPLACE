const pool = require('../config/db');

const ALLOWED_CATEGORIES = ['Books', 'Electronics', 'Stationery', 'Clothing', 'Accessories'];
const ALLOWED_CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];
const ALLOWED_AVAILABILITY = ['AVAILABLE', 'RESERVED', 'SOLD'];

/**
 * GET /api/seller/products
 * Lists products owned by the logged-in seller.
 */
async function getMyProducts(req, res) {
  try {
    const [products] = await pool.query(
      'SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json({ success: true, products });
  } catch (error) {
    console.error('Get seller products error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load your listings.',
    });
  }
}

/**
 * POST /api/seller/products
 * Adds a new product listing with optional image upload.
 */
async function createProduct(req, res) {
  try {
    const { title, category, price, productCondition, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Product title is required.' });
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid product category.' });
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Price must be greater than 0.' });
    }
    const condition = ALLOWED_CONDITIONS.includes(productCondition) ? productCondition : 'Good';
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await pool.query(
      `INSERT INTO products (seller_id, title, category, price, product_condition, description, image_url, availability)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'AVAILABLE')`,
      [req.user.id, title.trim(), category, numericPrice, condition, description?.trim() || '', imageUrl]
    );

    const [created] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);

    return res.status(201).json({
      success: true,
      message: 'Product listed successfully!',
      product: created[0],
    });
  } catch (error) {
    console.error('Create product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create product listing.',
    });
  }
}

/**
 * PUT /api/seller/products/:id
 * Edits a seller's own listing (including replacing image or changing availability).
 */
async function updateProduct(req, res) {
  try {
    const productId = Number(req.params.id);
    const [existingRows] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND seller_id = ? LIMIT 1',
      [productId, req.user.id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found or you do not have permission to edit it.',
      });
    }

    const current = existingRows[0];
    const {
      title = current.title,
      category = current.category,
      price = current.price,
      productCondition = current.product_condition,
      description = current.description,
      availability = current.availability,
    } = req.body;

    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid category.' });
    }
    if (!ALLOWED_AVAILABILITY.includes(availability)) {
      return res.status(400).json({ success: false, message: 'Invalid availability status.' });
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Price must be greater than 0.' });
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : current.image_url;
    const condition = ALLOWED_CONDITIONS.includes(productCondition)
      ? productCondition
      : current.product_condition;

    await pool.query(
      `UPDATE products
       SET title = ?, category = ?, price = ?, product_condition = ?, description = ?, image_url = ?, availability = ?
       WHERE id = ? AND seller_id = ?`,
      [title.trim(), category, numericPrice, condition, description?.trim() || '', imageUrl, availability, productId, req.user.id]
    );

    const [updated] = await pool.query('SELECT * FROM products WHERE id = ?', [productId]);

    return res.json({
      success: true,
      message: 'Product listing updated.',
      product: updated[0],
    });
  } catch (error) {
    console.error('Update product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update product.',
    });
  }
}

/**
 * DELETE /api/seller/products/:id
 * Deletes a seller's own product listing.
 */
async function deleteProduct(req, res) {
  try {
    const productId = Number(req.params.id);
    const [result] = await pool.query(
      'DELETE FROM products WHERE id = ? AND seller_id = ?',
      [productId, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found or unauthorized.',
      });
    }

    return res.json({
      success: true,
      message: 'Product listing deleted.',
    });
  } catch (error) {
    console.error('Delete product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete product.',
    });
  }
}

/**
 * GET /api/seller/requests
 * Views incoming buyer purchase requests for the seller's products.
 */
async function getIncomingRequests(req, res) {
  try {
    const [requests] = await pool.query(
      `SELECT pr.*, p.title AS product_title, p.price AS listing_price, p.availability,
              u.full_name AS buyer_name, u.register_number AS buyer_reg_no, u.email AS buyer_email, u.phone AS buyer_phone
       FROM purchase_requests pr
       JOIN products p ON p.id = pr.product_id
       JOIN users u ON u.id = pr.buyer_id
       WHERE pr.seller_id = ?
       ORDER BY pr.created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, requests });
  } catch (error) {
    console.error('Get incoming requests error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load incoming purchase requests.',
    });
  }
}

/**
 * PATCH /api/seller/requests/:id
 * Responds to a buyer purchase request (ACCEPTED or DECLINED) with an optional reply.
 */
async function respondToRequest(req, res) {
  try {
    const requestId = Number(req.params.id);
    const { status, sellerReply } = req.body;

    if (!['ACCEPTED', 'DECLINED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be ACCEPTED or DECLINED.',
      });
    }

    const [existing] = await pool.query(
      'SELECT id, product_id FROM purchase_requests WHERE id = ? AND seller_id = ? LIMIT 1',
      [requestId, req.user.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Purchase request not found.',
      });
    }

    await pool.query(
      'UPDATE purchase_requests SET status = ?, seller_reply = ? WHERE id = ? AND seller_id = ?',
      [status, sellerReply?.trim() || null, requestId, req.user.id]
    );

    if (status === 'ACCEPTED') {
      await pool.query(
        'UPDATE products SET availability = "RESERVED" WHERE id = ? AND seller_id = ? AND availability = "AVAILABLE"',
        [existing[0].product_id, req.user.id]
      );
    }

    return res.json({
      success: true,
      message: `Purchase request ${status.toLowerCase()}.`,
    });
  } catch (error) {
    console.error('Respond to request error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update purchase request.',
    });
  }
}

module.exports = {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getIncomingRequests,
  respondToRequest,
};
