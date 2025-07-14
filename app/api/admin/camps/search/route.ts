import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase-client'
import { isAdminRequest } from '@/lib/admin-utils'

// GET handler to search for camps by name
export async function GET(request: NextRequest) {
  // Validate admin request
  if (!isAdminRequest(request)) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  try {
    const { searchParams } = new URL(request.url)
    const searchTerm = searchParams.get('term')
    const sortOrder = searchParams.get('sort') || 'asc'
    
    if (!searchTerm) {
      return NextResponse.json(
        { error: 'Search term is required' },
        { status: 400 }
      )
    }

    // Perform search using ilike for case-insensitive matching
    const { data, error } = await supabase
      .from('campdata')
      .select('*')
      .ilike('camp_name', `%${searchTerm}%`)
      .order('camp_name', { ascending: sortOrder === 'asc' })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 