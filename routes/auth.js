const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const crypto = require('crypto');
const { sendCredentialEmail } = require('../utils/email');

const User = require('../models/User');
const History = require('../models/History');
const Tab = require('../models/Tab');
const Prompt = require('../models/Prompt');
const Settings = require('../models/Settings');
const { forgotPassword, resetPassword } = require('../controllers/auth');
const { authLimiter } = require('../middleware/rateLimiter');

// @route   GET api/auth/check-username
// @desc    Check if username exists
// @access  Public
router.get('/check-username', async (req, res) => {
  const { username } = req.query;
  try {
    if (!username) return res.status(400).json({ msg: 'Username is required' });
    if (username.length <= 3 || !/^[a-zA-Z0-9]+$/.test(username)) {
      return res.json({ exists: false, invalid: true, msg: 'Invalid format' });
    }
    const user = await User.findOne({ username });
    if (user) {
      return res.json({ exists: true });
    }
    return res.json({ exists: false });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// Helper to validate username
const isValidUsername = (username) => {
  return username && username.length > 3 && /^[a-zA-Z0-9]+$/.test(username);
};

// @route   POST api/auth/signup
// @desc    Register a user
// @access  Public
router.post('/signup', async (req, res) => {
  const { name, username, email, password } = req.body;

  try {
    if (!isValidUsername(username)) {
      return res.status(400).json({ msg: 'Username must be at least 4 characters long and contain only letters and numbers.' });
    }

    let user = await User.findOne({ email });

    if (user) {
      return res.status(400).json({ msg: 'Email already exists' });
    }

    let existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(400).json({ msg: 'Username already exists' });
    }

    user = new User({
      name,
      username,
      email,
      password
    });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    await user.save();

    // Log signup
    const newHistory = new History({
      action: 'Signup',
      details: { method: 'local' },
      user: user.id
    });
    await newHistory.save();

    // Send Credential Email
    sendCredentialEmail(user.email, user.name);

    const payload = {
      user: {
        id: user.id
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: 360000 },
      (err, token) => {
        if (err) throw err;
        res.json({ token, user: { id: user.id, name: user.name, username: user.username, email: user.email } });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   POST api/auth/login
// @desc    Auth user & get token
// @access  Public
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    let user = await User.findOne({ username });

    if (!user) {
      return res.status(400).json({ msg: 'Invalid Credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid Credentials' });
    }

    const payload = {
      user: {
        id: user.id
      }
    };

    // Log login
    const newHistory = new History({
      action: 'Login',
      details: { method: 'local' },
      user: user.id
    });
    await newHistory.save();

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: 360000 },
      (err, token) => {
        if (err) throw err;
        res.json({ token, user: { id: user.id, name: user.name, username: user.username, email: user.email } });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   GET api/auth/me
// @desc    Get logged in user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   DELETE api/auth/me
// @desc    Delete user account and all associated data
// @access  Private
router.delete('/me', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Remove user
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    
    await User.findByIdAndDelete(userId);

    // Cascading delete: Remove all associated data
    await Tab.deleteMany({ user: userId });
    await Prompt.deleteMany({ user: userId });
    await History.deleteMany({ user: userId });
    await Settings.deleteMany({ user: userId });

    res.json({ msg: 'User account and all associated data deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   PUT api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  const { name, email, username } = req.body;

  try {
    let user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    if (email && email !== user.email) {
      let existingUser = await User.findOne({ email });
      if (existingUser) return res.status(400).json({ msg: 'Email already exists' });
    }

    if (username && username !== user.username) {
      let existingUser = await User.findOne({ username });
      if (existingUser) return res.status(400).json({ msg: 'Username already exists' });
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.username = username || user.username;

    await user.save();
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   POST api/auth/google
// @desc    Auth user with Google return token
// @access  Public
router.post('/google', async (req, res) => {
  const { access_token, username, password } = req.body;

  try {
    const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    
    if (!response.ok) {
      return res.status(400).json({ msg: 'Invalid Google token' });
    }
    
    const googleUser = await response.json();
    
    let user = await User.findOne({ email: googleUser.email });
    
    if (!user) {
      if (!username || !password) {
        return res.status(400).json({ msg: 'Username and password are required for new signup', requiresRegistration: true });
      }

      if (!username || username.length <= 3 || !/^[a-zA-Z0-9]+$/.test(username)) {
        return res.status(400).json({ msg: 'Username must be at least 4 characters long and contain only letters and numbers.' });
      }

      let existingUsername = await User.findOne({ username });
      if (existingUsername) {
        return res.status(400).json({ msg: 'Username already exists' });
      }

      user = new User({
        name: googleUser.name,
        email: googleUser.email,
        username: username,
        authProvider: 'google',
        googleId: googleUser.sub
      });

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);

      await user.save();

      // Log signup
      const newHistory = new History({
        action: 'Signup',
        details: { method: 'google' },
        user: user.id
      });
      await newHistory.save();
      
      // Send Credential Email
      sendCredentialEmail(user.email, user.name);
    } else if (!user.googleId) {
      // Link the account if not already linked
      user.googleId = googleUser.sub;
      await user.save();
    }

    // Log login
    const newHistory = new History({
      action: 'Login',
      details: { method: 'google' },
      user: user.id
    });
    await newHistory.save();

    const payload = {
      user: {
        id: user.id
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: 360000 },
      (err, token) => {
        if (err) throw err;
        res.json({ token, user: { id: user.id, name: user.name, username: user.username, email: user.email } });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   POST api/auth/forgot-password
// @desc    Send password reset email
// @access  Public
router.post('/forgot-password', authLimiter, forgotPassword);

// @route   POST api/auth/reset-password/:token
// @desc    Reset password using token
// @access  Public
router.post('/reset-password/:token', authLimiter, resetPassword);

module.exports = router;
