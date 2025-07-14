import { createClient } from '@supabase/supabase-js';

// Create a single supabase client for the browser
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'supabase-auth-token',
  }
});

// Helper function to check if user is authenticated
export const isAuthenticated = async () => {
  try {
    // First try to get the user directly
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (!userError && user) {
      console.log('[AUTH] User authenticated via getUser:', user.email);
      return { authenticated: true, user };
    }
    
    // If that fails, try getting the session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (!sessionError && sessionData?.session?.user) {
      console.log('[AUTH] User authenticated via session:', sessionData.session.user.email);
      
      // Try to refresh the session
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      
      if (!refreshError && refreshData?.session) {
        console.log('[AUTH] Session refreshed successfully');
        return { authenticated: true, user: refreshData.session.user };
      }
      
      // Even if refresh failed, return the session user
      return { authenticated: true, user: sessionData.session.user };
    }
    
    console.log('[AUTH] No authenticated user found');
    return { authenticated: false, user: null };
  } catch (error) {
    console.error('[AUTH] Error checking authentication:', error);
    return { authenticated: false, user: null };
  }
}; 