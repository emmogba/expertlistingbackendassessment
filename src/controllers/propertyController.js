/**
 * Property Controller
 *
 * Handles HTTP request/response for property endpoints.
 */

const propertyService = require('../services/propertyService');

/**
 * Create a new property
 * POST /api/properties
 */
async function createProperty(req, res, next) {
    try {
        const { title, location_name, lat, lng, price, bedrooms, bathrooms } = req.body;

        const property = await propertyService.createProperty({
            title,
            location_name,
            lat: parseFloat(lat),
            lng: parseFloat(lng),
            price: price ? parseFloat(price) : null,
            bedrooms: bedrooms ? parseInt(bedrooms, 10) : null,
            bathrooms: bathrooms ? parseInt(bathrooms, 10) : null
        });

        res.status(201).json({
            success: true,
            data: property
        });
    } catch (error) {
        next(error);
    }
}

/**
 * Search properties by location
 * GET /api/properties/search
 */
async function searchProperties(req, res, next) {
    try {
        const { location, limit, offset } = req.query;

        if (!location) {
            return res.status(400).json({
                success: false,
                error: 'Location query parameter is required'
            });
        }

        const results = await propertyService.searchByLocation(location, {
            limit: limit ? parseInt(limit, 10) : 50,
            offset: offset ? parseInt(offset, 10) : 0
        });

        res.json({
            success: true,
            data: results
        });
    } catch (error) {
        next(error);
    }
}

/**
 * Get property by ID
 * GET /api/properties/:id
 */
async function getProperty(req, res, next) {
    try {
        const { id } = req.params;

        const property = await propertyService.getPropertyById(id);

        if (!property) {
            return res.status(404).json({
                success: false,
                error: 'Property not found'
            });
        }

        res.json({
            success: true,
            data: property
        });
    } catch (error) {
        next(error);
    }
}

/**
 * Get all properties
 * GET /api/properties
 */
async function getAllProperties(req, res, next) {
    try {
        const { limit, offset } = req.query;

        const properties = await propertyService.getAllProperties({
            limit: limit ? parseInt(limit, 10) : 100,
            offset: offset ? parseInt(offset, 10) : 0
        });

        res.json({
            success: true,
            data: properties,
            count: properties.length
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    createProperty,
    searchProperties,
    getProperty,
    getAllProperties
};
