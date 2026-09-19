const express = require('express');
const dotenv = require('dotenv');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const connectDB = require('./config/db');
const logger = require('./config/logger');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

dotenv.config();

const app = express();

// View Engine Setup
app.set('view engine', 'ejs');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Ignore favicon requests to stop unnecessary 404 logs
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Resolve MongoStore constructor
const MongoStoreSession = MongoStore.default || MongoStore;

// Session Configuration
const sessionConfig = {
  secret: process.env.SESSION_SECRET || 'secretkey',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
};

if (process.env.NODE_ENV !== 'test') {
  sessionConfig.store = MongoStoreSession.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: 'sessions'
  });
}

app.use(session(sessionConfig));

// Routes
app.use('/', require('./routes/authRoutes'));
app.use('/tasks', require('./routes/taskRoutes'));

// Default redirect
app.get('/', (req, res) => res.redirect('/tasks'));

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  if (process.env.NODE_ENV !== 'test') {
    // Wait for DB connection first
    await connectDB();
    
    app.listen(PORT, () => {
      logger.info(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  }
};

startServer();

module.exports = app;