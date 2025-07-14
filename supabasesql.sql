-- Users table: Stores parents and camp organizers
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT UNIQUE,
    role TEXT CHECK (role IN ('Parent', 'Camp Organizer', 'Admin')) NOT NULL,
    password_hash TEXT NOT NULL,
    newsletter_subscription BOOLEAN DEFAULT TRUE,
    is_verified BOOLEAN DEFAULT FALSE,
    auth_provider TEXT CHECK (auth_provider IN ('email', 'google', 'facebook', 'github')) DEFAULT 'email',
    last_login TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL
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
CREATE TABLE camp_organizations (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    website_url TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Camps table: Core details of summer camps
CREATE TABLE camps (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER REFERENCES camp_organizations(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT,
    location TEXT NOT NULL,
    activities TEXT[] NOT NULL,
    gender_restriction TEXT CHECK (gender_restriction IN ('Boys Only', 'Girls Only', 'Coed')) NOT NULL,
    duration TEXT NOT NULL,
    price TEXT NOT NULL,
    food TEXT NOT NULL,
    waitlist BOOLEAN DEFAULT FALSE,
    rating NUMERIC(3,1) NOT NULL,
    reviews INTEGER DEFAULT 0,
    testimonial TEXT,
    image TEXT,
    distance TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    age_group TEXT,
    type TEXT,
    capacity INTEGER,
    start_date TEXT,
    end_date TEXT,
    registration_link TEXT,
    transportation_available BOOLEAN DEFAULT FALSE,
    lunch_provided BOOLEAN DEFAULT FALSE,
    after_care_available BOOLEAN DEFAULT FALSE,
    is_premium BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to track multiple locations for a camp
CREATE TABLE camp_locations (
    id SERIAL PRIMARY KEY,
    camp_id INTEGER REFERENCES camps(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    zip_code TEXT,
    country TEXT DEFAULT 'USA',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Camp Programs: Different tracks under a camp (e.g., STEM, Arts, Leadership)
CREATE TABLE camp_programs (
    id SERIAL PRIMARY KEY,
    camp_id INTEGER REFERENCES camps(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    min_age INT NOT NULL,
    max_age INT NOT NULL,
    certification_offered BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table to track yearly camp sessions
CREATE TABLE camp_sessions (
    id SERIAL PRIMARY KEY,
    program_id INTEGER REFERENCES camp_programs(id) ON DELETE CASCADE,
    year INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    session_type TEXT CHECK (session_type IN ('Full-Day', 'Half-Day', 'Extended-Day')) NOT NULL,
    capacity INT NOT NULL,
    spots_left INT DEFAULT NULL,
    waitlist_available BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table for tracking parent search activity
CREATE TABLE parent_search_activity (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    search_query TEXT NOT NULL,
    searched_at TIMESTAMP DEFAULT NOW()
);

-- Table for saving camps
CREATE TABLE saved_camps (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
    camp_id INTEGER REFERENCES camps(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table for newsletter system
CREATE TABLE email_newsletter_subscribers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    last_sent TIMESTAMP DEFAULT NULL
);

-- Table for storing reviews from parents
CREATE TABLE camp_reviews (
    id SERIAL PRIMARY KEY,
    camp_id INTEGER REFERENCES camps(id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    review TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Table for camps to respond to reviews
CREATE TABLE camp_review_responses (
    id SERIAL PRIMARY KEY,
    review_id INTEGER REFERENCES camp_reviews(id) ON DELETE CASCADE,
    camp_id INTEGER REFERENCES camps(id) ON DELETE CASCADE,
    response TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create table for user sessions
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

-- Data from Amplify table
CREATE TABLE DataFromAmplify (
    title TEXT,
    totalScore DOUBLE PRECISION,
    address TEXT,
    "categories/0" TEXT,
    categoryName TEXT,
    city TEXT,
    claimThisBusiness TEXT,
    countryCode TEXT,
    description TEXT,
    locatedIn TEXT,
    "location/lat" DOUBLE PRECISION,
    "location/lng" DOUBLE PRECISION,
    permanentlyClosed TEXT,
    phone TEXT,
    phoneUnformatted BIGINT,
    "placesTags/0/title" TEXT,
    state TEXT,
    street TEXT,
    subTitle TEXT,
    temporarilyClosed TEXT,
    "webResults/0/description" TEXT,
    "webResults/0/displayedUrl" TEXT,
    "webResults/0/title" TEXT,
    "webResults/0/url" TEXT,
    "webResults/1/description" TEXT,
    "webResults/1/displayedUrl" TEXT,
    "webResults/1/title" TEXT,
    "webResults/1/url" TEXT,
    "webResults/2/description" TEXT,
    "webResults/2/displayedUrl" TEXT,
    "webResults/2/title" TEXT,
    "webResults/2/url" TEXT,
    website TEXT
);

-- Middlesex Camps table
CREATE TABLE MiddlesexCamps (
    title TEXT,
    categoryName TEXT,
    address TEXT,
    neighborhood TEXT,
    street TEXT,
    city TEXT,
    postalCode BIGINT,
    state TEXT,
    countryCode TEXT,
    website TEXT,
    phone TEXT,
    phoneUnformatted BIGINT,
    "location/lat" DOUBLE PRECISION,
    "location/lng" DOUBLE PRECISION,
    plusCode TEXT,
    "Camp Type" TEXT,
    Gender TEXT,
    Cost TEXT,
    Activities TEXT,
    "Min Age" BIGINT,
    "Max Age" BIGINT,
    "Min Price" TEXT,
    "Max Price" TEXT,
    "Min week" BIGINT,
    "Extended day" TEXT,
    Transportation TEXT,
    Disability TEXT,
    Description TEXT,
    "Tuition and Registration" TEXT
);

-- Middlesex Markup table
CREATE TABLE MiddlesexMarkUp (
    url TEXT,
    text TEXT
);

-- Create indexes for better query performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_camps_organization_id ON camps(organization_id);
CREATE INDEX idx_camp_locations_camp_id ON camp_locations(camp_id);
CREATE INDEX idx_camp_programs_camp_id ON camp_programs(camp_id);
CREATE INDEX idx_camp_sessions_program_id ON camp_sessions(program_id);
CREATE INDEX idx_saved_camps_parent_id ON saved_camps(parent_id);
CREATE INDEX idx_saved_camps_camp_id ON saved_camps(camp_id);
CREATE INDEX idx_camp_reviews_camp_id ON camp_reviews(camp_id);
CREATE INDEX idx_camp_reviews_parent_id ON camp_reviews(parent_id);
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(token);
CREATE INDEX idx_auth_tokens_user_id ON auth_tokens(user_id);
CREATE INDEX idx_auth_tokens_token ON auth_tokens(token); 