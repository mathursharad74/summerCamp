-- Dummy data for Supabase schema
-- This file contains INSERT statements for all tables in the schema

-- Insert users (parents, camp organizers, admin)
INSERT INTO users (full_name, email, phone, role, password_hash, newsletter_subscription, is_verified, auth_provider)
VALUES 
  ('Sarah Johnson', 'sarah.johnson@example.com', '(555) 123-4567', 'Parent', '$2a$10$rJJEZWMvXrXhRRUFujNBkO1mJ2HAIGhQyeg6Lq.DhAYJMvZJ2m2S2', TRUE, TRUE, 'email'),
  ('Michael Rodriguez', 'michael.r@example.com', '(555) 234-5678', 'Parent', '$2a$10$8KvTkwJEMxm4QQXWNDUcUeYyPKCgjvEQQJFBk8AzuLxKhQ9g3Aeq6', TRUE, TRUE, 'google'),
  ('Jennifer Lee', 'jennifer.lee@example.com', '(555) 345-6789', 'Parent', '$2a$10$pXdGtm4vHKxS5eCnXUwVZOJ8dIxmFvgS1PgL1UgM2Z5QR1FvW0iLW', FALSE, TRUE, 'email'),
  ('David Wilson', 'david.wilson@example.com', '(555) 456-7890', 'Parent', '$2a$10$3JqHzmcMQMGHQpJ5WQlGJeB5MqMVgQwwi3XbT8GZSbP.LFcwEPBJO', TRUE, TRUE, 'email'),
  ('Camp Wilderness LLC', 'info@campwilderness.example.com', '(555) 567-8901', 'Camp Organizer', '$2a$10$QZfYQj8Y5JKO8bUZQvRRn.9HYq9l1yVl4jGUyx.q0Yl7VW1MJlOZW', TRUE, TRUE, 'email'),
  ('Adventure Time Camps', 'contact@adventuretime.example.com', '(555) 678-9012', 'Camp Organizer', '$2a$10$7KJfm1ooKZ9p.Z7XMDjRYeYA.rUHQGQf.oTAVGq0KHKwl5W9Vj5Hy', TRUE, TRUE, 'email'),
  ('Creative Kids Inc', 'admin@creativekids.example.com', '(555) 789-0123', 'Camp Organizer', '$2a$10$LmQzwQJ.JYVfOP9Qz7kE8.HT.7hLGd3z.UGJxhDQFVMFgDvqfey1C', TRUE, TRUE, 'email'),
  ('Sports Academy', 'info@sportsacademy.example.com', '(555) 890-1234', 'Camp Organizer', '$2a$10$rNzWPVZxGS.to1WJ3QyDT.RhiSCNBmBK0zrDQJELzn9uqVJHNLC0e', TRUE, TRUE, 'email'),
  ('System Admin', 'admin@summercamp.example.com', '(555) 901-2345', 'Admin', '$2a$10$8KvTkwJEMxm4QQXWNDUcUeYyPKCgjvEQQJFBk8AzuLxKhQ9g3Aeq6', TRUE, TRUE, 'email');

-- Insert parent profiles
INSERT INTO parents (user_id, address, city, state, zip_code)
VALUES 
  (1, '123 Oak Street', 'San Francisco', 'CA', '94110'),
  (2, '456 Pine Avenue', 'Oakland', 'CA', '94612'),
  (3, '789 Maple Boulevard', 'San Jose', 'CA', '95123'),
  (4, '101 Cedar Lane', 'Palo Alto', 'CA', '94301');

-- Insert children
INSERT INTO children (parent_id, full_name, age, gender, allergies, special_needs)
VALUES 
  (1, 'Emma Johnson', 8, 'Female', 'Peanuts', NULL),
  (1, 'Noah Johnson', 10, 'Male', NULL, NULL),
  (2, 'Olivia Rodriguez', 7, 'Female', 'Dairy', NULL),
  (2, 'Liam Rodriguez', 12, 'Male', NULL, NULL),
  (3, 'Ava Lee', 9, 'Female', NULL, 'ADHD'),
  (4, 'William Wilson', 11, 'Male', 'Gluten', NULL),
  (4, 'Sophia Wilson', 6, 'Female', NULL, NULL);

