/**
 * Request Validation Middleware
 *
 * Validates incoming request data for API endpoints.
 */

const { body, validationResult } = require('express-validator');

/**
 * Validation rules for creating a property
 */
const createPropertyRules = [
    body('title')
        .trim()
        .notEmpty()
        .withMessage('Title is required')
        .isLength({ max: 255 })
        .withMessage('Title must be less than 255 characters'),

    body('location_name')
        .trim()
        .notEmpty()
        .withMessage('Location name is required')
        .isLength({ max: 255 })
        .withMessage('Location name must be less than 255 characters'),

    body('lat')
        .notEmpty()
        .withMessage('Latitude is required')
        .isFloat({ min: -90, max: 90 })
        .withMessage('Latitude must be between -90 and 90'),

    body('lng')
        .notEmpty()
        .withMessage('Longitude is required')
        .isFloat({ min: -180, max: 180 })
        .withMessage('Longitude must be between -180 and 180'),

    body('price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Price must be a positive number'),

    body('bedrooms')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Bedrooms must be a non-negative integer'),

    body('bathrooms')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Bathrooms must be a non-negative integer')
];

/**
 * Middleware to check validation results
 */
function validate(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg
            }))
        });
    }

    next();
}

module.exports = {
    createPropertyRules,
    validate
};
