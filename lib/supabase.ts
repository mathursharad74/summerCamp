import { createClient } from '@supabase/supabase-js';

// These environment variables need to be set in your .env.local file
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(`
    Missing Supabase environment variables. Please check your .env.local file.
    Required variables:
    - NEXT_PUBLIC_SUPABASE_URL
    - NEXT_PUBLIC_SUPABASE_ANON_KEY
  `);
}

console.log('Supabase Configuration:', {
  url: supabaseUrl,
  hasAnonKey: !!supabaseAnonKey
});

// Create a single supabase client for interacting with your database
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
  db: {
    schema: 'public'
  },
  global: {
    headers: {
      'x-client-info': 'summer-camp-finder'
    }
  }
});

// Test the connection and verify table access
export async function testConnection() {
  try {
    console.log('Testing Supabase connection...');
    
    // Test basic connection
    const { data: testData, error: testError } = await supabase
      .from('campdata')
      .select('count')
      .single();
    
    if (testError) {
      console.error('Connection test failed:', {
        message: testError.message,
        code: testError.code,
        details: testError.details,
        hint: testError.hint
      });
      return { success: false, error: testError };
    }
    
    // Get table structure
    const { data: structure, error: structureError } = await supabase
      .from('campdata')
      .select('*')
      .limit(1);
    
    if (structureError) {
      console.error('Structure test failed:', structureError);
      return { success: false, error: structureError };
    }
    
    console.log('Connection test successful:', {
      tableExists: true,
      sampleRecord: structure?.[0],
      fields: structure?.[0] ? Object.keys(structure[0]) : []
    });
    
    return { 
      success: true, 
      tableExists: true,
      sampleRecord: structure?.[0],
      fields: structure?.[0] ? Object.keys(structure[0]) : []
    };
  } catch (error) {
    console.error('Unexpected error during connection test:', error);
    return { success: false, error };
  }
}

// Initialize connection test on module load
testConnection().then(result => {
  if (!result.success) {
    console.error('Failed to connect to Supabase:', result.error);
  }
}); 