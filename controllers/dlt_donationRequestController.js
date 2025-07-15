// controllers/donationRequestController.js
// const { ObjectId } = require('mongodb');
// const connectDB = require('../config/db');
// const { client } = require('../config/db');

// const db = client.db('ph-a12-db');
// const donationRequestsCollection = db.collection('donationRequests');
// const donationsCollection = db.collection('donations');

// exports.checkRequest = async (req, res) => {
//     const { donationId, charityEmail } = req.query;

//     if (!donationId || !charityEmail) {
//         return res.status(400).json({ message: 'Missing donationId or charityEmail' });
//     }

//     const existingRequest = await donationRequestsCollection.findOne({
//         donationId: new ObjectId(donationId),
//         charityEmail
//     });

//     res.json({ hasRequested: !!existingRequest });
// };

// exports.createRequest = async (req, res) => {
//     try {
//         const {
//             donationId,
//             charityName,
//             charityEmail,
//             requestDescription,
//             pickupTime,
//             status = 'Pending',
//         } = req.body;

//         const donationObjectId = new ObjectId(donationId);

//         const existingRequest = await donationRequestsCollection.findOne({
//             donationId: donationObjectId,
//             charityEmail,
//         });

//         if (existingRequest) {
//             return res.status(400).json({
//                 message: 'You have already requested this donation!'
//             });
//         }

//         const newRequest = {
//             donationId: donationObjectId,
//             charityName,
//             charityEmail,
//             requestDescription,
//             pickupTime,
//             status,
//             createdAt: new Date(),
//         };

//         await donationRequestsCollection.insertOne(newRequest);

//         res.status(201).json({ message: 'Request submitted' });
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// };

// exports.confirmPickup = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const result = await donationRequestsCollection.updateOne(
//             { _id: new ObjectId(id) },
//             { $set: { status: 'Picked Up' } }
//         );

//         const request = await donationRequestsCollection.findOne({ _id: new ObjectId(id) });

//         await donationsCollection.updateOne(
//             { _id: new ObjectId(request.donationId) },
//             { $set: { status: 'Picked Up' } }
//         );

//         res.json({ message: 'Pickup confirmed' });
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// };

// ✅ Get all requests for a restaurant's donations
// exports.getRequestsForRestaurant = async (req, res) => {
//     const { restaurantEmail } = req.query;

//     if (!restaurantEmail) {
//         return res.status(400).json({ message: 'Missing restaurantEmail' });
//     }

//     try {
//         // Lookup: join donationRequests with donations by donationId
//         const requests = await db.collection('donationRequests').aggregate([
//             {
//                 $lookup: {
//                     from: 'donations',
//                     localField: 'donationId',
//                     foreignField: '_id',
//                     as: 'donation'
//                 }
//             },
//             { $unwind: '$donation' },
//             {
//                 $match: {
//                     'donation.restaurantEmail': restaurantEmail
//                 }
//             },
//             {
//                 $project: {
//                     _id: 1,
//                     donationTitle: '$donation.title',
//                     foodType: '$donation.foodType',
//                     charityName: 1,
//                     charityEmail: 1,
//                     requestDescription: 1,
//                     pickupTime: 1,
//                     status: 1
//                 }
//             }
//         ]).toArray();

//         res.json(requests);
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// };


// Accept a request
// exports.acceptRequest = async (req, res) => {
//     try {
//         const { id } = req.params;

//         // ✅ 1. Accept the selected request
//         const request = await db.collection('donationRequests').findOneAndUpdate(
//             { _id: new ObjectId(id) },
//             { $set: { status: 'Accepted' } }
//         );

        // ✅ 2. Reject all other requests for the same donation
//         await db.collection('donationRequests').updateMany(
//             {
//                 donationId: request.value.donationId,
//                 _id: { $ne: request.value._id }
//             },
//             { $set: { status: 'Rejected' } }
//         );

//         res.json({ message: 'Request accepted and others rejected.' });
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// };

// Reject a request
// exports.rejectRequest = async (req, res) => {
//     try {
//         const { id } = req.params;
//         await db.collection('donationRequests').updateOne(
//             { _id: new ObjectId(id) },
//             { $set: { status: 'Rejected' } }
//         );
//         res.json({ message: 'Request rejected.' });
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// };


// get my requests

// exports.getMyRequests = async (req, res) => {
//     try {
//         const { charityEmail } = req.query;

//         if (!charityEmail) {
//             return res.status(400).json({ message: 'Missing charityEmail' });
//         }

        // Aggregate: join with donations to get title, restaurant, foodType, quantity
//         const requests = await donationRequestsCollection.aggregate([
//             { $match: { charityEmail } },
//             {
//                 $lookup: {
//                     from: 'donations',
//                     localField: 'donationId',
//                     foreignField: '_id',
//                     as: 'donation'
//                 }
//             },
//             { $unwind: '$donation' },
//             {
//                 $project: {
//                     _id: 1,
//                     status: 1,
//                     requestDescription: 1,
//                     pickupTime: 1,
//                     createdAt: 1,
//                     donationTitle: '$donation.title',
//                     restaurantName: '$donation.restaurantName',
//                     foodType: '$donation.foodType',
//                     quantity: '$donation.quantity'
//                 }
//             }
//         ]).toArray();

//         res.json(requests);
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// };

// cancel my request 
// exports.cancelRequest = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const request = await donationRequestsCollection.findOne({ _id: new ObjectId(id) });

//         if (!request) return res.status(404).json({ message: 'Request not found' });

//         if (request.status !== 'Pending') {
//             return res.status(400).json({ message: 'Only pending requests can be cancelled' });
//         }

//         await donationRequestsCollection.deleteOne({ _id: new ObjectId(id) });

//         res.json({ message: 'Request cancelled' });
//     } catch (err) {
//         res.status(500).json({ message: err.message });
//     }
// };
