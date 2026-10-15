const jwt = require('jsonwebtoken');
const { User } = require('../models');

const verifyOtpRequired = async (req, res, next) => {
  try {
    let token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;

    if (!token || token === 'null' || token === 'undefined' || token === '""') {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Attempt verification with active and known fallback secrets
    const secrets = [
      process.env.JWT_SECRET,
      'kuygyugyu878678yghk',
      'supersecretjwtkey123!',
      'your_jwt_secret',
    ].filter(Boolean);

    let decoded = null;
    let lastError = null;
    for (const secret of secrets) {
      try {
        decoded = jwt.verify(token, secret);
        if (decoded) break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!decoded) {
      return res.status(401).json({ error: 'Invalid or expired token', details: lastError?.message });
    }

    const user = await User.findOne({ where: { id: decoded.userId || decoded.id } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if OTP is verified (only for non-local users or OTP users)
    if (user.provider !== 'local' && !user.otpVerified) {
      return res.status(403).json({ 
        error: 'OTP verification required',
        message: 'Please verify your phone number with OTP before proceeding'
      });
    }

    req.user = { userId: user.id, email: user.email };
    next();
  } catch (error) {
    console.error('OTP verification middleware error:', error.message);
    res.status(401).json({ error: 'Invalid or expired token', details: error.message });
  }
};

module.exports = verifyOtpRequired;
