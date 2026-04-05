const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../utils/jwt.util");
const logger = require("../utils/logger.util");

const makeTokenPayload = (user) => ({
  id: user._id.toString(),
  role: user.role,
  email: user.email,
});

const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    const err = new Error("An account with this email already exists.");
    err.statusCode = 409;
    throw err;
  }

  const user = await User.create({ name, email, password });

  const accessToken = signAccessToken(makeTokenPayload(user));
  const refreshToken = signRefreshToken({ id: user._id.toString() });

  // store hashed so we can validate on refresh without exposing raw token
  user.refreshToken = await bcrypt.hash(refreshToken, 10);
  await user.save({ validateBeforeSave: false });

  logger.info(`New user registered: ${email}`);
  return { user, accessToken, refreshToken };
};

const login = async ({ email, password }) => {
  const user = await User.findByEmailWithPassword(email);

  if (!user) {
    const err = new Error("Invalid email or password.");
    err.statusCode = 401;
    throw err;
  }

  if (user.isLocked()) {
    const err = new Error("Account temporarily locked due to too many failed attempts. Try again later.");
    err.statusCode = 423;
    throw err;
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    await user.incLoginAttempts();
    const err = new Error("Invalid email or password.");
    err.statusCode = 401;
    throw err;
  }

  if (!user.isActive) {
    const err = new Error("Your account has been deactivated. Contact an admin.");
    err.statusCode = 403;
    throw err;
  }

  await user.resetLoginAttempts();

  const accessToken = signAccessToken(makeTokenPayload(user));
  const refreshToken = signRefreshToken({ id: user._id.toString() });

  user.refreshToken = await bcrypt.hash(refreshToken, 10);
  await user.save({ validateBeforeSave: false });

  logger.info(`User logged in: ${email}`);
  return { user, accessToken, refreshToken };
};

const refreshTokens = async (rawToken) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(rawToken);
  } catch {
    const err = new Error("Invalid or expired refresh token.");
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findById(decoded.id).select("+refreshToken");
  if (!user || !user.refreshToken) {
    const err = new Error("Session not found. Please log in again.");
    err.statusCode = 401;
    throw err;
  }

  const matches = await bcrypt.compare(rawToken, user.refreshToken);
  if (!matches) {
    // someone is trying to reuse an old token — kill all sessions
    user.refreshToken = null;
    await user.save({ validateBeforeSave: false });
    const err = new Error("Token reuse detected. All sessions invalidated.");
    err.statusCode = 401;
    throw err;
  }

  if (!user.isActive) {
    const err = new Error("Account deactivated.");
    err.statusCode = 403;
    throw err;
  }

  const newAccessToken = signAccessToken(makeTokenPayload(user));
  const newRefreshToken = signRefreshToken({ id: user._id.toString() });

  user.refreshToken = await bcrypt.hash(newRefreshToken, 10);
  await user.save({ validateBeforeSave: false });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

const logout = async (userId) => {
  await User.findByIdAndUpdate(userId, { refreshToken: null });
  logger.info(`User logged out: ${userId}`);
};

module.exports = { register, login, refreshTokens, logout };
