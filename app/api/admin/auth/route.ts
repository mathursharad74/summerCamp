import { NextRequest, NextResponse } from 'next/server'

// Hardcoded credentials - in a real application, these would be securely stored
const ADMIN_USERNAME = 'admin'
const ADMIN_PASSWORD = 'Iomaguire1'

// Basic authentication check
export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()
    
    // Check credentials
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      // Return success with no sensitive information
      return NextResponse.json({ 
        success: true,
        message: 'Authentication successful' 
      })
    }
    
    // Return authentication failure
    return NextResponse.json({ 
      success: false,
      message: 'Invalid credentials' 
    }, { status: 401 })
  } catch (error) {
    // Handle any errors
    return NextResponse.json({ 
      success: false,
      message: 'Server error during authentication'
    }, { status: 500 })
  }
} 