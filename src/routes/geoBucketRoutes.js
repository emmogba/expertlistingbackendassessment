/**
 * Geo-Bucket Routes
 *
 * Defines all geo-bucket related API endpoints.
 */

const express = require('express');
const router = express.Router();
const geoBucketController = require('../controllers/geoBucketController');

// GET /api/geo-buckets/stats - Get bucket statistics
router.get('/stats', geoBucketController.getStats);

// GET /api/geo-buckets/:id - Get bucket by ID
router.get('/:id', geoBucketController.getBucket);

module.exports = router;
