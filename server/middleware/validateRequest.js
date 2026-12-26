const { AppError } = require('./errorMiddleware');

function validateRequest(validatorFn) {
  return (req, res, next) => {
    const errors = validatorFn(req);

    if (errors && Object.keys(errors).length > 0) {
      return next(new AppError('Validation failed', 400, errors));
    }

    return next();
  };
}

module.exports = { validateRequest };
