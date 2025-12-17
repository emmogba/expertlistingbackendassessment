/**
 * Location Normalizer Tests
 */

const locationNormalizer = require('../src/utils/locationNormalizer');

describe('Location Normalizer', () => {
    describe('normalize', () => {
        it('should convert to lowercase', () => {
            expect(locationNormalizer.normalize('Sangotedo')).toBe('sangotedo');
            expect(locationNormalizer.normalize('SANGOTEDO')).toBe('sangotedo');
        });

        it('should trim whitespace', () => {
            expect(locationNormalizer.normalize('  Sangotedo  ')).toBe('sangotedo');
        });

        it('should handle commas and special characters', () => {
            expect(locationNormalizer.normalize('Sangotedo, Ajah')).toBe('sangotedo ajah');
            expect(locationNormalizer.normalize('Sangotedo-Ajah')).toBe('sangotedo ajah');
        });

        it('should collapse multiple spaces', () => {
            expect(locationNormalizer.normalize('Sangotedo   Lagos')).toBe('sangotedo lagos');
        });

        it('should return empty string for invalid input', () => {
            expect(locationNormalizer.normalize(null)).toBe('');
            expect(locationNormalizer.normalize(undefined)).toBe('');
            expect(locationNormalizer.normalize('')).toBe('');
        });
    });

    describe('extractPrimaryToken', () => {
        it('should extract first meaningful token', () => {
            expect(locationNormalizer.extractPrimaryToken('Sangotedo')).toBe('sangotedo');
            expect(locationNormalizer.extractPrimaryToken('Sangotedo, Ajah')).toBe('sangotedo');
            expect(locationNormalizer.extractPrimaryToken('sangotedo lagos')).toBe('sangotedo');
        });

        it('should skip short tokens', () => {
            expect(locationNormalizer.extractPrimaryToken('VI Lagos')).toBe('lagos');
        });
    });

    describe('extractAllTokens', () => {
        it('should extract all meaningful tokens', () => {
            const tokens = locationNormalizer.extractAllTokens('Sangotedo, Ajah Lagos');

            expect(tokens).toContain('sangotedo');
            expect(tokens).toContain('ajah');
            expect(tokens).toContain('lagos');
        });

        it('should filter out very short tokens', () => {
            const tokens = locationNormalizer.extractAllTokens('A B Sangotedo');

            expect(tokens).not.toContain('a');
            expect(tokens).not.toContain('b');
            expect(tokens).toContain('sangotedo');
        });
    });

    describe('generateSearchVariants', () => {
        it('should generate multiple search variants', () => {
            const variants = locationNormalizer.generateSearchVariants('Sangotedo, Ajah');

            expect(variants).toContain('sangotedo');
            expect(variants).toContain('ajah');
            expect(variants).toContain('sangotedo ajah');
        });
    });

    describe('calculateSimilarity', () => {
        it('should return 1 for identical strings', () => {
            const sim = locationNormalizer.calculateSimilarity('sangotedo', 'sangotedo');
            expect(sim).toBe(1);
        });

        it('should handle case insensitivity', () => {
            const sim = locationNormalizer.calculateSimilarity('Sangotedo', 'sangotedo');
            expect(sim).toBe(1);
        });

        it('should return high similarity for contained strings', () => {
            const sim = locationNormalizer.calculateSimilarity('sangotedo', 'sangotedo lagos');
            expect(sim).toBeGreaterThan(0.7);
        });

        it('should return low similarity for different strings', () => {
            const sim = locationNormalizer.calculateSimilarity('sangotedo', 'lekki');
            expect(sim).toBeLessThan(0.3);
        });

        it('should handle typos with reasonable similarity', () => {
            const sim = locationNormalizer.calculateSimilarity('sangotedo', 'sangotedoo');
            expect(sim).toBeGreaterThan(0.7);
        });
    });
});
