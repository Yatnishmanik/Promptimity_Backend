const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const History = require('../models/History');

// @route   GET api/history
// @desc    Get user history
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const history = await History.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   POST api/history
// @desc    Add a history log
// @access  Private
router.post('/', auth, async (req, res) => {
  const { action, details } = req.body;

  try {
    const newHistory = new History({
      action,
      details,
      user: req.user.id
    });

    const history = await newHistory.save();
    res.json(history);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   DELETE api/history
// @desc    Clear all user history
// @access  Private
router.delete('/', auth, async (req, res) => {
  try {
    await History.deleteMany({ user: req.user.id });
    res.json({ msg: 'History cleared' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   DELETE api/history/:id
// @desc    Delete a specific history log
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    let history = await History.findById(req.params.id);

    if (!history) return res.status(404).json({ msg: 'History log not found' });

    // Make sure user owns history log
    if (history.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    await History.findByIdAndDelete(req.params.id);
    res.json({ msg: 'History log removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

module.exports = router;
