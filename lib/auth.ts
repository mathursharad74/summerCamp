import { supabase } from '@/lib/supabase';
import { Session, User } from '@supabase/supabase-js';
import { logger } from './logger';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { BASE_URL } from './config';

// Types
export interface AuthResponse {
  user: CustomUser | null;
  session: CustomSession | null;
  error: Error | null;
}

export interface CustomUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  created_at: string;
  is_verified?: boolean;
  newsletter_subscription?: boolean;
  auth_provider?: string;
  last_login?: string;
}

export interface CustomSession {
  user: CustomUser;
  token: string;
  expires_at: number;
}

// Sign in with email and password
export async function signInWithEmail(email: string, password: string): Promise<AuthResponse> {
  try {
    logger.info(`Attempting to sign in user with email: ${email}`);
    
    // Get user from our users table
    const { data: userProfile, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.toLowerCase())
      .single();
    
    if (userError || !userProfile) {
      logger.error(`User not found in users table: ${userError?.message || 'No user found'}`);
      throw new Error('Invalid email or password');
    }

    // Verify password using bcrypt
    const passwordMatches = await bcrypt.compare(password, userProfile.password_hash);
    if (!passwordMatches) {
      logger.error('Password verification failed');
      throw new Error('Invalid email or password');
    }

    // Create a custom session token
    const token = generateToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

    // Check if parent record exists, create if it doesn't
    const { data: parentData, error: parentCheckError } = await supabase
      .from('parents')
      .select('id')
      .eq('user_id', userProfile.id)
      .single();

    if (!parentData && userProfile.role === 'Parent') {
      // Create parent record if it doesn't exist
      const { error: parentCreateError } = await supabase
        .from('parents')
        .insert({
          user_id: Number(userProfile.id),
          created_at: new Date().toISOString()
        });

      if (parentCreateError) {
        logger.error(`Error creating parent record: ${parentCreateError.message}`);
        // Don't throw error, continue with sign in
      }
    }

    // Create a custom user object
    const customUser: CustomUser = {
      id: Number(userProfile.id),
      email: userProfile.email,
      first_name: userProfile.first_name,
      last_name: userProfile.last_name,
      full_name: userProfile.full_name,
      role: userProfile.role,
      created_at: userProfile.created_at,
      is_verified: userProfile.is_verified || false
    };

    logger.info(`User signed in successfully: ${email}`);
    
    return {
      user: customUser,
      session: {
        user: customUser,
        token: token,
        expires_at: expiresAt.getTime()
      },
      error: null,
    };
  } catch (error) {
    logger.error(`Error signing in: ${error instanceof Error ? error.message : String(error)}`);
    return {
      user: null,
      session: null,
      error: error as Error,
    };
  }
}

