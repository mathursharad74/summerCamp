import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  try {
    console.log('Starting debug...');
    console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
    
    // First, try to list all tables in the public schema
    const { data: tables, error: tablesError } = await supabase
      .from('pg_catalog.pg_tables')
      .select('tablename')
      .eq('schemaname', 'public');
    
    console.log('Tables in public schema:', { tables, tablesError });
    
    // Then try to query the CampData table directly
    const { data, error } = await supabase
      .from('CampData')
      .select('*')
      .limit(1);
    
    console.log('CampData query results:', { data, error });
    
    return NextResponse.json({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      tables: tables?.map(t => t.tablename) || [],
      campDataQuery: {
        success: !error,
        error: error?.message,
        data: data?.[0] || null
      }
    });
    
  } catch (error) {
    console.error('Debug endpoint error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 