-- Insert camp organizations
INSERT INTO camp_organizations (name, website_url)
VALUES 
  ('Wilderness Adventures Group', 'https://wildernessadventures.example.com'),
  ('Adventure Time Inc', 'https://adventuretime.example.com'),
  ('Creative Learning Collective', 'https://creativelearning.example.com'),
  ('Sports Academy International', 'https://sportsacademy.example.com');

-- Insert camps
INSERT INTO camps (
  organization_id, name, description, location, activities, gender_restriction, 
  duration, price, food, waitlist, rating, reviews, testimonial, image, 
  distance, phone, email, website, age_group, type, capacity, 
  start_date, end_date, registration_link, transportation_available, 
  lunch_provided, after_care_available, is_premium
)
VALUES 
  (
    1, 'Wilderness Explorer Camp', 
    'An immersive outdoor experience for children to connect with nature and learn survival skills.', 
    'Yosemite National Park, CA', 
    ARRAY['Hiking', 'Camping Skills', 'Nature Walks', 'Wildlife Observation', 'Survival Skills'], 
    'Coed', '2 weeks', '$1,500', 'All meals included, accommodates dietary restrictions', 
    FALSE, 4.8, 124, 
    'My child had an amazing time at Wilderness Explorer Camp! They learned so much about nature and made great friends.', 
    'https://example.com/images/wilderness-camp.jpg', 
    '120 miles', '(555) 123-4567', 'info@wildernessexplorer.example.com', 
    'https://wildernessexplorer.example.com', '8-12 years', 'Overnight Camps', 
    50, 'June 15, 2025', 'June 29, 2025', 
    'https://wildernessexplorer.example.com/register', 
    TRUE, TRUE, FALSE, TRUE
  ),
  (
    1, 'Mountain Trekkers', 
    'A challenging adventure camp focused on mountain hiking and exploration.', 
    'Sierra Nevada Mountains, CA', 
    ARRAY['Mountain Hiking', 'Rock Climbing', 'Map Reading', 'Campfire Cooking'], 
    'Coed', '1 week', '$950', 'All meals included, high-energy trail food', 
    TRUE, 4.7, 89, 
    'The Mountain Trekkers program pushed my son to achieve things he never thought possible. Highly recommended!', 
    'https://example.com/images/mountain-trekkers.jpg', 
    '150 miles', '(555) 234-5678', 'trek@wildernessexplorer.example.com', 
    'https://wildernessexplorer.example.com/trekkers', '12-16 years', 'Overnight Camps', 
    30, 'July 10, 2025', 'July 17, 2025', 
    'https://wildernessexplorer.example.com/trekkers/register', 
    TRUE, TRUE, FALSE, FALSE
  ),
  (
    2, 'Aqua Adventures', 
    'A fun-filled week of water activities for kids and teens.', 
    'Lake Tahoe, CA', 
    ARRAY['Swimming', 'Kayaking', 'Paddle Boarding', 'Water Safety', 'Fishing'], 
    'Coed', '1 week', '$1,100', 'Breakfast and lunch included, snacks provided', 
    FALSE, 4.6, 76, 
    'The instructors at Aqua Adventures were fantastic. My kids improved their swimming skills and had a blast!', 
    'https://example.com/images/aqua-adventures.jpg', 
    '180 miles', '(555) 345-6789', 'aqua@adventuretime.example.com', 
    'https://adventuretime.example.com/aqua', '7-14 years', 'Day Camps', 
    40, 'July 5, 2025', 'July 12, 2025', 
    'https://adventuretime.example.com/aqua/register', 
    TRUE, TRUE, TRUE, FALSE
  ),
  (
    2, 'Adventure Challenge', 
    'A high-energy camp focused on outdoor challenges and team building.', 
    'Redwood City, CA', 
    ARRAY['Obstacle Courses', 'Team Challenges', 'Zip Lines', 'Problem Solving Games'], 
    'Coed', '2 weeks', '$1,300', 'Lunch and snacks included', 
    FALSE, 4.9, 112, 
    'Adventure Challenge was the highlight of my daughter''s summer. She gained confidence and made lifelong friends.', 
    'https://example.com/images/adventure-challenge.jpg', 
    '25 miles', '(555) 456-7890', 'challenge@adventuretime.example.com', 
    'https://adventuretime.example.com/challenge', '10-15 years', 'Day Camps', 
    45, 'June 20, 2025', 'July 4, 2025', 
    'https://adventuretime.example.com/challenge/register', 
    TRUE, TRUE, TRUE, TRUE
  ),
  (
    3, 'Creative Arts Studio', 
    'A specialized program for children to explore and develop their creative talents.', 
    'San Francisco, CA', 
    ARRAY['Painting', 'Pottery', 'Drama', 'Music', 'Digital Art'], 
    'Coed', '3 weeks', '$2,100', 'Organic meals, vegan options available', 
    TRUE, 4.9, 156, 
    'Creative Arts Studio unleashed my daughter''s artistic potential. The variety of activities kept her engaged all summer.', 
    'https://example.com/images/creative-arts.jpg', 
    '5 miles', '(555) 567-8901', 'arts@creativelearning.example.com', 
    'https://creativelearning.example.com/arts', '6-16 years', 'Day Camps', 
    35, 'June 1, 2025', 'June 22, 2025', 
    'https://creativelearning.example.com/arts/register', 
    FALSE, TRUE, TRUE, TRUE
  ),
  (
    3, 'Young Filmmakers Workshop', 
    'An intensive program where kids learn to write, direct, and produce their own short films.', 
    'Berkeley, CA', 
    ARRAY['Screenwriting', 'Directing', 'Cinematography', 'Editing', 'Acting'], 
    'Coed', '2 weeks', '$1,800', 'Lunch and snacks included', 
    FALSE, 4.8, 68, 
    'My son created an amazing short film and learned so much about the filmmaking process. The instructors were industry professionals!', 
    'https://example.com/images/filmmakers.jpg', 
    '15 miles', '(555) 678-9012', 'film@creativelearning.example.com', 
    'https://creativelearning.example.com/film', '12-17 years', 'Day Camps', 
    20, 'July 15, 2025', 'July 29, 2025', 
    'https://creativelearning.example.com/film/register', 
    FALSE, TRUE, TRUE, FALSE
  ),
  (
    4, 'Sports Mania', 
    'A multi-sport camp focusing on improving skills and fostering teamwork.', 
    'San Jose, CA', 
    ARRAY['Soccer', 'Basketball', 'Baseball', 'Volleyball', 'Flag Football'], 
    'Coed', '2 weeks', '$1,400', 'Lunch and healthy snacks provided', 
    FALSE, 4.7, 142, 
    'Sports Mania was perfect for my active son. He improved his skills in multiple sports and made great friends.', 
    'https://example.com/images/sports-mania.jpg', 
    '40 miles', '(555) 789-0123', 'sports@sportsacademy.example.com', 
    'https://sportsacademy.example.com/mania', '8-14 years', 'Day Camps', 
    60, 'July 5, 2025', 'July 19, 2025', 
    'https://sportsacademy.example.com/mania/register', 
    TRUE, TRUE, TRUE, FALSE
  ),
  (
    4, 'Tennis Academy', 
    'An intensive tennis program for players of all skill levels.', 
    'Palo Alto, CA', 
    ARRAY['Tennis Fundamentals', 'Serving Techniques', 'Match Strategy', 'Conditioning'], 
    'Coed', '1 week', '$950', 'Lunch included', 
    FALSE, 4.8, 95, 
    'The coaches at Tennis Academy were outstanding. My daughter''s serve improved dramatically in just one week!', 
    'https://example.com/images/tennis-academy.jpg', 
    '20 miles', '(555) 890-1234', 'tennis@sportsacademy.example.com', 
    'https://sportsacademy.example.com/tennis', '10-16 years', 'Day Camps', 
    24, 'June 10, 2025', 'June 17, 2025', 
    'https://sportsacademy.example.com/tennis/register', 
    FALSE, TRUE, FALSE, TRUE
  );

