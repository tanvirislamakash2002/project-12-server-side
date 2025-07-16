const { client } = require('../config/db');

exports.getCharityRequestsTransactions = async (req, res) => {
  try {
    const db = client.db('ph-a12-db');
    const charityRequestsCollection = db.collection('charity-requests');

    const { email, status } = req.query;
    const query = {};
    if (email) query.userEmail = email;
    if (status) query.status = status;

    const requests = await charityRequestsCollection.find(query).toArray();
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
