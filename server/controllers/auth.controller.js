import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { recordAudit } from '../utils/audit.js';

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, title, team, role } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email address already exists.', 409, 'EMAIL_EXISTS');
  }

  // Public registration can never grant Admin role
  const safeRole = role === 'Viewer' ? 'Viewer' : 'Engineer';

  const user = await User.create({
    name,
    email,
    password,
    title: title || 'Software Engineer',
    team: team || 'Platform Operations',
    role: safeRole,
    lastLoginAt: new Date(),
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  await recordAudit({
    actor: user,
    action: 'auth.register',
    resourceType: 'Auth',
    resourceId: user._id,
    resourceName: user.email,
    summary: `New ${user.role} account registered: ${user.email}`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, { user: user.toJSON() }, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  setAuthCookie(res, token);

  await recordAudit({
    actor: user,
    action: 'auth.login',
    resourceType: 'Auth',
    resourceId: user._id,
    resourceName: user.email,
    summary: `User signed in: ${user.email}`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, { user: user.toJSON() });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await recordAudit({
      actor: req.user,
      action: 'auth.logout',
      resourceType: 'Auth',
      resourceId: req.user._id,
      resourceName: req.user.email,
      summary: `User signed out: ${req.user.email}`,
      ipAddress: req.ip,
    });
  }
  clearAuthCookie(res);
  return sendSuccess(res, { message: 'Signed out successfully.' });
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user.toJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedUpdates = {};
  if (req.body.name !== undefined) allowedUpdates.name = req.body.name;
  if (req.body.title !== undefined) allowedUpdates.title = req.body.title;
  if (req.body.team !== undefined) allowedUpdates.team = req.body.team;

  const user = await User.findByIdAndUpdate(req.user._id, allowedUpdates, {
    new: true,
    runValidators: true,
  });

  await recordAudit({
    actor: user,
    action: 'auth.profile_update',
    resourceType: 'Auth',
    resourceId: user._id,
    resourceName: user.email,
    summary: `Updated profile details for ${user.email}`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, { user: user.toJSON() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
  }

  user.password = newPassword;
  await user.save();

  await recordAudit({
    actor: user,
    action: 'auth.password_change',
    resourceType: 'Auth',
    resourceId: user._id,
    resourceName: user.email,
    summary: `Changed account password for ${user.email}`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, { message: 'Password updated successfully.' });
});

export const listTeamMembers = asyncHandler(async (_req, res) => {
  const users = await User.find()
    .select('name email role title team')
    .sort({ name: 1 })
    .lean();
  return sendSuccess(res, users);
});
