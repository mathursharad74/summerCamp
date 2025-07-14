# Summer Camp Finder - Bugs

## Save Camp Functionality

### Identified Issues:

1. **Supabase Client Configuration Mismatch**
   - There are two separate supabase client initializations:
     - One in `app/page.tsx` (exported as `supabase`)
     - Another in `lib/supabase.ts` (likely used elsewhere)
   - The camp-card.tsx imports supabase from app/page.tsx, which may have different settings

2. **Authentication Session Missing Error**
   - Error: "AuthSessionMissingError: Auth session missing!"
   - Occurring in both app/page.tsx and camp-card.tsx when trying to save camps
   - This indicates authentication session is not being properly persisted or loaded
   - Root cause: Supabase client initialization in a Next.js app environment

3. **Event Listener for Login Dialog**
   - The layout component correctly sets up an event listener for 'openLoginDialog'
   - However, camp-card.tsx doesn't dispatch this event when a non-logged-in user tries to save

4. **Database Table Structure Issues**
   - Code references 'saved_camps' table, but there may be issues with:
     - Column naming (userid vs user_id, campid vs camp_id)
     - Data types (expecting integers when fields might be strings)
     - Missing primary/foreign key constraints

5. **Error Handling**
   - Some error conditions are not properly handled, like PGRST116 errors (no rows found)
   - No consistent approach to handling database errors

6. **Toast Component Not Rendered**
   - The Toaster component was missing from layout.tsx, now fixed
   - Notifications should now appear, but underlying save functionality issues remain

### Immediate Fixes:

1. **Critical Fix: Implement Singleton Supabase Client**
   - Create a single, properly configured Supabase client to be used throughout the application:

   ```javascript
   // In lib/supabase-client.ts
   import { createClient } from '@supabase/supabase-js';

   // Define global to make DB connection persistent
   let supabaseInstance = null;

   export function getSupabaseClient() {
     if (supabaseInstance) return supabaseInstance;
     
     const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
     const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
     
     if (!supabaseUrl || !supabaseAnonKey) {
       throw new Error('Missing Supabase environment variables');
     }
     
     supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
       auth: {
         persistSession: true,
         autoRefreshToken: true,
         detectSessionInUrl: true,
         storage: typeof window !== 'undefined' ? window.localStorage : undefined
       },
       global: {
         headers: { 'x-application-name': 'summer-camp-finder' },
       },
     });
     
     return supabaseInstance;
   }
   
   // Direct export for convenience
   export const supabase = getSupabaseClient();
   ```

2. **Update All Imports to Use the Singleton Client**
   - Import from the new file in all components that use Supabase:
   ```javascript
   // Replace all imports like:
   import { supabase } from "@/app/page"
   // or
   import { supabase } from "@/lib/supabase"
   
   // With:
   import { supabase } from "@/lib/supabase-client"
   ```

3. **Initialize Auth Session in _app.tsx or root layout**
   - Add code to initialize and persist the auth session at application startup:
   ```javascript
   // In app/layout.tsx
   import { useEffect } from 'react';
   import { supabase } from '@/lib/supabase-client';

   export default function RootLayout({
     children,
   }: {
     children: React.ReactNode
   }) {
     useEffect(() => {
       // Initialize auth session
       const initializeAuth = async () => {
         const { data, error } = await supabase.auth.getSession();
         if (data?.session) {
           console.log('Auth session initialized');
         }
       };
       
       initializeAuth();
     }, []);

     return (
       <html lang="en">
         {/* ... */}
       </html>
     );
   }
   ```

4. **Add Error Handling for Auth Errors**
   - Add specific handling for auth errors in all components that use authentication:
   ```javascript
   try {
     const { data, error } = await supabase.auth.getSession();
     if (error) {
       // Handle auth error - try to refresh or redirect to login
       console.error('Auth error:', error);
       window.dispatchEvent(new CustomEvent('openLoginDialog'));
       return;
     }
     // Continue with authenticated operations
   } catch (error) {
     console.error('Unexpected auth error:', error);
     // Show appropriate user feedback
   }
   ```

5. **Check Database Table Structure**
   - Ensure 'saved_camps' table exists with correct columns:
     - userid (integer)
     - campid (integer) 
     - created_at (timestamp)

6. **Improve Error Handling**
   - Add specific handling for common database errors
   - Provide clearer user feedback for different error types

### Critical Implementation Steps:

1. **Create the supabase-client.ts file** with the singleton implementation
2. **Update all supabase imports** to use the new client
3. **Remove any duplicate supabase client initializations** from app/page.tsx
4. **Add auth session initialization** to the root layout component
5. **Test authentication flow** by logging in and verifying the session persists

### Current Issues:
1. **Toast notifications not displaying** - despite code to show notifications, they aren't appearing
   - Status: Fixed by adding `<Toaster />` to layout.tsx
   - Verification needed: Confirm toasts appear after saving/removing camps

2. **Login before saving not working** - users might not be properly prompted to log in
   - Potential cause: The custom event 'openLoginDialog' may not be properly caught in layout component
   - Check event dispatch and listener implementation

3. **Save/unsave toggle not functioning** - camps may not be saved or removed when clicked
   - Root cause identified: AuthSessionMissingError in Supabase client
   - Fix: Implement singleton Supabase client to ensure consistent auth state

4. **Saved status indicators not showing** - filled heart icons not appearing for saved camps
   - Potential cause: Initial state loading issue in useEffect may not be setting saved status correctly
   - Check if checkIfSaved() function completes successfully

5. **Database operations failing** - saving to database might be failing silently
   - Check browser console for errors
   - Verify Supabase permissions and table structure

### Implementation Check:
- Verify that camp-card.tsx has the latest code with save/unsave toggle
- Ensure app/layout.tsx includes the Toaster component
- Check that useEffect in camp-card.tsx properly loads initial saved state
- Confirm database tables have expected structure (user IDs, camp IDs)