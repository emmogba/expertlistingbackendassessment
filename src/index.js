/**
 * ExpertListing Geo-Bucket API
 *
 * Main application entry point.
 * Initializes Express server with middleware and routes.
 */

require('dotenv').config();

const express = require('express');
const config = require('./config');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const {
    helmetConfig,
    generalLimiter,
    sanitizeInput,
    validateContentType,
    logSuspiciousActivity,
    hpp
} = require('./middleware/security');

const app = express();

// Trust proxy (needed for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware - applied first
app.use(helmetConfig);              // Security headers
app.use(hpp);                       // Prevent HTTP Parameter Pollution

// Body parsing with size limits
app.use(express.json({ limit: '10kb' }));           // Limit JSON body size
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Security middleware - input processing
app.use(sanitizeInput);             // Clean potential XSS
app.use(logSuspiciousActivity);     // Log suspicious requests

// Rate limiting
app.use('/api', generalLimiter);

// Request logging
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url} - IP: ${req.ip}`);
    next();
});

// Content-Type validation for POST/PUT/PATCH
app.use(validateContentType);

// API Routes
app.use('/api', routes);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        name: 'ExpertListing Geo-Bucket API',
        version: '1.0.0',
        endpoints: {
            health: 'GET /api/health',
            properties: {
                create: 'POST /api/properties',
                search: 'GET /api/properties/search?location=<location>',
                get: 'GET /api/properties/:id',
                list: 'GET /api/properties'
            },
            geoBuckets: {
                stats: 'GET /api/geo-buckets/stats',
                get: 'GET /api/geo-buckets/:id'
            }
        }
    });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const PORT = config.server.port;

if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`
╔═══════════════════════════════════════════════════╗
║   ExpertListing Geo-Bucket API                    ║
║   Running on port ${PORT}                            ║
║   Environment: ${config.server.env.padEnd(18)}      ║
║   Security: Enabled                               ║
╚═══════════════════════════════════════════════════╝
        `);
    });
}

module.exports = app;
