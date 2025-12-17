# ExpertListing Geo-Bucket API

A location normalization system that groups properties into geo-buckets for consistent search results. This solves the problem of inconsistent property search results when users search for the same area using different location names or when properties have slightly different coordinates.

## Problem Solved

When searching for "Sangotedo", users sometimes get 0 results and other times get 47 results, even though both searches refer to the same physical area. This happens because:

- Properties have different location name formats ("Sangotedo", "Sangotedo, Ajah", "sangotedo lagos")
- Coordinates vary slightly for the same neighborhood

This system ensures all three formats return the same set of properties.

## Architecture Overview

The system uses **geohash-based bucketing** combined with **text normalization**:

1. **Geohash Encoding**: Converts coordinates to a grid-based string identifier (~150m cells)
2. **Bucket Aliases**: Maps location name variations to buckets
3. **Cascading Search**: Exact match → Prefix match → Trigram similarity (handles typos)

See [DESIGN.md](DESIGN.md) for the complete architecture document.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL with `pg_trgm` extension
- **Testing**: Jest + Supertest
- **Security**: Helmet, Rate Limiting, Input Sanitization
- **Containerization**: Docker & Docker Compose

## Prerequisites

- Node.js v18+ (for local development)
- PostgreSQL v16+ with `uuid-ossp` and `pg_trgm` extensions (for local development)
- Docker & Docker Compose (recommended)
- npm or yarn

## Quick Start with Docker (Recommended)

The fastest way to get started is using Docker:

```bash
# Start everything (database + API)
npm run docker:dev

# Or using docker-compose directly
docker-compose -f docker-compose.dev.yml up --build

# Seed the database with test data
npm run docker:seed

# View logs
npm run docker:logs

# Stop containers
npm run docker:dev:down
```

The API will be available at `http://localhost:3000`

## Setup Instructions (Local Development)

### 1. Clone and Install

```bash
cd expertlisting-geo-bucket
npm install
```

### 2. Configure Environment

Copy the example environment file and update with your database credentials:

```bash
cp .env.example .env
```

Edit `.env`:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=expertlisting
DB_USER=postgres
DB_PASSWORD=your_password
PORT=3000
```

### 3. Create Database

```bash
createdb expertlisting
```

Or in PostgreSQL:
```sql
CREATE DATABASE expertlisting;
```

### 4. Run Migrations

```bash
npm run migrate
```

This creates the required tables and indexes.

### 5. Seed Test Data

```bash
npm run seed
```

This populates the database with sample properties including the required Sangotedo test case.

### 6. Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The API will be available at `http://localhost:3000`

## Quick Setup (All-in-One)

```bash
npm install
cp .env.example .env
# Edit .env with your database credentials
npm run setup  # runs migrate + seed
npm run dev
```

## API Endpoints

### Create Property
```http
POST /api/properties
Content-Type: application/json

{
  "title": "3 Bedroom Flat",
  "location_name": "Sangotedo",
  "lat": 6.4698,
  "lng": 3.6285,
  "price": 25000000,
  "bedrooms": 3,
  "bathrooms": 2
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "3 Bedroom Flat",
    "location_name": "Sangotedo",
    "lat": "6.4698000",
    "lng": "3.6285000",
    "bucket": {
      "id": "bucket-uuid",
      "geohash": "s1542p8"
    }
  }
}
```

### Search Properties by Location
```http
GET /api/properties/search?location=sangotedo
```

**Response:**
```json
{
  "success": true,
  "data": {
    "properties": [...],
    "total": 5,
    "buckets_searched": 3,
    "search_term": "sangotedo"
  }
}
```

### Get Bucket Statistics
```http
GET /api/geo-buckets/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total_buckets": 6,
    "total_properties": 16,
    "total_aliases": 14,
    "buckets": [...],
    "coverage": {
      "average_properties_per_bucket": "2.67"
    }
  }
}
```

### Additional Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/properties` | List all properties |
| GET | `/api/properties/:id` | Get property by ID |
| GET | `/api/geo-buckets/:id` | Get bucket by ID |
| GET | `/api/health` | Health check |

## Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage report
npm test -- --coverage

# Run tests in watch mode
npm run test:watch
```

### Test Coverage

The test suite includes:
- Unit tests for geohash utilities
- Unit tests for location normalizer
- Integration tests for API endpoints
- **Required test case**: Searching "sangotedo" returns all 3 Sangotedo properties

## Required Test Case Verification

After seeding, verify the core requirement:

```bash
# Create the three test properties
curl -X POST http://localhost:3000/api/properties \
  -H "Content-Type: application/json" \
  -d '{"title":"P1","location_name":"Sangotedo","lat":6.4698,"lng":3.6285}'

