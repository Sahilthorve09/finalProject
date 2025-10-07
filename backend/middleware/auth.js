// Re-export functions from security.js for backward compatibility
const { authenticateToken, authorize } = require('./security');

// Alias for compatibility
const auth = authenticateToken;
const authenticate = authenticateToken; // Add authenticate alias
const adminOnly = authorize('admin');

module.exports = {
  auth,
  authenticate,
  authenticateToken,
  adminOnly,
  authorize
};
