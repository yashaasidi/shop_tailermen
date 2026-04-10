const mongoose = require('mongoose');

const paymentSchema = mongoose.Schema({
    order_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Order' },
    paid_amount: { type: Number, required: true },
    remaining_amount: { type: Number, required: true },
    payment_status: { type: String, enum: ['Paid', 'Unpaid', 'Partial'], default: 'Unpaid' },
    payment_date: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
