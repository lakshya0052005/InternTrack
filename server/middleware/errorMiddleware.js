class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Invalid MongoDB ObjectId (e.g., malformed :id parameter)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'resource'} ID`;
    errors = null;
  }

  // MongoDB duplicate key (e.g., duplicate email registration)
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    statusCode = 409;
    message =
      duplicateField === 'email'
        ? 'An account with this email already exists'
        : `Duplicate value for ${duplicateField}`;
    errors = null;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = {};
    for (const [field, detail] of Object.entries(err.errors || {})) {
      errors[field] = detail.message;
    }
  }

  // Malformed JSON body sent by client
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON request body';
    errors = null;
  }

  // JWT token errors
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired. Please log in again.';
    errors = null;
  }

  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
    errors = null;
  }

  // Database connectivity or server selection failure
  if (
    err.name === 'MongoNetworkError' ||
    err.name === 'MongooseServerSelectionError' ||
    (err.name === 'MongoServerError' && err.code !== 11000)
  ) {
    statusCode = 500;
    message = 'Database error. Please try again later.';
    errors = null;
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[Server Error]', err);
  }

  const response = {
    success: false,
    message,
  };

  if (errors && Object.keys(errors).length > 0) {
    response.errors = errors;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  AppError,
  notFound,
  errorHandler,
};
