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

// connect to db 
const connectDB = require('./config/db');
const { client } = require('./config/db');
connectDB();


// connect to firebase 
const admin = require('./config/firebaseAdmin');


const { registerUser, checkUserEmail } = require('./controllers/authController');
const donationController = require('./controllers/donationController');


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

        //donation controller ---------->
        //------------------------------
        app.get('/donation/:id', donationController.getDonationById);
        app.post('/add-donation', donationController.addDonation);
        app.get('/donations', verifyFBToken, donationController.getDonations);
        app.delete('/donation/:id', donationController.deleteDonation);
        app.patch('/donations/:id', donationController.updateDonationStatus);





        // save to favorite
        app.post('/favorites', async (req, res) => {
            try {
                const { userId, donationId } = req.body;

                const newFavorite = {
                    userId,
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

        // get review
        app.get('/donation-reviews', async (req, res) => {
            try {
                const { donationId } = req.query;
                const reviews = await db.collection('reviews').find({ donationId }).toArray();
                res.json(reviews);
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });

        // add review 
        app.post('/donation-reviews', async (req, res) => {
            try {
                const { donationId, reviewerName, description, rating } = req.body;

                const newReview = {
                    donationId,
                    reviewerName,
                    description,
                    rating,
                    createdAt: new Date(),
                };

                await reviewsCollection.insertOne(newReview);
                res.status(201).json({ message: 'Review added' });
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });


        // user authentication------->
        // --------------------------
        app.post('/register-user', registerUser);
        app.get('/check-user-email', checkUserEmail);



        // Stripe Payment Intent
        app.post('/create-payment-intent', async (req, res) => {
            try {
                const { amount } = req.body;

                const paymentIntent = await stripe.paymentIntents.create({
                    amount,
                    currency: 'usd', // Must specify currency
                    payment_method_types: ['card'], // Explicitly declare
                    metadata: req.body.metadata
                });

                res.json({
                    clientSecret: paymentIntent.client_secret,
                    paymentIntentId: paymentIntent.id // Return ID for reference
                });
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

        // Handle Charity Role Request Payment
        app.post('/charity-request', async (req, res) => {
            try {
                const { paymentId, userEmail, organizationName, missionStatement } = req.body;

                // Check if user already has a pending/approved request
                const existingRequest = await charityRequestsCollection.findOne({
                    userEmail,
                    status: { $in: ['pending', 'approved'] }
                });

                if (existingRequest) {
                    return res.status(400).json({
                        message: 'You already have a pending or approved request'
                    });
                }

                // Create new request
                const newRequest = {
                    userEmail,
                    organizationName,
                    missionStatement,
                    paymentId,
                    amount: 25, // Fixed $25 fee
                    status: 'pending',
                    createdAtString: new Date().toISOString(),
                    createdAt: new Date()
                };

                // Save to database
                const result = await charityRequestsCollection.insertOne(newRequest);

                res.status(201).json({
                    success: true,
                    requestId: result.insertedId
                });

            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });




        // Admin: Approve/Reject Charity Request
        app.patch('/charity-requests/:id', async (req, res) => {
            try {
                const { id } = req.params;
                const { status } = req.body;

                // Validate status
                if (!['approved', 'rejected'].includes(status)) {
                    return res.status(400).json({ message: 'Invalid status' });
                }

                // 1. Update the request status
                const result = await charityRequestsCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { status } }
                );

                // 2. If approved, upgrade user role
                if (status === 'approved') {
                    const request = await charityRequestsCollection.findOne({ _id: new ObjectId(id) });

                    await usersCollection.updateOne(
                        { email: request.userEmail },
                        { $set: { role: 'charity' } }
                    );
                }

                res.json({
                    success: true,
                    updated: result.modifiedCount
                });

            } catch (err) {
                res.status(500).json({
                    success: false,
                    message: err.message
                });
            }
        });

        // Get Charity Requests (for admin dashboard)
        app.get('/charity-requests', verifyFBToken, verifyAdmin, async (req, res) => {
            try {
                const { status } = req.query;
                const query = status ? { status } : {};
                const requests = await charityRequestsCollection.find(query).toArray();
                res.json(requests);
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });



        // admin : manage users
        // GET all users
        app.get("/users", verifyFBToken, async (req, res) => {
            try {
                const users = await usersCollection.find().toArray();
                res.json(users);
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });

        // GET: Get user role by email
        app.get('/users/:email/role', async (req, res) => {
            try {
                const email = req.params.email;

                if (!email) {
                    return res.status(400).send({ message: 'Email is required' });
                }

                const user = await usersCollection.findOne({ email });

                if (!user) {
                    return res.status(404).send({ message: 'User not found' });
                }

                res.send({ role: user.role || 'user' });
            } catch (error) {
                console.error('Error getting user role:', error);
                res.status(500).send({ message: 'Failed to get role' });
            }
        });

        // PATCH: Update user role
        app.patch("/users/:id/role", verifyFBToken, verifyAdmin, async (req, res) => {
            try {
                const { id } = req.params;
                const { role } = req.body;

                const result = await usersCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { role } }
                );

                res.json({ modifiedCount: result.modifiedCount });
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });

        // DELETE: Remove user
        app.delete("/users/:id", async (req, res) => {
            try {
                const { id } = req.params;
                const result = await usersCollection.deleteOne({ _id: new ObjectId(id) });
                res.json({ deletedCount: result.deletedCount });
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
