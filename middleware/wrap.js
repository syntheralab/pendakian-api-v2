// middleware/wrap.js - forward errors from async handlers to the error handler
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
