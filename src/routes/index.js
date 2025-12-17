/**
 * Route Index
 *
 * Aggregates all route modules and mounts them on the app.
 */

const express = require('express');
const router = express.Router();

const propertyRoutes = require('./propertyRoutes');
const geoBucketRoutes = require('./geoBucketRoutes');

// Mount routes
router.use('/properties', propertyRoutes);
router.use('/geo-buckets', geoBucketRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
