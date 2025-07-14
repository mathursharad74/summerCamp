import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  try {
    console.log('Testing Supabase connection...');
    
    // First, check if the table exists
    const { data: tableInfo, error: tableError } = await supabase
      .from('Camp_Data')
      .select('*')
      .limit(1);
    
    console.log('Table info:', { tableInfo, tableError });
    
    if (tableError) {
      console.error('Error accessing Camp_Data table:', tableError);
      return NextResponse.json({ 
        error: 'Table access error', 
        details: tableError.message 
      }, { status: 500 });
    }
    
    // Get count of records
    const { count, error: countError } = await supabase
      .from('Camp_Data')
      .select('*', { count: 'exact', head: true });
    
    console.log('Record count:', count);
    
    if (countError) {
      console.error('Error counting records:', countError);
      return NextResponse.json({ 
        error: 'Count error', 
        details: countError.message 
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      tableExists: true,
      recordCount: count,
      sampleData: tableInfo?.[0] || null
    });
    
  } catch (error) {
    console.error('Test endpoint error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 