const path = require('path');
module.paths.push(path.join(__dirname, '../backend/node_modules'));

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const axios = require('axios');
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const User = require('../backend/models/User');

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const user = await User.findOne();
        if (!user) {
            console.error('No user found in DB');
            process.exit(1);
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
        console.log('Generated token for user:', user.username);

        try {
            const res = await axios.get('http://localhost:5000/api/payments/stats/summary', {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('Response status:', res.status);
            console.log('Response data:', JSON.stringify(res.data, null, 2));
        } catch (err) {
            console.error('API Error:', err.response?.status, err.response?.data || err.message);
        }

        process.exit();
    } catch (err) {
        console.error('Execution Error:', err);
        process.exit(1);
    }
};

run();
