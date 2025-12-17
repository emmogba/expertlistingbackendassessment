require('dotenv').config();

module.exports = {
    db: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT, 10) || 5432,
        database: process.env.DB_NAME || 'expertlisting',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || ''
    },
    server: {
        port: parseInt(process.env.PORT, 10) || 3000,
        env: process.env.NODE_ENV || 'development'
    },
    geoBucket: {
        precision: parseInt(process.env.GEOHASH_PRECISION, 10) || 7,
        similarityThreshold: parseFloat(process.env.SEARCH_SIMILARITY_THRESHOLD) || 0.3
    }
};
