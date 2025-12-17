STAGE 1: ExpertListing Backend Assessment – Geo-Bucket Challenge

USECASE:

On ExpertListing, users searching for properties in the same area sometimes get inconsistent results due to slightly different location names or coordinates in the database.

Scenario: A user searches for “Sangotedo”

Search Input    Result
Sangotedo       0 properties found
Sangotedo       47 properties found

Both searches refer to the same physical area, but one returns no properties while the other returns dozens. This inconsistency happens because properties in the database may have slightly different coordinates or location names, even for the same neighborhood.

The goal is to create a location normalization system using geo-buckets.

This system should:

• Group nearby properties into logical buckets.

• Ensure searches like “Sangotedo”, “sangotedo lagos”, or “Sangotedo, Ajah” return all relevant properties.

• Make search results consistent, reliable, and typo-tolerant.

TASK DESCRIPTION:

You are required to design and implement a backend system that handles properties and location searches using geo-buckets. 

The task has two main parts:
Part 1: System Design (40%)
Create a brief architecture document (DESIGN.md) covering:
1. Geo-Bucket Strategy
    o How nearby locations are grouped.
    o Definition of a bucket (e.g., radius, grid size, or other).
2. Database Schema
    o Tables, key relationships, and indexes.
    o How properties link to buckets.
3. Location Matching Logic
    o How to detect that “Sangotedo”, “sangotedo”, and “Sangotedo, Ajah” refer to the same area.
    o Consider coordinate proximity thresholds and/or string similarity.
4. Diagram
    o Show flow: user search → bucket lookup → property results.
    o ASCII diagrams are acceptable.

Part 2: Core Implementation (60%)

Build a minimal API with the following endpoints:

1. Property Creation
POST /api/properties
• Accepts: title, location_name, lat, lng, price, bedrooms, bathrooms
• Auto-assigns the property to an appropriate geo-bucket.
• Creates a new bucket if none exists.

2. Location Search
GET /api/properties/search?location=sangotedo
• Returns all properties in the area.
• Handles case-insensitive and typo-tolerant matching.
• Uses geo-buckets for efficient lookup instead of scanning the full table.

3. Bucket Stats
GET /api/geo-buckets/stats
• Returns total buckets, properties per bucket, and coverage.

Required Test Case
POST /properties → { location: "Sangotedo", lat: 6.4698, lng: 3.6285 }
POST /properties → { location: "Sangotedo, Ajah", lat: 6.4720, lng: 3.6301 }
POST /properties → { location: "sangotedo lagos", lat: 6.4705, lng: 3.6290 }
GET /properties/search?location=sangotedo
// Should return all 3 properties

Technical Requirements

• Stack: Node.js (Express/Fastify) or Python (Flask/FastAPI)
• Database: PostgreSQL + PostGIS or MongoDB with geo-indexes
• Include database schema/migration files and a seed script with test data (including duplicate Sangotedos).
• Include at least 3 tests proving location matching works.
• Provide a README with setup and run instructions.
• Full CRUD and authentication are not required.

DELIVERABLES
1. DESIGN.md – Architecture document
2. /src – Backend implementation
3. README.md – Setup and run instructions
4. /tests – Test files
5. seed.sql or seed.js – Sample data script

EVALUATION CRITERIA
• Architecture clarity and trade-off discussion (40%)
• Problem-solving and correctness (30%)
• Code quality and maintainability (20%)
• Documentation clarity (10%)

Review Discussion Points
Be ready to discuss:
1. Why you chose this geo-bucket approach.
2. How this system would scale to 500,000 properties.
3. What you would improve with more time.
4. Alternative approaches you considered.

Tips
• Start with the design before coding.
• Keep the solution simple and functional.
• Document assumptions clearly.
• Focus on solving the core problem: location normalization.