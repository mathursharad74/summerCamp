import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: Request) {
  try {
    console.log('Starting search request...')
    
    const { searchParams } = new URL(request.url)
    const searchTerm = searchParams.get('searchTerm') || undefined
    const searchLocation = searchParams.get('searchLocation') || undefined
    const activities = searchParams.get('activities') ? JSON.parse(searchParams.get('activities')!) : undefined
    const campTypes = searchParams.get('campTypes') ? JSON.parse(searchParams.get('campTypes')!) : undefined
    const ageGroups = searchParams.get('ageGroups') ? JSON.parse(searchParams.get('ageGroups')!) : undefined

    console.log('Search parameters:', { searchTerm, searchLocation, activities, campTypes, ageGroups })

    // First, let's check if we can connect to the database
    console.log('Testing database connection...')
    const { data: testData, error: testError } = await supabase
      .from('campdata')
      .select('count')
      .single()

    if (testError) {
      console.error('Database connection error:', testError)
      return NextResponse.json({ error: 'Database connection error' }, { status: 500 })
    }

    console.log('Database connection successful')

    // Get all data without filters to check what's available
    console.log('Fetching all data from campdata table...')
    const { data: allData, error: allError } = await supabase
      .from('campdata')
      .select('*')

    if (allError) {
      console.error('Error fetching all data:', allError)
      return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
    }

    console.log('Total records in campdata:', allData?.length || 0)
    if (allData && allData.length > 0) {
      console.log('First record structure:', allData[0])
      console.log('Available fields:', Object.keys(allData[0]))
    }

    // Build the query
    console.log('Building query with filters...')
    let query = supabase.from('campdata').select('*')

    if (searchTerm) {
      console.log('Adding search term filter:', searchTerm)
      query = query.or(`camp_name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,activitiesoffered.ilike.%${searchTerm}%`)
    }

    if (searchLocation) {
      console.log('Adding location filter:', searchLocation)
      query = query.or(`town.ilike.%${searchLocation}%,state.ilike.%${searchLocation}%`)
    }

    if (activities && activities.length > 0) {
      console.log('Adding activities filter:', activities)
      query = query.contains('activitiesoffered', activities)
    }

    if (campTypes && campTypes.length > 0) {
      console.log('Adding camp types filter:', campTypes)
      query = query.in('camptype', campTypes)
    }

    if (ageGroups && ageGroups.length > 0) {
      console.log('Adding age groups filter:', ageGroups)
      query = query.in('agegroup', ageGroups)
    }

    // Execute the query
    console.log('Executing filtered query...')
    const { data, error } = await query

    if (error) {
      console.error('Query error:', error)
      return NextResponse.json({ error: 'Query error' }, { status: 500 })
    }

    console.log('Query results:', {
      count: data?.length || 0,
      firstResult: data?.[0]
    })

    if (!data || data.length === 0) {
      console.log('No camps found matching the criteria')
      return NextResponse.json({ camps: [] })
    }

    // Transform the data to match our Camp type
    console.log('Transforming data...')
    const camps = data.map(camp => {
      // Clean up activities_offered
      let activities: string[] = [];
      if (typeof camp.activitiesoffered === 'string') {
        // Split by comma and clean up each activity
        activities = camp.activitiesoffered
          .split(',')
          .map((activity: string) => {
            // Remove any numbers in brackets and trim
            return activity.replace(/\[\d+\]/g, '').trim();
          })
          .filter(activity => activity.length > 0); // Remove empty strings
      }

      return {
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
        activities_offered: activities,
        description: camp.description || ''
      };
    });

    console.log('Transformation complete. Returning results...')
    return NextResponse.json({ camps })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 