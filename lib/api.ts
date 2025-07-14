import { supabase } from './supabase';
import { logger, logApiError } from './logger';
import { Camp } from '@/types/camp';

// Type definitions for our data
interface CampData {
  CampId: number
  Camp_Name: string
  Program_Name: string
  Website: string
  MinAge: number
  MaxAge: number
  AgeGroup: string
  CampType: string
  Duration: string
  MinPrice: number
  Food_Provided: string
  Address: string
  Town: string
  State: string
  PhoneNumber: string
  Email_Address: string
  ActivitiesOffered: string
  Description: string
}

export interface CampLocation {
  id: number;
  camp_id: number;
  address: string;
  city: string;
  state: string;
  zip_code?: string;
  country?: string;
  created_at?: string;
}

export interface CampProgram {
  id: number;
  camp_id: number;
  name: string;
  description?: string;
  min_age: number;
  max_age: number;
  certification_offered?: boolean;
  created_at?: string;
  sessions?: CampSession[];
}

export interface CampSession {
  id: number;
  program_id: number;
  year: number;
  start_date: string;
  end_date: string;
  session_type: string;
  capacity: number;
  spots_left?: number;
  waitlist_available?: boolean;
  created_at?: string;
}

export interface CampReview {
  id?: number;
  campid: number;
  userid?: string | number;
  rating: number;
  review: string;
  created_at?: string;
  updated_at?: string;
  is_flagged?: boolean;
  is_deleted?: boolean;
  responses?: CampReviewResponse[];
}

export interface CampReviewResponse {
  id: number;
  review_id: number;
  campid: number;
  response: string;
  created_at?: string;
}

export interface User {
  id: string | number;
  full_name: string;
  email: string;
  phone?: string;
  role: 'Parent' | 'Camp Organizer' | 'Admin';
  newsletter_subscription?: boolean;
  created_at?: string;
  is_verified?: boolean;
  auth_provider?: string;
  last_login?: string;
}

export interface Parent {
  id: string | number;
  user_id: string | number;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  created_at?: string;
  children?: Child[];
}

export interface Child {
  id: string | number;
  parent_id: string | number;
  full_name: string;
  age: number;
  gender?: string;
  allergies?: string;
  special_needs?: string;
  created_at?: string;
}

// Transform the data to match our Camp type
const transformCampData = (camp: any): Camp => ({
  id: camp.campid,
  name: camp.camp_name || 'Unnamed Camp',
  program_name: camp.program_name || '',
  website: camp.website || '',
  min_age: camp.minage || 0,
  max_age: camp.maxage || 0,
  age_group: camp.agegroup || '',
  camp_type: camp.camptype || '',
  duration: camp.duration || '',
  min_price: camp.minprice || 0,
  food_provided: camp.food_provided || '',
  address: camp.address || '',
  town: camp.town || '',
  state: camp.state || '',
  phone_number: camp.phonenumber || '',
  email_address: camp.email_address || '',
  activities_offered: typeof camp.activitiesoffered === 'string' 
    ? camp.activitiesoffered.split(',').map((a: string) => a.trim()).filter((a: string) => a.length > 0)
    : [],
  description: camp.description || ''
});

// Fetch all camps
export async function getCamps(): Promise<Camp[]> {
  try {
    console.log('Inside getCamps function, about to query Supabase...');
    
    const { data, error } = await supabase
      .from('campdata')
      .select('*');
    
    if (error) {
      console.error('Error fetching camps:', error);
      return [];
    }
    
    if (!data || data.length === 0) {
      console.log('No camps found in database');
      return [];
    }
    
    return data.map(transformCampData);
  } catch (error) {
    console.error('Exception in getCamps:', error);
    return [];
  }
}

// Fetch a single camp by ID with all related data
export async function getCampById(id: number): Promise<Camp | null> {
  const { data, error } = await supabase
    .from('camps')
    .select(`
      *,
      locations:camp_locations(*),
      programs:camp_programs(
        *,
        sessions:camp_sessions(*)
      ),
      reviews:camp_reviews(
        *,
        responses:camp_review_responses(*)
      )
    `)
    .eq('id', id)
    .single();
  
  if (error) {
    console.error(`Error fetching camp with ID ${id}:`, error);
    return null;
  }
  
  return data;
}

/**
 * Search for camps in the database based on search term, location, activities, camp types, and age groups
 */
