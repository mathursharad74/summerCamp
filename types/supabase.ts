export interface User {
  id: string;  // UUID
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  auth_provider?: string;
  is_verified?: boolean;
  newsletter_subscription?: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSession {
  id: string;  // UUID
  user_id: string;  // UUID
  token: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface Parent {
  id: string;  // UUID
  user_id: string;  // UUID
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User | null;
  session: {
    access_token: string;
    expires_at: number;
    refresh_token?: string;
  } | null;
  error: Error | null;
}

// Database error types
export interface DatabaseError {
  code: string;
  message: string;
  details?: string;
}

export interface SavedCamp {
  id: string;
  userid: string;
  campid: string;
  created_at: string;
  campdata: {
    campid: number;
    camp_name: string;
    program_name: string;
    website: string;
    minage: number;
    maxage: number;
    agegroup: string;
    camptype: string;
    duration: string;
    minprice: number;
    food_provided: string;
    address: string;
    town: string;
    state: string;
    phonenumber: string;
    email_address: string;
    activitiesoffered: string | string[];
    description: string;
  };
}
