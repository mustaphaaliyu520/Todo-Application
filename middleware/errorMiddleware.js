const logger = require('../config/logger');

// Catch 404 errors for unknown routes
const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Global error handler
const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  
  logger.error(`${statusCode} - ${err.message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    logger.error(err.stack);
  }

  // Handle HTML/EJS response or JSON API response based on request headers
  if (req.accepts('html')) {
    res.status(statusCode).render('error', {
      message: err.message || 'Something went wrong on the server',
      statusCode
    });
  } else {
    res.status(statusCode).json({
      success: false,
      error: err.message || 'Internal Server Error'
    });
  }
};

module.exports = { notFound, errorHandler };