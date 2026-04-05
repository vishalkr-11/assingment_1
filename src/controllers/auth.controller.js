const authService = require("../services/auth.service");
const { sendSuccess } = require("../utils/response.util");

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const { user, accessToken, refreshToken } = await authService.register({ name, email, password });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Account created successfully.",
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { user, accessToken, refreshToken } = await authService.login({ email, password });

    return sendSuccess(res, {
      statusCode: 200,
      message: "Logged in successfully.",
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: raw } = req.body;
    const { accessToken, refreshToken: newRefresh } = await authService.refreshTokens(raw);

    return sendSuccess(res, {
      statusCode: 200,
      message: "Tokens refreshed.",
      data: { accessToken, refreshToken: newRefresh },
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user.id);
    return sendSuccess(res, { statusCode: 200, message: "Logged out successfully." });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    return sendSuccess(res, {
      statusCode: 200,
      message: "Profile fetched.",
      data: { user: req.user },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refreshToken, logout, getMe };
