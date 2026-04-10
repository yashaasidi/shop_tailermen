const express = require('express');
const router = express.Router();
const { createOrder, getOrders, updateOrder, updateOrderStatus, deleteOrder } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').post(protect, createOrder).get(protect, getOrders);
router.route('/:id').put(protect, updateOrder).delete(protect, deleteOrder);
router.route('/:id/status').patch(protect, updateOrderStatus);

module.exports = router;
