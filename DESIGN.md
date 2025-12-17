# ExpertListing Geo-Bucket System Design

## Overview

This document outlines the architecture for a location normalization system that groups properties into geo-buckets, ensuring consistent search results regardless of minor variations in location names or coordinates.

## Problem Statement

Users searching for properties in the same area receive inconsistent results because:
1. Location names vary (e.g., "Sangotedo", "Sangotedo, Ajah", "sangotedo lagos")
2. Coordinates for the same neighborhood differ slightly
3. No standardized grouping mechanism exists

## Solution: Geo-Bucket Architecture

### 1. Geo-Bucket Strategy

#### Approach: Geohash-Based Bucketing

I chose **geohash encoding** as the foundation for geo-buckets. A geohash converts latitude/longitude coordinates into a string that represents a rectangular cell on Earth's surface.

**Why Geohash?**
- Hierarchical: Shorter prefixes represent larger areas (precision levels)
- Spatially indexed: Nearby locations share common prefixes
- Database-friendly: String comparison enables efficient indexing
- Language agnostic: Works across any tech stack

**Bucket Definition:**
- Each bucket is defined by a **geohash prefix of length 7**
- This provides approximately **150m x 150m** coverage per bucket
- Neighboring buckets are computed using geohash neighbor algorithms

**Precision Reference:**
| Length | Cell Size (approx) |
|--------|-------------------|
| 4      | 39km x 19.5km     |
| 5      | 4.9km x 4.9km     |
| 6      | 1.2km x 609m      |
| 7      | 153m x 153m       |
| 8      | 38m x 19m         |

For urban property searches, precision 7 strikes a balance between granularity and grouping.

#### Location Name Normalization

In addition to coordinate-based bucketing, we normalize location names:
1. Convert to lowercase
2. Extract canonical location identifiers (e.g., "sangotedo" from "Sangotedo, Ajah Lagos")
3. Store normalized aliases linked to buckets
4. Use trigram similarity for fuzzy matching (handles typos)

### 2. Database Schema

```
┌─────────────────────────────────────────────────────────────────┐
│                        geo_buckets                               │
├─────────────────────────────────────────────────────────────────┤
│ id              UUID PRIMARY KEY                                 │
│ geohash         VARCHAR(12) UNIQUE NOT NULL                     │
│ center_lat      DECIMAL(10,7) NOT NULL                          │
│ center_lng      DECIMAL(10,7) NOT NULL                          │
│ bounds          JSONB (sw_lat, sw_lng, ne_lat, ne_lng)         │
│ created_at      TIMESTAMP DEFAULT NOW()                         │
├─────────────────────────────────────────────────────────────────┤
│ INDEX idx_buckets_geohash ON geohash                            │
└─────────────────────────────────────────────────────────────────┘
          │
          │ 1:N
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     bucket_aliases                               │
├─────────────────────────────────────────────────────────────────┤
│ id              UUID PRIMARY KEY                                 │
│ bucket_id       UUID REFERENCES geo_buckets(id)                 │
│ alias           VARCHAR(255) NOT NULL                           │
│ normalized      VARCHAR(255) NOT NULL                           │
│ created_at      TIMESTAMP DEFAULT NOW()                         │
├─────────────────────────────────────────────────────────────────┤
│ INDEX idx_aliases_normalized ON normalized                      │
│ INDEX idx_aliases_bucket ON bucket_id                           │
│ GIN INDEX idx_aliases_trigram ON normalized gin_trgm_ops        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        properties                                │
├─────────────────────────────────────────────────────────────────┤
│ id              UUID PRIMARY KEY                                 │
│ title           VARCHAR(255) NOT NULL                           │
│ location_name   VARCHAR(255) NOT NULL                           │
│ lat             DECIMAL(10,7) NOT NULL                          │
│ lng             DECIMAL(10,7) NOT NULL                          │
│ price           DECIMAL(15,2)                                   │
│ bedrooms        INTEGER                                         │
│ bathrooms       INTEGER                                         │
│ bucket_id       UUID REFERENCES geo_buckets(id)                 │
│ geohash         VARCHAR(12) NOT NULL                            │
│ created_at      TIMESTAMP DEFAULT NOW()                         │
├─────────────────────────────────────────────────────────────────┤
│ INDEX idx_properties_bucket ON bucket_id                        │
│ INDEX idx_properties_geohash ON geohash                         │
│ INDEX idx_properties_location ON location_name                  │
└─────────────────────────────────────────────────────────────────┘
```

**Key Relationships:**
- `geo_buckets` → `properties`: One bucket contains many properties
- `geo_buckets` → `bucket_aliases`: One bucket has many name aliases
- Properties store their own geohash for direct spatial queries

### 3. Location Matching Logic

#### Step 1: Normalize Input
```
Input: "Sangotedo, Ajah"
  ↓ lowercase
"sangotedo, ajah"
  ↓ extract primary token
"sangotedo"
  ↓ remove special chars
"sangotedo"
```

#### Step 2: Search Strategy (Cascading)

