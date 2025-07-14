import { type NextRequest } from 'next/server'

// Credentials - in a real application, these would be stored securely
const ADMIN_USERNAME = 'admin'
const ADMIN_PASSWORD = 'Iomaguire1'

/**
 * Verify that the request contains valid admin credentials
 * Note: This is a simplified version for demo purposes.
 * In a real-world application, you would use a proper authentication system.
 */
export function verifyAdminCredentials(username: string, password: string): boolean {
  return username === ADMIN_USERNAME && password === ADMIN_PASSWORD
}

/**
 * Check if the request is from the admin panel
 * This adds an extra layer of protection for admin API routes
 */
export function isAdminRequest(request: NextRequest): boolean {
  // Check if the request has the X-Protected-Route header
  const isProtectedRoute = request.headers.get('X-Protected-Route') === 'true'
  
  // Check if the request comes from an admin page
  const referer = request.headers.get('referer') || ''
  const isFromAdminPage = referer.includes('/admin')
  
  return isProtectedRoute || isFromAdminPage
} 