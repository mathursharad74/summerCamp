"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, MapPin, Filter, X, Star, ChevronDown, ChevronUp, Tent, Users, Save, Loader2, Heart, LogIn, LogOut, User, BookmarkIcon, ArrowLeft, Menu } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Camp, CampReview, searchCamps, saveCamp, getSavedCamps } from "@/lib/api"
import { supabase } from "@/lib/supabase"
import { signInWithEmail, signUpWithEmail, signInWithGoogle, signInWithFacebook, signOut, getCurrentUser, CustomUser } from "@/lib/auth"
import { toast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { useRouter, useSearchParams } from "next/navigation"
import { useToast } from "@/components/ui/use-toast"
import { logger } from "@/lib/logger"
import { browserLogger } from "@/lib/browser-logger"
import Link from "next/link"
import { Footer } from "@/components/footer"

// Removed MultiSelect import and component definition

const campCategories = {
  "Arts and Crafts": ["Painting", "Pottery", "Friendship Bracelets"],
  Sports: ["Soccer", "Basketball", "Baseball", "Volleyball", "Dodgeball"],
  "Water Activities": ["Swimming", "Kayaking", "Paddle Boating", "Water Balloon Games"],
  "Outdoor Adventures": ["Hiking", "Nature Walks", "Camping Skills"],
  "Team Building Games": ["Obstacle Courses", "Tug of War", "Human Knot"],
  "Performing Arts": ["Drama", "Dance Classes", "Talent Shows"],
  Music: ["Singing", "Karaoke Nights", "Music Workshops"],
  "Cooking Classes": ["Campfire Cooking", "Baking Sessions"],
  "Nature Exploration": ["Scavenger Hunts", "Stargazing", "Wildlife Observation"],
  "Adult Activities": ["Yoga", "Meditation", "Wine Tasting", "Culinary Workshops", "Photography"],
  "Professional Development": ["Leadership Training", "Team Building", "Public Speaking"],
  "Wellness": ["Fitness Classes", "Nutrition Workshops", "Mindfulness Retreats"]
}

const campTypes = ["Day Camps", "Family Camps", "Overnight Camps", "Special Needs Camps", "Adult Camps", "Senior Camps"]
const ageGroups = ["2-5 years", "5-7 years", "8-10 years", "11-13 years", "14-16 years", "17-18 years", "18-25 years", "26-40 years", "41-60 years", "60+ years"]

const allActivities = Object.values(campCategories).flat()

// Update the component to accept initialCamps prop
interface ComponentProps {
  initialCamps?: Camp[]
}

// Create a type that combines the old dummy camp type with the new Camp type for transition
type CampWithLegacyFields = Camp & {
  detailedReviews?: { author: string; rating: number; text: string }[];
  ageGroup?: string;
  type?: string;
};

export default function Component({ initialCamps = [] }: ComponentProps) {
  // Use initialCamps if provided, otherwise use empty array
  const [camps, setCamps] = useState<Camp[]>(initialCamps)
  const [isFilterVisible, setIsFilterVisible] = useState(false)
  const [isCampTypesVisible, setIsCampTypesVisible] = useState(false)
  const [isAgeGroupsVisible, setIsAgeGroupsVisible] = useState(false)
  const [expandedReviews, setExpandedReviews] = useState<{ [key: string]: boolean }>({})
  const [sortOption, setSortOption] = useState("relevance")
  const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [showAuthDialog, setShowAuthDialog] = useState(false)
  const [authTab, setAuthTab] = useState<"login" | "register">("login")
  const [kids, setKids] = useState([{ firstName: "", lastName: "", dateOfBirth: "", activities: [] as string[] }])
  const [showCampDetails, setShowCampDetails] = useState(false)
  
  // Add search state variables
  const [searchTerm, setSearchTerm] = useState("")
  const [searchLocation, setSearchLocation] = useState("")
  const [filteredCamps, setFilteredCamps] = useState<Camp[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  
  // Add state for selected activities, camp types, and age groups
  const [selectedActivities, setSelectedActivities] = useState<string[]>([])
  const [selectedCampTypes, setSelectedCampTypes] = useState<string[]>([])
  const [selectedAgeGroups, setSelectedAgeGroups] = useState<string[]>([])

  // Add state for authentication
  const [user, setUser] = useState<CustomUser | null>(null)
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [loginError, setLoginError] = useState<{ email?: string; password?: string; general?: string }>({})
  const [registerEmail, setRegisterEmail] = useState("")
  const [registerPassword, setRegisterPassword] = useState("")
  const [registerFirstName, setRegisterFirstName] = useState("")
  const [registerLastName, setRegisterLastName] = useState("")
  const [isAuthLoading, setIsAuthLoading] = useState(false)
  const [savedCamps, setSavedCamps] = useState<number[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showProfilePage, setShowProfilePage] = useState(false)
  const [showSavedCampsPage, setShowSavedCampsPage] = useState(false)
  const [viewingSavedCamps, setViewingSavedCamps] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null)

  const toggleFilter = () => {
    setIsFilterVisible(!isFilterVisible)
  }

  const toggleCampTypes = () => {
    setIsCampTypesVisible(!isCampTypesVisible)
  }

  const toggleAgeGroups = () => {
    setIsAgeGroupsVisible(!isAgeGroupsVisible)
  }

  const toggleReviews = (campName: string) => {
    setExpandedReviews((prev) => ({
      ...prev,
      [campName]: !prev[campName],
    }))
  }

  const handleCampSelection = (camp: Camp) => {
    setSelectedCamp(camp)
    setShowCampDetails(true)
  }

  const handleSave = async (camp: Camp) => {
    logger.info(`Attempting to save camp: ${camp.name} (ID: ${camp.id})`)
    browserLogger.info(`Attempting to save camp: ${camp.name} (ID: ${camp.id})`, { campId: camp.id })
    
    if (!isLoggedIn) {
      logger.info('User not logged in, showing auth dialog')
      browserLogger.info('User not logged in, showing auth dialog')
      setShowAuthDialog(true)
      setAuthTab("login")
      return
    }
    
    setIsSaving(true)
    
    try {
      if (!user || !user.id) {
        const errorMsg = "User ID is missing"
        logger.error(errorMsg, { user })
        browserLogger.error(errorMsg, { user: user ? { id: user.id, email: user.email } : null })
        throw new Error(errorMsg)
      }
      
      // First get the parent_id for this user
      const { data: parentData, error: parentError } = await supabase
        .from('parents')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (parentError || !parentData) {
        const errorMsg = `Error fetching parent record: ${parentError?.message || 'No parent record found'}`;
        logger.error(errorMsg);
        browserLogger.error(errorMsg);
        throw new Error(errorMsg);
      }
      
      const parentId = parentData.id;
      
      logger.debug(`Calling saveCamp API for user ${user.id} (parent ID: ${parentId}) and camp ${camp.id}`)
      browserLogger.debug(`Calling saveCamp API for user ${user.id} (parent ID: ${parentId}) and camp ${camp.id}`)
      const success = await saveCamp(parentId, camp.id)
      
      if (success) {
        // Update local state
        logger.info(`Successfully saved camp ${camp.id} for user ${user.id} (parent ID: ${parentId})`)
        browserLogger.info(`Successfully saved camp ${camp.id} for user ${user.id} (parent ID: ${parentId})`)
        setSavedCamps(prev => [...prev, camp.id])
        setMessage({
          text: `${camp.name} has been added to your saved camps.`,
          type: 'success'
        });
        
        setTimeout(() => {
          setMessage(null);
        }, 10000);
    } else {
        logger.error(`Failed to save camp ${camp.id} for user ${user.id} (parent ID: ${parentId})`)
        browserLogger.error(`Failed to save camp ${camp.id} for user ${user.id} (parent ID: ${parentId})`, { 
          campId: camp.id,
          userId: user.id,
          parentId: parentId,
          campName: camp.name
        })
        setMessage({
          text: "Failed to save camp. Please try again.",
          type: 'error'
        });
      }
    } catch (error) {
      logger.error('Error in handleSave function', { 
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        campId: camp.id,
        userId: user?.id
      })
      browserLogger.error('Error in handleSave function', { 
        error: error instanceof Error ? error.message : String(error),
        campId: camp.id,
        userId: user?.id
      })
      setMessage({
        text: "An unexpected error occurred. Please try again.",
        type: 'error'
      });
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddKid = () => {
    setKids([...kids, { firstName: "", lastName: "", dateOfBirth: "", activities: [] }])
  }

  const handleKidChange = (index: number, field: string, value: string | string[]) => {
    const newKids = [...kids]
    newKids[index] = { ...newKids[index], [field]: value }
    setKids(newKids)
  }

  // Handle login with email/password
  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsAuthLoading(true)
    setLoginError({}) // Clear previous errors
    
    // Basic validation
    if (!loginEmail) {
      setLoginError(prev => ({ ...prev, email: "Email is required" }))
      setIsAuthLoading(false)
      return
    }
    if (!loginPassword) {
      setLoginError(prev => ({ ...prev, password: "Password is required" }))
      setIsAuthLoading(false)
      return
    }
    
    try {
      const { user: authUser, error } = await signInWithEmail(loginEmail, loginPassword)
      
      if (error) {
        setLoginError(prev => ({ 
          ...prev, 
          general: error.message || "Invalid email or password" 
        }))
        return
      }
      
      if (authUser) {
        setUser(authUser)
    setIsLoggedIn(true)
    setShowAuthDialog(false)
        setMessage({
          text: "Welcome back! You've successfully logged in.",
          type: 'success'
        });
        
        setTimeout(() => {
          setMessage(null);
        }, 10000);
        
        // Fetch saved camps
        fetchSavedCamps()
      }
    } catch (error) {
      console.error('Login error:', error)
      setLoginError(prev => ({ 
        ...prev, 
        general: "An unexpected error occurred. Please try again." 
      }))
    } finally {
      setIsAuthLoading(false)
    }
  }

  // Handle registration
  const handleRegistration = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsAuthLoading(true)
    
    try {
      const { user: authUser, error } = await signUpWithEmail(
        registerEmail,
        registerPassword,
        registerFirstName,
        registerLastName
      )
      
      if (error) {
        console.error('Registration error:', error);
        setMessage({
          text: error.message || "Registration failed. Please try again.",
          type: 'error'
        });
        return;
      }
      
      if (authUser) {
        setUser(authUser);
        setIsLoggedIn(true);
        setShowAuthDialog(false);
        setMessage({
          text: "Welcome! Your account has been created successfully.",
          type: 'success'
        });
        
        // Fetch saved camps
        fetchSavedCamps();
      }
    } catch (error) {
      console.error('Registration error:', error);
      setMessage({
        text: error instanceof Error ? error.message : "An unexpected error occurred. Please try again.",
        type: 'error'
      });
    } finally {
      setIsAuthLoading(false);
    }
  }

  // Handle social login
  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    try {
      setIsLoading(true);
      
      if (provider === 'google') {
        await signInWithGoogle();
        // The redirect will happen automatically, so we don't need to do anything else here
      } else if (provider === 'facebook') {
        await signInWithFacebook();
        // The redirect will happen automatically, so we don't need to do anything else here
      }
      
      // Close the dialog as the user will be redirected
      setShowAuthDialog(false);
      
      toast({
        title: "Redirecting...",
        description: `You'll be redirected to ${provider} to complete login.`,
        variant: "default",
      });
    } catch (error) {
      console.error(`${provider} login error:`, error);
      toast({
        title: "Login failed",
        description: `Failed to login with ${provider}. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Handle logout
  const handleLogout = async () => {
    try {
      const { error } = await signOut()
      
      if (error) {
        setMessage({
          text: error.message,
          type: 'error'
        });
        return
      }
      
      setUser(null)
      setIsLoggedIn(false)
      setSavedCamps([])
      setMessage({
        text: "You've been successfully logged out.",
        type: 'success'
      });
    } catch (error) {
      console.error('Logout error:', error)
      setMessage({
        text: "An unexpected error occurred. Please try again.",
        type: 'error'
      });
    }
  }

  // Add search function
  const handleSearch = async () => {
    setIsSearching(true);
    setHasSearched(true);
    
    try {
      const results = await searchCamps(
        searchTerm || undefined,
        searchLocation || undefined,
        selectedActivities.length > 0 ? selectedActivities : undefined,
        selectedCampTypes.length > 0 ? selectedCampTypes : undefined,
        selectedAgeGroups.length > 0 ? selectedAgeGroups : undefined
      );
      
      setFilteredCamps(results);
      setMessage({
        text: `Found ${results.length} camps matching your criteria.`,
        type: 'info'
      });
      
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (error) {
      console.error('Error searching camps:', error);
      setMessage({
        text: "An error occurred while searching for camps. Please try again.",
        type: 'error'
      });
    } finally {
      setIsSearching(false);
    }
  };

  // Handle key press for search inputs
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  // Reset search
  const resetSearch = () => {
    setSearchTerm("");
    setSearchLocation("");
    setSelectedActivities([]);
    setSelectedCampTypes([]);
    setSelectedAgeGroups([]);
    setFilteredCamps(camps); // Show all camps again
    setHasSearched(false);
    setSelectedCamp(null);
    setSortOption("relevance");
    
    // Show message
    setMessage({
      text: `Filters cleared. Showing all ${camps.length} camps.`,
      type: 'info'
    });

    // Clear message after 3 seconds
    setTimeout(() => setMessage(null), 3000);
  };

  // Handle activity selection
  const toggleActivity = (activity: string) => {
    setSelectedActivities(prev => 
      prev.includes(activity)
        ? prev.filter(a => a !== activity)
        : [...prev, activity]
    )
  }

  // Handle camp type selection
  const toggleCampType = (campType: string) => {
    setSelectedCampTypes(prev => 
      prev.includes(campType)
        ? prev.filter(t => t !== campType)
        : [...prev, campType]
    )
  }

  // Handle age group selection
  const toggleAgeGroup = (ageGroup: string) => {
    setSelectedAgeGroups(prev => 
      prev.includes(ageGroup)
        ? prev.filter(a => a !== ageGroup)
        : [...prev, ageGroup]
    )
  }

  // Apply filters and close the filter dialog
  const applyActivityFilters = () => {
    setIsFilterVisible(false)
    handleSearch()
  }

  // Apply camp type filters and close the dialog
  const applyCampTypeFilters = () => {
    setIsCampTypesVisible(false)
    handleSearch()
  }

  // Apply age group filters and close the dialog
  const applyAgeGroupFilters = () => {
    setIsAgeGroupsVisible(false)
    handleSearch()
  }

  const sortedCamps = [...(hasSearched ? filteredCamps : camps)].sort((a, b) => {
    switch (sortOption) {
      case "price-low":
        return (a?.min_price || 0) - (b?.min_price || 0);
      case "price-high":
        return (b?.min_price || 0) - (a?.min_price || 0);
      case "distance":
        return (a?.state || '').localeCompare(b?.state || '');
      default:
        return (a?.name || '').localeCompare(b?.name || '');
    }
  });

  // Check for current user on component mount
  useEffect(() => {
    const checkUser = async () => {
      try {
        const currentUser = await getCurrentUser()
        
        if (currentUser) {
          setUser(currentUser)
          setIsLoggedIn(true)
          // Fetch saved camps
          fetchSavedCamps()
        }
      } catch (error) {
        console.error('Error checking user:', error)
        setUser(null)
                  setIsLoggedIn(false)
      }
    }
    
    checkUser()
    
    // No need for Supabase auth state listener with our custom auth
    
    return () => {
      // No cleanup needed
    }
  }, [])

  // Fetch saved camps for the logged-in user
  const fetchSavedCamps = async () => {
    if (!user || !user.id) {
      logger.info('Not fetching saved camps - user not logged in or missing ID');
      browserLogger.info('Not fetching saved camps - user not logged in or missing ID');
      return;
    }
    
    logger.info(`Fetching saved camps for user ${user.id}`);
    browserLogger.info(`Fetching saved camps for user ${user.id}`);
    
    try {
      // First get the parent_id for this user
      const { data: parentData, error: parentError } = await supabase
        .from('parents')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (parentError || !parentData) {
        logger.error(`Error fetching parent record: ${parentError?.message || 'No parent record found'}`);
        browserLogger.error(`Error fetching parent record: ${parentError?.message || 'No parent record found'}`);
        return;
      }
      
      const parentId = parentData.id;
      
      const savedCampsData = await getSavedCamps(parentId);
      if (savedCampsData && savedCampsData.length > 0) {
        const campIds = savedCampsData.map(camp => camp.id);
        logger.info(`Found ${savedCampsData.length} saved camps for user ${user.id}`, { campIds });
        browserLogger.info(`Found ${savedCampsData.length} saved camps for user ${user.id}`, { 
          count: savedCampsData.length,
          campIds
        });
        setSavedCamps(campIds);
                } else {
        logger.info(`No saved camps found for user ${user.id}`);
        browserLogger.info(`No saved camps found for user ${user.id}`);
        setSavedCamps([]);
      }
    } catch (error) {
      logger.error('Error in fetchSavedCamps function', { 
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        userId: user.id
      });
      browserLogger.error('Error in fetchSavedCamps function', { 
        error: error instanceof Error ? error.message : String(error),
        userId: user.id
      });
      setSavedCamps([]);
      toast({
        title: "Error",
        description: "Failed to load your saved camps. Please refresh the page.",
        variant: "destructive",
      });
    }
  }

  // Check if a camp is saved
  const isCampSaved = (campId: number) => {
    return savedCamps.includes(campId)
  }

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

  // Add this useEffect to fetch saved camps when viewing saved camps page
  useEffect(() => {
    const fetchSavedCamps = async () => {
      if (viewingSavedCamps && user?.id) {
        try {
          // Get the parent_id for this user
          const { data: parentData, error: parentError } = await supabase
            .from('parents')
            .select('id')
            .eq('user_id', user.id)
            .single();
          
          if (parentError || !parentData) {
            console.error('Error fetching parent record:', parentError);
            return;
          }
          
          // Fetch saved camps
          const savedCampsData = await getSavedCamps(parentData.id);
          setCamps(savedCampsData);
        } catch (error) {
          console.error('Error fetching saved camps:', error);
        }
      }
    };

    fetchSavedCamps();
  }, [viewingSavedCamps, user?.id]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Add skip link for keyboard users */}
      <a 
        href="#main-content" 
        className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:text-blue-600"
      >
        Skip to main content
      </a>

      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              {/* Removed Home link */}
            </div>
            
            <nav className="hidden md:flex items-center space-x-6">
              {/* Removed user profile menu */}
          </nav>

            <button
              className="md:hidden p-2"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {isMobileMenuOpen && (
            <div className="md:hidden mt-4 pb-4">
              <nav className="flex flex-col space-y-2" aria-label="Mobile navigation">
                {/* Removed user profile menu */}
              </nav>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1">
        {message && (
          <div className={`container mx-auto px-4 py-2 ${
            message.type === 'success' ? 'bg-green-100 text-green-800' :
            message.type === 'error' ? 'bg-red-100 text-red-800' :
            'bg-blue-100 text-blue-800'
          }`}>
            <p className="text-center font-poppins">{message.text}</p>
          </div>
        )}
        {viewingSavedCamps ? (
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-3xl font-bold font-playfair text-gray-800">Your Saved Camps</h1>
              <Button 
                variant="outline" 
                onClick={() => setViewingSavedCamps(false)}
                className="flex items-center gap-2 font-poppins"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Search
              </Button>
            </div>

            {camps.length === 0 ? (
              <div className="text-center py-12">
                <BookmarkIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h2 className="text-xl font-semibold mb-2">No Saved Camps Yet</h2>
                <p className="text-gray-600 mb-4">You haven't saved any camps yet. Start exploring and save your favorites!</p>
                <Button onClick={() => setViewingSavedCamps(false)}>
                  Find Camps
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {camps.map((camp) => (
                  <div 
                    key={camp.id} 
                    className="bg-white rounded-lg shadow-md overflow-hidden"
                    role="article"
                    aria-labelledby={`camp-title-${camp.id}`}
                  >
                    <div className="relative h-48">
                      <img
                        src={camp.image || '/placeholder-camp.jpg'}
                        alt={`${camp.name} camp image`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 right-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="bg-white/80 hover:bg-white"
                          onClick={() => handleSave(camp)}
                          aria-label={isCampSaved(camp.id) ? "Remove from saved camps" : "Save camp"}
                        >
                          <Heart className="h-5 w-5 text-red-500 fill-red-500" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 id={`camp-title-${camp.id}`} className="text-lg font-semibold mb-2">{camp.name}</h3>
                      <div className="flex items-center mb-2">
                        <Star className="h-4 w-4 text-yellow-400 fill-yellow-400 mr-1" />
                        <span className="text-sm text-gray-600">
                          {camp.rating} ({camp.reviews} reviews)
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600 mb-2">
                        <MapPin className="h-4 w-4 mr-1" />
                        {camp.location}
                      </div>
                      <div className="flex flex-wrap gap-1 mb-4">
                        {camp.activities.slice(0, 3).map((activity, i) => (
                          <span key={i} className="bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-0.5 rounded">
                            {activity}
                          </span>
                        ))}
                        {camp.activities.length > 3 && (
                          <span className="text-xs text-gray-500">+{camp.activities.length - 3} more</span>
                        )}
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">{camp.price}</span>
                        <Button onClick={() => handleCampSelection(camp)}>
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="container mx-auto px-4 py-8">
        <div className="bg-white p-6 rounded-lg shadow-md mb-8">
              <h1 className="text-3xl font-bold font-playfair text-gray-800 mb-4">Find Your Perfect Summer Camp</h1>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
                  <Input 
                    placeholder="Search by activity, camp type, age group..." 
                    className="pl-10 font-poppins" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  {searchTerm && (
                    <button 
                      className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                      onClick={() => setSearchTerm("")}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
            </div>
            <div className="flex-1 relative">
                  <Input 
                    placeholder="Where?" 
                    className="pl-10 font-poppins" 
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
              <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  {searchLocation && (
                    <button 
                      className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                      onClick={() => setSearchLocation("")}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
            </div>
                <Button 
                  className="w-full sm:w-auto font-poppins"
                  onClick={handleSearch}
                  disabled={isSearching}
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    "Search"
                  )}
                </Button>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <Button
              variant="outline"
                  className={`flex items-center justify-center font-poppins ${
                    selectedActivities.length > 0 
                      ? "bg-blue-500 text-white hover:bg-blue-600" 
                      : "bg-blue-100 text-blue-800 hover:bg-blue-200"
                  }`}
              onClick={toggleFilter}
            >
              <Filter className="h-4 w-4 mr-2" />
                  Activities {selectedActivities.length > 0 && `(${selectedActivities.length})`}
            </Button>
            <Button
              variant="outline"
                  className={`flex items-center justify-center font-poppins ${
                    selectedCampTypes.length > 0 
                      ? "bg-green-500 text-white hover:bg-green-600" 
                      : "bg-green-100 text-green-800 hover:bg-green-200"
                  }`}
              onClick={toggleCampTypes}
            >
              <Tent className="h-4 w-4 mr-2" />
                  Camp Types {selectedCampTypes.length > 0 && `(${selectedCampTypes.length})`}
            </Button>
            <Button
              variant="outline"
                  className={`flex items-center justify-center font-poppins ${
                    selectedAgeGroups.length > 0 
                      ? "bg-purple-500 text-white hover:bg-purple-600" 
                      : "bg-purple-100 text-purple-800 hover:bg-purple-200"
                  }`}
              onClick={toggleAgeGroups}
            >
              <Users className="h-4 w-4 mr-2" />
                  Age Groups {selectedAgeGroups.length > 0 && `(${selectedAgeGroups.length})`}
            </Button>
          </div>
        </div>

        <div className="flex flex-row gap-8">
          <section className={`w-full ${selectedCamp ? "lg:w-1/2" : ""} transition-all duration-300`}>
            <div className="mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold font-playfair text-gray-800">
                      {hasSearched 
                        ? `${filteredCamps.length} Camp${filteredCamps.length !== 1 ? 's' : ''} Found` 
                        : "Summer Camps Near You"}
                    </h2>
                    <Button 
                      variant="default" 
                      size="default"
                      onClick={resetSearch}
                      className="font-poppins bg-[#2B6CB0] hover:bg-[#2C5282] text-white"
                    >
                      Clear Search
                    </Button>
                  </div>
              <div className="flex items-center">
                    <span className="mr-2 text-sm text-gray-600 font-poppins">Sort by:</span>
                <Select onValueChange={setSortOption} defaultValue={sortOption}>
                      <SelectTrigger className="w-[180px] font-poppins">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                        <SelectItem value="relevance" className="font-poppins">Relevance</SelectItem>
                        <SelectItem value="price-low" className="font-poppins">Price: Low to High</SelectItem>
                        <SelectItem value="price-high" className="font-poppins">Price: High to Low</SelectItem>
                        <SelectItem value="distance" className="font-poppins">Distance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
                  {sortedCamps.length > 0 ? (
                    sortedCamps.map((camp, index) => (
                <div
                        key={camp.id || index}
                        className="bg-white rounded-lg shadow-md p-4 cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleCampSelection(camp)}
                >
                        <h3 className="text-xl font-semibold font-playfair text-gray-800 mb-2">{camp.name}</h3>
                        <p className="text-gray-600 font-poppins mb-2">{camp.town}, {camp.state}</p>
                  <div className="flex items-center mb-2">
                    <div className="flex items-center">
                      <span className="text-sm text-gray-600 font-poppins">
                        Ages: {camp.min_age}-{camp.max_age} ({camp.age_group})
                    </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded font-poppins">
                      {camp.camp_type}
                      </span>
                    <span className="bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-0.5 rounded font-poppins">
                      {camp.duration}
                    </span>
                  </div>
                        <p className="text-sm text-gray-600 font-poppins">
                    Price: ${camp.min_price} • Food: {camp.food_provided}
                  </p>
                  <Button
                          variant={isCampSaved(camp.id) ? "default" : "outline"}
                    size="sm"
                          className={`mt-2 font-poppins ${isCampSaved(camp.id) ? "bg-red-500 hover:bg-red-600" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation()
                            handleSave(camp)
                          }}
                          disabled={isSaving}
                        >
                          {isSaving ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Heart className={`h-4 w-4 mr-2 ${isCampSaved(camp.id) ? "fill-white" : ""}`} />
                          )}
                          {isCampSaved(camp.id) ? "Saved" : "Save"}
                  </Button>
                </div>
                    ))
                  ) : (
                    <div className="bg-white p-8 rounded-lg shadow-md text-center">
                      <div className="text-gray-400 mb-4">
                        <Search className="h-12 w-12 mx-auto" />
                      </div>
                      <h3 className="text-xl font-semibold font-playfair text-gray-800 mb-2">No camps found</h3>
                      <p className="text-gray-600 font-poppins mb-4">
                        We couldn't find any camps matching your search criteria.
                      </p>
                      <Button onClick={resetSearch} className="font-poppins">Clear Search</Button>
                    </div>
                  )}
            </div>
          </section>

          {selectedCamp && (
            <section className="w-full lg:w-1/2 lg:sticky lg:top-4 lg:self-start transition-all duration-300">
              <div className="bg-white p-6 rounded-lg shadow-md h-full overflow-y-auto">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-2xl font-bold font-playfair text-gray-800">{selectedCamp.name}</h2>
                  <button
                    onClick={() => setSelectedCamp(null)}
                    className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                    aria-label="Close camp details"
                  >
                    <X className="h-5 w-5 text-gray-500" />
                  </button>
                  </div>
                
                <p className="text-gray-600 mb-4">{selectedCamp.description}</p>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Location</h3>
                    <p className="text-gray-600">
                      {selectedCamp.address}<br />
                      {selectedCamp.town}, {selectedCamp.state}
                    </p>
                </div>

                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Program Details</h3>
                    <ul className="space-y-2 text-gray-600">
                      <li><span className="font-medium">Program Name:</span> {selectedCamp.program_name}</li>
                      <li><span className="font-medium">Age Group:</span> {selectedCamp.min_age}-{selectedCamp.max_age} ({selectedCamp.age_group})</li>
                      <li><span className="font-medium">Camp Type:</span> {selectedCamp.camp_type}</li>
                      <li><span className="font-medium">Duration:</span> {selectedCamp.duration}</li>
                      <li><span className="font-medium">Price:</span> ${selectedCamp.min_price}</li>
                      <li><span className="font-medium">Food Provided:</span> {selectedCamp.food_provided}</li>
                    </ul>
                </div>

                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Contact Information</h3>
                    <ul className="space-y-2 text-gray-600">
                      <li><span className="font-medium">Phone:</span> {selectedCamp.phone_number}</li>
                      <li><span className="font-medium">Email:</span> {selectedCamp.email_address}</li>
                      {selectedCamp.website && (
                        <li>
                          <span className="font-medium">Website:</span>{' '}
                          <a 
                            href={selectedCamp.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            Visit Website
                          </a>
                  </li>
                      )}
                </ul>
                </div>

                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Activities Offered</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedCamp.activities_offered.map((activity, index) => (
                        <span 
                          key={index} 
                          className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded"
                        >
                          {activity}
                        </span>
                              ))}
                            </div>
                          </div>
                        </div>

                <div className="mt-6">
                  <Button 
                    className="w-full" 
                    onClick={() => selectedCamp && handleSave(selectedCamp)}
                    disabled={isSaving}
                    variant={selectedCamp && isCampSaved(selectedCamp.id) ? "default" : "outline"}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Heart className={`h-4 w-4 mr-2 ${selectedCamp && isCampSaved(selectedCamp.id) ? "fill-white" : ""}`} />
                    )}
                    {selectedCamp && isCampSaved(selectedCamp.id) ? "Saved" : "Save Camp"}
                  </Button>
                </div>
              </div>
            </section>
          )}
        </div>
          </div>
        )}
      </main>

      <Footer />

      {isFilterVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white w-[70%] max-h-[80vh] overflow-y-auto rounded-lg shadow-xl relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={toggleFilter}
            >
              <X className="h-6 w-6" />
            </Button>
            <div className="p-6">
              <h2 className="text-2xl font-semibold mb-4">Filter by Activities</h2>
              {Object.entries(campCategories).map(([category, activities]) => (
                <div key={category} className="mb-6">
                  <h3 className="font-semibold mb-2 text-lg">{category}</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {activities.map((activity) => (
                      <div key={activity} className="flex items-center">
                        <Checkbox 
                          id={activity} 
                          checked={selectedActivities.includes(activity)}
                          onCheckedChange={() => toggleActivity(activity)}
                        />
                        <label htmlFor={activity} className="ml-2 text-sm">
                          {activity}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <Button className="w-full mt-4" onClick={applyActivityFilters}>
                Apply Filters {selectedActivities.length > 0 && `(${selectedActivities.length})`}
              </Button>
            </div>
          </div>
        </div>
      )}

      {isCampTypesVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white w-[70%] max-h-[80vh] overflow-y-auto rounded-lg shadow-xl relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={toggleCampTypes}
            >
              <X className="h-6 w-6" />
            </Button>
            <div className="p-6">
              <h2 className="text-2xl font-semibold mb-4">Filter by Camp Types</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {campTypes.map((type) => (
                  <div key={type} className="flex items-center">
                    <Checkbox 
                      id={type} 
                      checked={selectedCampTypes.includes(type)}
                      onCheckedChange={() => toggleCampType(type)}
                    />
                    <label htmlFor={type} className="ml-2 text-sm">
                      {type}
                    </label>
                  </div>
                ))}
              </div>
              <Button className="w-full mt-4" onClick={applyCampTypeFilters}>
                Apply Filters {selectedCampTypes.length > 0 && `(${selectedCampTypes.length})`}
              </Button>
            </div>
          </div>
        </div>
      )}

      {isAgeGroupsVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white w-[70%] max-h-[80vh] overflow-y-auto rounded-lg shadow-xl relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={toggleAgeGroups}
            >
              <X className="h-6 w-6" />
            </Button>
            <div className="p-6">
              <h2 className="text-2xl font-semibold mb-4">Filter by Age Groups</h2>
              
              <div className="mb-4">
                <h3 className="text-lg font-medium mb-2">Children & Youth</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {ageGroups.slice(0, 6).map((group) => (
                  <div key={group} className="flex items-center">
                      <Checkbox 
                        id={group} 
                        checked={selectedAgeGroups.includes(group)}
                        onCheckedChange={() => toggleAgeGroup(group)}
                      />
                    <label htmlFor={group} className="ml-2 text-sm">
                      {group}
                    </label>
                  </div>
                ))}
              </div>
            </div>
              
              <div className="mb-4">
                <h3 className="text-lg font-medium mb-2">Adults</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {ageGroups.slice(6).map((group) => (
                    <div key={group} className="flex items-center">
                      <Checkbox 
                        id={group} 
                        checked={selectedAgeGroups.includes(group)}
                        onCheckedChange={() => toggleAgeGroup(group)}
                      />
                      <label htmlFor={group} className="ml-2 text-sm">
                        {group}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              
              <Button className="w-full mt-4" onClick={applyAgeGroupFilters}>
                Apply Filters {selectedAgeGroups.length > 0 && `(${selectedAgeGroups.length})`}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={showAuthDialog} onOpenChange={setShowAuthDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{authTab === "login" ? "Log In" : "Create an Account"}</DialogTitle>
          </DialogHeader>
          <Tabs value={authTab} onValueChange={(value) => setAuthTab(value as "login" | "register")}>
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
                    aria-required="true"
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
                    aria-required="true"
                  />
                  {loginError.password && (
                    <p className="text-sm text-red-500">{loginError.password}</p>
                  )}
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
                      disabled={isLoading}
                    >
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Google
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleSocialLogin('facebook')}
                      disabled={isLoading}
                    >
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Facebook
                    </Button>
                  </div>
                </div>
              </form>
            </TabsContent>
            <TabsContent value="register">
              <form onSubmit={handleRegistration} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    placeholder="Enter your first name"
                    value={registerFirstName}
                    onChange={(e) => setRegisterFirstName(e.target.value)}
                    required
                    aria-required="true"
                  />
                  </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    placeholder="Enter your last name"
                    value={registerLastName}
                    onChange={(e) => setRegisterLastName(e.target.value)}
                    required
                    aria-required="true"
                  />
                  </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    required
                    aria-required="true"
                  />
                  </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    required
                    aria-required="true"
                  />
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
                      disabled={isLoading}
                    >
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Google
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => handleSocialLogin('facebook')}
                      disabled={isLoading}
                    >
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Facebook
                    </Button>
                  </div>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
      
      <Toaster />

      {/* Profile Page Dialog */}
      <Dialog open={showProfilePage} onOpenChange={setShowProfilePage}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Your Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium">Personal Information</h3>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input id="fullName" value={user?.full_name || ''} readOnly className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={user?.email || ''} readOnly className="mt-1" />
                </div>
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Children</h3>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleAddKid}
                >
                  Add Child
                </Button>
              </div>
              
              <div className="space-y-4 mt-2">
                  {kids.map((kid, index) => (
                  <div key={index} className="border border-gray-200 rounded-md p-4">
                    <h4 className="font-medium mb-2">Child {index + 1}</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor={`firstName-${index}`}>First Name</Label>
                        <Input
                          id={`firstName-${index}`} 
                          value={kid.firstName}
                          onChange={(e) => handleKidChange(index, 'firstName', e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor={`lastName-${index}`}>Last Name</Label>
                        <Input
                          id={`lastName-${index}`} 
                          value={kid.lastName}
                          onChange={(e) => handleKidChange(index, 'lastName', e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div className="col-span-2">
                        <Label htmlFor={`dob-${index}`}>Date of Birth</Label>
                        <Input
                          id={`dob-${index}`} 
                          type="date"
                          value={kid.dateOfBirth}
                          onChange={(e) => handleKidChange(index, 'dateOfBirth', e.target.value)}
                          className="mt-1"
                        />
                      </div>
                    </div>
                            </div>
                          ))}
                        </div>
                      </div>
                </div>
                <DialogFooter>
            <Button type="button" onClick={() => setShowProfilePage(false)}>Close</Button>
                </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
