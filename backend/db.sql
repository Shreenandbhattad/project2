-- Create PostGIS extension and basic tables
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'user'
);

CREATE TABLE issues (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT,
  status TEXT DEFAULT 'open',
  reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  upvotes INTEGER DEFAULT 0,
  image_path TEXT,
  location GEOMETRY(POINT, 4326),
  created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_issues_location ON issues USING GIST (location);
