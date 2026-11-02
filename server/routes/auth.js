import express from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { requireAuth, signAccessToken } from '../middleware/requireAuth.js';

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const normalizeEmail = value => String(value || '').trim().toLowerCase();
const publicUser = user => ({ id: String(user._id), email: user.email, name: user.name });
const issueSession = user => ({ token: signAccessToken(user), user: publicUser(user) });

router.post('/register', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim().slice(0, 100);
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || '');
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 200) {
      return res.status(400).json({ error: 'Enter a valid name and email, and a password of at least 10 characters.' });
    }
    if (await User.exists({ email })) return res.status(409).json({ error: 'An account with this email already exists.' });
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
    return res.status(201).json(issueSession(user));
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'An account with this email already exists.' });
    console.error('Registration failed:', error);
    return res.status(500).json({ error: 'Could not create account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || '');
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }
    return res.json(issueSession(user));
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ error: 'Could not sign in.' });
  }
});

router.post('/google', async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) return res.status(503).json({ error: 'Google sign-in is not configured yet.' });
    const ticket = await googleClient.verifyIdToken({ idToken: req.body?.credential, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) return res.status(401).json({ error: 'Google could not verify this account.' });
    const email = normalizeEmail(payload.email);
    let user = await User.findOne({ $or: [{ googleSub: payload.sub }, { email }] });
    if (user) {
      if (user.googleSub && user.googleSub !== payload.sub) return res.status(409).json({ error: 'This email is linked to another Google account.' });
      if (!user.googleSub) user.googleSub = payload.sub;
      user.name = String(payload.name || user.name).slice(0, 100);
      await user.save();
    } else {
      user = await User.create({ email, name: String(payload.name || email).slice(0, 100), googleSub: payload.sub });
    }
    return res.json(issueSession(user));
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'This Google account is already linked.' });
    console.error('Google sign-in failed:', error.message);
    return res.status(401).json({ error: 'Google sign-in could not be verified.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('email name');
    if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
    return res.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Profile lookup failed:', error.message);
    return res.status(503).json({ error: 'Account service is temporarily unavailable.' });
  }
});

export default router;
