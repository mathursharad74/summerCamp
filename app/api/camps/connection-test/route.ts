import { NextResponse } from 'next/server';
import { supabase, testConnection } from '@/lib/supabase';

export async function GET() {
  try {
    console.log('Testing Supabase connection...');
    console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
    
    // Test the connection
    const isConnected = await testConnection();
    
    if (!isConnected) {
      return NextResponse.json({
        status: 'error',
        message: 'Failed to connect to Supabase',
        details: 'Please check your Supabase URL and anon key in .env.local'
      }, { status: 500 });
    }
    
    return NextResponse.json({
      status: 'success',
      message: 'Successfully connected to Supabase',
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL
    });
    
  } catch (error) {
    console.error('Connection test error:', error);
    return NextResponse.json({
      status: 'error',
      message: 'Connection test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 