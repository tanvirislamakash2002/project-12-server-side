const { ObjectId } = require('mongodb');
const { client } = require('../../config/db');
const db = client.db('ph-a12-db');

exports.getRequestsForRestaurant = async (req, res) => {
  const { restaurantEmail } = req.query;

  if (!restaurantEmail) {
    return res.status(400).json({ message: 'Missing restaurantEmail' });
  }

  const requests = await db.collection('donationRequests').aggregate([
    {
      $lookup: {
        from: 'donations',
        localField: 'donationId',
        foreignField: '_id',
        as: 'donation',
      },
    },
    { $unwind: '$donation' },
    {
      $match: { 'donation.restaurantEmail': restaurantEmail },
    },
    {
      $project: {
        _id: 1,
        donationTitle: '$donation.title',
        foodType: '$donation.foodType',
        charityName: 1,
        charityEmail: 1,
        requestDescription: 1,
        pickupTime: 1,
        status: 1,
      },
    },
    { $sort: { _id: -1 } },
  ]).toArray();

  res.json(requests);
};

exports.acceptRequest = async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid request ID' });
  }

  const objectId = new ObjectId(id);

  const request = await db.collection('donationRequests').findOne({ _id: objectId });
  
  if (!request) {
    return res.status(404).json({ message: 'Request not found' });
  }

  // Reject all other requests for the same donation
  await db.collection('donationRequests').updateMany(
    {
      donationId: new ObjectId(request.donationId),
      _id: { $ne: request._id }
    },
    { $set: { status: 'Rejected' } }
  );

  // Update current request status to Accepted
  await db.collection('donationRequests').updateOne(
    { _id: request._id },
    { $set: { status: 'Accepted' } }
  );

  res.json({ message: 'Request accepted and others rejected.' });
};



exports.rejectRequest = async (req, res) => {
  const { id } = req.params;

  await db.collection('donationRequests').updateOne(
    { _id: new ObjectId(id) },
    { $set: { status: 'Rejected' } }
  );

  res.json({ message: 'Request rejected.' });
};