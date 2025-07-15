// controllers/donationRequestController.js
const { ObjectId } = require('mongodb');
const connectDB = require('../config/db');
const { client } = require('../config/db');

const db = client.db('ph-a12-db');
const donationRequestsCollection = db.collection('donationRequests');
const donationsCollection = db.collection('donations');

exports.checkRequest = async (req, res) => {
  const { donationId, charityEmail } = req.query;

  if (!donationId || !charityEmail) {
    return res.status(400).json({ message: 'Missing donationId or charityEmail' });
  }

  const existingRequest = await donationRequestsCollection.findOne({
    donationId: new ObjectId(donationId),
    charityEmail
  });

  res.json({ hasRequested: !!existingRequest });
};

exports.createRequest = async (req, res) => {
  try {
    const {
      donationId,
      charityName,
      charityEmail,
      requestDescription,
      pickupTime,
      status = 'Pending',
    } = req.body;

    const donationObjectId = new ObjectId(donationId);

    const existingRequest = await donationRequestsCollection.findOne({
      donationId: donationObjectId,
      charityEmail,
    });

    if (existingRequest) {
      return res.status(400).json({ 
        message: 'You have already requested this donation!' 
      });
    }

    const newRequest = {
      donationId: donationObjectId,
      charityName,
      charityEmail,
      requestDescription,
      pickupTime,
      status,
      createdAt: new Date(),
    };

    await donationRequestsCollection.insertOne(newRequest);

    res.status(201).json({ message: 'Request submitted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.confirmPickup = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await donationRequestsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: 'Picked Up' } }
    );

    const request = await donationRequestsCollection.findOne({ _id: new ObjectId(id) });

    await donationsCollection.updateOne(
      { _id: new ObjectId(request.donationId) },
      { $set: { status: 'Picked Up' } }
    );

    res.json({ message: 'Pickup confirmed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// get my requests

exports.getMyRequests = async (req, res) => {
  try {
    const { charityEmail } = req.query;

    if (!charityEmail) {
      return res.status(400).json({ message: 'Missing charityEmail' });
    }

    // Aggregate: join with donations to get title, restaurant, foodType, quantity
    const requests = await donationRequestsCollection.aggregate([
      { $match: { charityEmail } },
      {
        $lookup: {
          from: 'donations',
          localField: 'donationId',
          foreignField: '_id',
          as: 'donation'
        }
      },
      { $unwind: '$donation' },
      {
        $project: {
          _id: 1,
          status: 1,
          requestDescription: 1,
          pickupTime: 1,
          createdAt: 1,
          donationTitle: '$donation.title',
          restaurantName: '$donation.restaurantName',
          foodType: '$donation.foodType',
          quantity: '$donation.quantity'
        }
      }
    ]).toArray();

    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// cancel my request 
exports.cancelRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const request = await donationRequestsCollection.findOne({ _id: new ObjectId(id) });

    if (!request) return res.status(404).json({ message: 'Request not found' });

    if (request.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending requests can be cancelled' });
    }

    await donationRequestsCollection.deleteOne({ _id: new ObjectId(id) });

    res.json({ message: 'Request cancelled' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
