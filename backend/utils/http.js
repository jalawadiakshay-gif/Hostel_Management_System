// Send a consistent error response. Validation errors carry their own status
// code; anything else is a 500 whose details are hidden in production.
export const sendError = (res, error, context) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error(`${context} error:`, error);

  const message = statusCode < 500 || process.env.NODE_ENV !== 'production'
    ? error.message || 'Server error'
    : 'Server error';

  return res.status(statusCode).json({ success: false, message });
};

export const fail = (res, statusCode, message) => res.status(statusCode).json({ success: false, message });
