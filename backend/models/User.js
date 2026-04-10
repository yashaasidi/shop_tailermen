const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // Storing in PLAIN TEXT as per USER REQUEST
    role: { type: String, enum: ['admin', 'staff'], default: 'admin' },
}, { timestamps: true });

// PASSWORD ENCRYPTION REMOVED AS PER USER REQUEST
// (No pre-save hook for hashing)

userSchema.methods.matchPassword = async function (enteredPassword) {
    // DIRECT COMPARISON (No hash check)
    return enteredPassword === this.password;
};

module.exports = mongoose.model('User', userSchema);
