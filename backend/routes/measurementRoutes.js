const express = require('express');
const router = express.Router();
const { addMeasurement, getMeasurementsByCustomerId } = require('../controllers/measurementController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .post(protect, admin, addMeasurement);

router.route('/:customerId')
    .get(protect, admin, getMeasurementsByCustomerId);

module.exports = router;
