const { ObjectId } = require('mongodb');
const { client } = require('../../config/db');
const db = client.db('ph-a12-db');
const donationRequestsCollection = db.collection('donationRequests');

exports.checkRequest = async (req, res) => {
  const { donationId, charityEmail } = req.query;

  if (!donationId || !charityEmail) {
    return res.status(400).json({ message: 'Missing donationId or charityEmail' });
  }

  const existingRequest = await donationRequestsCollection.findOne({
    donationId: new ObjectId(donationId),
    charityEmail,
  });

  res.json({ hasRequested: !!existingRequest });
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

    const existingRequest = await donationRequestsCollection.findOne({
      donationId: donationObjectId,
      charityEmail,
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'You have already requested this donation!' });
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
