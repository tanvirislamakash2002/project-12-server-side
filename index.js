const express = require('express');
require('dotenv').config()
const cors = require('cors');
const { ObjectId } = require('mongodb');

// stripe connection
const stripe = require('./config/stripe');

const port = process.env.PORT || 3000
const app = express()


//Middleware
app.use(cors())
app.use(express.json())

//auth routes
const authRoutes = require('./routes/authRoutes');
app.use('/', authRoutes);

// donation routes
const donationRoutes = require('./routes/donationRoutes');
app.use('/', donationRoutes);

// users routes
const userRoutes = require('./routes/userRoutes');
app.use('/', userRoutes);

// charity routes 
const charityRoutes = require('./routes/charityRoutes');
app.use('/', charityRoutes);

// payment routes
const paymentRoutes = require('./routes/paymentRoutes');
app.use('/', paymentRoutes);

// reviews routes
const reviewRoutes = require('./routes/reviewRoutes');
app.use('/', reviewRoutes);


// connect to db 
const connectDB = require('./config/db');
const { client } = require('./config/db');
connectDB();


// connect to firebase 
const admin = require('./config/firebaseAdmin');

async function run() {
    try {

        const db = client.db('ph-a12-db');
        const usersCollection = db.collection('users');
        const donationsCollection = db.collection('donations');
        const charityRequestsCollection = db.collection('charity-requests');
        const reviewsCollection = db.collection('reviews')


        // custom middleware --------->
        // ----------------------------
        const verifyFBToken = require('./middlewares/verifyFBToken');

        const verifyAdmin = require('./middlewares/verifyAdmin');


        // save to favorite
        app.post('/favorites', async (req, res) => {
            try {
                const { userEmail, donationId } = req.body;

                const newFavorite = {
                    userEmail,
                    donationId,
                    createdAt: new Date(),
                };

                await db.collection('favorites').insertOne(newFavorite);
                res.status(201).json({ message: 'Added to favorites' });
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });

        // request donation
        app.post('/donation-requests', async (req, res) => {
            try {
                const {
                    donationId,
                    charityName,
                    charityEmail,
                    requestDescription,
                    pickupTime,
                    status = 'Pending',
                } = req.body;

                const newRequest = {
                    donationId,
                    charityName,
                    charityEmail,
                    requestDescription,
                    pickupTime,
                    status,
                    createdAt: new Date(),
                };

                await db.collection('donationRequests').insertOne(newRequest);
                res.status(201).json({ message: 'Request submitted' });
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });

        // confirm pic up 
        app.patch('/donation-requests/:id/confirm-pickup', async (req, res) => {
            try {
                const { id } = req.params;

                const result = await db.collection('donationRequests').updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { status: 'Picked Up' } }
                );

                // Optionally, also update donation status:
                const request = await db.collection('donationRequests').findOne({ _id: new ObjectId(id) });

                await donationsCollection.updateOne(
                    { _id: new ObjectId(request.donationId) },
                    { $set: { status: 'Picked Up' } }
                );

                res.json({ message: 'Pickup confirmed' });
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });


        //transaction history
        app.get('/charity-requests-transactions', async (req, res) => {
            try {
                const { email, status } = req.query;
                const query = {};
                if (email) query.userEmail = email;
                if (status) query.status = status;
                const requests = await charityRequestsCollection.find(query).toArray();
                res.json(requests);
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });



        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {

    }
}
run().catch(console.dir);
app.get('/', (req, res) => {
    res.send('ph a12 server is ok!')
})
app.listen(port, () => {
    console.log('server is on the go')
})
