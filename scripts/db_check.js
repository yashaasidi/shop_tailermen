const path = require('path');
// Add backend/node_modules to the search path if running from root
module.paths.push(path.join(__dirname, '../backend/node_modules'));

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const Order = require('../backend/models/Order');
const Payment = require('../backend/models/Payment');
const Customer = require('../backend/models/Customer');

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');

        const orderCount = await Order.countDocuments();
        const paymentCount = await Payment.countDocuments();
        const customerCount = await Customer.countDocuments();

        console.log('--- Stats ---');
        console.log('Customers:', customerCount);
        console.log('Orders:', orderCount);
        console.log('Payments:', paymentCount);

        const orders = await Order.find().limit(5);
        console.log('\n--- Recent Orders ---');
        orders.forEach(o => {
            console.log(`Order: ${o._id}, Price: ${o.total_price}, Customer: ${o.customer_id}`);
        });

        const payments = await Payment.find().limit(5);
        console.log('\n--- Recent Payments ---');
        payments.forEach(p => {
            console.log(`Payment: ${p._id}, Order: ${p.order_id}, Amount: ${p.paid_amount}, Date: ${p.payment_date}`);
        });

        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

run();
