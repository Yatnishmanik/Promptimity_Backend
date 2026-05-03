const mongoose = require('mongoose');

const PromptSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'user', 
    required: true 
  },
  tabId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'tab', 
    required: true // This links the prompt to a specific tab
  },
  title: { type: String, required: true },
  content: { type: String, required: true },
  tags: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('prompt', PromptSchema);
