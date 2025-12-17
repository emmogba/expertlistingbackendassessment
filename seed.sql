-- ExpertListing Geo-Bucket System
-- Database Seed Script (SQL Version)
--
-- This script populates the database with test data.
-- Note: The JavaScript seed (npm run seed) is recommended as it
-- properly generates geohashes and bucket assignments.
--
-- Run with: psql -d expertlisting -f seed.sql

-- Clear existing data
DELETE FROM properties;
DELETE FROM bucket_aliases;
DELETE FROM geo_buckets;

-- Insert Sangotedo geo-bucket (geohash precision 7 for lat: 6.4698, lng: 3.6285)
INSERT INTO geo_buckets (id, geohash, center_lat, center_lng, bounds)
VALUES (
    'a0000001-0000-0000-0000-000000000001',
    's1542p8',
    6.4698000,
    3.6285000,
    '{"sw_lat": 6.4691925, "sw_lng": 3.6280823, "ne_lat": 6.4705849, "ne_lng": 3.6294937}'
);

-- Insert Lekki geo-bucket
INSERT INTO geo_buckets (id, geohash, center_lat, center_lng, bounds)
VALUES (
    'a0000002-0000-0000-0000-000000000002',
    's152nh0',
    6.4431000,
    3.4756000,
    '{"sw_lat": 6.4424133, "sw_lng": 3.4748077, "ne_lat": 6.4438057, "ne_lng": 3.4762192}'
);

-- Insert Victoria Island geo-bucket
INSERT INTO geo_buckets (id, geohash, center_lat, center_lng, bounds)
VALUES (
    'a0000003-0000-0000-0000-000000000003',
    's152k8e',
    6.4281000,
    3.4219000,
    '{"sw_lat": 6.4274597, "sw_lng": 3.4211731, "ne_lat": 6.4288521, "ne_lng": 3.4225845}'
);

-- Insert bucket aliases for Sangotedo (location name variations)
INSERT INTO bucket_aliases (bucket_id, alias, normalized)
VALUES
    ('a0000001-0000-0000-0000-000000000001', 'Sangotedo', 'sangotedo'),
    ('a0000001-0000-0000-0000-000000000001', 'Sangotedo, Ajah', 'sangotedo ajah'),
    ('a0000001-0000-0000-0000-000000000001', 'sangotedo lagos', 'sangotedo lagos'),
    ('a0000001-0000-0000-0000-000000000001', 'Sangotedo Estate', 'sangotedo estate');

-- Insert bucket aliases for Lekki
INSERT INTO bucket_aliases (bucket_id, alias, normalized)
VALUES
    ('a0000002-0000-0000-0000-000000000002', 'Lekki Phase 1', 'lekki phase 1'),
    ('a0000002-0000-0000-0000-000000000002', 'Lekki', 'lekki');

-- Insert bucket aliases for Victoria Island
INSERT INTO bucket_aliases (bucket_id, alias, normalized)
VALUES
    ('a0000003-0000-0000-0000-000000000003', 'Victoria Island', 'victoria island'),
    ('a0000003-0000-0000-0000-000000000003', 'VI Lagos', 'vi lagos');

-- Insert test properties - REQUIRED SANGOTEDO TEST CASE
INSERT INTO properties (title, location_name, lat, lng, price, bedrooms, bathrooms, bucket_id, geohash)
VALUES
    -- Sangotedo properties (all should match "sangotedo" search)
    ('3 Bedroom Flat in Sangotedo', 'Sangotedo', 6.4698, 3.6285, 25000000, 3, 2, 'a0000001-0000-0000-0000-000000000001', 's1542p8'),
    ('Luxury Apartment near Shoprite', 'Sangotedo, Ajah', 6.4720, 3.6301, 35000000, 4, 3, 'a0000001-0000-0000-0000-000000000001', 's1542p8'),
    ('Studio Apartment for Rent', 'sangotedo lagos', 6.4705, 3.6290, 800000, 1, 1, 'a0000001-0000-0000-0000-000000000001', 's1542p8'),

    -- Lekki properties
    ('Penthouse with Ocean View', 'Lekki Phase 1', 6.4431, 3.4756, 150000000, 5, 5, 'a0000002-0000-0000-0000-000000000002', 's152nh0'),
    ('2 Bedroom Service Apartment', 'Lekki', 6.4432, 3.4755, 3500000, 2, 2, 'a0000002-0000-0000-0000-000000000002', 's152nh0'),

    -- Victoria Island properties
    ('Executive 3 Bedroom', 'Victoria Island', 6.4281, 3.4219, 80000000, 3, 3, 'a0000003-0000-0000-0000-000000000003', 's152k8e'),
    ('Waterfront Mansion', 'VI Lagos', 6.4275, 3.4222, 500000000, 6, 7, 'a0000003-0000-0000-0000-000000000003', 's152k8e');

-- Verify seed data
SELECT 'Buckets created:' as info, COUNT(*) as count FROM geo_buckets
UNION ALL
SELECT 'Aliases created:', COUNT(*) FROM bucket_aliases
UNION ALL
SELECT 'Properties created:', COUNT(*) FROM properties;

-- Verify Sangotedo test case
SELECT
    'Sangotedo properties:' as test_case,
    COUNT(*) as should_be_3
FROM properties p
JOIN geo_buckets gb ON gb.id = p.bucket_id
JOIN bucket_aliases ba ON ba.bucket_id = gb.id
WHERE ba.normalized LIKE '%sangotedo%';
