import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
  try {
    console.log('Starting signup process...')
    
    const { email, password, firstName, lastName } = await request.json()
    const fullName = `${firstName} ${lastName}`
    
    console.log('Signup request data:', {
      email,
      fullName,
      hasPassword: !!password
    })

    // Validate input
    if (!email || !password || !firstName || !lastName) {
      console.error('Missing required fields')
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    // Check if email already exists
    const { data: existingUser, error: emailCheckError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email.toLowerCase())
      .single();

    if (emailCheckError) {
      console.error('Error checking email:', emailCheckError)
      return NextResponse.json(
        { error: 'Error checking email: ' + emailCheckError.message },
        { status: 500 }
      )
    }

    if (existingUser) {
      console.error('Email already in use')
      return NextResponse.json(
        { error: 'User profile already exists. Please log in instead.' },
        { status: 400 }
      )
    }

    // Create user in Supabase Auth
    console.log('Creating Supabase auth user...')
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    })

    if (authError) {
      console.error('Supabase auth error:', {
        code: authError.code,
        message: authError.message,
        status: authError.status
      })
      return NextResponse.json(
        { error: authError.message },
        { status: 500 }
      )
    }

    if (!authData.user) {
      console.error('No user data returned from Supabase')
      return NextResponse.json(
        { error: 'Failed to create user' },
        { status: 500 }
      )
    }

    // Create user profile in database
    console.log('Creating user profile...')
    const { data: newUser, error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email: email.toLowerCase(),
        full_name: fullName,
        first_name: firstName,
        last_name: lastName,
        role: 'Parent',
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (userError) {
      console.error('Error creating user profile:', userError)
      return NextResponse.json(
        { error: 'Failed to create user profile' },
        { status: 500 }
      )
    }

    // Create parent record
    console.log('Creating parent record...')
    const { error: parentError } = await supabase
      .from('parents')
      .insert({
        user_id: authData.user.id,
        created_at: new Date().toISOString()
      })

    if (parentError) {
      console.error('Error creating parent record:', parentError)
      // Don't return error, as user is already created
      // But log it for monitoring
    }

    return NextResponse.json({
      message: 'User created successfully',
      user: {
        id: authData.user.id,
        email,
        fullName
      }
    })
  } catch (error) {
    console.error('Unexpected error during signup:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
} 