require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');

// Ensure MONGO_URI is defined
if (!process.env.MONGO_URI) {
  console.error('FATAL ERROR: MONGO_URI is not defined in the environment variables.');
  process.exit(1);
}

const app = express();

// Middleware
app.use(morgan('dev')); // Production-ready logging
app.use(cors());
app.use(express.json());

// Request Timeout Middleware
app.use((req, res, next) => {
  // Set response timeout to 15 seconds
  res.setTimeout(15000, () => {
    if (!res.headersSent) {
      res.status(408).json({ status: 'error', message: 'Request Timeout' });
    }
  });
  next();
});

// Health Check Endpoint
app.get('/health', (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      status: 'error',
      message: 'Database disconnected'
    });
  }
  return res.status(200).json({
    status: 'ok',
    message: 'Server is running'
  });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tabs', require('./routes/tabs'));
app.use('/api/prompts', require('./routes/prompts'));
app.use('/api/history', require('./routes/history'));
app.use('/api/settings', require('./routes/settings'));

// Basic route for testing
app.get('/', (req, res) => {
  res.send('Promptimity Backend is running!');
});

// Fallback route for invalid routes (404 Not Found)
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: '404 Route Not Found'
  });
});

// Global Error Handler for API crashes or internal issues
app.use((err, req, res, next) => {
  console.error('Internal Server Error:', err.stack);
  res.status(500).json({
    status: 'error',
    message: 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

let server;

// Connect to MongoDB and start the server only if successful
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected to', process.env.MONGO_URI);
    server = app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB Connection Error:', err);
    process.exit(1);
  });

// Graceful Shutdown Handling
const shutdown = () => {
  console.log('Received shutdown signal, closing server...');
  if (server) {
    server.close(() => {
      console.log('HTTP server closed.');
      mongoose.connection.close().then(() => {
        console.log('MongoDB connection closed.');
        process.exit(0);
      });
    });
  } else {
    mongoose.connection.close().then(() => {
      console.log('MongoDB connection closed.');
      process.exit(0);
    });
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);