curl -X POST http://localhost:3000/api/properties \
  -H "Content-Type: application/json" \
  -d '{"title":"P2","location_name":"Sangotedo, Ajah","lat":6.4720,"lng":3.6301}'

curl -X POST http://localhost:3000/api/properties \
  -H "Content-Type: application/json" \
  -d '{"title":"P3","location_name":"sangotedo lagos","lat":6.4705,"lng":3.6290}'

# Search should return all 3
curl "http://localhost:3000/api/properties/search?location=sangotedo"
```

## Project Structure

```
├── src/
│   ├── config/          # Configuration
│   ├── controllers/     # Request handlers
│   ├── db/              # Database migrations and pool
│   ├── middleware/      # Validation and error handling
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── utils/           # Geohash and text utilities
│   └── index.js         # App entry point
├── tests/               # Test files
├── DESIGN.md            # Architecture document
├── seed.sql             # SQL seed script
└── README.md            # This file
```

## Design Decisions

### Why Geohash?

- Hierarchical encoding allows precision adjustment
- Nearby coordinates share common prefixes
- Efficient database indexing with string comparisons
- Simple neighbor computation

### Why Trigram Similarity?

- PostgreSQL native extension (no external dependencies)
- Handles typos and partial matches
- Configurable similarity threshold

### Trade-offs

| Decision | Pro | Con |
|----------|-----|-----|
| Fixed bucket size (150m) | Simple, predictable | May not match natural boundaries |
| Text-based aliases | Fast lookup | Requires pre-population |
| Neighbor inclusion | No boundary edge effects | Slightly larger result sets |

## Scaling Considerations

For 500,000+ properties:

1. **Partition tables** by geohash prefix
2. **Add read replicas** for search queries
3. **Cache** bucket → property mappings in Redis
4. **Index optimization** with partial indexes for active properties

See the "Scaling to 500,000 Properties" section in [DESIGN.md](DESIGN.md).

## Security Features

The API implements multiple layers of security:

### Rate Limiting
| Endpoint | Limit | Window |
|----------|-------|--------|
| General API | 100 requests | 15 minutes |
| Property Creation | 50 requests | 1 hour |
| Search | 30 requests | 1 minute |

### Security Headers (Helmet)
- Content Security Policy
- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection
- Strict-Transport-Security

### Input Protection
- **XSS Sanitization**: Strips malicious scripts from input
- **HPP Protection**: Prevents HTTP Parameter Pollution attacks
- **Body Size Limit**: 10KB max to prevent payload attacks
- **Content-Type Validation**: Enforces application/json for POST requests
- **Suspicious Activity Logging**: Logs potential SQL injection, XSS, and path traversal attempts

### SQL Injection Prevention
- Parameterized queries throughout (no string concatenation)
- Input validation on all endpoints

## Docker Deployment

### Development Mode
```bash
# Start with hot-reload
docker-compose -f docker-compose.dev.yml up --build

# Seed database
docker-compose -f docker-compose.dev.yml exec app node src/db/seed.js
```

### Production Mode
```bash
# Build and start in detached mode
docker-compose up --build -d

# View logs
docker-compose logs -f app

# Stop
docker-compose down
```

### Docker Files
| File | Purpose |
|------|---------|
| `Dockerfile` | Production multi-stage build |
| `Dockerfile.dev` | Development with hot-reload |
| `docker-compose.yml` | Production orchestration |
| `docker-compose.dev.yml` | Development orchestration |
| `scripts/init-db.sql` | Database initialization |

### Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | localhost | Database host |
| `DB_PORT` | 5432 | Database port |
| `DB_NAME` | expertlisting | Database name |
| `DB_USER` | postgres | Database user |
| `DB_PASSWORD` | postgres123 | Database password |
| `PORT` | 3000 | API server port |
| `NODE_ENV` | development | Environment mode |
| `GEOHASH_PRECISION` | 7 | Bucket size precision |

## Future Improvements

- Machine learning for location name matching
- Integration with geocoding APIs for coordinate verification
- Dynamic bucket sizing based on property density
- Search analytics to identify missing aliases
- Full-text search with Elasticsearch for complex queries
- JWT authentication for production deployment
- API key management for third-party access