// Sign up with email and password
export async function signUpWithEmail(
  email: string,
  password: string,
  userInput: {
    full_name: string;
    first_name: string;
    last_name: string;
  }
): Promise<{ user: CustomUser | null; session: CustomSession | null; error: Error | null }> {
  try {
    logger.info(`Starting manual registration process for email: ${email}`, { 
      firstName: userInput.first_name,
      lastName: userInput.last_name,
      timestamp: new Date().toISOString()
    })

    // Check if the email is already in use in the users table
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email.toLowerCase())
      .single();

    if (existingUser) {
      logger.error(`Email already in use: ${email}`)
      return { 
        user: null, 
        session: null, 
        error: new Error('Email already in use. Please try logging in or use a different email address.') 
      }
    }

    // Hash password for storage in users table
    const hashedPassword = await bcrypt.hash(password, 10)
    logger.info('Password hashed successfully, creating user profile')

    // Create user profile in users table - let Supabase handle ID generation
    const { data: profileData, error: profileError } = await supabase
      .from('users')
      .insert([
        {
          email: email.toLowerCase(),
          password_hash: hashedPassword,
          first_name: userInput.first_name,
          last_name: userInput.last_name,
          full_name: userInput.full_name,
          role: 'Parent',
          is_verified: true // Set to true since we're not doing email verification
        }
      ])
      .select('*')
      .single()

    if (profileError) {
      logger.error('Failed to create user profile:', profileError)
      return { user: null, session: null, error: profileError }
    }

    if (!profileData) {
      logger.error('No profile data returned after creation')
      return { 
        user: null, 
        session: null, 
        error: new Error('Failed to create user profile') 
      }
    }

    logger.info(`User profile created successfully with ID: ${profileData.id}`)

    // Create a parent record for the new user
    const { error: parentCreateError } = await supabase
      .from('parents')
      .insert({
        user_id: Number(profileData.id),
        created_at: new Date().toISOString()
      });

    if (parentCreateError) {
      logger.error(`Error creating parent record: ${parentCreateError.message}`);
      // Don't throw error, continue with sign in
    }

    // Create a custom session without using Supabase Auth
    const customUser: CustomUser = {
      id: Number(profileData.id),
      email: profileData.email,
      first_name: profileData.first_name,
      last_name: profileData.last_name,
      full_name: profileData.full_name,
      role: profileData.role,
      created_at: profileData.created_at,
      is_verified: true
    }

    // Create a session token manually
    const token = generateToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

    const customSession: CustomSession = {
      token: token,
      expires_at: expiresAt.getTime(),
      user: customUser
    }

    logger.info(`Registration completed successfully for user: ${email}`)

    return {
      user: customUser,
      session: customSession,
      error: null
    }
  } catch (error) {
    logger.error('Unexpected error during registration:', error)
    return { 
      user: null, 
      session: null, 
      error: error instanceof Error ? error : new Error('An unexpected error occurred') 
    }
  }
}

// Sign in with Google
export async function signInWithGoogle(): Promise<void> {
  try {
    // Clear any previous auth refresh flags to ensure we refresh the page after login
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('auth_refreshed');
      sessionStorage.removeItem('auth_checked');
    }
    
    // Use direct redirect to root URL - avoids any path issues
    const redirectUrl = BASE_URL;
    
    console.log('[AUTH] Starting Google sign-in with redirect URL:', redirectUrl);
    
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        scopes: 'email profile',
        queryParams: {
          prompt: 'select_account',
          access_type: 'offline'
        }
      },
    });
  } catch (error) {
    logger.error('Google login error:', error);
    // This error will be handled by the UI component that called this function
    throw new Error('Google login is currently unavailable. Please try another login method or contact support.');
  }
}

// Sign in with Facebook
export async function signInWithFacebook(): Promise<void> {
  try {
    // Clear any previous auth refresh flags to ensure we refresh the page after login
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('auth_refreshed');
      sessionStorage.removeItem('auth_checked');
    }
    
    await supabase.auth.signInWithOAuth({
      provider: 'facebook',
      options: {
        redirectTo: `${BASE_URL}/auth/callback`,
      },
    });
  } catch (error) {
    logger.error('Facebook login error:', error);
    throw new Error('Facebook login is currently unavailable. Please try another login method or contact support.');
  }
}

// Sign in with Twitter/X
export async function signInWithTwitter(): Promise<void> {
  try {
    // Clear any previous auth refresh flags to ensure we refresh the page after login
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('auth_refreshed');
      sessionStorage.removeItem('auth_checked');
    }
    
    await supabase.auth.signInWithOAuth({
      provider: 'twitter',
      options: {
        redirectTo: `${BASE_URL}/auth/callback`,
      },
    });
  } catch (error) {
    logger.error('Twitter login error:', error);
    throw new Error('Twitter login is currently unavailable. Please try another login method or contact support.');
  }
}

// Sign out
export async function signOut(): Promise<{ error: Error | null }> {
  try {
    logger.info('Attempting to sign out user');
    
    // Clear session data from localStorage
    localStorage.removeItem('session_token');
    localStorage.removeItem('user_email');
    
    // Also sign out from Supabase Auth just in case
    // This is only for social logins or other supabase auth methods
    try {
      await supabase.auth.signOut();
    } catch (e) {
      // Ignore any errors from Supabase Auth signOut
      logger.info('Note: Supabase Auth signOut error (this is usually fine)', e);
    }
    
    logger.info('User signed out successfully');
    return { error: null };
  } catch (error) {
    logger.error(`Error signing out: ${error instanceof Error ? error.message : String(error)}`);
    return { error: error as Error };
  }
}

