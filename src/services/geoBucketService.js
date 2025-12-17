/**
 * Geo-Bucket Service
 *
 * Handles all geo-bucket related business logic including
 * bucket creation, lookup, and alias management.
 */

const pool = require('../db/pool');
const geohash = require('../utils/geohash');
const locationNormalizer = require('../utils/locationNormalizer');
const config = require('../config');

/**
 * Find or create a bucket for given coordinates
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {object} Bucket object
 */
async function findOrCreateBucket(lat, lng) {
    const hash = geohash.encode(lat, lng);

    // Try to find existing bucket
    const existingBucket = await pool.query(
        'SELECT * FROM geo_buckets WHERE geohash = $1',
        [hash]
    );

    if (existingBucket.rows.length > 0) {
        return existingBucket.rows[0];
    }

    // Create new bucket
    const center = geohash.decode(hash);
    const bounds = geohash.getBounds(hash);

    const result = await pool.query(
        `INSERT INTO geo_buckets (geohash, center_lat, center_lng, bounds)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [hash, center.lat, center.lng, JSON.stringify(bounds)]
    );

    return result.rows[0];
}

/**
 * Add a location alias to a bucket if it doesn't exist
 * @param {string} bucketId - Bucket UUID
 * @param {string} locationName - Original location name
 */
async function addAliasIfNotExists(bucketId, locationName) {
    const normalized = locationNormalizer.normalize(locationName);
    const primary = locationNormalizer.extractPrimaryToken(locationName);

    // Check if this normalized alias already exists for this bucket
    const existing = await pool.query(
        'SELECT id FROM bucket_aliases WHERE bucket_id = $1 AND normalized = $2',
        [bucketId, normalized]
    );

    if (existing.rows.length === 0 && normalized.length > 0) {
        await pool.query(
            `INSERT INTO bucket_aliases (bucket_id, alias, normalized)
             VALUES ($1, $2, $3)`,
            [bucketId, locationName, normalized]
        );
    }

    // Also add primary token as separate alias if different
    if (primary !== normalized && primary.length > 0) {
        const existingPrimary = await pool.query(
            'SELECT id FROM bucket_aliases WHERE bucket_id = $1 AND normalized = $2',
            [bucketId, primary]
        );

        if (existingPrimary.rows.length === 0) {
            await pool.query(
                `INSERT INTO bucket_aliases (bucket_id, alias, normalized)
                 VALUES ($1, $2, $3)`,
                [bucketId, primary, primary]
            );
        }
    }
}

/**
 * Find buckets matching a location search term
 * Uses cascading search: exact → prefix → trigram similarity
 * @param {string} searchTerm - Location search term
 * @returns {object[]} Array of matching bucket IDs
 */
async function findBucketsByLocation(searchTerm) {
    const normalized = locationNormalizer.normalize(searchTerm);
    const primary = locationNormalizer.extractPrimaryToken(searchTerm);

    if (!normalized && !primary) {
        return [];
    }

    // Step 1: Exact match on normalized term
    let result = await pool.query(
        `SELECT DISTINCT bucket_id FROM bucket_aliases
         WHERE normalized = $1 OR normalized = $2`,
        [normalized, primary]
    );

    if (result.rows.length > 0) {
        return result.rows.map(r => r.bucket_id);
    }

    // Step 2: Prefix match
    result = await pool.query(
        `SELECT DISTINCT bucket_id FROM bucket_aliases
         WHERE normalized LIKE $1 OR normalized LIKE $2`,
        [`${primary}%`, `${normalized}%`]
    );

    if (result.rows.length > 0) {
        return result.rows.map(r => r.bucket_id);
    }

    // Step 3: Trigram similarity for fuzzy matching
    const threshold = config.geoBucket.similarityThreshold;
    result = await pool.query(
        `SELECT DISTINCT bucket_id, similarity(normalized, $1) as sim
         FROM bucket_aliases
         WHERE similarity(normalized, $1) > $2
         ORDER BY sim DESC
         LIMIT 10`,
        [primary, threshold]
    );

    return result.rows.map(r => r.bucket_id);
}

/**
 * Get bucket by ID
 * @param {string} bucketId - Bucket UUID
 * @returns {object|null} Bucket object or null
 */
async function getBucketById(bucketId) {
    const result = await pool.query(
        'SELECT * FROM geo_buckets WHERE id = $1',
        [bucketId]
    );
    return result.rows[0] || null;
}

/**
 * Get all neighboring bucket IDs for given bucket IDs
 * @param {string[]} bucketIds - Array of bucket UUIDs
 * @returns {string[]} Extended array including neighbor bucket IDs
 */
async function getNeighboringBuckets(bucketIds) {
    if (bucketIds.length === 0) return [];

    // Get geohashes for input buckets
    const result = await pool.query(
        `SELECT id, geohash FROM geo_buckets WHERE id = ANY($1)`,
        [bucketIds]
    );

    // Collect all neighbor geohashes
    const neighborHashes = new Set();
    result.rows.forEach(bucket => {
        const neighbors = geohash.getNeighbors(bucket.geohash);
        neighbors.forEach(h => neighborHashes.add(h));
    });

    // Find buckets matching these geohashes
    const neighborResult = await pool.query(
        `SELECT id FROM geo_buckets WHERE geohash = ANY($1)`,
        [Array.from(neighborHashes)]
    );

    return neighborResult.rows.map(r => r.id);
}

/**
 * Get statistics for all geo-buckets
 * @returns {object} Statistics object
 */
async function getStats() {
    const statsQuery = await pool.query(`
        SELECT
            (SELECT COUNT(*) FROM geo_buckets) as total_buckets,
            (SELECT COUNT(*) FROM properties) as total_properties,
            (SELECT COUNT(*) FROM bucket_aliases) as total_aliases
    `);

    const bucketDistribution = await pool.query(`
        SELECT
            gb.id,
            gb.geohash,
            COUNT(p.id) as property_count
        FROM geo_buckets gb
        LEFT JOIN properties p ON p.bucket_id = gb.id
        GROUP BY gb.id, gb.geohash
        ORDER BY property_count DESC
    `);

    const stats = statsQuery.rows[0];

    return {
        total_buckets: parseInt(stats.total_buckets, 10),
        total_properties: parseInt(stats.total_properties, 10),
        total_aliases: parseInt(stats.total_aliases, 10),
        buckets: bucketDistribution.rows.map(b => ({
            id: b.id,
            geohash: b.geohash,
            property_count: parseInt(b.property_count, 10)
        })),
        coverage: {
            average_properties_per_bucket: bucketDistribution.rows.length > 0
                ? (parseInt(stats.total_properties, 10) / bucketDistribution.rows.length).toFixed(2)
                : 0
        }
    };
}

module.exports = {
    findOrCreateBucket,
    addAliasIfNotExists,
    findBucketsByLocation,
    getBucketById,
    getNeighboringBuckets,
    getStats
};
