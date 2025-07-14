import { NextApiRequest, NextApiResponse } from 'next';
import { signUpWithEmail } from '@/lib/auth';
import { logger } from '@/lib/logger';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    logger.warn(`Invalid method ${req.method} for registration endpoint`);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    logger.info('Registration request received', {
      headers: req.headers,
      timestamp: new Date().toISOString()
    });

    const { email, password, firstName, lastName } = req.body;

    logger.info('Processing registration request', {
      email,
      firstName,
      lastName,
      passwordLength: password ? password.length : 0
    });

    // Validate input
    if (!email || !password || !firstName || !lastName) {
      const missingFields = {
        email: !email,
        password: !password,
        firstName: !firstName,
        lastName: !lastName
      };
      
      logger.warn('Registration validation failed - missing fields', { missingFields });
      
      return res.status(400).json({
        error: 'Missing required fields',
        details: {
          email: !email ? 'Email is required' : null,
          password: !password ? 'Password is required' : null,
          firstName: !firstName ? 'First name is required' : null,
          lastName: !lastName ? 'Last name is required' : null,
        }
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      logger.warn('Registration validation failed - invalid email format', { email });
      return res.status(400).json({
        error: 'Invalid email format'
      });
    }

    // Validate password strength
    if (password.length < 8) {
      logger.warn('Registration validation failed - password too short', { 
        passwordLength: password.length 
      });
      return res.status(400).json({
        error: 'Password must be at least 8 characters long'
      });
    }

    logger.info('Registration validation passed, attempting to create user');

    // Attempt to register user
    const result = await signUpWithEmail(
      email,
      password,
      firstName,
      lastName
    );

    if (result.error) {
      logger.error('Registration failed in signUpWithEmail', {
        error: result.error.message,
        stack: result.error.stack,
        email
      });
      return res.status(400).json({
        error: result.error.message
      });
    }

    logger.info('Registration successful', {
      userId: result.user?.id,
      email: result.user?.email
    });

    // Registration successful
    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: result.user?.id,
        email: result.user?.email,
        firstName: result.user?.first_name,
        lastName: result.user?.last_name,
        role: result.user?.role
      }
    });

  } catch (error) {
    logger.error('Unexpected error during registration', {
      error: error instanceof Error ? {
        message: error.message,
        stack: error.stack
      } : String(error),
      timestamp: new Date().toISOString()
    });
    return res.status(500).json({
      error: 'An unexpected error occurred during registration'
    });
  }
} 