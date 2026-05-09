const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Tab = require('../models/Tab');
const Prompt = require('../models/Prompt');
const mongoose = require('mongoose');


// @route   GET api/tabs
// @desc    Get all user tabs
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const tabs = await Tab.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(tabs);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   POST api/tabs
// @desc    Create a tab
// @access  Private
router.post('/', auth, async (req, res) => {
  const { name, icon, order } = req.body;

  try {
    const newTab = new Tab({
      name,
      icon,
      order,
      user: req.user.id
    });

    const tab = await newTab.save();
    res.json(tab);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   PUT api/tabs/:id
// @desc    Update a tab
// @access  Private
router.put('/:id', auth, async (req, res) => {
  const { name, icon, order } = req.body;

  const tabFields = { updatedAt: Date.now() };
  if (name) tabFields.name = name;
  if (icon !== undefined) tabFields.icon = icon;
  if (order !== undefined) tabFields.order = order;

  try {
    let tab = await Tab.findById(req.params.id);

    if (!tab) return res.status(404).json({ msg: 'Tab not found' });

    // Make sure user owns tab
    if (tab.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    tab = await Tab.findByIdAndUpdate(
      req.params.id,
      { $set: tabFields },
      { new: true }
    );

    res.json(tab);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   DELETE api/tabs/:id
// @desc    Delete a tab
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    let tab = await Tab.findById(req.params.id);

    if (!tab) return res.status(404).json({ msg: 'Tab not found' });

    // Make sure user owns tab
    if (tab.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    // Delete the tab
    await Tab.findByIdAndDelete(req.params.id);

    // Delete all prompts associated with this tab
    await Prompt.deleteMany({ tabId: new mongoose.Types.ObjectId(req.params.id) });


    res.json({ msg: 'Tab removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

module.exports = router;
