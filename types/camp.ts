export interface Camp {
  // Core identifiers
  id: number;
  name: string;
  program_name: string;
  website: string;

  // Age information
  min_age: number;
  max_age: number;
  age_group: string;

  // Camp details
  camp_type: string;
  duration: string;
  min_price: number;
  food_provided: string;

  // Location
  address: string;
  town: string;
  state: string;

  // Contact
  phone_number: string;
  email_address: string;

  // Activities and description
  activities_offered: string[] | string;
  description: string;

  // Optional fields
  rating?: number;
  reviews?: number;
  testimonial?: string;
  image?: string;
  waitlist?: boolean;
  capacity?: number;
  start_date?: string;
  end_date?: string;
  registration_link?: string;
  transportation_available?: boolean;
  lunch_provided?: boolean;
  after_care_available?: boolean;
  is_premium?: boolean;
  created_at?: string;
  updated_at?: string;
} 