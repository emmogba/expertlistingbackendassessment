/**
 * Geo-Bucket Controller
 *
 * Handles HTTP request/response for geo-bucket endpoints.
 */

const geoBucketService = require('../services/geoBucketService');

/**
 * Get geo-bucket statistics
 * GET /api/geo-buckets/stats
 */
async function getStats(req, res, next) {
    try {
        const stats = await geoBucketService.getStats();

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        next(error);
    }
}

/**
 * Get bucket by ID
 * GET /api/geo-buckets/:id
 */
async function getBucket(req, res, next) {
    try {
        const { id } = req.params;

        const bucket = await geoBucketService.getBucketById(id);

        if (!bucket) {
            return res.status(404).json({
                success: false,
                error: 'Bucket not found'
            });
        }

        res.json({
            success: true,
            data: bucket
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getStats,
    getBucket
};
