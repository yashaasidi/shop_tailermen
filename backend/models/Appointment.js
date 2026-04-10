const mongoose = require('mongoose');

const appointmentSchema = mongoose.Schema({
    customer_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Customer' },
    order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    description: { type: String, default: 'Fitting/Delivery' },
    status: {
        type: String,
        enum: ['Scheduled', 'Completed', 'Cancelled'],
        default: 'Scheduled'
    }
}, { timestamps: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
