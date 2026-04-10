const axios = require('axios');
const path = require('path');
const moduleAlias = require('module');
module.paths.push(path.join(__dirname, '../backend/node_modules'));
module.paths.push(path.join(__dirname, '../node_modules'));

const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const jwt = require('jsonwebtoken');

async function checkOrders() {
    try {
        const userId = '67a48d8866f7f2b963e6cd58'; // Use the same ID from previous scripts
        const token = jwt.sign({ id: userId }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '1h' });

        console.log('Hitting /api/orders...');
        const res = await axios.get('http://localhost:5000/api/orders', {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log(`Status: ${res.status}`);
        console.log(`Count: ${res.data.length}`);

        if (res.data.length > 0) {
            const firstOrder = res.data[0];
            console.log('Sample Order Measurements:', firstOrder.measurements);
            if (firstOrder.measurements) {
                console.log('SUCCESS: Measurements field found!');
            } else {
                console.log('FAILURE: Measurements field missing!');
            }
        }
    } catch (error) {
        console.error('Error:', error.response?.data || error.message);
    }
}

checkOrders();
