const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');

        const db = mongoose.connection.db;
        const collections = await db.listCollections().toArray();
        console.log('--- Collections ---');
        collections.forEach(c => console.log(c.name));

        const Payment = db.collection('payments');
        const samplePayment = await Payment.findOne({});
        console.log('\n--- Sample Payment ---');
        console.log(JSON.stringify(samplePayment, null, 2));
        if (samplePayment) {
            console.log('order_id type:', typeof samplePayment.order_id, samplePayment.order_id.constructor.name);
        }

        const Order = db.collection('orders');
        const sampleOrder = await Order.findOne({});
        console.log('\n--- Sample Order ---');
        console.log(JSON.stringify(sampleOrder, null, 2));
        if (sampleOrder) {
            console.log('_id type:', typeof sampleOrder._id, sampleOrder._id.constructor.name);
        }

        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

run();
