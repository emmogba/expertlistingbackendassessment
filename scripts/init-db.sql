-- Database Initialization Script
-- Runs automatically when PostgreSQL container starts for the first time

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create geo_buckets table
CREATE TABLE IF NOT EXISTS geo_buckets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    geohash VARCHAR(12) UNIQUE NOT NULL,
    center_lat DECIMAL(10, 7) NOT NULL,
    center_lng DECIMAL(10, 7) NOT NULL,
    bounds JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create bucket_aliases table
CREATE TABLE IF NOT EXISTS bucket_aliases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    bucket_id UUID NOT NULL REFERENCES geo_buckets(id) ON DELETE CASCADE,
    alias VARCHAR(255) NOT NULL,
    normalized VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create properties table
CREATE TABLE IF NOT EXISTS properties (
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
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_buckets_geohash ON geo_buckets(geohash);
CREATE INDEX IF NOT EXISTS idx_aliases_bucket ON bucket_aliases(bucket_id);
CREATE INDEX IF NOT EXISTS idx_aliases_normalized ON bucket_aliases(normalized);
CREATE INDEX IF NOT EXISTS idx_aliases_trigram ON bucket_aliases USING GIN (normalized gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_properties_bucket ON properties(bucket_id);
CREATE INDEX IF NOT EXISTS idx_properties_geohash ON properties(geohash);
CREATE INDEX IF NOT EXISTS idx_properties_location ON properties(location_name);

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'Database initialization completed successfully';
END $$;
