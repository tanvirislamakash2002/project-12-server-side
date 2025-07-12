const express = require('express');
require('dotenv').config()
const cors = require('cors');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const admin = require("firebase-admin");

const port = process.env.PORT || 3000
const app = express()

//Middleware
app.use(cors())
app.use(express.json())

const serviceAccount = require("./firebase-admin-key.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});




const uri = process.env.MONGODB_URI;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {

        const db = client.db('ph-a12-db');
        const usersCollection = db.collection('users');
        const donationsCollection = db.collection('donations');
        const charityRequestsCollection = db.collection('charity-requests');
        const reviewsCollection = db.collection('reviews')


        // custom middleware 
        const verifyFBToken = async (req, res, next) => {
            const authHeader = req.headers.authorization;
            if (!authHeader) {
                return res.status(401).send({ message: 'unauthorized access' })
            }
            const token = authHeader.split(' ')[1]
            if (!token) {
                return res.status(401).send({ message: 'unauthorized access' })
            }
            // verify the token
            try {
                const decoded = await admin.auth().verifyIdToken(token)
                req.decoded = decoded
                next()
            }
            catch (error) {
                return res.status(403).send({ message: 'forbidden access' })
            }
        }

        const verifyAdmin = async (req, res, next) => {
            const email = req.decoded.email;
            const query = { email }
            const user = await usersCollection.findOne(query);
            if (!user || user.role !== 'admin') {
                return res.status(403).send({ message: 'forbidden access' })
            }
            next();
        }

        // donation details 
        app.get('/donation/:id', async (req, res) => {
            try {
                const { id } = req.params;
                const donation = await donationsCollection.findOne({ _id: new ObjectId(id) });
                if (!donation) {
                    return res.status(404).json({ message: 'Donation not found' });
                }
                res.json(donation);
            } catch (err) {
                res.status(500).json({ message: err.message });
            }
        });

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






        // user authentication
        app.post('/register-user', async (req, res) => {
            try {
                const { name, email, photoURL } = req.body;

                // Create basic user document
                const newUser = {
                    name,
                    email,
                    photoURL: photoURL || "",
                    role: 'user', // Default role
                    createdAt: new Date(),
                    createdAtString: new Date().toISOString(),
                    lastLogin: new Date().toISOString(),
                };

                // Insert into MongoDB
                const result = await usersCollection.insertOne(newUser);

                res.status(201).json({
                    success: true,
                    userId: result.insertedId
                });

            } catch (err) {
                // Handle duplicate email error
                if (err.code === 11000) {
                    return res.status(400).json({ error: "Email already exists" });
                }
                res.status(500).json({ error: "Database error" });
            }
        });

        app.get('/check-user-email', async (req, res) => {
            const { email } = req.query;
            if (!email) {
                return res.status(400).json({ exists: false, message: 'No email provided' });
            }
            const user = await usersCollection.findOne({ email });
            if (user) {
                res.json({ exists: true });
            } else {
                res.json({ exists: false });
            }
        });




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


        // restaurant 
        app.post('/add-donation', async (req, res) => {
            try {
                const newDonation = req.body;
                const result = await donationsCollection.insertOne(newDonation);
                res.status(201).send(result);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Failed to add donation' });
            }
        });

        app.get('/donations', verifyFBToken, async (req, res) => {
            try {
                const { email, status } = req.query;
                let query = {}
                if (email) {
                    query = { restaurantEmail: email }
                }

                if (status) {
                    query.status = status
                }

                const options = {
                    sort: { createdAt: -1 },
                };

                // console.log('donation query', req.query, query)

                const donation = await donationsCollection.find(query, options).toArray();
                res.send(donation);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Failed to get your donation' });
            }
        });

        app.delete('/donation/:id', async (req, res) => {
            try {
                const id = req.params.id;
                // console.log(id)

                const result = await donationsCollection.deleteOne({ _id: new ObjectId(id) });

                res.send(result);
            } catch (error) {
                console.error('Error deleting your Donation:', error);
                res.status(500).send({ message: 'Failed to delete your donation' });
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

        app.patch('/donations/:id', async (req, res) => {
            try {
                const { id } = req.params;
                const { status } = req.body;

                if (!['Verified', 'Rejected'].includes(status)) {
                    return res.status(400).json({ message: 'Invalid status' });
                }

                const result = await donationsCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { status } }
                );

                res.json({ modified: result.modifiedCount });
            } catch (error) {
                console.error(error);
                res.status(500).json({ message: 'Failed to update donation status' });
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




        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();
        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);
app.get('/', (req, res) => {
    res.send('ph a12 server is ok!')
})
app.listen(port, () => {
    console.log('server is on the go')
})
