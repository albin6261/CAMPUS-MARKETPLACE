const express = require('express');
const {
  getMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getIncomingRequests,
  respondToRequest,
} = require('../controllers/sellerController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('SELLER'));

router.get('/products', getMyProducts);
router.post('/products', upload.single('image'), createProduct);
router.put('/products/:id', upload.single('image'), updateProduct);
router.delete('/products/:id', deleteProduct);
router.get('/requests', getIncomingRequests);
router.patch('/requests/:id', respondToRequest);

module.exports = router;
