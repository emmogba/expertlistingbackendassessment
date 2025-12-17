/**
 * Geohash Utility Tests
 */

const geohash = require('../src/utils/geohash');

describe('Geohash Utilities', () => {
    describe('encode', () => {
        it('should encode coordinates to geohash string', () => {
            // Sangotedo coordinates
            const hash = geohash.encode(6.4698, 3.6285);

            expect(typeof hash).toBe('string');
            expect(hash.length).toBe(7); // Default precision
        });

        it('should produce same geohash for nearby coordinates', () => {
            // These coordinates are all in Sangotedo area
            const hash1 = geohash.encode(6.4698, 3.6285);
            const hash2 = geohash.encode(6.4705, 3.6290);

            // At precision 7 (~150m), nearby points should have same or adjacent hash
            expect(hash1.substring(0, 5)).toBe(hash2.substring(0, 5));
        });

        it('should produce different geohash for distant coordinates', () => {
            const sangotedo = geohash.encode(6.4698, 3.6285);
            const lekki = geohash.encode(6.4431, 3.4756);

            expect(sangotedo).not.toBe(lekki);
        });
    });

    describe('decode', () => {
        it('should decode geohash back to coordinates', () => {
            const hash = geohash.encode(6.4698, 3.6285);
            const decoded = geohash.decode(hash);

            expect(decoded).toHaveProperty('lat');
            expect(decoded).toHaveProperty('lng');
            // Decoded coordinates should be close to original (within bucket precision)
            expect(Math.abs(decoded.lat - 6.4698)).toBeLessThan(0.01);
            expect(Math.abs(decoded.lng - 3.6285)).toBeLessThan(0.01);
        });
    });

    describe('getBounds', () => {
        it('should return bounding box for geohash', () => {
            const hash = geohash.encode(6.4698, 3.6285);
            const bounds = geohash.getBounds(hash);

            expect(bounds).toHaveProperty('sw_lat');
            expect(bounds).toHaveProperty('sw_lng');
            expect(bounds).toHaveProperty('ne_lat');
            expect(bounds).toHaveProperty('ne_lng');

            // Southwest should be less than northeast
            expect(bounds.sw_lat).toBeLessThan(bounds.ne_lat);
            expect(bounds.sw_lng).toBeLessThan(bounds.ne_lng);
        });
    });

    describe('getNeighbors', () => {
        it('should return 9 geohashes (center + 8 neighbors)', () => {
            const hash = geohash.encode(6.4698, 3.6285);
            const neighbors = geohash.getNeighbors(hash);

            expect(neighbors).toHaveLength(9);
            expect(neighbors).toContain(hash); // Should include center
        });
    });

    describe('calculateDistance', () => {
        it('should calculate zero distance for same point', () => {
            const distance = geohash.calculateDistance(6.4698, 3.6285, 6.4698, 3.6285);
            expect(distance).toBe(0);
        });

        it('should calculate correct distance between Sangotedo points', () => {
            // Distance between two Sangotedo coordinates
            const distance = geohash.calculateDistance(
                6.4698, 3.6285,
                6.4720, 3.6301
            );

            // Should be approximately 300 meters (nearby points)
            expect(distance).toBeGreaterThan(200);
            expect(distance).toBeLessThan(500);
        });

        it('should calculate larger distance for distant points', () => {
            // Sangotedo to Lekki
            const distance = geohash.calculateDistance(
                6.4698, 3.6285,  // Sangotedo
                6.4431, 3.4756   // Lekki
            );

            // Should be several kilometers
            expect(distance).toBeGreaterThan(15000);
        });
    });

    describe('isWithinThreshold', () => {
        it('should return true for points within threshold', () => {
            const result = geohash.isWithinThreshold(
                6.4698, 3.6285,
                6.4705, 3.6290,
                500 // 500 meters
            );

            expect(result).toBe(true);
        });

        it('should return false for points outside threshold', () => {
            const result = geohash.isWithinThreshold(
                6.4698, 3.6285,  // Sangotedo
                6.4431, 3.4756,  // Lekki
                500
            );

            expect(result).toBe(false);
        });
    });
});
