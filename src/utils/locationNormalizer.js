/**
 * Location Name Normalizer
 *
 * Handles text normalization for location names to enable
 * consistent matching despite variations in user input.
 */

/**
 * Normalize a location string for consistent matching
 * @param {string} location - Raw location string
 * @returns {string} Normalized location string
 */
function normalize(location) {
    if (!location || typeof location !== 'string') {
        return '';
    }

    return location
        .toLowerCase()
        .trim()
        .replace(/[^\w\s]/g, ' ')  // Replace special chars with space
        .replace(/\s+/g, ' ')       // Collapse multiple spaces
        .trim();
}

/**
 * Extract primary location token from a full location string
 * For "Sangotedo, Ajah Lagos" → returns "sangotedo"
 * @param {string} location - Full location string
 * @returns {string} Primary location identifier
 */
function extractPrimaryToken(location) {
    const normalized = normalize(location);
    const tokens = normalized.split(' ');

    // Return first meaningful token (at least 3 chars)
    for (const token of tokens) {
        if (token.length >= 3) {
            return token;
        }
    }

    return tokens[0] || '';
}

/**
 * Extract all meaningful tokens from a location string
 * Useful for building aliases
 * @param {string} location - Full location string
 * @returns {string[]} Array of normalized tokens
 */
function extractAllTokens(location) {
    const normalized = normalize(location);
    return normalized
        .split(' ')
        .filter(token => token.length >= 2);
}

/**
 * Generate search variants for a location
 * @param {string} location - Location string
 * @returns {string[]} Array of search variants
 */
function generateSearchVariants(location) {
    const normalized = normalize(location);
    const primary = extractPrimaryToken(location);
    const tokens = extractAllTokens(location);

    const variants = new Set();
    variants.add(normalized);
    variants.add(primary);

    // Add individual tokens
    tokens.forEach(token => variants.add(token));

    // Add consecutive token pairs
    for (let i = 0; i < tokens.length - 1; i++) {
        variants.add(`${tokens[i]} ${tokens[i + 1]}`);
    }

    return Array.from(variants).filter(v => v.length > 0);
}

/**
 * Calculate similarity score between two strings (simple approach)
 * Returns value between 0 and 1
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} Similarity score
 */
function calculateSimilarity(str1, str2) {
    const s1 = normalize(str1);
    const s2 = normalize(str2);

    if (s1 === s2) return 1;
    if (s1.length === 0 || s2.length === 0) return 0;

    // Check containment
    if (s1.includes(s2) || s2.includes(s1)) {
        return 0.8;
    }

    // Calculate bigram similarity
    const getBigrams = (str) => {
        const bigrams = new Set();
        for (let i = 0; i < str.length - 1; i++) {
            bigrams.add(str.substring(i, i + 2));
        }
        return bigrams;
    };

    const bigrams1 = getBigrams(s1);
    const bigrams2 = getBigrams(s2);

    let intersection = 0;
    bigrams1.forEach(bg => {
        if (bigrams2.has(bg)) intersection++;
    });

    return (2 * intersection) / (bigrams1.size + bigrams2.size);
}

module.exports = {
    normalize,
    extractPrimaryToken,
    extractAllTokens,
    generateSearchVariants,
    calculateSimilarity
};
