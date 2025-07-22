const { ObjectId } = require('mongodb');
const { client } = require('../config/db');

const db = client.db('ph-a12-db');
const reviewsCollection = db.collection('reviews');

exports.addReview = async (req, res) => {
    try {
        const { donationId, reviewerName, reviewerEmail, description, rating } = req.body;

        const newReview = {
            donationId: new ObjectId(donationId),
            reviewerName,
            reviewerEmail,
            description,
            rating,
            createdAt: new Date(),
        };

        await reviewsCollection.insertOne(newReview);
        res.status(201).json({ message: 'Review added' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getReviews = async (req, res) => {
  try {
    const { reviewerEmail, donationId } = req.query;

    const matchStage = {};

    if (reviewerEmail) {
      matchStage.reviewerEmail = reviewerEmail;
    }

    if (donationId) {
      matchStage.donationId = new ObjectId(donationId);
    }

    const pipeline = [
      { $match: matchStage },
      {
        $lookup: {
          from: 'donations',
          localField: 'donationId',
          foreignField: '_id',
          as: 'donation',
        },
      },
      {
        $unwind: {
          path: '$donation',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          donationId: 1,
          reviewerName: 1,
          reviewerEmail: 1,
          description: 1,
          rating: 1,
          createdAt: 1,
          'donation.title': 1,
          'donation.restaurantName': 1,
          'donation.location': 1,
        },
      },
    ];

    const reviews = await reviewsCollection.aggregate(pipeline).sort({ _id: -1 }).toArray();
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};



exports.deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await reviewsCollection.deleteOne({ _id: new ObjectId(id) });
        res.json({ deleted: result.deletedCount });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
