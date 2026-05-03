const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected to', process.env.MONGO_URI))
  .catch(err => console.error('MongoDB Connection Error:', err));

// Routes 
// health routes add
app.use('/api/health', require('./routes/health'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tabs', require('./routes/tabs'));
app.use('/api/prompts', require('./routes/prompts'));
app.use('/api/history', require('./routes/history'));
app.use('/api/settings', require('./routes/settings'));
//
// Basic route for testing
app.get('/', (req, res) => {
  res.send('Promptimity Backend is running!');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
