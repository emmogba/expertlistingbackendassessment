/**
 * Database Seed Script
 *
 * Populates the database with test data including the required
 * Sangotedo test case and additional sample properties.
 *
 * Run with: npm run seed
 */

const { Pool } = require('pg');
const config = require('../config');
const geoBucketService = require('../services/geoBucketService');
const propertyService = require('../services/propertyService');

const pool = new Pool({
    host: config.db.host,
    port: config.db.port,
    database: config.db.database,
    user: config.db.user,
    password: config.db.password
});

// Test properties data - includes the required Sangotedo test case
const testProperties = [
    // Required Sangotedo test cases (coordinates in same area but slightly different)
    {
        title: '3 Bedroom Flat in Sangotedo',
        location_name: 'Sangotedo',
        lat: 6.4698,
        lng: 3.6285,
        price: 25000000,
        bedrooms: 3,
        bathrooms: 2
    },
    {
        title: 'Luxury Apartment near Shoprite',
        location_name: 'Sangotedo, Ajah',
        lat: 6.4720,
        lng: 3.6301,
        price: 35000000,
        bedrooms: 4,
        bathrooms: 3
    },
    {
        title: 'Studio Apartment for Rent',
        location_name: 'sangotedo lagos',
        lat: 6.4705,
        lng: 3.6290,
        price: 800000,
        bedrooms: 1,
        bathrooms: 1
    },

    // Additional Sangotedo properties
    {
        title: 'Semi-Detached Duplex',
        location_name: 'Sangotedo Estate',
        lat: 6.4712,
        lng: 3.6278,
        price: 45000000,
        bedrooms: 4,
        bathrooms: 4
    },
    {
        title: 'Mini Flat in Gated Estate',
        location_name: 'Sangotedo Ajah Lagos',
        lat: 6.4695,
        lng: 3.6295,
        price: 1200000,
        bedrooms: 2,
        bathrooms: 1
    },

    // Lekki properties (different area)
    {
        title: 'Penthouse with Ocean View',
        location_name: 'Lekki Phase 1',
        lat: 6.4431,
        lng: 3.4756,
        price: 150000000,
        bedrooms: 5,
        bathrooms: 5
    },
    {
        title: '2 Bedroom Service Apartment',
        location_name: 'Lekki',
        lat: 6.4432,
        lng: 3.4755,
        price: 3500000,
        bedrooms: 2,
        bathrooms: 2
    },
    {
        title: 'Office Space',
        location_name: 'Lekki Phase 1, Lagos',
        lat: 6.4428,
        lng: 3.4760,
        price: 5000000,
        bedrooms: 0,
        bathrooms: 1
    },

    // Victoria Island properties
    {
        title: 'Executive 3 Bedroom',
        location_name: 'Victoria Island',
        lat: 6.4281,
        lng: 3.4219,
        price: 80000000,
        bedrooms: 3,
        bathrooms: 3
    },
    {
        title: 'Waterfront Mansion',
        location_name: 'VI Lagos',
        lat: 6.4275,
        lng: 3.4222,
        price: 500000000,
        bedrooms: 6,
        bathrooms: 7
    },

    // Ikoyi properties
    {
        title: 'Banana Island Luxury Villa',
        location_name: 'Ikoyi',
        lat: 6.4589,
        lng: 3.4381,
        price: 800000000,
        bedrooms: 7,
        bathrooms: 8
    },
    {
        title: 'Serviced 4 Bedroom Apartment',
        location_name: 'Ikoyi Lagos',
        lat: 6.4585,
        lng: 3.4378,
        price: 120000000,
        bedrooms: 4,
        bathrooms: 4
    },

    // Ajah properties (near Sangotedo but different)
    {
        title: 'New Build Terraced House',
        location_name: 'Ajah',
        lat: 6.4654,
        lng: 3.5697,
        price: 28000000,
        bedrooms: 3,
        bathrooms: 3
    },
    {
        title: 'Affordable 2 Bed Flat',
        location_name: 'Ajah Lagos',
        lat: 6.4658,
        lng: 3.5701,
        price: 15000000,
        bedrooms: 2,
        bathrooms: 2
    },

    // Ikeja properties
    {
        title: 'GRA Detached House',
        location_name: 'Ikeja GRA',
        lat: 6.5833,
        lng: 3.3500,
        price: 180000000,
        bedrooms: 5,
        bathrooms: 5
    },
    {
        title: 'Commercial Property',
        location_name: 'Ikeja',
        lat: 6.5830,
        lng: 3.3498,
        price: 250000000,
        bedrooms: 0,
        bathrooms: 2
    }
];

async function clearData() {
    console.log('Clearing existing data...');
    await pool.query('DELETE FROM properties');
    await pool.query('DELETE FROM bucket_aliases');
    await pool.query('DELETE FROM geo_buckets');
    console.log('Data cleared.\n');
}

async function seedProperties() {
    console.log('Seeding properties...\n');

    for (const propertyData of testProperties) {
        try {
            const property = await propertyService.createProperty(propertyData);
            console.log(`Created: "${property.title}" in bucket ${property.bucket.geohash}`);
        } catch (error) {
            console.error(`Failed to create "${propertyData.title}":`, error.message);
        }
    }

    console.log('\nSeeding complete.');
}

async function displayStats() {
    const stats = await geoBucketService.getStats();
    console.log('\n--- Database Statistics ---');
    console.log(`Total Buckets: ${stats.total_buckets}`);
    console.log(`Total Properties: ${stats.total_properties}`);
    console.log(`Total Aliases: ${stats.total_aliases}`);
    console.log(`Avg Properties/Bucket: ${stats.coverage.average_properties_per_bucket}`);

    console.log('\nBucket Distribution:');
    stats.buckets.forEach(b => {
        console.log(`  ${b.geohash}: ${b.property_count} properties`);
    });
}

async function runSeed() {
    try {
        await clearData();
        await seedProperties();
        await displayStats();
    } catch (error) {
        console.error('Seed failed:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

// Run if executed directly
if (require.main === module) {
    runSeed()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}

module.exports = { runSeed, testProperties };
