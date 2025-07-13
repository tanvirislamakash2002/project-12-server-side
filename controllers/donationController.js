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

// GET all donations with optional query (email, status)
const getDonations = async (req, res) => {
  try {
    const { email, status } = req.query;

    const db = client.db('ph-a12-db');
    const donationsCollection = db.collection('donations');

    let query = {};
    if (email) query.restaurantEmail = email;
    if (status) query.status = status;

    const donations = await donationsCollection
      .find(query)
      .sort({ createdAt: -1 })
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

module.exports = {
  getDonationById,
  addDonation,
  getDonations,
  deleteDonation,
  updateDonationStatus,
};
