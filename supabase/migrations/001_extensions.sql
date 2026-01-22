-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text search
CREATE EXTENSION IF NOT EXISTS "unaccent"; -- For accent-insensitive search

-- Create custom text search configuration for multilingual support
CREATE TEXT SEARCH CONFIGURATION IF NOT EXISTS multilingual (COPY = simple);
