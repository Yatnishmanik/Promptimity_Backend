const mongoose = require('mongoose');

const TabSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'user', 
    required: true 
  },
  name: { type: String, required: true },
  icon: { type: String, default: 'home' }, // Stores the icon identifier
  order: { type: Number, default: 0 },    // Helps maintain the sequence of tabs
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('tab', TabSchema);