// Get current session
export async function getCurrentSession(): Promise<CustomSession | null> {
  try {
    // Get the session token from localStorage
    const token = localStorage.getItem('session_token');
    
    if (!token) {
      return null;
    }

    // In a real implementation, you would validate the token here
    // For this implementation, we'll assume the token is valid if it exists
    
    // Get user from the token (in a real implementation, you would decode the token)
    // Here, we'll just get the user by email from the query param or another source
    const email = localStorage.getItem('user_email');
    
    if (!email) {
      return null;
    }

    // Get user profile from users table
    const { data: userProfile, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (userError || !userProfile) {
      return null;
    }

    const customUser: CustomUser = {
      id: Number(userProfile.id),
      email: userProfile.email,
      first_name: userProfile.first_name,
      last_name: userProfile.last_name,
      full_name: userProfile.full_name,
      role: userProfile.role,
      created_at: userProfile.created_at,
      is_verified: userProfile.is_verified
    };

    // Create a mock expiration date (1 week from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    return {
      user: customUser,
      token: token,
      expires_at: expiresAt.getTime()
    };
  } catch (error) {
    logger.error(`Error getting current session: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

// Get current user
export async function getCurrentUser(): Promise<CustomUser | null> {
  try {
    // First try to get user from our custom session
    const session = await getCurrentSession();
    if (session) {
      return session.user;
    }
    
    // If custom session isn't found, check Supabase session
    // This helps handle Google Authentication and other OAuth providers
    const { data: { session: supabaseSession } } = await supabase.auth.getSession();
    
    if (supabaseSession?.user?.email) {
      console.log('[AUTH] Found Supabase session, checking for user in database');
      
      // Try to find user in our custom users table
      const { data: userProfile, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('email', supabaseSession.user.email.toLowerCase())
        .single();
      
      if (userError) {
        console.log('[AUTH] User not found in custom database:', userError.message);
        return null;
      }
      
      if (userProfile) {
        console.log('[AUTH] Found user in database, creating local session');
        
        // Check if we need to set up local storage
        const needsSetup = !localStorage.getItem('user_email') || !localStorage.getItem('session_token');
        
        // Set up local storage for our custom auth
        localStorage.setItem('user_email', userProfile.email);
        
        // Generate token if none exists
        if (!localStorage.getItem('session_token')) {
          const token = generateToken();
          localStorage.setItem('session_token', token);
        }
        
        // If we just set up the local storage, trigger a single refresh
        // This only happens once after OAuth login to ensure UI is updated
        if (needsSetup && typeof window !== 'undefined') {
          console.log('[AUTH] New session created, refreshing page once');
          // Use sessionStorage to prevent refresh loops
          if (!sessionStorage.getItem('auth_refreshed')) {
            sessionStorage.setItem('auth_refreshed', 'true');
            // Short timeout to allow storage to be set
            setTimeout(() => {
              window.location.reload();
            }, 50);
          }
        }
        
        // Return user object from database
        return {
          id: Number(userProfile.id),
          email: userProfile.email,
          first_name: userProfile.first_name,
          last_name: userProfile.last_name,
          full_name: userProfile.full_name,
          role: userProfile.role,
          created_at: userProfile.created_at,
          is_verified: userProfile.is_verified || false
        };
      }
    }
    
    return null;
  } catch (error) {
    logger.error(`Error getting current user: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  // Check if we have a session token in localStorage
  const token = localStorage.getItem('session_token');
  const email = localStorage.getItem('user_email');
  
  return !!(token && email);
}

// Helper function to generate a random token
function generateToken(): string {
  // Use browser-compatible way to generate random values
  return Array.from(window.crypto.getRandomValues(new Uint8Array(32)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Helper function to generate a UUID v4
function generateUUID(): string {
  // Browser-compatible UUID v4 generation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}