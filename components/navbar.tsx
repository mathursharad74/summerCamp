"use client"

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { getCurrentUser, signOut } from '@/lib/auth'
import { usePathname } from 'next/navigation'

// Ultra lightweight navbar without unnecessary imports or heavy styling
export function Navbar() {
  const pathname = usePathname()
  
  // Skip rendering on admin pages
  if (pathname?.startsWith('/admin')) return null;

  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [email, setEmail] = useState<string | null>(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  
  // Check auth on mount only
  useEffect(() => {
    async function initialize() {
      try {
        const user = await getCurrentUser()
        if (user) {
          setIsLoggedIn(true)
          setEmail(user.email)
        }
      } catch (error) {
        console.error('Auth error:', error)
      }
    }
    
    initialize()
    
    // Listen for auth events
    window.addEventListener('newUserRegistered', initialize)
    return () => window.removeEventListener('newUserRegistered', initialize)
  }, [])
  
  // Handle clicks outside menu
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false)
      }
    }

    document.addEventListener("mousedown", handleOutsideClick)
    return () => document.removeEventListener("mousedown", handleOutsideClick)
  }, [])
  
  const handleLogout = async () => {
    try {
      await signOut();
      setIsLoggedIn(false);
      setEmail(null);
      setShowProfileMenu(false);
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
    }
  };
  
  return (
    <nav className="bg-white border-b sticky top-0 z-10">
      <div className="container mx-auto px-4 py-3 flex justify-between items-center">
        <div className="flex items-center">
          <Link href="/" className="font-semibold text-lg">SummerCampSpark</Link>
          <div className="hidden md:flex ml-6 space-x-4">
            <Link href="/">Home</Link>
            <Link href="/about">About Us</Link>
            <Link href="/blogs">Blogs</Link>
            <Link href="/saved-camps">Saved Camps</Link>
          </div>
        </div>
        <div className="flex items-center">
          {isLoggedIn ? (
            <div className="relative" ref={profileMenuRef}>
              <Button
                variant="ghost"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
              >
                {email?.substring(0, email.indexOf('@')) || 'Account'}
              </Button>
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-48 py-2 bg-white border rounded">
                  <Link
                    href="/saved-camps"
                    className="block px-4 py-2"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    Saved Camps
                  </Link>
                  <button
                    className="block w-full text-left px-4 py-2"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Button onClick={() => window.dispatchEvent(new CustomEvent('openLoginDialog'))}>
              Login
            </Button>
          )}
          <button
            className="p-2 ml-2 md:hidden" 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            Menu
          </button>
        </div>
      </div>
      
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t py-2 px-4">
          <Link href="/" className="block py-2" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
          <Link href="/about" className="block py-2" onClick={() => setIsMobileMenuOpen(false)}>About Us</Link>
          <Link href="/blogs" className="block py-2" onClick={() => setIsMobileMenuOpen(false)}>Blogs</Link>
          <Link href="/saved-camps" className="block py-2" onClick={() => setIsMobileMenuOpen(false)}>Saved Camps</Link>
          {isLoggedIn && <button className="block w-full text-left py-2" onClick={handleLogout}>Logout</button>}
        </div>
      )}
    </nav>
  )
} 