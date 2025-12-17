/**
 * Property Routes
 *
 * Defines all property-related API endpoints.
 */

const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const { createPropertyRules, validate } = require('../middleware/validation');
const { createPropertyLimiter, searchLimiter } = require('../middleware/security');

// GET /api/properties/search - Search properties by location
// Apply search-specific rate limit
router.get('/search', searchLimiter, propertyController.searchProperties);

// GET /api/properties - Get all properties
router.get('/', propertyController.getAllProperties);

// GET /api/properties/:id - Get property by ID
router.get('/:id', propertyController.getProperty);

// POST /api/properties - Create a new property
// Apply stricter rate limit for creation
router.post('/',
    createPropertyLimiter,
    createPropertyRules,
    validate,
    propertyController.createProperty
);

module.exports = router;
