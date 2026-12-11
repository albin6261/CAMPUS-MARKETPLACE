const pool = require('../config/db');

/**
 * GET /api/buyer/products
 * Browse, search, and filter marketplace products.
 */
async function browseProducts(req, res) {
  try {
    const { search = '', category = 'All', availability = 'All' } = req.query;

    let sql = `
      SELECT
        p.*,
        u.full_name AS seller_name,
        u.email AS seller_email,
        u.phone AS seller_phone,
        u.register_number AS seller_reg_no,
        EXISTS(
          SELECT 1 FROM wishlists w WHERE w.buyer_id = ? AND w.product_id = p.id
        ) AS is_wishlisted
      FROM products p
      JOIN users u ON u.id = p.seller_id
      WHERE u.status = 'ACTIVE'
    `;
    const params = [req.user.id];

    if (search.trim()) {
      sql += ' AND (p.title LIKE ? OR p.description LIKE ? OR u.full_name LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    if (category && category !== 'All') {
      sql += ' AND p.category = ?';
      params.push(category);
    }

    if (availability && availability !== 'All') {
      sql += ' AND p.availability = ?';
      params.push(availability);
    }

    sql += ' ORDER BY p.created_at DESC';

    const [products] = await pool.query(sql, params);

    return res.json({
      success: true,
      products: products.map((p) => ({
        ...p,
        is_wishlisted: Boolean(p.is_wishlisted),
      })),
    });
  } catch (error) {
    console.error('Browse products error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load products.',
    });
  }
}

/**
 * GET /api/buyer/wishlist
 * Lists buyer's saved wishlist products.
 */
async function getWishlist(req, res) {
  try {
    const [items] = await pool.query(
      `SELECT p.*, u.full_name AS seller_name, u.email AS seller_email, u.phone AS seller_phone, w.created_at AS wishlisted_at
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       JOIN users u ON u.id = p.seller_id
       WHERE w.buyer_id = ?
       ORDER BY w.created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, wishlist: items });
  } catch (error) {
    console.error('Get wishlist error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load wishlist.',
    });
  }
}

/**
 * POST /api/buyer/wishlist/:productId
 * Toggles a product in the buyer's wishlist.
 */
async function toggleWishlist(req, res) {
  try {
    const productId = Number(req.params.productId);

    const [existing] = await pool.query(
      'SELECT id FROM wishlists WHERE buyer_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    if (existing.length > 0) {
      await pool.query('DELETE FROM wishlists WHERE id = ?', [existing[0].id]);
      return res.json({
        success: true,
        wishlisted: false,
        message: 'Removed from wishlist.',
      });
    }

    const [productRows] = await pool.query('SELECT id FROM products WHERE id = ?', [productId]);
    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    await pool.query(
      'INSERT INTO wishlists (buyer_id, product_id) VALUES (?, ?)',
      [req.user.id, productId]
    );

    return res.json({
      success: true,
      wishlisted: true,
      message: 'Added to wishlist.',
    });
  } catch (error) {
    console.error('Toggle wishlist error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update wishlist.',
    });
  }
}

/**
 * POST /api/buyer/requests
 * Sends a purchase request / inquiry message to a seller.
 */
async function sendPurchaseRequest(req, res) {
  try {
    const { productId, offerPrice, message } = req.body;

    if (!productId || !message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Product and message to seller are required.',
      });
    }

    const [productRows] = await pool.query(
      'SELECT id, seller_id, price, availability FROM products WHERE id = ? LIMIT 1',
      [productId]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const product = productRows[0];
    if (product.availability === 'SOLD') {
      return res.status(400).json({
        success: false,
        message: 'This item has already been marked as sold.',
      });
    }

    const parsedOffer = offerPrice !== undefined && offerPrice !== '' ? Number(offerPrice) : product.price;

    await pool.query(
      `INSERT INTO purchase_requests (product_id, buyer_id, seller_id, offer_price, message, status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
      [product.id, req.user.id, product.seller_id, parsedOffer, message.trim()]
    );

    return res.status(201).json({
      success: true,
      message: 'Purchase request sent to the seller!',
    });
  } catch (error) {
    console.error('Send purchase request error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send purchase request.',
    });
  }
}

/**
 * GET /api/buyer/requests
 * Lists all purchase requests sent by this buyer.
 */
async function getMyRequests(req, res) {
  try {
    const [requests] = await pool.query(
      `SELECT pr.*, p.title AS product_title, p.price AS listing_price, p.category,
              u.full_name AS seller_name, u.email AS seller_email, u.phone AS seller_phone
       FROM purchase_requests pr
       JOIN products p ON p.id = pr.product_id
       JOIN users u ON u.id = pr.seller_id
       WHERE pr.buyer_id = ?
       ORDER BY pr.created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, requests });
  } catch (error) {
    console.error('Get buyer requests error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load your purchase requests.',
    });
  }
}

module.exports = {
  browseProducts,
  getWishlist,
  toggleWishlist,
  sendPurchaseRequest,
  getMyRequests,
};
