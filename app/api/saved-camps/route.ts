import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { supabase } from '@/lib/supabase/server'
import { transformCampData } from '@/lib/transformers'
import type { RawCampData } from '@/lib/transformers'

// Define the type for a single camp in the Supabase response
type SupabaseCamp = {
  campid: string;
  camp_name: string;
  program_name: string;
  website: string;
  minage: number;
  maxage: number;
  agegroup: string;
  camptype: string;
  duration: string;
  minprice: number;
  food_provided: boolean;
  address: string;
  town: string;
  state: string;
  phonenumber: string;
  email_address: string;
  activitiesoffered: string | string[];
  description: string;
}

// Define the type for the saved camps response from Supabase
type SavedCampResponse = {
  campdata: SupabaseCamp[];
}

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: savedCamps, error } = await supabase
      .from('saved_camps')
      .select(`
        campdata (
          campid,
          camp_name,
          program_name,
          website,
          minage,
          maxage,
          agegroup,
          camptype,
          duration,
          minprice,
          food_provided,
          address,
          town,
          state,
          phonenumber,
          email_address,
          activitiesoffered,
          description
        )
      `)
      .eq('userid', user.id)

    if (error) {
      console.error('Error fetching saved camps:', error)
      return NextResponse.json({ error: 'Failed to fetch saved camps' }, { status: 500 })
    }

    if (!savedCamps || savedCamps.length === 0) {
      return NextResponse.json({ camps: [] })
    }

    // Transform each camp using the transformCampData function
    const transformedCamps = (savedCamps as unknown as SavedCampResponse[])
      .flatMap(savedCamp => savedCamp.campdata || [])
      .map(camp => transformCampData(camp as unknown as RawCampData))
      .filter((camp): camp is NonNullable<typeof camp> => camp !== null);

    return NextResponse.json({ camps: transformedCamps })
  } catch (error) {
    console.error('Error in saved-camps route:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 