-- Insert camp locations
INSERT INTO camp_locations (camp_id, address, city, state, zip_code, country)
VALUES 
  (1, '123 Wilderness Road', 'Yosemite', 'CA', '95389', 'USA'),
  (2, '456 Mountain Trail', 'Truckee', 'CA', '96161', 'USA'),
  (3, '789 Lakeside Drive', 'South Lake Tahoe', 'CA', '96150', 'USA'),
  (4, '101 Adventure Way', 'Redwood City', 'CA', '94063', 'USA'),
  (5, '202 Arts Avenue', 'San Francisco', 'CA', '94110', 'USA'),
  (6, '303 Film Street', 'Berkeley', 'CA', '94704', 'USA'),
  (7, '404 Sports Boulevard', 'San Jose', 'CA', '95123', 'USA'),
  (8, '505 Tennis Court', 'Palo Alto', 'CA', '94301', 'USA');

-- Insert camp programs
INSERT INTO camp_programs (camp_id, name, description, min_age, max_age, certification_offered)
VALUES 
  (1, 'Junior Explorers', 'Introduction to wilderness skills for younger campers', 8, 10, FALSE),
  (1, 'Senior Explorers', 'Advanced wilderness skills for older campers', 11, 12, TRUE),
  (2, 'Mountain Adventurers', 'Basic mountain trekking and survival skills', 12, 14, FALSE),
  (2, 'Peak Climbers', 'Advanced mountain exploration for experienced teens', 15, 16, TRUE),
  (3, 'Water Wonders', 'Introductory water activities for younger children', 7, 10, FALSE),
  (3, 'Aqua Masters', 'Advanced water sports for older children', 11, 14, TRUE),
  (4, 'Team Challengers', 'Team-based adventure challenges', 10, 15, FALSE),
  (5, 'Creative Beginnings', 'Introduction to various art forms for younger children', 6, 9, FALSE),
  (5, 'Advanced Studio', 'Focused art instruction for older children', 10, 16, FALSE),
  (6, 'Film Fundamentals', 'Introduction to basic filmmaking concepts', 12, 14, FALSE),
  (6, 'Director''s Cut', 'Advanced filmmaking for aspiring directors', 15, 17, TRUE),
  (7, 'Multi-Sport Fundamentals', 'Introduction to various sports', 8, 11, FALSE),
  (7, 'Advanced Athletics', 'Focused sports training for older children', 12, 14, FALSE),
  (8, 'Tennis Basics', 'Introduction to tennis fundamentals', 10, 13, FALSE),
  (8, 'Competitive Tennis', 'Advanced tennis training for competitive players', 14, 16, TRUE);

