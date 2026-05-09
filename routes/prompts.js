const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Prompt = require('../models/Prompt');

// @route   GET api/prompts
// @desc    Get all user prompts
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const prompts = await Prompt.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(prompts);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   POST api/prompts
// @desc    Save a prompt
// @access  Private
router.post('/', auth, async (req, res) => {
  const { title, content, tags, tabId } = req.body;

  try {
    const newPrompt = new Prompt({
      title,
      content,
      tags,
      tabId,
      user: req.user.id
    });

    const prompt = await newPrompt.save();
    res.json(prompt);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   PUT api/prompts/:id
// @desc    Update a prompt
// @access  Private
router.put('/:id', auth, async (req, res) => {
  const { title, content, tags, tabId } = req.body;

  const promptFields = { updatedAt: Date.now() };
  if (title) promptFields.title = title;
  if (content) promptFields.content = content;
  if (tags) promptFields.tags = tags;
  if (tabId) promptFields.tabId = tabId;

  try {
    let prompt = await Prompt.findById(req.params.id);

    if (!prompt) return res.status(404).json({ msg: 'Prompt not found' });

    // Make sure user owns prompt
    if (prompt.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    prompt = await Prompt.findByIdAndUpdate(
      req.params.id,
      { $set: promptFields },
      { new: true }
    );

    res.json(prompt);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

// @route   DELETE api/prompts/:id
// @desc    Delete a prompt
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    let prompt = await Prompt.findById(req.params.id);

    if (!prompt) return res.status(404).json({ msg: 'Prompt not found' });

    // Make sure user owns prompt
    if (prompt.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    await Prompt.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Prompt removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error', error: err.message });
  }
});

module.exports = router;
