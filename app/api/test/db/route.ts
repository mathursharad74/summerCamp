import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  try {
    console.log('Testing database connection and structure...')

    // Check if users table exists
    const { data: usersTable, error: usersError } = await supabase
      .from('users')
      .select('*')
      .limit(1)

    if (usersError) {
      console.error('Error accessing users table:', {
        code: usersError.code,
        message: usersError.message,
        details: usersError.details
      })
      return NextResponse.json({
        error: 'Error accessing users table',
        details: usersError
      }, { status: 500 })
    }

    // Check if campdata table exists
    const { data: campData, error: campError } = await supabase
      .from('campdata')
      .select('*')
      .limit(1)

    if (campError) {
      console.error('Error accessing campdata table:', {
        code: campError.code,
        message: campError.message,
        details: campError.details
      })
      return NextResponse.json({
        error: 'Error accessing campdata table',
        details: campError
      }, { status: 500 })
    }

    return NextResponse.json({
      usersTable: {
        exists: true,
        sample: usersTable?.[0],
        columns: usersTable?.[0] ? Object.keys(usersTable[0]) : []
      },
      campDataTable: {
        exists: true,
        sample: campData?.[0],
        columns: campData?.[0] ? Object.keys(campData[0]) : []
      }
    })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json({
      error: 'Unexpected error occurred',
      details: error
    }, { status: 500 })
  }
} 