/**
 * API Integration Tests
 *
 * Tests the complete API flow including the required Sangotedo test case.
 * These tests require a running PostgreSQL database.
 */

const request = require('supertest');
const app = require('../src/index');
const pool = require('../src/db/pool');

describe('Property API', () => {
    // Clean up database before tests
    beforeAll(async () => {
        await pool.query('DELETE FROM properties');
        await pool.query('DELETE FROM bucket_aliases');
        await pool.query('DELETE FROM geo_buckets');
    });

    // Clean up after all tests
    afterAll(async () => {
        await pool.end();
    });

    describe('POST /api/properties', () => {
        it('should create a property and assign it to a bucket', async () => {
            const response = await request(app)
                .post('/api/properties')
                .send({
                    title: '3 Bedroom Flat in Sangotedo',
                    location_name: 'Sangotedo',
                    lat: 6.4698,
                    lng: 3.6285,
                    price: 25000000,
                    bedrooms: 3,
                    bathrooms: 2
                });

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveProperty('id');
            expect(response.body.data).toHaveProperty('bucket');
            expect(response.body.data.bucket).toHaveProperty('geohash');
        });

        it('should validate required fields', async () => {
            const response = await request(app)
                .post('/api/properties')
                .send({
                    title: 'Test Property'
                    // Missing required fields
                });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.errors).toBeDefined();
        });

        it('should validate coordinate ranges', async () => {
            const response = await request(app)
                .post('/api/properties')
                .send({
                    title: 'Invalid Property',
                    location_name: 'Somewhere',
                    lat: 91, // Invalid latitude
                    lng: 3.6285
                });

            expect(response.status).toBe(400);
        });
    });

    describe('Location Matching - Required Test Case', () => {
        beforeAll(async () => {
            // Clear existing data
            await pool.query('DELETE FROM properties');
            await pool.query('DELETE FROM bucket_aliases');
            await pool.query('DELETE FROM geo_buckets');

            // Create the three required test properties
            const testProperties = [
                {
                    title: 'Property 1',
                    location_name: 'Sangotedo',
                    lat: 6.4698,
                    lng: 3.6285,
                    price: 25000000,
                    bedrooms: 3,
                    bathrooms: 2
                },
                {
                    title: 'Property 2',
                    location_name: 'Sangotedo, Ajah',
                    lat: 6.4720,
                    lng: 3.6301,
                    price: 35000000,
                    bedrooms: 4,
                    bathrooms: 3
                },
                {
                    title: 'Property 3',
                    location_name: 'sangotedo lagos',
                    lat: 6.4705,
                    lng: 3.6290,
                    price: 800000,
                    bedrooms: 1,
                    bathrooms: 1
                }
            ];

            for (const property of testProperties) {
                await request(app)
                    .post('/api/properties')
                    .send(property);
            }
        });

        it('should return all 3 Sangotedo properties when searching "sangotedo"', async () => {
            const response = await request(app)
                .get('/api/properties/search')
                .query({ location: 'sangotedo' });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.properties).toHaveLength(3);
        });

        it('should return all 3 properties when searching "Sangotedo" (case insensitive)', async () => {
            const response = await request(app)
                .get('/api/properties/search')
                .query({ location: 'Sangotedo' });

            expect(response.status).toBe(200);
            expect(response.body.data.properties).toHaveLength(3);
        });

        it('should return all 3 properties when searching "sangotedo lagos"', async () => {
            const response = await request(app)
                .get('/api/properties/search')
                .query({ location: 'sangotedo lagos' });

            expect(response.status).toBe(200);
            expect(response.body.data.properties.length).toBeGreaterThanOrEqual(3);
        });

        it('should return all 3 properties when searching "Sangotedo, Ajah"', async () => {
            const response = await request(app)
                .get('/api/properties/search')
                .query({ location: 'Sangotedo, Ajah' });

            expect(response.status).toBe(200);
            expect(response.body.data.properties.length).toBeGreaterThanOrEqual(3);
        });
    });

    describe('GET /api/properties/search', () => {
        it('should require location parameter', async () => {
            const response = await request(app)
                .get('/api/properties/search');

            expect(response.status).toBe(400);
            expect(response.body.error).toBeDefined();
        });

        it('should return empty array for non-existent location', async () => {
            const response = await request(app)
                .get('/api/properties/search')
                .query({ location: 'nonexistentlocation12345' });

            expect(response.status).toBe(200);
            expect(response.body.data.properties).toHaveLength(0);
        });
    });

    describe('GET /api/geo-buckets/stats', () => {
        it('should return bucket statistics', async () => {
            const response = await request(app)
                .get('/api/geo-buckets/stats');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveProperty('total_buckets');
            expect(response.body.data).toHaveProperty('total_properties');
            expect(response.body.data).toHaveProperty('total_aliases');
            expect(response.body.data).toHaveProperty('buckets');
            expect(response.body.data).toHaveProperty('coverage');
        });
    });

    describe('GET /api/health', () => {
        it('should return health status', async () => {
            const response = await request(app)
                .get('/api/health');

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('ok');
        });
    });
});
