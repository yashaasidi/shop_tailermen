const Measurement = require('../models/Measurement');

// @desc    Add measurements
// @route   POST /api/measurements
// @access  Private
const addMeasurement = async (req, res) => {
    const { customer_id, shoulder, chest, waist, length, sleeve } = req.body;

    const measurement = new Measurement({
        customer_id,
        shoulder,
        chest,
        waist,
        length,
        sleeve,
    });

    const createdMeasurement = await measurement.save();
    res.status(201).json(createdMeasurement);
};

// @desc    Get measurements by customer ID
// @route   GET /api/measurements/:customerId
// @access  Private
const getMeasurementsByCustomerId = async (req, res) => {
    const measurements = await Measurement.findOne({ customer_id: req.params.customerId });
    if (measurements) {
        res.json(measurements);
    } else {
        res.status(404).json({ message: 'Measurements not found' });
    }
};

module.exports = { addMeasurement, getMeasurementsByCustomerId };
