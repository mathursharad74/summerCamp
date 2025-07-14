-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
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

-- CampData table
CREATE TABLE campdata (
    campid SERIAL PRIMARY KEY,
    camp_name TEXT,
    program_name TEXT,
    website TEXT,
    minage INTEGER,
    maxage INTEGER,
    agegroup INTEGER,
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

-- Parents table
CREATE TABLE parents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    created_at TIMESTAMP DEFAULT now()
);

-- Children table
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

-- Parent search activity
CREATE TABLE parent_search_activity (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    search_query TEXT NOT NULL,
    searched_at TIMESTAMP DEFAULT now()
);

-- Saved camps
CREATE TABLE saved_camps (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    camp_id INTEGER REFERENCES campdata(campid) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT now()
);

-- Email newsletter subscribers
CREATE TABLE email_newsletter_subscribers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    last_sent TIMESTAMP DEFAULT NULL
);

-- Camp reviews
CREATE TABLE camp_reviews (
    id SERIAL PRIMARY KEY,
    camp_id INTEGER REFERENCES campdata(campid) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    review TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);

-- Camp review responses
CREATE TABLE camp_review_responses (
    id SERIAL PRIMARY KEY,
    review_id INTEGER REFERENCES camp_reviews(id) ON DELETE CASCADE,
    camp_id INTEGER REFERENCES campdata(campid) ON DELETE CASCADE,
    response TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);

-- User sessions
CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    session_token TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT now()
);

-- User roles
CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('Parent', 'Camp Organizer', 'Admin')),
    first_name TEXT,
    last_name TEXT,
    created_at TIMESTAMP DEFAULT now()
);

-- Auth tokens
CREATE TABLE auth_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    token_type TEXT NOT NULL CHECK (token_type IN ('password_reset', 'email_verification')),
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_search_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_camps ENABLE ROW LEVEL SECURITY;
ALTER TABLE camp_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE camp_review_responses ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own data"
    ON users FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own data"
    ON users FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Parents can view their own data"
    ON parents FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Parents can update their own data"
    ON parents FOR UPDATE
    USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_parents_user_id ON parents(user_id);
CREATE INDEX idx_children_parent_id ON children(parent_id);
CREATE INDEX idx_saved_camps_parent_id ON saved_camps(parent_id);
CREATE INDEX idx_saved_camps_camp_id ON saved_camps(camp_id);
CREATE INDEX idx_camp_reviews_camp_id ON camp_reviews(camp_id);
CREATE INDEX idx_camp_reviews_parent_id ON camp_reviews(parent_id);

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO users (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        COALESCE(NEW.raw_user_meta_data->>'role', 'Parent')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user(); 