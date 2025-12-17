/**
 * Database Migration Script
 *
 * Creates the required tables and indexes for the geo-bucket system.
 * Run with: npm run migrate
 */

const { Pool } = require('pg');
const config = require('../config');

const pool = new Pool({
    host: config.db.host,
    port: config.db.port,
    database: config.db.database,
    user: config.db.user,
    password: config.db.password
});

const migrations = [
    // Enable required extensions
    `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`,
    `CREATE EXTENSION IF NOT EXISTS "pg_trgm"`,

    // Geo-buckets table
    `CREATE TABLE IF NOT EXISTS geo_buckets (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        geohash VARCHAR(12) UNIQUE NOT NULL,
        center_lat DECIMAL(10, 7) NOT NULL,
        center_lng DECIMAL(10, 7) NOT NULL,
        bounds JSONB,
        created_at TIMESTAMP DEFAULT NOW()
    )`,

    // Bucket aliases table for location name variations
    `CREATE TABLE IF NOT EXISTS bucket_aliases (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        bucket_id UUID NOT NULL REFERENCES geo_buckets(id) ON DELETE CASCADE,
        alias VARCHAR(255) NOT NULL,
        normalized VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
    )`,

    // Properties table
    `CREATE TABLE IF NOT EXISTS properties (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        title VARCHAR(255) NOT NULL,
        location_name VARCHAR(255) NOT NULL,
        lat DECIMAL(10, 7) NOT NULL,
        lng DECIMAL(10, 7) NOT NULL,
        price DECIMAL(15, 2),
        bedrooms INTEGER,
        bathrooms INTEGER,
        bucket_id UUID REFERENCES geo_buckets(id) ON DELETE SET NULL,
        geohash VARCHAR(12) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
    )`,

    // Indexes for geo_buckets
    `CREATE INDEX IF NOT EXISTS idx_buckets_geohash ON geo_buckets(geohash)`,

    // Indexes for bucket_aliases
    `CREATE INDEX IF NOT EXISTS idx_aliases_bucket ON bucket_aliases(bucket_id)`,
    `CREATE INDEX IF NOT EXISTS idx_aliases_normalized ON bucket_aliases(normalized)`,

    // Trigram index for fuzzy text matching
    `CREATE INDEX IF NOT EXISTS idx_aliases_trigram ON bucket_aliases USING GIN (normalized gin_trgm_ops)`,

    // Indexes for properties
    `CREATE INDEX IF NOT EXISTS idx_properties_bucket ON properties(bucket_id)`,
    `CREATE INDEX IF NOT EXISTS idx_properties_geohash ON properties(geohash)`,
    `CREATE INDEX IF NOT EXISTS idx_properties_location ON properties(location_name)`
];

async function migrate() {
    const client = await pool.connect();

    try {
        console.log('Starting database migration...\n');

        for (const sql of migrations) {
            const shortSql = sql.substring(0, 60).replace(/\s+/g, ' ');
            console.log(`Executing: ${shortSql}...`);
            await client.query(sql);
        }

        console.log('\nMigration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Run migration if executed directly
if (require.main === module) {
    migrate()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}

module.exports = { migrate };
