const express = require('express');
const {
  browseProducts,
  getWishlist,
  toggleWishlist,
  sendPurchaseRequest,
  getMyRequests,
} = require('../controllers/buyerController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('BUYER'));

router.get('/products', browseProducts);
router.get('/wishlist', getWishlist);
router.post('/wishlist/:productId', toggleWishlist);
router.post('/requests', sendPurchaseRequest);
router.get('/requests', getMyRequests);

module.exports = router;
