import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  try {
    console.log('Checking CampData table...');
    
    // Try to query the CampData table
    const { data, error } = await supabase
      .from('CampData')
      .select('*')
      .limit(1);
    
    console.log('CampData query results:', { data, error });
    
    if (error) {
      console.error('Error querying CampData:', error);
      return NextResponse.json({ 
        error: 'Database error', 
        details: error.message,
        suggestion: 'Please verify the CampData table exists in your Supabase dashboard and check its schema.'
      }, { status: 500 });
    }
    
    if (!data || data.length === 0) {
      return NextResponse.json({ 
        message: 'CampData table exists but is empty',
        tableExists: true,
        recordCount: 0
      });
    }
    
    return NextResponse.json({ 
      message: 'CampData table exists and contains data',
      tableExists: true,
      recordCount: data.length,
      sampleData: data[0]
    });
    
  } catch (error) {
    console.error('Tables endpoint error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 