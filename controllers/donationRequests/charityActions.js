const { ObjectId } = require('mongodb');
const { client } = require('../../config/db');
const db = client.db('ph-a12-db');
const donationRequestsCollection = db.collection('donationRequests')

exports.getMyRequests = async (req, res) => {
  const { charityEmail } = req.query;

  if (!charityEmail) {
    return res.status(400).json({ message: 'Missing charityEmail' });
  }

  const requests = await db.collection('donationRequests').aggregate([
    { $match: { charityEmail } },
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
      $project: {
        _id: 1,
        status: 1,
        requestDescription: 1,
        pickupTime: 1,
        createdAt: 1,
        donationTitle: '$donation.title',
        restaurantName: '$donation.restaurantName',
        foodType: '$donation.foodType',
        quantity: '$donation.quantity',
        quantityUnit: '$donation.quantityUnit',
      },
    },
    { $sort: { _id: -1 } },
  ]).toArray();

  res.json(requests);
};

exports.getMySingleRequest = async (req, res) => {
  const { donationId, charityEmail } = req.query;

  if (!donationId || !charityEmail) {
    return res.status(400).json({ message: 'Missing donationId or charityEmail' });
  }

  try {
    const request = await donationRequestsCollection.aggregate([
      {
        $match: {
          charityEmail,
          donationId: new ObjectId(donationId)
        }
      },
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
        $project: {
          _id: 1,
          status: 1,
          requestDescription: 1,
          pickupTime: 1,
          createdAt: 1,
          donationTitle: '$donation.title',
          restaurantName: '$donation.restaurantName',
          foodType: '$donation.foodType',
          quantity: '$donation.quantity',
        },
      },
    ]).toArray();

    if (request.length === 0) {
      return res.status(404).json({ message: 'Request not found' });
    }

    res.json(request[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


exports.getMyPickups = async (req, res) => {
  const { charityEmail } = req.query;

  if (!charityEmail) {
    return res.status(400).json({ message: 'Missing charityEmail' });
  }

  const pickups = await db.collection('donationRequests').aggregate([
    { $match: { charityEmail, status: 'Accepted' } },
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
      $project: {
        _id: 1,
        pickupTime: 1,
        status: 1,
        donationTitle: '$donation.title',
        restaurantName: '$donation.restaurantName',
        location: '$donation.location',
        foodType: '$donation.foodType',
        quantity: '$donation.quantity',
        quantityUnit: '$donation.quantityUnit',
      },
    },
  ]).toArray();

  res.json(pickups);
};

exports.cancelRequest = async (req, res) => {
  const { id } = req.params;

  const request = await db.collection('donationRequests').findOne({ _id: new ObjectId(id) });

  if (!request) return res.status(404).json({ message: 'Request not found' });

  if (request.status !== 'Pending') {
    return res.status(400).json({ message: 'Only pending requests can be cancelled' });
  }

  await db.collection('donationRequests').deleteOne({ _id: new ObjectId(id) });

  res.json({ message: 'Request cancelled' });
};

// received donation 
exports.getReceivedDonations = async (req, res) => {
  const { charityEmail } = req.query;
  if (!charityEmail) {
    return res.status(400).json({ message: 'Missing charityEmail' });
  }

  try {
const received = await donationRequestsCollection.aggregate([
  { $match: { charityEmail, status: 'Picked Up' } },
  {
    $lookup: {
      from: 'donations',
      localField: 'donationId',
      foreignField: '_id',
      as: 'donation'
    }
  },
  {
    $unwind: {
      path: '$donation',
      preserveNullAndEmptyArrays: false 
    }
  },
  {
    $project: {
      _id: 1,
      donationId:1,
      pickupTime: 1,
      donationTitle: '$donation.title',
      restaurantName: '$donation.restaurantName',
      foodType: '$donation.foodType',
      quantity: '$donation.quantity',
      quantityUnit: '$donation.quantityUnit'
    }
  },
    { $sort: { _id: -1 } },
]).toArray();


    res.json(received);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

