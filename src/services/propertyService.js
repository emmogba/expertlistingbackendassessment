/**
 * Property Service
 *
 * Handles all property-related business logic including
 * creation and search operations.
 */

const pool = require('../db/pool');
const geoBucketService = require('./geoBucketService');
const geohash = require('../utils/geohash');

/**
 * Create a new property
 * @param {object} propertyData - Property data
 * @returns {object} Created property with bucket info
 */
async function createProperty(propertyData) {
    const { title, location_name, lat, lng, price, bedrooms, bathrooms } = propertyData;

    // Generate geohash for the property
    const hash = geohash.encode(lat, lng);

    // Find or create appropriate bucket
    const bucket = await geoBucketService.findOrCreateBucket(lat, lng);

    // Add location alias to bucket
    await geoBucketService.addAliasIfNotExists(bucket.id, location_name);

    // Insert property
    const result = await pool.query(
        `INSERT INTO properties
         (title, location_name, lat, lng, price, bedrooms, bathrooms, bucket_id, geohash)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [title, location_name, lat, lng, price, bedrooms, bathrooms, bucket.id, hash]
    );

    const property = result.rows[0];

    return {
        ...property,
        bucket: {
            id: bucket.id,
            geohash: bucket.geohash
        }
    };
}

/**
 * Search properties by location
 * @param {string} location - Location search term
 * @param {object} options - Search options (limit, offset)
 * @returns {object} Search results with properties and metadata
 */
async function searchByLocation(location, options = {}) {
    const { limit = 50, offset = 0 } = options;

    // Find matching buckets
    const bucketIds = await geoBucketService.findBucketsByLocation(location);

    if (bucketIds.length === 0) {
        return {
            properties: [],
            total: 0,
            buckets_searched: 0,
            search_term: location
        };
    }

    // Include neighboring buckets for comprehensive results
    const allBucketIds = await geoBucketService.getNeighboringBuckets(bucketIds);
    const uniqueBucketIds = [...new Set([...bucketIds, ...allBucketIds])];

    // Query properties in matching buckets
    const countResult = await pool.query(
        `SELECT COUNT(*) FROM properties WHERE bucket_id = ANY($1)`,
        [uniqueBucketIds]
    );

    const propertiesResult = await pool.query(
        `SELECT
            p.*,
            gb.geohash as bucket_geohash
         FROM properties p
         JOIN geo_buckets gb ON gb.id = p.bucket_id
         WHERE p.bucket_id = ANY($1)
         ORDER BY p.created_at DESC
         LIMIT $2 OFFSET $3`,
        [uniqueBucketIds, limit, offset]
    );

    return {
        properties: propertiesResult.rows,
        total: parseInt(countResult.rows[0].count, 10),
        buckets_searched: uniqueBucketIds.length,
        search_term: location
    };
}

/**
 * Get a property by ID
 * @param {string} propertyId - Property UUID
 * @returns {object|null} Property object or null
 */
async function getPropertyById(propertyId) {
    const result = await pool.query(
        `SELECT
            p.*,
            gb.geohash as bucket_geohash,
            gb.center_lat as bucket_center_lat,
            gb.center_lng as bucket_center_lng
         FROM properties p
         LEFT JOIN geo_buckets gb ON gb.id = p.bucket_id
         WHERE p.id = $1`,
        [propertyId]
    );

    return result.rows[0] || null;
}

/**
 * Get all properties (for debugging/admin)
 * @param {object} options - Query options
 * @returns {object[]} Array of properties
 */
async function getAllProperties(options = {}) {
    const { limit = 100, offset = 0 } = options;

    const result = await pool.query(
        `SELECT p.*, gb.geohash as bucket_geohash
         FROM properties p
         LEFT JOIN geo_buckets gb ON gb.id = p.bucket_id
         ORDER BY p.created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
    );

    return result.rows;
}

module.exports = {
    createProperty,
    searchByLocation,
    getPropertyById,
    getAllProperties
};
