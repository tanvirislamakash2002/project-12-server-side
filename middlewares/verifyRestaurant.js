const { client } = require('../config/db');

const verifyRestaurant = async (req, res, next) => {
  try {
    const email = req.decoded?.email;

    if (!email) {
      return res.status(401).send({ message: 'Unauthorized: No email found in token.' });
    }

    const db = client.db('ph-a12-db');
    const usersCollection = db.collection('users');

    const user = await usersCollection.findOne({ email });

    if (!user || user.role !== 'restaurant') {
      return res.status(403).send({ message: 'Forbidden: Restaurant only.' });
    }

    next();
  } catch (err) {
    console.error('verifyRestaurant error:', err);
    return res.status(500).send({ message: 'Internal server error' });
  }
};

module.exports = verifyRestaurant;
