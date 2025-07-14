
CREATE TABLE CampData (
  CampId SERIAL PRIMARY KEY,
  Camp_Name TEXT,
  Program_Name TEXT,
  Website TEXT,
  MinAge INTEGER,
  MaxAge INTEGER,
  AgeGroup INTEGER,
  CampType TEXT,
  Duration TEXT,
  MinPrice INT,
  Food_Provided TEXT,
  Address TEXT,
  Town TEXT,
  State TEXT,
  PhoneNumber TEXT,
  Email_Address TEXT,
  ActivitiesOffered TEXT,
  Description TEXT
);


-- Users table: Stores parents and camp organizers
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT UNIQUE,
    role TEXT CHECK (role IN ('Parent', 'Camp Organizer', 'Admin')) NOT NULL,
    password_hash TEXT NOT NULL,
    newsletter_subscription BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table for tracking parents & their children (multiple kids per parent)
CREATE TABLE parents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table for children details (multiple kids per parent)
CREATE TABLE children (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    age INT NOT NULL,
    gender TEXT CHECK (gender IN ('Male', 'Female', 'Non-Binary')),
    allergies TEXT,
    special_needs TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Camp Organizations (groups multiple camps under one entity)
CREATE TABLE parent_search_activity (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    search_query TEXT NOT NULL,
    searched_at TIMESTAMP DEFAULT NOW()
);

-- Table for saving camps (like saving jobs on LinkedIn)
CREATE TABLE saved_camps (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    camp_id INTEGER REFERENCES CampData(CampId) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table for newsletter system (camp recommendations)
CREATE TABLE email_newsletter_subscribers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    last_sent TIMESTAMP DEFAULT NULL
);

-- Table for storing reviews from parents
CREATE TABLE camp_reviews (
    id SERIAL PRIMARY KEY,
    camp_id INTEGER REFERENCES CampData(CampId) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    review TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table for camps to respond to reviews (Only for premium camps)
CREATE TABLE camp_review_responses (
    id SERIAL PRIMARY KEY,
    review_id INTEGER REFERENCES camp_reviews(id) ON DELETE CASCADE,
    camp_id INTEGER REFERENCES CampData(CampId) ON DELETE CASCADE,
    response TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Add authentication fields to users table

ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN auth_provider TEXT CHECK (auth_provider IN ('email', 'google', 'facebook', 'github')) DEFAULT 'email';
ALTER TABLE users ADD COLUMN last_login TIMESTAMP DEFAULT NOW();

-- Create table for user sessions (token-based authentication)
CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    session_token TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create table for user roles and permissions
CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role TEXT CHECK (role IN ('Parent', 'Camp Organizer', 'Admin')) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create table for password reset and verification tokens
CREATE TABLE auth_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    token_type TEXT CHECK (token_type IN ('password_reset', 'email_verification')) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
