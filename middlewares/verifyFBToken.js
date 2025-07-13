const admin = require('../config/firebaseAdmin'); // make sure you export admin in firebaseAdmin.js

const verifyFBToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).send({ message: 'unauthorized access' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).send({ message: 'unauthorized access' });
  }

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.decoded = decoded;
    next();
  } catch (error) {
    console.error('verifyFBToken error:', error);
    return res.status(403).send({ message: 'forbidden access' });
  }
};

module.exports = verifyFBToken;
