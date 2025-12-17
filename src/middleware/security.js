/**
 * Security Middleware
 *
 * Implements various security measures to protect the API from common attacks.
 */

const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const hpp = require('hpp');

/**
 * Rate limiter for general API requests
 * Prevents brute force and DoS attacks
 */
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
    message: {
        success: false,
        error: 'Too many requests, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false
});

/**
 * Stricter rate limiter for property creation
 * Prevents spam submissions
 */
const createPropertyLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 50, // Limit each IP to 50 property creations per hour
    message: {
        success: false,
        error: 'Too many properties created, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false
});

/**
 * Rate limiter for search endpoint
 * Slightly more generous for search operations
 */
const searchLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 30, // 30 searches per minute per IP
    message: {
        success: false,
        error: 'Too many search requests, please slow down'
    },
    standardHeaders: true,
    legacyHeaders: false
});

/**
 * Helmet configuration for security headers
 */
const helmetConfig = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            objectSrc: ["'none'"],
            upgradeInsecureRequests: []
        }
    },
    crossOriginEmbedderPolicy: false
});

/**
 * Custom sanitization middleware
 * Cleans potential XSS from string inputs
 */
function sanitizeInput(req, res, next) {
    if (req.body) {
        sanitizeObject(req.body);
    }
    if (req.query) {
        sanitizeObject(req.query);
    }
    if (req.params) {
        sanitizeObject(req.params);
    }
    next();
}

/**
 * Recursively sanitize object properties
 * Removes potential XSS vectors from string inputs
 */
function sanitizeObject(obj) {
    for (const key in obj) {
        if (typeof obj[key] === 'string') {
            obj[key] = sanitizeString(obj[key]);
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
            sanitizeObject(obj[key]);
        }
    }
}

/**
 * Sanitize a single string value
 */
function sanitizeString(str) {
    return str
        // Remove script tags
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        // Remove javascript: protocol
        .replace(/javascript:/gi, '')
        // Remove event handlers (onclick, onerror, etc.)
        .replace(/on\w+\s*=/gi, '')
        // Remove data: protocol (can be used for XSS)
        .replace(/data:/gi, '')
        // Remove vbscript: protocol
        .replace(/vbscript:/gi, '')
        // Remove style tags (can contain expressions)
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        // Remove iframe tags
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
        // Remove object tags
        .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
        // Remove embed tags
        .replace(/<embed\b[^>]*>/gi, '')
        // Trim whitespace
        .trim();
}

/**
 * Validate Content-Type for POST/PUT/PATCH requests
 */
function validateContentType(req, res, next) {
    const methodsRequiringBody = ['POST', 'PUT', 'PATCH'];

    if (methodsRequiringBody.includes(req.method)) {
        const contentType = req.headers['content-type'];

        if (!contentType || !contentType.includes('application/json')) {
            return res.status(415).json({
                success: false,
                error: 'Content-Type must be application/json'
            });
        }
    }
    next();
}

/**
 * Log suspicious activity
 */
function logSuspiciousActivity(req, res, next) {
    const suspiciousPatterns = [
        /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,  // SQL injection
        /<script>/i,                         // XSS
        /\.\.\//,                            // Path traversal
        /\$\{/                               // Template injection
    ];

    const checkValue = (value) => {
        if (typeof value === 'string') {
            return suspiciousPatterns.some(pattern => pattern.test(value));
        }
        return false;
    };

    const allValues = [
        ...Object.values(req.query || {}),
        ...Object.values(req.body || {}),
        ...Object.values(req.params || {})
    ];

    const isSuspicious = allValues.some(checkValue);

    if (isSuspicious) {
        console.warn(`[SECURITY] Suspicious request detected from IP: ${req.ip}`);
        console.warn(`[SECURITY] Path: ${req.path}`);
        console.warn(`[SECURITY] Body: ${JSON.stringify(req.body)}`);
        console.warn(`[SECURITY] Query: ${JSON.stringify(req.query)}`);
    }

    next();
}

module.exports = {
    generalLimiter,
    createPropertyLimiter,
    searchLimiter,
    helmetConfig,
    sanitizeInput,
    validateContentType,
    logSuspiciousActivity,
    hpp: hpp()  // HTTP Parameter Pollution protection
};
