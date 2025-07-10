const express = require('express');
require('dotenv').config()
const cors = require('cors');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const port = process.env.PORT || 3000
const app = express()

//Middleware
app.use(cors())
app.use(express.json())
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

        const db = client.db('ph-a12-db')
        const donationCollection = db.collection('donation-collection')
        const charityRequestsCollection = db.collection('charity-requests');
        const usersCollection = db.collection('users');

        // donation details 
        app.get('/donation/:id', async (req, res) => {
            try {
                const { id } = req.params;
                const donation = await donationCollection.findOne({ _id: new ObjectId(id) });
                if (!donation) {
                    return res.status(404).json({ message: 'Donation not found' });
                }
                res.json(donation);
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
                    createdAt: new Date()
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
        app.get('/charity-requests', async (req, res) => {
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
                const result = await donationCollection.insertOne(newDonation);
                res.status(201).send(result);
            } catch (error) {
                console.error(error);
                res.status(500).send({ message: 'Failed to add donation' });
            }
        });

        app.get('/donations', async (req, res) => {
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

                const donation = await donationCollection.find(query, options).toArray();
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

                const result = await donationCollection.deleteOne({ _id: new ObjectId(id) });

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
        app.get('/charity-requests', async (req, res) => {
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

                const result = await donationCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { status } }
                );

                res.json({ modified: result.modifiedCount });
            } catch (error) {
                console.error(error);
                res.status(500).json({ message: 'Failed to update donation status' });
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
