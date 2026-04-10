const mongoose = require('mongoose');

const orderSchema = mongoose.Schema({
    customer_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Customer' },
    cloth_type: { type: String, required: true }, // Qamis, Suit, Trousers
    quantity: { type: Number, required: true },
    delivery_date: { type: Date },
    status: {
        type: String,
        enum: ['Pending', 'Cutting', 'Sewing', 'Ready', 'Delivered'],
        default: 'Pending'
    },
    total_price: { type: Number, required: true },
    measurements: {
        shoulder: { type: Number, default: 0 },
        chest: { type: Number, default: 0 },
        waist: { type: Number, default: 0 },
        length: { type: Number, default: 0 },
        sleeve: { type: Number, default: 0 }
    },
    created_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
