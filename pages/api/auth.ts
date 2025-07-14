import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '@/lib/supabase';
import bcrypt from 'bcryptjs';
import { logger } from '@/lib/logger';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    const { action, email, password, userData } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
      if (action === 'register') {
        return await handleRegister(req, res);
      } else if (action === 'login') {
        return await handleLogin(req, res);
      } else {
        return res.status(400).json({ error: 'Invalid action' });
      }
    } catch (error) {
      logger.error(`Auth API error: ${error instanceof Error ? error.message : String(error)}`);
      return res.status(500).json({ error: 'Internal server error' });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }
}

async function handleRegister(req: NextApiRequest, res: NextApiResponse) {
  const { email, password, userData } = req.body;
  
  if (!userData || !userData.full_name) {
    return res.status(400).json({ error: 'User data is required' });
  }
  
  try {
    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email.toLowerCase())
      .single();
    
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Create user
    const { data: newUser, error: userError } = await supabase
      .from('users')
      .insert({
        email: email.toLowerCase(),
        full_name: userData.full_name,
        password_hash: hashedPassword,
        role: 'Parent'
      })
      .select()
      .single();
    
    if (userError) {
      logger.error(`Error creating user: ${userError.message}`);
      return res.status(500).json({ error: 'Failed to create user account' });
    }
    
    // Create parent record
    const { error: parentError } = await supabase
      .from('parents')
      .insert({
        user_id: newUser.id
      });
    
    if (parentError) {
      logger.error(`Error creating parent record: ${parentError.message}`);
      // Don't return error, continue with user creation
    }
    
    // Create session
    const token = generateToken();
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
    
    // Store session in database
    const { error: sessionError } = await supabase
      .from('user_sessions')
      .insert({
        user_id: newUser.id,
        token: token,
        session_token: token,
        expires_at: new Date(expiresAt).toISOString(),
        user_agent: req.headers['user-agent'] || 'unknown'
      });
    
    if (sessionError) {
      logger.error(`Error creating session: ${sessionError.message}`);
      // Don't return error, continue with user creation
    }
    
    // Return user and session
    return res.status(201).json({
      user: {
        id: newUser.id,
        email: newUser.email,
        full_name: newUser.full_name,
        role: newUser.role,
        created_at: newUser.created_at
      },
      session: {
        token: token,
        expires_at: expiresAt
      }
    });
  } catch (error) {
    logger.error(`Register error: ${error instanceof Error ? error.message : String(error)}`);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function handleLogin(req: NextApiRequest, res: NextApiResponse) {
  const { email, password } = req.body;
  
  try {
    // Find user by email
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email.toLowerCase())
      .single();
    
    if (userError || !user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Create session
    const token = generateToken();
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
    
    // Store session in database
    try {
      logger.info(`API: Creating session for user ID: ${user.id}`);
      
      // Check if there's an existing session for this user and clean it up
      const { error: cleanupError } = await supabase
        .from('user_sessions')
        .delete()
        .eq('user_id', user.id);
        
      if (cleanupError) {
        logger.warn(`API: Error cleaning up existing sessions: ${cleanupError.message}`, { 
          userId: user.id, 
          errorCode: cleanupError.code 
        });
        // Continue despite cleanup error
      }
      
      // Insert new session
      const { error: sessionError } = await supabase
        .from('user_sessions')
        .insert({
          user_id: user.id,
          token: token,
          session_token: token,
          expires_at: new Date(expiresAt).toISOString(),
          user_agent: req.headers['user-agent'] || 'unknown'
        });
      
      if (sessionError) {
        logger.error(`API: Error creating session: ${sessionError.message}`, { 
          userId: user.id, 
          errorCode: sessionError.code,
          errorDetails: JSON.stringify(sessionError)
        });
        return res.status(500).json({ error: `Failed to create session: ${sessionError.message}` });
      }
      
      logger.info(`API: Session created successfully for user ID: ${user.id}`);
    } catch (sessionCreateError) {
      logger.error(`API: Exception during session creation: ${sessionCreateError instanceof Error ? sessionCreateError.message : String(sessionCreateError)}`);
      return res.status(500).json({ error: 'Failed to create session due to database error' });
    }
    
    // Return user and session
    return res.status(200).json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        created_at: user.created_at
      },
      session: {
        token: token,
        expires_at: expiresAt
      }
    });
  } catch (error) {
    logger.error(`Login error: ${error instanceof Error ? error.message : String(error)}`);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Helper function to generate a random token
function generateToken(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15) + 
         Date.now().toString(36);
} 