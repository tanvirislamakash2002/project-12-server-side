const { ObjectId } = require('mongodb');
const { client } = require('../config/db');
const db = client.db('ph-a12-db');

exports.getDonationStats = async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({ message: 'Missing email' });
  }

  try {
    const stats = await db.collection('donations').aggregate([
      {
        $match: { restaurantEmail: email }
      },
      {
        $addFields: {
          quantityNumber: { $toInt: "$quantity" }  // 🔁 Convert string to number
        }
      },
      {
        $group: {
          _id: "$foodType",
          totalQuantity: { $sum: "$quantityNumber" }
        }
      },
      {
        $project: {
          foodType: "$_id",
          totalQuantity: 1,
          _id: 0
        }
      }
    ]).toArray();

    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
