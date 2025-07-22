// Get all charity requests (for manage page)
const { ObjectId } = require('mongodb');
const { client } = require('../../config/db');
const db = client.db('ph-a12-db');

exports.getAllRequests = async (req, res) => {
  try {
    const requests = await db.collection('donationRequests').aggregate([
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
          donationTitle: '$donation.title',
          charityName: 1,
          charityEmail: 1,
          requestDescription: 1,
          status: 1 
        }
      },
    { $sort: { _id: -1 } },
    ]).toArray();

    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete request by ID
exports.deleteRequest = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.collection('donationRequests').deleteOne({
      _id: new ObjectId(id)
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Request not found' });
    }

    res.json({ message: 'Request deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
