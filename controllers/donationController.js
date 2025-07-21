// controllers/donationController.js

const { ObjectId } = require('mongodb');
const { client } = require('../config/db');

// GET a single donation by ID
const getDonationById = async (req, res) => {
  try {
    const { id } = req.params;
    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    const donation = await donationsCollection.findOne({ _id: new ObjectId(id) });

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    res.json(donation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ADD a new donation
const addDonation = async (req, res) => {
  try {
    const newDonation = req.body;

    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    const result = await donationsCollection.insertOne(newDonation);

    res.status(201).json({ insertedId: result.insertedId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH a donation by ID
const updateDonation = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;

    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    const result = await donationsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'Donation not found.' });
    }

    // Even if no fields are "modified", we consider it successful if matched
    res.status(200).json({
      message: result.modifiedCount ? 'Donation updated.' : 'No fields changed.',
      modified: result.modifiedCount > 0,
    });
  } catch (err) {
    console.error('Error updating donation:', err);
    res.status(500).json({ message: 'Update failed.' });
  }
};

// GET all donations
const getAllDonations = async (req, res) => {

  try {
    const { email, location, sortBy, onlyVerified } = req.query;

    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    const query = {};

    if (email) query.restaurantEmail = email;
    if (location) query.location = { $regex: location, $options: 'i' };

    // ✅ Filtering logic
    if (onlyVerified === 'true') {
      query.status = 'Verified';
    } else {
      query.status = { $nin: ['Pending', 'Rejected'] };
    }

    // ✅ Sorting logic
    let sortQuery = { createdAt: -1 }; // Default: newest first
    if (sortBy === 'quantity') sortQuery = { quantity: -1 };
    if (sortBy === 'pickupTime') sortQuery = { pickupTime: 1 };

    const donations = await donationsCollection.find(query).sort(sortQuery).toArray();

    res.json(donations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }es.status(500).json({ message: err.message });


};

// GET my
const getDonations = async (req, res) => {
  try {
    const { email, status, location, sortBy } = req.query;

    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    let query = {};
    if (email) query.restaurantEmail = email;
    if (status) query.status = status;
    if (location) query.location = { $regex: location, $options: 'i' };

    let sortQuery = { createdAt: -1 }; // default sort
    if (sortBy === 'quantity') sortQuery = { quantity: -1 };
    if (sortBy === 'pickupTime') sortQuery = { pickupTime: 1 };

    const donations = await donationsCollection
      .find(query)
      .sort(sortQuery)
      .toArray();

    res.json(donations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// DELETE a donation by ID
const deleteDonation = async (req, res) => {
  try {
    const { id } = req.params;

    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    const result = await donationsCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH donation status (Verified/Rejected)
const updateDonationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Verified', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    const result = await donationsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );

    res.json({ modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// featured donation functions 

// GET featured donations
const getFeaturedDonations = async (req, res) => {
  try {
    const db = client.db('ph-a12-db');
    const donations = db.collection('donations');
    const featured = await donations.find({ status: 'Verified', featured: true }).limit(4).toArray();
    res.json(featured);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH: Mark a donation as featured
const markDonationFeatured = async (req, res) => {
  const { id } = req.params;
  const { featured } = req.body;
  try {
    const db = client.db('ph-a12-db');
    const donations = db.collection('donations');
    const result = await donations.updateOne(
      { _id: new ObjectId(id) },
      { $set: { featured: !!featured } }
    );
    res.json({ modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// GET latest 3 donation requests with joined info
const getLatestDonationRequests = async (req, res) => {
  try {
    const db = client.db('ph-a12-db');
    const donationRequests = db.collection('donation-requests');
    const donations = db.collection('donations');
    const users = db.collection('users');

    // Find latest 3 requests sorted by createdAt
    const requests = await donationRequests
      .find({})
      .sort({ createdAt: -1 })
      .limit(3)
      .toArray();

    // Enrich with donation title & charity name/photo
    const enriched = await Promise.all(
      requests.map(async (req) => {
        const donation = await donations.findOne({ _id: new ObjectId(req.donationId) });
        const user = await users.findOne({ email: req.charityEmail });

        return {
          requestDescription: req.description || '',
          foodDonationTitle: donation?.title || 'N/A',
          charityName: user?.name || req.charityName || 'Unknown Charity',
          charityImage: user?.photoURL || null,
        };
      })
    );

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET top contributors (restaurants)
const getTopRestaurants = async (req, res) => {
  try {
    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    const pipeline = [
      { $match: { status: 'Picked Up' } },
      {
        $group: {
          _id: '$restaurantEmail',
          restaurantName: { $first: '$restaurantName' },
          location: { $first: '$location' },
          totalDonations: { $sum: 1 },
          totalQuantity: {
            $sum: {
              $toDouble: '$quantity'
            }
          },
        },
      },
      // Join with users collection
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: 'email',
          as: 'userInfo'
        }
      },
      {
        $addFields: {
          logo: { $arrayElemAt: ['$userInfo.photoURL', 0] }
        }
      },
      { $project: { userInfo: 0 } },
      { $sort: { totalDonations: -1 } },
      { $limit: 3 },
    ];

    const topRestaurants = await donationsCollection.aggregate(pipeline).toArray();

    res.json(topRestaurants);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};





module.exports = {
  getDonationById,
  addDonation,
  updateDonation,
  getDonations,
  deleteDonation,
  updateDonationStatus,
  getFeaturedDonations, 
  markDonationFeatured,
  getLatestDonationRequests,
  getTopRestaurants,
  getAllDonations
};
