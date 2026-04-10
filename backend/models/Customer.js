const mongoose = require('mongoose');

const customerSchema = mongoose.Schema({
    full_name: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String },
    cloth_type: { type: String, default: '' },

    // Merged Measurements
    measurements: {
        shoulder: { type: Number, default: 0 },
        chest: { type: Number, default: 0 },
        waist: { type: Number, default: 0 },
        length: { type: Number, default: 0 },
        sleeve: { type: Number, default: 0 },
        neck: { type: Number, default: 0 },
        wrist: { type: Number, default: 0 },
    },

    // Workflow Status
    status: {
        type: String,
        enum: ['Register', 'Pending', 'Paid', 'Sewing', 'Ready', 'Delivered'],
        default: 'Register'
    },

    // Appointments (Array of references or simple objects)
    appointments: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Appointment'
    }],
    created_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

module.exports = mongoose.model('Customer', customerSchema);