-- Insert camp sessions
INSERT INTO camp_sessions (program_id, year, start_date, end_date, session_type, capacity, spots_left, waitlist_available)
VALUES 
  (1, 2025, '2025-06-15', '2025-06-29', 'Full-Day', 25, 10, TRUE),
  (2, 2025, '2025-06-15', '2025-06-29', 'Full-Day', 25, 5, TRUE),
  (3, 2025, '2025-07-10', '2025-07-17', 'Full-Day', 15, 3, TRUE),
  (4, 2025, '2025-07-10', '2025-07-17', 'Full-Day', 15, 0, TRUE),
  (5, 2025, '2025-07-05', '2025-07-12', 'Full-Day', 20, 8, FALSE),
  (6, 2025, '2025-07-05', '2025-07-12', 'Full-Day', 20, 5, FALSE),
  (7, 2025, '2025-06-20', '2025-07-04', 'Full-Day', 45, 15, FALSE),
  (8, 2025, '2025-06-01', '2025-06-22', 'Half-Day', 20, 0, TRUE),
  (9, 2025, '2025-06-01', '2025-06-22', 'Full-Day', 15, 0, TRUE),
  (10, 2025, '2025-07-15', '2025-07-29', 'Full-Day', 10, 2, FALSE),
  (11, 2025, '2025-07-15', '2025-07-29', 'Full-Day', 10, 0, TRUE),
  (12, 2025, '2025-07-05', '2025-07-19', 'Full-Day', 30, 10, FALSE),
  (13, 2025, '2025-07-05', '2025-07-19', 'Full-Day', 30, 5, FALSE),
  (14, 2025, '2025-06-10', '2025-06-17', 'Half-Day', 12, 4, FALSE),
  (15, 2025, '2025-06-10', '2025-06-17', 'Full-Day', 12, 0, TRUE);

-- Insert parent search activity
INSERT INTO parent_search_activity (parent_id, search_query)
VALUES 
  (1, 'summer camps near San Francisco'),
  (1, 'art camps for kids'),
  (2, 'sports camps Bay Area'),
  (2, 'swimming lessons for children'),
  (3, 'overnight camps California'),
  (3, 'STEM summer programs'),
  (4, 'tennis camps for beginners'),
  (4, 'wilderness camps for kids');

