import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase-client'
import { isAdminRequest } from '@/lib/admin-utils'

// Middleware to check if request is from admin
function validateAdminRequest(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
  return null
}

// GET handler to fetch all camps
export async function GET(request: NextRequest) {
  // Validate admin request
  const validationError = validateAdminRequest(request)
  if (validationError) return validationError

  try {
    const { data, error } = await supabase
      .from('campdata')
      .select('*')
      .order('camp_name', { ascending: true })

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

// POST handler to create a new camp
export async function POST(request: NextRequest) {
  // Validate admin request
  const validationError = validateAdminRequest(request)
  if (validationError) return validationError

  try {
    const campData = await request.json()

    // Basic validation
    if (!campData.camp_name) {
      return NextResponse.json(
        { error: 'Camp name is required' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('campdata')
      .insert([campData])
      .select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PATCH handler to update an existing camp
export async function PATCH(request: NextRequest) {
  // Validate admin request
  const validationError = validateAdminRequest(request)
  if (validationError) return validationError

  try {
    const campData = await request.json()

    // Basic validation
    if (!campData.campid) {
      return NextResponse.json(
        { error: 'Camp ID is required' },
        { status: 400 }
      )
    }

    if (!campData.camp_name) {
      return NextResponse.json(
        { error: 'Camp name is required' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('campdata')
      .update(campData)
      .eq('campid', campData.campid)
      .select()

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

// DELETE handler to delete a camp
export async function DELETE(request: NextRequest) {
  // Validate admin request
  const validationError = validateAdminRequest(request)
  if (validationError) return validationError

  try {
    const { searchParams } = new URL(request.url)
    const campId = searchParams.get('id')

    if (!campId) {
      return NextResponse.json(
        { error: 'Camp ID is required' },
        { status: 400 }
      )
    }

    const { error } = await supabase
      .from('campdata')
      .delete()
      .eq('campid', campId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ message: 'Camp deleted successfully' })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 