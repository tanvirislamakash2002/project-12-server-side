const { ObjectId } = require('mongodb'); 
const { client } = require('../config/db');
// POST: handle new charity request
const submitCharityRequest = async (req, res) => {
  try {
    const { paymentId, userEmail, organizationName, missionStatement } = req.body;

    const db = client.db('ph-a12-db');
    const charityRequestsCollection = db.collection('charity-requests');
    const usersCollection = db.collection('users');

    const existingRequest = await charityRequestsCollection.findOne({
      userEmail,
      status: { $in: ['pending', 'approved'] }
    });

    if (existingRequest) {
      return res.status(400).json({
        message: 'You already have a pending or approved request'
      });
    }

    const newRequest = {
      userEmail,
      organizationName,
      missionStatement,
      paymentId,
      amount: 25,
      status: 'pending',
      createdAtString: new Date().toISOString(),
      createdAt: new Date()
    };

    const result = await charityRequestsCollection.insertOne(newRequest);

    res.status(201).json({
      success: true,
      requestId: result.insertedId
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET: all charity requests (for admin)
const getCharityRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const db = client.db('ph-a12-db');
    const charityRequestsCollection = db.collection('charity-requests');

    const query = status ? { status } : {};
    const requests = await charityRequestsCollection.find(query).sort({ _id: -1 }).toArray();

    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH: approve/reject charity request
const updateCharityRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const db = client.db('ph-a12-db');
    const charityRequestsCollection = db.collection('charity-requests');
    const usersCollection = db.collection('users');

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const request = await charityRequestsCollection.findOne({ _id: new ObjectId(id) });

    const result = await charityRequestsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );

    if (status === 'approved' && request?.userEmail) {
      await usersCollection.updateOne(
        { email: request.userEmail },
        { $set: { role: 'charity' } }
      );
    }

    res.json({
      success: true,
      updated: result.modifiedCount,
      status, // 👈 now available on client side
      userEmail: request?.userEmail || null // 👈 optional
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};


module.exports = {
  submitCharityRequest,
  getCharityRequests,
  updateCharityRequestStatus
};