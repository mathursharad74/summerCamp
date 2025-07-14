"use client";

import { useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Toaster } from '@/components/ui/toaster';
import { supabase } from '@/lib/supabase-client';

export function ClientLayout({ children }: { children: React.ReactNode }) {
  // Initialize auth session
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        console.log('[AUTH] Initializing auth session...');
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('[AUTH] Session error:', error);
          return;
        }
        
        if (data?.session) {
          console.log('[AUTH] Auth session initialized');
        } else {
          console.log('[AUTH] No active session found');
        }
      } catch (err) {
        console.error('[AUTH] Unexpected error during auth initialization:', err);
      }
    };
    
    initializeAuth();
  }, []);

  return (
    <>
      <Layout>{children}</Layout>
      <Toaster />
    </>
  );
} 