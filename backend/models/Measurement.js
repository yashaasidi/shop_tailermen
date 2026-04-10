const mongoose = require('mongoose');

const measurementSchema = mongoose.Schema({
    customer_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Customer' },
    shoulder: { type: Number, required: true },
    chest: { type: Number, required: true },
    waist: { type: Number, required: true },
    length: { type: Number, required: true },
    sleeve: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model('Measurement', measurementSchema);