export async function searchCamps(
  searchTerm?: string,
  searchLocation?: string,
  activities?: string[],
  campTypes?: string[],
  ageGroups?: string[]
): Promise<Camp[]> {
  try {
    console.log('Searching camps with filters:', {
      searchTerm,
      searchLocation,
      activities,
      campTypes,
      ageGroups
    });

    let query = supabase
      .from('campdata')
      .select('*');

    if (searchTerm) {
      query = query.or(`camp_name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
    }

    if (searchLocation) {
      query = query.or(`town.ilike.%${searchLocation}%,state.ilike.%${searchLocation}%`);
    }

    if (activities && activities.length > 0) {
      query = query.contains('activitiesoffered', activities);
    }

    if (campTypes && campTypes.length > 0) {
      query = query.in('camptype', campTypes);
    }

    if (ageGroups && ageGroups.length > 0) {
      query = query.in('agegroup', ageGroups);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error searching camps:', error);
      return [];
    }

    if (!data || data.length === 0) {
      console.log('No camps found matching the search criteria');
      return [];
    }

    return data.map(transformCampData);
  } catch (error) {
    console.error('Exception in searchCamps:', error);
    return [];
  }
}

// Filter camps by activities
export async function filterCampsByActivities(activities: string[]): Promise<Camp[]> {
  const { data, error } = await supabase
    .from('camps')
    .select(`
      *,
      locations:camp_locations(*)
    `)
    .contains('activities', activities);
  
  if (error) {
    console.error('Error filtering camps by activities:', error);
    return [];
  }
  
  return data || [];
}

// Filter camps by age group
export async function filterCampsByAgeRange(minAge: number, maxAge: number): Promise<Camp[]> {
  const { data, error } = await supabase
    .from('camps')
    .select(`
      *,
      locations:camp_locations(*),
      programs:camp_programs(*)
    `)
    .gte('programs.min_age', minAge)
    .lte('programs.max_age', maxAge);
  
  if (error) {
    console.error('Error filtering camps by age range:', error);
    return [];
  }
  
  return data || [];
}

// Add a new camp review
export async function addCampReview(review: CampReview): Promise<boolean> {
  // Convert userid to number if it's a numeric string
  const parsedUserId = typeof review.userid === 'string' && !isNaN(Number(review.userid)) 
    ? Number(review.userid) 
    : review.userid;
  
  logger.debug(`Adding review for camp ${review.campid} from user ${parsedUserId}`, {
    originalUserId: review.userid,
    parsedUserId
  });
  
  const { error } = await supabase
    .from('camp_reviews')
    .insert({
      campid: review.campid,
      userid: parsedUserId,
      rating: review.rating,
      review: review.review || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_flagged: false,
      is_deleted: false
    });
  
  if (error) {
    logger.error('Error adding camp review:', { 
      error: error.message, 
      code: error.code,
      campId: review.campid,
      userId: review.userid,
      parsedUserId
    });
    return false;
  }
  
  logger.info(`Successfully added review for camp ${review.campid} from user ${parsedUserId}`);
  return true;
}

// Get reviews for a specific camp
export async function getCampReviews(campId: number): Promise<CampReview[]> {
  try {
    const { data, error } = await supabase
      .from('camp_reviews')
      .select('*')
      .eq('campid', campId)
      .eq('is_deleted', false);
    
    if (error) {
      logger.error(`Error fetching reviews for camp ${campId}:`, error);
      return [];
    }
    
    return data || [];
  } catch (error) {
    logger.error(`Unexpected error fetching reviews for camp ${campId}:`, error);
    return [];
  }
}

// Save a camp for a parent
export async function saveCamp(parentId: string | number, campId: number): Promise<boolean> {
  try {
    // Get authenticated user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      logger.error('No authenticated user found');
      return false;
    }

    // Check if already saved
    const { data: existingData, error: checkError } = await supabase
      .from('saved_camps')
      .select('*')
      .eq('userid', user.id)
      .eq('camp_id', campId)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      throw checkError;
    }

    if (existingData) {
      return true; // Already saved
    }

    // Save the camp
    const { error: saveError } = await supabase
      .from('saved_camps')
      .insert([{
        userid: user.id,
        camp_id: campId,
        created_at: new Date().toISOString()
      }]);

    if (saveError) {
      throw saveError;
    }

    return true;
  } catch (error) {
    console.error('Error saving camp:', error);
    return false;
  }
}

// Get saved camps for a parent
export async function getSavedCamps(parentId: string | number): Promise<Camp[]> {
  logger.info(`Fetching saved camps for parent ${parentId}`);
  
  if (!parentId) {
    logger.error('Invalid parentId for getSavedCamps', { parentId });
    return [];
  }
  
  try {
    // First check if already saved
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      logger.error('No authenticated user found');
      return [];
    }

    // Get the saved camps with all their details
    const { data: savedCamps, error: savedError } = await supabase
      .from('saved_camps')
      .select(`
        camp:camps (
          id,
          name,
          program_name,
          website,
          min_age,
          max_age,
          age_group,
          camp_type,
          duration,
          min_price,
          food_provided,
          address,
          town,
          state,
          phone_number,
          email_address,
          activities_offered,
          description
        )
      `)
      .eq('userid', user.id);
    
    if (savedError) {
      logApiError('getSavedCamps - fetching saved camps', savedError, { userId: user.id });
      logger.error(`Error fetching saved camps: ${savedError.message}`, { 
        userid: user.id,
        errorCode: savedError.code, 
        errorMessage: savedError.message 
      });
      return [];
    }
    
    if (!savedCamps || savedCamps.length === 0) {
      logger.info(`No saved camps found for user { userId: user.id }`);
      return [];
    }
    
    console.log('Raw saved camps data:', JSON.stringify(savedCamps, null, 2));
    
    // Map the data to our Camp type
    const mappedCamps = savedCamps.map((savedCamp) => {
      if (!savedCamp.camp) {
        console.log('No camp data found in saved camp:', savedCamp);
        return null;
      }
      
      console.log('Processing camp data:', JSON.stringify(savedCamp.camp, null, 2));
      
      const camp = savedCamp.camp as unknown as {
        id: number;
        name: string;
        program_name: string;
        website: string;
        min_age: number;
        max_age: number;
        age_group: string;
        camp_type: string;
        duration: string;
        min_price: number;
        food_provided: string;
        address: string;
        town: string;
        state: string;
        phone_number: string;
        email_address: string;
        activities_offered: string[];
        description: string;
      };
      
      return {
        id: camp.id,
        name: camp.name,
        program_name: camp.program_name,
        website: camp.website,
        min_age: camp.min_age,
        max_age: camp.max_age,
        age_group: camp.age_group,
        camp_type: camp.camp_type,
        duration: camp.duration,
        min_price: camp.min_price,
        food_provided: camp.food_provided,
        address: camp.address,
        town: camp.town,
        state: camp.state,
        phone_number: camp.phone_number,
        email_address: camp.email_address,
        activities_offered: camp.activities_offered,
        description: camp.description
      };
    }).filter((camp): camp is Camp => camp !== null) as Camp[];
    
    logger.info(`Successfully fetched ${mappedCamps.length} saved camps for parent ${parentId}`);
    return mappedCamps;
  } catch (error) {
    logApiError('getSavedCamps - unexpected error', error, { parentId });
    logger.error(`Unexpected error in getSavedCamps: ${error instanceof Error ? error.message : String(error)}`, {
      parentId,
      errorStack: error instanceof Error ? error.stack : undefined
    });
    return [];
  }
}

export async function testCampDataEndpoint() {
  try {
    console.log('Testing campdata endpoint...');
    
    // First try without any filters
    const response = await fetch('/api/camps/search');
    const data = await response.json();
    
    console.log('Raw response:', data);
    
    if (data.error) {
      console.error('Error from endpoint:', data.error);
      return null;
    }
    
    if (!data.camps || data.camps.length === 0) {
      console.log('No camps found in the database');
      return null;
    }
    
    console.log('First camp found:', data.camps[0]);
    return data.camps;
  } catch (error) {
    console.error('Error testing endpoint:', error);
    return null;
  }
}

export async function checkCampDataTable() {
  try {
    console.log('Starting campdata table check...');
    
    // First, let's check if we can connect to the database
    console.log('Testing database connection...');
    const { data: testData, error: testError } = await supabase
      .from('campdata')
      .select('count')
      .single();
    
    if (testError) {
      console.error('Database connection error:', testError);
      return { error: testError.message };
    }
    
    console.log('Database connection successful');
    
    // Get the table structure
    console.log('Fetching table structure...');
    const { data: structure, error: structureError } = await supabase
      .from('campdata')
      .select('*')
      .limit(1);
    
    if (structureError) {
      console.error('Error getting table structure:', structureError);
      return { error: structureError.message };
    }
    
    // Get total count of records
    console.log('Counting total records...');
    const { count, error: countError } = await supabase
      .from('campdata')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.error('Error getting record count:', countError);
      return { error: countError.message };
    }
    
    console.log('Table check results:', {
      connection: 'success',
      recordCount: count,
      sampleRecord: structure?.[0],
      fields: structure?.[0] ? Object.keys(structure[0]) : []
    });
    
    // Try a simple query to verify data access
    console.log('Testing simple query...');
    const { data: sampleData, error: sampleError } = await supabase
      .from('campdata')
      .select('*')
      .limit(5);
    
    if (sampleError) {
      console.error('Error in sample query:', sampleError);
      return { error: sampleError.message };
    }
    
    console.log('Sample data query results:', {
      count: sampleData?.length || 0,
      firstRecord: sampleData?.[0]
    });
    
    return {
      success: true,
      recordCount: count,
      sampleRecord: structure?.[0],
      fields: structure?.[0] ? Object.keys(structure[0]) : [],
      sampleData: sampleData
    };
  } catch (error) {
    console.error('Error checking campdata table:', error);
    return { error: 'Unexpected error checking table' };
  }
} 