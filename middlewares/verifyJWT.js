const jwt = require('jsonwebtoken');

const verifyJWT = (req, res, next) => {
    const authHeader = req?.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'Unauthorized access! Token missing or invalid format!' });
    }

    const token = authHeader.split(' ')[1];

    jwt.verify(token, process.env.JWT_SECRET_KEY, (error, decoded) => {
        if (error) {
            console.log('JWT error:', error.message);
            return res.status(401).send({ message: 'Unauthorized access! Invalid token!' });
        }

        req.decoded = decoded;
        next();
    });
};

module.exports = verifyJWT;
