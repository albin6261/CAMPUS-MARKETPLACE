const express = require('express');
const {
  getOverview,
  toggleUserStatus,
  createAdminAccount,
  deleteProductByAdmin,
} = require('../controllers/adminController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('ADMIN'));

router.get('/overview', getOverview);
router.patch('/users/:id/status', toggleUserStatus);
router.post('/admins', createAdminAccount);
router.delete('/products/:id', deleteProductByAdmin);

module.exports = router;
