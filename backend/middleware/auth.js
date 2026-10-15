const jwt = require("jsonwebtoken");

const authenticateUser = (req, res, next) => {
  let token = req.headers.authorization?.split(" ")[1];

  if (!token || token === "null" || token === "undefined" || token === '""') {
    token = req.cookies?.token;
  }

  if (!token || token === "null" || token === "undefined" || token === '""') {
    return res.status(401).json({ error: "Unauthorized: No token provided" });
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
    return res.status(401).json({ error: "Unauthorized: Invalid token", details: lastError?.message });
  }

  req.user = decoded;
  next();
};

module.exports = authenticateUser;
