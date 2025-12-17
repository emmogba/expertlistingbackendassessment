/**
 * Geohash Utilities
 *
 * Provides functions for encoding coordinates to geohash strings,
 * calculating bounds, and finding neighboring buckets.
 */

const ngeohash = require('ngeohash');
const config = require('../config');

const DEFAULT_PRECISION = config.geoBucket.precision;

/**
 * Encode latitude and longitude to a geohash string
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} precision - Geohash precision (default from config)
 * @returns {string} Geohash string
 */
function encode(lat, lng, precision = DEFAULT_PRECISION) {
    return ngeohash.encode(lat, lng, precision);
}

/**
 * Decode a geohash to latitude and longitude
 * @param {string} hash - Geohash string
 * @returns {object} Object with lat and lng properties
 */
function decode(hash) {
    const decoded = ngeohash.decode(hash);
    return {
        lat: decoded.latitude,
        lng: decoded.longitude
    };
}

/**
 * Get the bounding box for a geohash
 * @param {string} hash - Geohash string
 * @returns {object} Bounds object with sw and ne corners
 */
function getBounds(hash) {
    const bounds = ngeohash.decode_bbox(hash);
    return {
        sw_lat: bounds[0],
        sw_lng: bounds[1],
        ne_lat: bounds[2],
        ne_lng: bounds[3]
    };
}

/**
 * Get all 8 neighboring geohashes plus the center
 * @param {string} hash - Center geohash string
 * @returns {string[]} Array of 9 geohashes (center + 8 neighbors)
 */
function getNeighbors(hash) {
    const neighbors = ngeohash.neighbors(hash);
    return [hash, ...neighbors];
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - First latitude
 * @param {number} lng1 - First longitude
 * @param {number} lat2 - Second latitude
 * @param {number} lng2 - Second longitude
 * @returns {number} Distance in meters
 */
function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000; // Earth radius in meters
    const toRad = (deg) => deg * (Math.PI / 180);

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

/**
 * Check if two coordinates are within a threshold distance
 * @param {number} lat1 - First latitude
 * @param {number} lng1 - First longitude
 * @param {number} lat2 - Second latitude
 * @param {number} lng2 - Second longitude
 * @param {number} thresholdMeters - Distance threshold in meters
 * @returns {boolean} True if within threshold
 */
function isWithinThreshold(lat1, lng1, lat2, lng2, thresholdMeters = 500) {
    const distance = calculateDistance(lat1, lng1, lat2, lng2);
    return distance <= thresholdMeters;
}

module.exports = {
    encode,
    decode,
    getBounds,
    getNeighbors,
    calculateDistance,
    isWithinThreshold,
    DEFAULT_PRECISION
};
