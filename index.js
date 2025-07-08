const express = require('express');
require('dotenv').config()
const cors = require('cors');

const { MongoClient, ServerApiVersion } = require('mongodb');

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

        app.post('/add-donation', async (req, res) => {
            try {
                const newDonation = req.body;
                const result = await donationCollection.insertOne(newDonation);
                res.status(201).send(result);
            } catch (error) {
                console.error( error);
                res.status(500).send({ message: 'Failed to add donation' });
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
