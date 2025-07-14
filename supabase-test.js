// Simple script to test Supabase connectivity
require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('Supabase URL:', supabaseUrl);
console.log('Supabase Key exists:', !!supabaseAnonKey);

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase credentials. Check your .env.local file.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testConnection() {
  console.log('Testing Supabase connection...');
  
  try {
    // Test basic connection with a simple query
    const { data, error, count } = await supabase
      .from('camps')
      .select('*', { count: 'exact' })
      .limit(1);
    
    if (error) {
      console.error('Connection error:', error);
      return;
    }
    
    console.log('Connection successful!');
    console.log(`Found ${count} total camps in the database`);
    console.log('Sample data:', data);
    
    // Test another table
    const { data: locations, error: locError } = await supabase
      .from('camp_locations')
      .select('*')
      .limit(1);
      
    if (locError) {
      console.error('Error querying camp_locations:', locError);
    } else {
      console.log('Successfully queried camp_locations table');
      console.log('Sample location data:', locations);
    }
    
  } catch (err) {
    console.error('Exception during connection test:', err);
  }
}

testConnection(); 