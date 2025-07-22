const { ObjectId } = require('mongodb');
const { client } = require('../../config/db');
const db = client.db('ph-a12-db');
const donationRequestsCollection = db.collection('donationRequests');
const donationsCollection = db.collection('donations');
const usersCollection = db.collection('users');

exports.checkRequest = async (req, res) => {
  const { donationId, charityEmail } = req.query;

  if (!donationId || !charityEmail) {
    return res.status(400).json({ message: 'Missing donationId or charityEmail' });
  }

  // Get all requests for this donation by this charity, sorted by most recent
  const requests = await donationRequestsCollection
    .find({
      donationId: new ObjectId(donationId),
      charityEmail,
    })
    .sort({ createdAt: -1 })
    .toArray();

  const latestRequest = requests[0]; // Get most recent request

  res.json({ request: latestRequest }); // could be undefined if no request exists
};

exports.createRequest = async (req, res) => {
  try {
    const {
      donationId,
      charityName,
      charityEmail,
      requestDescription,
      pickupTime,
      status = 'Pending',
    } = req.body;

    const donationObjectId = new ObjectId(donationId);

    const pendingRequest = await donationRequestsCollection.findOne({
      donationId: donationObjectId,
      charityEmail,
      status: 'Pending',
    });

    if (pendingRequest) {
      return res.status(400).json({ message: 'You already have a pending request for this donation.' });
    }

    const newRequest = {
      donationId: donationObjectId,
      charityName,
      charityEmail,
      requestDescription,
      pickupTime,
      status,
      createdAt: new Date(),
    };

    await donationRequestsCollection.insertOne(newRequest);
    res.status(201).json({ message: 'Request submitted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET latest 3 donation requests with joined info
exports.getLatestDonationRequests = async (req, res) => {
  try {
    const requests = await donationRequestsCollection
      .find({})
      .sort({ createdAt: -1 })
      .limit(3)
      .toArray();

    // Enrich each with donation title + charity photo
    const enriched = await Promise.all(
      requests.map(async (reqItem) => {
        const donation = await donationsCollection.findOne({
          _id: reqItem.donationId,
        });

        const charityUser = await usersCollection.findOne({
          email: reqItem.charityEmail,
        });

        return {
          charityName: reqItem.charityName || charityUser?.name || 'Unknown Charity',
          charityImage: charityUser?.photoURL || null,
          requestDescription: reqItem.requestDescription,
          foodDonationTitle: donation?.title || 'N/A',
        };
      })
    );

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
