const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const User = require('./models/User');
const Customer = require('./models/Customer');
const Measurement = require('./models/Measurement');
const Order = require('./models/Order');
const Payment = require('./models/Payment');

dotenv.config();

connectDB();

const importData = async () => {
    try {
        // Clear existing data
        await Order.deleteMany();
        await Payment.deleteMany();
        await Measurement.deleteMany();
        await Customer.deleteMany();
        await User.deleteMany();

        // Create Admin User
        const adminUser = await User.create({
            username: 'admin',
            password: 'password123',
            role: 'admin',
        });

        console.log('User created: admin / password123');

        // Create Sample Customers
        const customers = await Customer.insertMany([
            { full_name: 'John Doe', phone: '1234567890', address: '123 Main St' },
            { full_name: 'Jane Smith', phone: '0987654321', address: '456 Elm St' },
            { full_name: 'Ahmed Ali', phone: '5551234567', address: '789 Oak Ave' },
        ]);

        console.log('Sample data: Customers created');

        // Create Sample Measurements for first customer
        await Measurement.create({
            customer_id: customers[0]._id,
            shoulder: 18,
            chest: 40,
            waist: 34,
            length: 28,
            sleeve: 24,
        });

        console.log('Sample data: Measurements created');

        // Create Sample Order for second customer
        const order = await Order.create({
            customer_id: customers[1]._id,
            cloth_type: 'Suit',
            quantity: 1,
            delivery_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
            status: 'Pending',
            total_price: 150.00,
        });

        console.log('Sample data: Orders created');

        // Create Sample Payment for that order
        await Payment.create({
            order_id: order._id,
            paid_amount: 50.00,
            remaining_amount: 100.00,
            payment_status: 'Partial',
        });

        console.log('Sample data: Payments created');

        console.log('ALL DATA IMPORTED SUCCESSFULLY!');
        process.exit();
    } catch (error) {
        console.error(`Error with data import: ${error}`);
        process.exit(1);
    }
};

importData();
