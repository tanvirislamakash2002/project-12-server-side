const jwt = require('jsonwebtoken');

const generateJwtToken = (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const token = jwt.sign({ email }, process.env.JWT_SECRET_KEY, {
    expiresIn: '7d',
  });

  res.status(200).send({
    token,
    message: 'JWT created successfully!',
  });
};

module.exports = {
  generateJwtToken,
};
