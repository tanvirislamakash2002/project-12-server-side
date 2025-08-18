const { ObjectId } = require('mongodb');
const { client } = require('../config/db');

// GET all users
const getAllUsers = async (req, res) => {
  try {
    const db = client.db('ph-a12-db');
    const usersCollection = db.collection('users');

    const users = await usersCollection.find().toArray();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET user by email
const getUserByEmail = async (req, res) => {
  const { email } = req.params;
  try {
    const db = client.db('ph-a12-db');
    const usersCollection = db.collection('users');

    const user = await usersCollection.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// UPDATE user profile info (displayName and photoURL)
const updateProfileInfo = async (req, res) => {
  const { email } = req.params;
  const { name, photoURL } = req.body;

  if (!name && !photoURL) {
    return res.status(400).json({ message: 'Nothing to update' });
  }

  try {
    const db = client.db('ph-a12-db');
    const usersCollection = db.collection('users');

    const updateFields = {};
    if (name) updateFields.name = name;
    if (photoURL) updateFields.photoURL = photoURL;

    const result = await usersCollection.updateOne(
      { email },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'Profile updated successfully', modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// GET user role
const getUserRole = async (req, res) => {
  const { email } = req.params;
  try {
    const db = client.db('ph-a12-db');
    const usersCollection = db.collection('users');

    const user = await usersCollection.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ role: user.role || 'user' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// UPDATE user role
const updateUserRole = async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!['admin', 'charity', 'restaurant', 'user'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }

  try {
    const db = client.db('ph-a12-db');
    const usersCollection = db.collection('users');

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { role } }
    );

    res.json({ modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE user
const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    const db = client.db('ph-a12-db');
    const usersCollection = db.collection('users');

    const result = await usersCollection.deleteOne({ _id: new ObjectId(id) });
    res.json({ deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getAllUsers,
  getUserByEmail,
  updateProfileInfo,
  getUserRole,
  updateUserRole,
  deleteUser
};
