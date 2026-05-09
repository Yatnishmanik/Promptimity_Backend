const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Settings = require('../models/Settings');

// @route   GET api/settings
// @desc    Get user settings
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let settings = await Settings.findOne({ user: req.user.id });
    
    // If no settings exist for the user, return empty defaults
    if (!settings) {
      return res.json({ targetModelId: '', networkAuthKey: '' });
    }

    res.json(settings);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   POST api/settings
// @desc    Create or update user settings
// @access  Private
router.post('/', auth, async (req, res) => {
  const { targetModelId, networkAuthKey } = req.body;

  try {
    let settings = await Settings.findOne({ user: req.user.id });

    if (settings) {
      // Update existing
      settings.targetModelId = targetModelId || '';
      settings.networkAuthKey = networkAuthKey || '';
      settings.updatedAt = Date.now();
      await settings.save();
      return res.json(settings);
    }

    // Create new
    settings = new Settings({
      user: req.user.id,
      targetModelId: targetModelId || '',
      networkAuthKey: networkAuthKey || ''
    });

    await settings.save();
    res.json(settings);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

module.exports = router;
