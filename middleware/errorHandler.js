// middleware/errorHandler.js - map MySQL errors to clear JSON responses
module.exports = (err, req, res, next) => {
  console.error(err);
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Referenced data does not exist' });
  }
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ error: 'Data is still used by other records' });
  }
  if (err.code === 'ER_BAD_NULL_ERROR') {
    return res.status(400).json({ error: 'A required field is missing' });
  }
  res.status(500).json({ error: 'Server error' });
};
