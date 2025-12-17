/**
 * Error Handler Middleware
 *
 * Centralized error handling for the application.
 */

/**
 * Global error handler
 */
function errorHandler(err, req, res, next) {
    console.error('Error:', err.message);

    // PostgreSQL errors
    if (err.code) {
        switch (err.code) {
            case '23505': // Unique violation
                return res.status(409).json({
                    success: false,
                    error: 'Resource already exists'
                });
            case '23503': // Foreign key violation
                return res.status(400).json({
                    success: false,
                    error: 'Invalid reference'
                });
            case '22P02': // Invalid text representation (invalid UUID)
                return res.status(400).json({
                    success: false,
                    error: 'Invalid ID format'
                });
            default:
                break;
        }
    }

    // Default error response
    const statusCode = err.statusCode || 500;
    const message = process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message;

    res.status(statusCode).json({
        success: false,
        error: message
    });
}

/**
 * 404 handler
 */
function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found'
    });
}

module.exports = {
    errorHandler,
    notFoundHandler
};