```
1. Exact Match
   SELECT bucket_id FROM bucket_aliases
   WHERE normalized = 'sangotedo'

2. Prefix Match (if no exact)
   SELECT bucket_id FROM bucket_aliases
   WHERE normalized LIKE 'sangotedo%'

3. Trigram Similarity (if no prefix match)
   SELECT bucket_id FROM bucket_aliases
   WHERE similarity(normalized, 'sangotedo') > 0.3
   ORDER BY similarity DESC
   LIMIT 5
```

#### Step 3: Coordinate Proximity Check

When creating properties, if a bucket alias exists but coordinates differ significantly (>500m), we check:
- If within threshold: Assign to existing bucket
- If outside threshold: Create new bucket, potentially a new neighborhood

**Distance Calculation:**
Using Haversine formula to compute distance between coordinates:
```
d = 2r × arcsin(√(sin²((lat2-lat1)/2) + cos(lat1)×cos(lat2)×sin²((lng2-lng1)/2)))
```

### 4. System Flow Diagram

```
                    USER SEARCH REQUEST
                           │
                           ▼
              ┌────────────────────────┐
              │   Input: "Sangotedo"   │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Normalize Location    │
              │  - lowercase           │
              │  - extract tokens      │
              │  - clean special chars │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Search bucket_aliases │
              │  1. Exact match        │
              │  2. Prefix match       │
              │  3. Trigram similarity │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Get Matching Buckets  │
              │  + Neighboring Buckets │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Query Properties      │
              │  WHERE bucket_id IN    │
              │  (matched_buckets)     │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Return Results        │
              │  - Property details    │
              │  - Pagination          │
              └────────────────────────┘


                 PROPERTY CREATION FLOW
                           │
                           ▼
              ┌────────────────────────┐
              │  Input: lat, lng,      │
              │  location_name, etc.   │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Generate Geohash      │
              │  from coordinates      │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Bucket Exists?        │
              │  (by geohash prefix)   │
              └────────────────────────┘
                    │           │
                   YES          NO
                    │           │
                    │           ▼
                    │  ┌────────────────────┐
                    │  │  Create New Bucket │
                    │  │  - Store geohash   │
                    │  │  - Calculate bounds│
                    │  └────────────────────┘
                    │           │
                    ▼           ▼
              ┌────────────────────────┐
              │  Normalize location    │
              │  name and add alias    │
              │  if not exists         │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Insert Property       │
              │  with bucket_id        │
              └────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │  Return Property       │
              └────────────────────────┘
```

## Trade-offs and Considerations

### Chosen Approach: Geohash + Text Normalization

**Pros:**
- Fast bucket assignment (O(1) geohash computation)
- Efficient range queries with geohash prefixes
- Natural clustering of nearby properties
- Handles both coordinate and text-based searches

**Cons:**
- Edge effects at geohash boundaries (mitigated by including neighbors)
- Fixed grid size may not match natural neighborhood boundaries
- Requires PostgreSQL pg_trgm extension for fuzzy matching

### Alternative Approaches Considered

1. **PostGIS ST_DWithin Queries**
   - Direct spatial queries without pre-bucketing
   - Better for dynamic radius searches
   - Higher query cost at scale

2. **H3 Hexagonal Grid (Uber)**
   - More uniform cell sizes than geohash
   - Better neighbor calculations
   - Additional dependency, more complex setup

3. **Quadtree Indexing**
   - Adaptive subdivision based on density
   - Better for non-uniform distributions
   - More complex implementation

## Scaling to 500,000 Properties

### Database Optimizations
1. **Partitioning**: Partition properties table by geohash prefix (first 3-4 chars)
2. **Read Replicas**: Distribute search queries across replicas
3. **Connection Pooling**: Use PgBouncer for connection management

### Caching Strategy
1. **Redis Cache**: Cache bucket → property_ids mappings
2. **Search Cache**: Cache frequent location searches (TTL: 5 minutes)
3. **Alias Cache**: Keep normalized aliases in memory

### Infrastructure
1. **Horizontal Scaling**: Stateless API servers behind load balancer
2. **CDN**: Cache static responses at edge locations
3. **Async Processing**: Queue bulk property imports

### Query Optimization
```sql
-- Ensure compound indexes exist
CREATE INDEX idx_properties_bucket_created
ON properties(bucket_id, created_at DESC);

-- Partial indexes for active properties
CREATE INDEX idx_active_properties
ON properties(bucket_id)
WHERE status = 'active';
```

## Future Improvements

1. **Machine Learning for Name Matching**: Train model on historical search → result mappings
2. **Geocoding Integration**: Auto-correct coordinates using Google/Mapbox geocoding
3. **Dynamic Bucket Sizing**: Adjust bucket precision based on property density
4. **Search Analytics**: Track failed searches to identify missing aliases
5. **Elasticsearch Integration**: Full-text search with geo-filtering for complex queries

## Assumptions

1. All coordinates are in WGS84 (standard GPS format)
2. Properties are primarily in Nigeria (Lagos area based on examples)
3. Search precision of 150m is acceptable for neighborhood matching
4. Users expect near-instant search results (<200ms)
5. Property distribution is relatively uniform within service areas
