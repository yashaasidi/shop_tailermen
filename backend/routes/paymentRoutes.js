const express = require('express');
const router = express.Router();
const { addPayment, getPaymentsByOrderId, getPaymentStats, getAllPayments } = require('../controllers/paymentController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/stats/summary', protect, admin, getPaymentStats);
router.route('/')
    .post(protect, addPayment)
    .get(protect, admin, getAllPayments);

router.route('/:orderId').get(protect, getPaymentsByOrderId);

module.exports = router;
