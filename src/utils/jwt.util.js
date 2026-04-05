const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN } = require("../config/config");

const jwtOptions = {
  issuer: "finance-backend",
  audience: "finance-client",
};

const signAccessToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { ...jwtOptions, expiresIn: JWT_EXPIRES_IN });
};

const signRefreshToken = (payload) => {
  return jwt.sign(payload, JWT_REFRESH_SECRET, { ...jwtOptions, expiresIn: JWT_REFRESH_EXPIRES_IN });
};

const verifyAccessToken = (token) => {
  return jwt.verify(token, JWT_SECRET, jwtOptions);
};

const verifyRefreshToken = (token) => {
  return jwt.verify(token, JWT_REFRESH_SECRET, jwtOptions);
};

// pull Bearer token from Authorization header
const extractTokenFromHeader = (req) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) return null;
  return auth.split(" ")[1] || null;
};

const decodeToken = (token) => jwt.decode(token);

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  extractTokenFromHeader,
  decodeToken,
};
