const express = require('express');
require('dotenv').config()
const cors = require('cors');

// stripe connection
const stripe = require('./config/stripe');

// connect to db 
const connectDB = require('./config/db');
const port = process.env.PORT || 3000
const app = express()


//Middleware
app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// jwt routes 
const jwtRoutes = require('./routes/jwtRoutes');
app.use('/jwt', jwtRoutes);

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

// save to favorite routes
const favoriteRoutes = require('./routes/favoriteRoutes');
app.use('/', favoriteRoutes);

// donation request
const donationRequestRoutes = require('./routes/donationRequestRoutes');
app.use('/', donationRequestRoutes);

// transaction routes
const transactionRoutes = require('./routes/transactionRoutes');
app.use('/', transactionRoutes);

// restaurant routes
const restaurantRoutes = require('./routes/restaurantRoutes');
app.use('/', restaurantRoutes);

// image upload route
const utilityRoutes = require('./routes/imageRoutes');
app.use('/', utilityRoutes);


// connect Db 
connectDB();


app.get('/', (req, res) => {
    res.send('ph a12 server is ok!')
})
app.listen(port, () => {
    console.log('server is on the go')
})
