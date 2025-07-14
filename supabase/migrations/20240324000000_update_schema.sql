-- Drop existing tables if they exist
DROP TABLE IF EXISTS auth_tokens CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS camp_review_responses CASCADE;
DROP TABLE IF EXISTS camp_reviews CASCADE;
DROP TABLE IF EXISTS saved_camps CASCADE;
DROP TABLE IF EXISTS email_newsletter_subscribers CASCADE;
DROP TABLE IF EXISTS parent_search_activity CASCADE;
DROP TABLE IF EXISTS children CASCADE;
DROP TABLE IF EXISTS parents CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS campdata CASCADE;

-- Create tables in correct order (dependencies first)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('Parent', 'Camp Organizer', 'Admin')),
    password_hash TEXT NOT NULL,
    newsletter_subscription BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT now(),
    is_verified BOOLEAN DEFAULT false,
    auth_provider TEXT DEFAULT 'email' CHECK (auth_provider IN ('email', 'google', 'facebook', 'github')),
    last_login TIMESTAMP DEFAULT now()
);

CREATE TABLE campdata (
    campid SERIAL PRIMARY KEY,
    camp_name TEXT,
    program_name TEXT,
    website TEXT,
    minage INTEGER,
    maxage INTEGER,
    agegroup TEXT,
    camptype TEXT,
    duration TEXT,
    minprice INTEGER,
    food_provided TEXT,
    address TEXT,
    town TEXT,
    state TEXT,
    phonenumber TEXT,
    email_address TEXT,
    activitiesoffered TEXT,
    description TEXT
);

CREATE TABLE parents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE children (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    age INTEGER NOT NULL,
    gender TEXT CHECK (gender IN ('Male', 'Female', 'Non-Binary')),
    allergies TEXT,
    special_needs TEXT,
    created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE parent_search_activity (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    search_query TEXT NOT NULL,
    searched_at TIMESTAMP DEFAULT now()
);

CREATE TABLE saved_camps (
    id SERIAL PRIMARY KEY,
    userid INTEGER REFERENCES users(id) ON DELETE CASCADE,
    campid INTEGER REFERENCES campdata(campid) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE email_newsletter_subscribers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    last_sent TIMESTAMP DEFAULT NULL
);

CREATE TABLE camp_reviews (
    id SERIAL PRIMARY KEY,
    campid INTEGER REFERENCES campdata(campid) ON DELETE CASCADE,
    userid INTEGER REFERENCES users(id) ON DELETE SET NULL,
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    review TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP,
    is_flagged BOOLEAN DEFAULT false,
    is_deleted BOOLEAN DEFAULT false
);

CREATE TABLE camp_review_responses (
    id SERIAL PRIMARY KEY,
    review_id INTEGER REFERENCES camp_reviews(id) ON DELETE CASCADE,
    camp_id INTEGER REFERENCES campdata(campid) ON DELETE CASCADE,
    response TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT now().
);

CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    session_token TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('Parent', 'Camp Organizer', 'Admin')),
    first_name TEXT,
    last_name TEXT,
    created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE auth_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    token_type TEXT NOT NULL CHECK (token_type IN ('password_reset', 'email_verification')),
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_parents_user_id ON parents(user_id);
CREATE INDEX idx_children_parent_id ON children(parent_id);
CREATE INDEX idx_camp_reviews_camp_id ON camp_reviews(camp_id);
CREATE INDEX idx_camp_reviews_parent_id ON camp_reviews(parent_id);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_search_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_camps ENABLE ROW LEVEL SECURITY;
ALTER TABLE camp_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE camp_review_responses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own data"
    ON users FOR SELECT
    USING (auth.uid()::text = id::text);

CREATE POLICY "Users can update their own data"
    ON users FOR UPDATE
    USING (auth.uid()::text = id::text);

CREATE POLICY "Parents can view their own data"
    ON parents FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Parents can update their own data"
    ON parents FOR UPDATE
    USING (auth.uid()::text = user_id::text); 