-- Insert saved camps
INSERT INTO saved_camps (parent_id, camp_id)
VALUES 
  (1, 5), -- Sarah saved Creative Arts Studio
  (1, 6), -- Sarah saved Young Filmmakers Workshop
  (2, 7), -- Michael saved Sports Mania
  (2, 3), -- Michael saved Aqua Adventures
  (3, 1), -- Jennifer saved Wilderness Explorer Camp
  (4, 8); -- David saved Tennis Academy

-- Insert email newsletter subscribers
INSERT INTO email_newsletter_subscribers (user_id)
VALUES 
  (1), -- Sarah
  (2), -- Michael
  (4), -- David
  (5), -- Camp Wilderness
  (6), -- Adventure Time Camps
  (7), -- Creative Kids Inc
  (8); -- Sports Academy

-- Insert camp reviews
INSERT INTO camp_reviews (camp_id, parent_id, rating, review)
VALUES 
  (1, 3, 5, 'Wilderness Explorer Camp was an incredible experience for my daughter. The counselors were knowledgeable and caring, and she came home with amazing stories about wildlife and nature. Highly recommended!'),
  (3, 2, 5, 'My kids had a blast at Aqua Adventures! They improved their swimming skills and tried kayaking for the first time. The staff was attentive and safety-conscious.'),
  (5, 1, 5, 'Creative Arts Studio was perfect for my artistic daughter. She explored different mediums and came home with beautiful creations. The instructors were patient and encouraging.'),
  (7, 2, 4, 'Sports Mania offered a great variety of activities. My son particularly enjoyed the basketball and soccer sessions. Would have given 5 stars but the groups were a bit large.'),
  (8, 4, 5, 'Tennis Academy exceeded our expectations. The coaches were professional and attentive, and my daughter''s skills improved dramatically in just one week.'),
  (1, 4, 4, 'Great camp overall. My son enjoyed the hiking and survival skills. The only downside was the long drive to get there.'),
  (4, 1, 5, 'Adventure Challenge was the highlight of my son''s summer! He gained confidence and made new friends. The obstacle courses were his favorite part.'),
  (6, 3, 4, 'Young Filmmakers Workshop was a unique experience. My son created his first short film and learned a lot about the process. Would recommend for creative teens.');

-- Insert camp review responses (from premium camps)
INSERT INTO camp_review_responses (review_id, camp_id, response)
VALUES 
  (1, 1, 'Thank you for your kind words! We''re so glad your daughter enjoyed her time with us at Wilderness Explorer Camp. We hope to see her again next summer!'),
  (5, 8, 'We appreciate your feedback! Our coaches work hard to ensure every child improves their tennis skills, regardless of their starting level. We''re thrilled your daughter had such a positive experience.'),
  (7, 4, 'Thank you for your review! We''re delighted that your son enjoyed the Adventure Challenge program. Building confidence through fun challenges is exactly what we aim for!');

-- Insert user roles (for more granular permissions)
-- CREATE TABLE user_roles (
--     id SERIAL PRIMARY KEY,
--     user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
--     role TEXT NOT NULL,
--     created_at TIMESTAMP DEFAULT NOW()
-- );

INSERT INTO user_roles (user_id, role)
VALUES 
  (5, 'camp_manager'),
  (6, 'camp_manager'),
  (7, 'camp_manager'),
  (8, 'camp_manager'),
  (9, 'system_admin');

-- Insert auth tokens (for password reset, email verification, etc.)
-- CREATE TABLE auth_tokens (
--     id SERIAL PRIMARY KEY,
--     user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
--     token TEXT NOT NULL,
--     type TEXT CHECK (type IN ('reset_password', 'email_verification', 'remember_me')) NOT NULL,
--     expires_at TIMESTAMP NOT NULL,
--     created_at TIMESTAMP DEFAULT NOW()
-- );

INSERT INTO auth_tokens (user_id, token, type, expires_at)
VALUES 
  (1, 'abc123def456', 'remember_me', NOW() + INTERVAL '30 days'),
  (2, 'ghi789jkl012', 'remember_me', NOW() + INTERVAL '30 days'),
  (3, 'mno345pqr678', 'email_verification', NOW() + INTERVAL '7 days'),
  (4, 'stu901vwx234', 'remember_me', NOW() + INTERVAL '30 days');
