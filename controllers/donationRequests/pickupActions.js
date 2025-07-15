const { ObjectId } = require('mongodb');
const { client } = require('../../config/db');
const db = client.db('ph-a12-db');
const donationRequestsCollection = db.collection('donationRequests');
const donationsCollection = db.collection('donations');

exports.confirmPickup = async (req, res) => {
  try {
    const { id } = req.params;

    await donationRequestsCollection.updateOne(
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
