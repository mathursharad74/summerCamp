"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Menu, X, User, BookmarkIcon } from "lucide-react"
import { Footer } from "@/components/footer"
import { getCurrentUser, signOut, CustomUser } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { signInWithEmail, signUpWithEmail, signInWithGoogle, signInWithFacebook } from "@/lib/auth"
import { toast } from "@/components/ui/use-toast"
import { Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase-client"
import { Navbar } from "@/components/navbar"

export function Layout({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<CustomUser | null>(null)
  const [showProfilePage, setShowProfilePage] = useState(false)
  const [viewingSavedCamps, setViewingSavedCamps] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showAuthDialog, setShowAuthDialog] = useState(false)
  const [authTab, setAuthTab] = useState<"login" | "register">("login")
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [registerEmail, setRegisterEmail] = useState("")
  const [registerPassword, setRegisterPassword] = useState("")
  const [registerFirstName, setRegisterFirstName] = useState("")
  const [registerLastName, setRegisterLastName] = useState("")
  const [isAuthLoading, setIsAuthLoading] = useState(false)
  const [loginError, setLoginError] = useState<{ email?: string; password?: string; general?: string }>({})
  const [registerError, setRegisterError] = useState<string>("")
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const [showWelcomeMessage, setShowWelcomeMessage] = useState(false)
  const [isNewUser, setIsNewUser] = useState(false)

  // Check for current user on component mount and when route changes
  useEffect(() => {
    const checkUser = async () => {
      try {
        const currentUser = await getCurrentUser()
        if (currentUser) {
          setUser(currentUser)
        } else {
          setUser(null)
        }
      } catch (error) {
        console.error('Error checking user:', error)
        setUser(null)
      }
    }
    
    checkUser()
    
    // Add event listener for route changes
    const handleRouteChange = () => {
      checkUser()
    }
    
    // Add event listener for the custom openLoginDialog event
    const handleOpenLoginDialog = () => {
      setShowAuthDialog(true)
      setAuthTab("login") // Make sure the login tab is selected
    }
    
    window.addEventListener('popstate', handleRouteChange)
    window.addEventListener('openLoginDialog', handleOpenLoginDialog)
    
    return () => {
      window.removeEventListener('popstate', handleRouteChange)
      window.removeEventListener('openLoginDialog', handleOpenLoginDialog)
    }
  }, [])

  // Close profile menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  const handleLogout = async () => {
    try {
      const { error } = await signOut()
      if (error) {
        console.error('Error logging out:', error)
        return
      }
      setUser(null)
      localStorage.removeItem('session_token')
      localStorage.removeItem('user_email')
      setShowProfileMenu(false)
      router.push('/')
    } catch (error) {
      console.error('Error logging out:', error)
    }
  }

  const handleProfileClick = () => {
    setShowProfilePage(true)
    setShowProfileMenu(false)
  }

  const handleSavedCampsClick = () => {
    setViewingSavedCamps(true)
    setShowProfileMenu(false)
    router.push('/saved-camps')
  }

  // Add this function to clear login form
  const clearLoginForm = () => {
    setLoginEmail("")
    setLoginPassword("")
    setLoginError({})
  }

  // Add this function to clear registration form
  const clearRegisterForm = () => {
    setRegisterEmail("")
    setRegisterPassword("")
    setRegisterFirstName("")
    setRegisterLastName("")
  }

  // Add this function to clear all forms
  const clearAllForms = () => {
    clearLoginForm()
    clearRegisterForm()
  }

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsAuthLoading(true)
    setLoginError({})
    
    try {
      const { user: authUser, session, error } = await signInWithEmail(loginEmail, loginPassword)
      
      if (error) {
        setLoginError({ general: error.message || "Invalid email or password" })
        toast({
          title: "Login failed",
          description: error.message || "Invalid email or password",
          variant: "destructive",
        })
        return
      }
      
      if (authUser && session) {
        setUser(authUser)
        localStorage.setItem('session_token', session.token)
        localStorage.setItem('user_email', authUser.email)
        clearAllForms()
        setShowAuthDialog(false)
        setShowWelcomeMessage(true)
        setIsNewUser(false)
        
        toast({
          title: "Welcome back!",
          description: "You've successfully logged in.",
          duration: 6000,
        })
        
        // Dispatch a custom event to show welcome message on home page
        const loginEvent = new CustomEvent('newUserRegistered');
        window.dispatchEvent(loginEvent);
      }
    } catch (error) {
      console.error('Login error:', error)
      setLoginError({ general: "An unexpected error occurred. Please try again." })
      toast({
        title: "Login failed",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsAuthLoading(false)
    }
  }

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsAuthLoading(true)
    setRegisterError("")
    
    try {
      // Validate inputs
      if (!registerEmail || !registerPassword || !registerFirstName || !registerLastName) {
        setRegisterError("All fields are required.")
        setIsAuthLoading(false)
        return
      }
      
      // Password strength check
      if (registerPassword.length < 6) {
        setRegisterError("Password must be at least 6 characters.")
        setIsAuthLoading(false)
        return
      }

      const { user: authUser, session, error } = await signUpWithEmail(
        registerEmail,
        registerPassword,
        {
          full_name: `${registerFirstName} ${registerLastName}`,
          first_name: registerFirstName,
          last_name: registerLastName
        }
      )
      
      if (error) {
        console.error('Registration error:', error.message)
        setRegisterError(error.message || "Registration failed. Please try again.")
        toast({
          title: "Registration failed",
          description: error.message || "Registration failed. Please try again.",
          variant: "destructive",
        })
        return
      }
      
      if (authUser && session) {
        setUser(authUser)
        localStorage.setItem('session_token', session.token)
        localStorage.setItem('user_email', authUser.email)
        clearAllForms()
        setShowAuthDialog(false)
        setShowWelcomeMessage(true)
        setIsNewUser(true)
        
        toast({
          title: "Welcome to SummerCampSpark! ✨",
          description: "Your adventure begins now! Discover amazing summer camps that will create lifelong memories for your child.",
          duration: 6000,
        })
        
        // Dispatch a custom event to trigger the homepage welcome message
        const newUserEvent = new CustomEvent('newUserRegistered');
        window.dispatchEvent(newUserEvent);
      }
    } catch (error) {
      console.error('Registration error:', error)
      setRegisterError(error instanceof Error ? error.message : "An unexpected error occurred. Please try again.")
      toast({
        title: "Registration failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsAuthLoading(false)
    }
  }

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    try {
      setIsAuthLoading(true)
      
      if (provider === 'google') {
        await signInWithGoogle()
      } else if (provider === 'facebook') {
        await signInWithFacebook()
      }
      
      setShowAuthDialog(false)
      toast({
        title: "Redirecting...",
        description: `You'll be redirected to ${provider} to complete login.`,
      })
    } catch (error) {
      console.error(`${provider} login error:`, error)
      toast({
        title: "Login failed",
        description: `Failed to login with ${provider}. Please try again.`,
        variant: "destructive",
      })
    } finally {
      setIsAuthLoading(false)
    }
  }

  // Update useEffect for welcome message
  useEffect(() => {
    if (showWelcomeMessage) {
      const timer = setTimeout(() => {
        setShowWelcomeMessage(false)
        setIsNewUser(false)
      }, 6000)
      return () => clearTimeout(timer)
    }
  }, [showWelcomeMessage])

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 bg-gray-50">{children}</main>
      <Footer />

      <Dialog open={showAuthDialog} onOpenChange={setShowAuthDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{authTab === "login" ? "Log In" : "Create an Account"}</DialogTitle>
            <DialogDescription>
              {authTab === "login" 
                ? "Sign in to your account to access your saved camps and profile."
                : "Create a new account to save camps and manage your preferences."
              }
            </DialogDescription>
          </DialogHeader>
          <Tabs 
            value={authTab} 
            onValueChange={(value) => {
              setAuthTab(value as "login" | "register")
              clearAllForms()
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Log In</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value)
                      setLoginError(prev => ({ ...prev, email: undefined }))
                    }}
                    className={loginError.email ? "border-red-500" : ""}
                    required
                  />
                  {loginError.email && (
                    <p className="text-sm text-red-500">{loginError.email}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value)
                      setLoginError(prev => ({ ...prev, password: undefined }))
                    }}
                    className={loginError.password ? "border-red-500" : ""}
                    required
                  />
                  {loginError.password && (
                    <p className="text-sm text-red-500">{loginError.password}</p>
                  )}
                  <div className="text-right">
                    <button
                      type="button"
                      className="text-sm text-blue-600 hover:text-blue-800"
                      onClick={(e) => {
                        e.preventDefault();
                        // Functionality will be added later
                      }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                </div>
                {loginError.general && (
                  <div className="bg-red-50 text-red-500 p-3 rounded-md text-sm">
                    {loginError.general}
                  </div>
                )}
                <div className="flex flex-col space-y-4">
                  <Button type="submit" disabled={isAuthLoading}>
                    {isAuthLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      "Log In"
                    )}
                  </Button>
                  
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-gray-500">Or continue with</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleSocialLogin('google')}
                      disabled={isAuthLoading}
                    >
                      {isAuthLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Google
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleSocialLogin('facebook')}
                      disabled={isAuthLoading}
                    >
                      {isAuthLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Facebook
                    </Button>
                  </div>
                </div>
              </form>
            </TabsContent>
            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-4">
                {registerError && (
                  <div className="bg-red-50 text-red-500 p-3 rounded-md text-sm">
                    {registerError}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="register-email">Email</Label>
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="Enter your email"
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-password">Password</Label>
                  <Input
                    id="register-password"
                    type="password"
                    placeholder="Create a password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="first-name">First Name</Label>
                    <Input
                      id="first-name"
                      placeholder="First name"
                      value={registerFirstName}
                      onChange={(e) => setRegisterFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="last-name">Last Name</Label>
                    <Input
                      id="last-name"
                      placeholder="Last name"
                      value={registerLastName}
                      onChange={(e) => setRegisterLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="flex flex-col space-y-4">
                  <Button type="submit" disabled={isAuthLoading}>
                    {isAuthLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      "Create Account"
                    )}
                  </Button>
                  
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-gray-500">Or continue with</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleSocialLogin('google')}
                      disabled={isAuthLoading}
                    >
                      {isAuthLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Google
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleSocialLogin('facebook')}
                      disabled={isAuthLoading}
                    >
                      {isAuthLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Facebook
                    </Button>
                  </div>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  )
} 