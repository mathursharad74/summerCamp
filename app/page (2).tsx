"use client"

import { useEffect, useState, useCallback } from 'react'
import { CampList } from '@/components/camp-listnew'
import { CampData } from '@/lib/types'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, MapPin, Filter, Tent, Users, X, Loader2, Heart, ExternalLink } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { transformCampData } from '@/lib/transformers'
import { Camp } from '@/types/camp'
import { CampCard } from '@/components/camp-card';
import { useToast } from "@/components/ui/use-toast"
import { ReviewForm } from "@/components/review-form"
import { ReviewList } from "@/components/review-list"
import { getCampReviews } from "@/lib/api"
import { supabase } from '@/lib/supabase'
import { getCurrentUser } from "@/lib/auth"

const campCategories = {
  "Arts and Crafts": ["Painting", "Pottery", "Friendship Bracelets"],
  Sports: ["Soccer", "Basketball", "Baseball", "Volleyball", "Dodgeball"],
  "Water Activities": ["Swimming", "Kayaking", "Paddle Boating", "Water Balloon Games"],
  "Outdoor Adventures": ["Hiking", "Nature Walks", "Camping Skills"],
  "Team Building Games": ["Obstacle Courses", "Tug of War", "Human Knot"],
  "Performing Arts": ["Drama", "Dance Classes", "Talent Shows"],
  Music: ["Singing", "Karaoke Nights", "Music Workshops"],
  "Cooking Classes": ["Campfire Cooking", "Baking Sessions"],
  "Nature Exploration": ["Scavenger Hunts", "Stargazing", "Wildlife Observation"]
}

const campTypes = ["Day Camp", "Family Camp", "Overnight Camp", "Special Needs Camp"]
const ageGroups = ["2-5 years", "5-7 years", "8-10 years", "11-13 years", "14-16 years", "17-18 years"]

// Age group ranges for filtering
const ageGroupRanges = [
  { label: "2-5 years", min: 2, max: 5 },
  { label: "5-7 years", min: 5, max: 7 },
  { label: "8-10 years", min: 8, max: 10 },
  { label: "11-13 years", min: 11, max: 13 },
  { label: "14-16 years", min: 14, max: 16 },
  { label: "17-18 years", min: 17, max: 18 }
];

export default function Home() {
  const { toast } = useToast()
  const [camps, setCamps] = useState<CampData[]>([])
  const [filteredCamps, setFilteredCamps] = useState<CampData[]>([])
  const [savedCamps, setSavedCamps] = useState<CampData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null)
  const [debugInfo, setDebugInfo] = useState<string>('')
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [existingSave, setExistingSave] = useState(false)
  const [showAuthDialog, setShowAuthDialog] = useState(false)
  const [campReviews, setCampReviews] = useState<any[]>([])
  const [loadingReviews, setLoadingReviews] = useState(false)
  
  // Add state for new user welcome message
  const [showWelcomeMessage, setShowWelcomeMessage] = useState(false)
  
  // Utility function to clean URL after authentication
  const cleanAuthUrlAndRedirect = useCallback(() => {
    try {
      const url = new URL(window.location.href);
      
      // Check for any auth-related parameters
      const hasAuthCode = url.searchParams.has('code');
      const hasAuthError = url.searchParams.has('error');
      const hasAuthFrom = url.searchParams.has('from') && url.searchParams.get('from') === 'auth';
      const hasAuthHash = window.location.hash.includes('access_token') || 
                          window.location.hash.includes('error');
      
      // If we have auth parameters, clean the URL
      if (hasAuthCode || hasAuthError || hasAuthFrom || hasAuthHash) {
        console.log('[AUTH] Cleaning auth parameters from URL');
        
        // Clean up the URL to prevent issues
        window.history.replaceState({}, document.title, window.location.pathname);
        
        // If there's an auth code, always force a refresh after cleanup
        if (hasAuthCode) {
          console.log('[AUTH] Auth code detected, forcing page refresh');
          setTimeout(() => window.location.reload(), 50);
        }
      }
    } catch (error) {
      console.error('[AUTH] Error cleaning URL:', error);
    }
  }, []);
  
  // Call the cleanup function immediately when component mounts
  useEffect(() => {
    cleanAuthUrlAndRedirect();
  }, [cleanAuthUrlAndRedirect]);
  
  // Check for authentication session on component mount
  useEffect(() => {
    // Process the OAuth code if present in URL
    const processOAuthCode = async () => {
      try {
        // Check if we have a code parameter, which indicates a Supabase OAuth callback
        const urlParams = new URLSearchParams(window.location.search);
        const authCode = urlParams.get('code');
        const fromAuth = urlParams.has('from') && urlParams.get('from') === 'auth';
        
        // If we see a code parameter, this is a Supabase OAuth callback
        if (authCode) {
          console.log('[AUTH] OAuth callback detected with code, cleaning URL and refreshing...');
          
          // Immediately clean the URL to prevent infinite loops
          window.history.replaceState({}, document.title, window.location.pathname);
          
          // Get the session to verify the login completed
          const { data, error } = await supabase.auth.getSession();
          
          if (data?.session?.user) {
            console.log('[AUTH] Successfully authenticated with user:', data.session.user.email);
            
            // Store user info in localStorage
            localStorage.setItem('user_email', data.session.user.email || '');
            localStorage.setItem('session_token', generateRandomToken());
            
            // Force a reload to update all components with authentication state
            window.location.reload();
            return;
          } else if (error) {
            console.error('[AUTH] Error getting session after OAuth callback:', error);
          }
        }
        
        // If we're already on from=auth page, don't redirect again
        if (fromAuth) {
          console.log('[AUTH] Already on auth redirect page, skipping redirect');
          // Clean up the URL without refreshing the page
          const newUrl = window.location.pathname;
          window.history.replaceState({}, document.title, newUrl);
          return;
        }
        
        // Check for URL parameters from social login
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const isOAuthCallback = hashParams.has('access_token') || hashParams.has('error') || 
                               urlParams.has('error_code');
        
        // Get user directly from Supabase session
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('[AUTH] Session error:', error);
        } else if (session?.user?.email) {
          console.log('[AUTH] Got active session with user:', session.user.email);
          
          // Store in localStorage for custom auth
          localStorage.setItem('user_email', session.user.email);
          
          // Generate a session token if none exists
          if (!localStorage.getItem('session_token')) {
            localStorage.setItem('session_token', generateRandomToken());
          }
          
          // If this appears to be a fresh social login, refresh the page once
          // to ensure consistent behavior with custom login
          if (isOAuthCallback || !sessionStorage.getItem('auth_checked')) {
            console.log('[AUTH] Fresh login detected, refreshing page to update UI...');
            sessionStorage.setItem('auth_checked', 'true');
            
            // Clean URL and update UI
            setShowWelcomeMessage(true);
            
            // Dispatch event to update Navbar state
            const loginEvent = new CustomEvent('newUserRegistered');
            window.dispatchEvent(loginEvent);
            
            // Reload page after brief delay to ensure events are processed
            if (isOAuthCallback) {
              // Clean up hash and query params before refreshing
              window.history.replaceState({}, document.title, window.location.pathname);
              setTimeout(() => {
                window.location.reload();
              }, 100);
            }
          }
        }
      } catch (err) {
        console.error('[AUTH] Error processing auth:', err);
      }
    };
    
    // Define the checkAuthSession function
    const checkAuthSession = async () => {
      try {
        console.log('[DEBUG] Checking auth session...');
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('[DEBUG] Session error:', error);
          return;
        }
        
        console.log('[DEBUG] Current session:', data.session ? 'Valid' : 'Not found');
        
        // If there's a session but no user, try to refresh
        if (data.session && !data.session.user) {
          console.log('[DEBUG] Session exists but no user, refreshing...');
          const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
          
          if (refreshError) {
            console.error('[DEBUG] Session refresh error:', refreshError);
          } else {
            console.log('[DEBUG] Session refreshed:', refreshData.session ? 'Success' : 'Failed');
          }
        }
        
        // Check if this is a return from social login by looking at URL
        if (data.session) {
          const urlParams = new URLSearchParams(window.location.search);
          const fromAuth = urlParams.has('from') && urlParams.get('from') === 'auth';
          
          // If session exists and URL indicates it's a new login
          if (fromAuth) {
            setShowWelcomeMessage(true);
            
            // Clean up the URL without refreshing the page
            const newUrl = window.location.pathname;
            window.history.replaceState({}, document.title, newUrl);
            
            // Stop any further redirections
            return;
          }
        }
      } catch (err) {
        console.error('[DEBUG] Error checking auth session:', err);
      }
    };
    
    // Add a short delay before processing OAuth to prevent race conditions
    const timeoutId = setTimeout(() => {
      processOAuthCode();
      checkAuthSession();
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, []);
  
  // Add useEffect to listen for new user registration events
  useEffect(() => {
    const handleNewUserEvent = () => {
      setShowWelcomeMessage(true);
      // Hide message after 10 seconds
      setTimeout(() => {
        setShowWelcomeMessage(false);
      }, 10000);
    };
    
    window.addEventListener('newUserRegistered', handleNewUserEvent);
    
    return () => {
      window.removeEventListener('newUserRegistered', handleNewUserEvent);
    };
  }, []);
  
  // Pagination state
  const [visibleCamps, setVisibleCamps] = useState<CampData[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const campsPerPage = 20

  // Search state
  const [searchTerm, setSearchTerm] = useState("")
  const [searchLocation, setSearchLocation] = useState("")
  const [hasSearched, setHasSearched] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [selectedActivities, setSelectedActivities] = useState<string[]>([])
  const [selectedCampTypes, setSelectedCampTypes] = useState<string[]>([])
  const [selectedAgeRanges, setSelectedAgeRanges] = useState<typeof ageGroupRanges[0][]>([])
  const [sortOption, setSortOption] = useState("relevance")

  // Filter visibility state
  const [isFilterVisible, setIsFilterVisible] = useState(false)
  const [isCampTypesVisible, setIsCampTypesVisible] = useState(false)
  const [isAgeGroupsVisible, setIsAgeGroupsVisible] = useState(false)

  // Add schema verification effect
  useEffect(() => {
    const verifySchema = async () => {
      const { data, error } = await supabase
        .from('saved_camps')
        .select()
        .limit(1);
      
      if (error) {
        console.error('Schema verification error:', error);
      } else {
        console.log('Saved camps table structure:', data);
      }
    };
    
    verifySchema();
  }, []);

  useEffect(() => {
    const fetchCamps = async () => {
      try {
        const { data, error } = await supabase
          .from('campdata')
          .select('*')

        if (error) {
          setError(`Error fetching camps: ${error.message}`)
          return
        }

        if (!data || data.length === 0) {
          setError('No camps found in the database')
          return
        }

        // Transform the data to match CampData interface - exact DB schema
        const transformedCamps: CampData[] = data.map(camp => ({
          campid: camp.campid,
          camp_name: camp.camp_name,
          program_name: camp.program_name,
          website: camp.website,
          minage: camp.minage,
          maxage: camp.maxage,
          agegroup: camp.agegroup,
          camptype: camp.camptype,
          duration: camp.duration,
          minprice: camp.minprice,
          food_provided: camp.food_provided,
          address: camp.address,
          town: camp.town,
          state: camp.state,
          phonenumber: camp.phonenumber,
          email_address: camp.email_address,
          activitiesoffered: camp.activitiesoffered,
          description: camp.description
        }))

        setCamps(transformedCamps)
        setFilteredCamps(transformedCamps)
        
        // Initialize visible camps with first page
        setVisibleCamps(transformedCamps.slice(0, campsPerPage))
        setHasMore(transformedCamps.length > campsPerPage)
      } catch (err) {
        setError(`An unexpected error occurred: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setLoading(false)
      }
    }

    fetchCamps()
  }, [])

  // Update pagination when filtered camps change
  useEffect(() => {
    setCurrentPage(1)
    // First sort the filtered camps
    const sortedResults = sortFilteredCamps(filteredCamps, sortOption)
    // Then paginate the sorted results
    setVisibleCamps(sortedResults.slice(0, campsPerPage))
    setHasMore(filteredCamps.length > campsPerPage)
  }, [filteredCamps, sortOption])

  // Function to sort the entire filtered camp list
  const sortFilteredCamps = (camps: CampData[], option: string): CampData[] => {
    const sorted = [...camps]
    
    switch (option) {
      case 'price-low':
        return sorted.sort((a, b) => (a.minprice || 0) - (b.minprice || 0))
      case 'price-high':
        return sorted.sort((a, b) => (b.minprice || 0) - (a.minprice || 0))
      case 'name':
        return sorted.sort((a, b) => a.camp_name.localeCompare(b.camp_name))
      default:
        return sorted // Keep original order for relevance
    }
  }

  // Load more camps function
  const loadMoreCamps = () => {
    const nextPage = currentPage + 1
    const startIndex = (nextPage - 1) * campsPerPage
    const endIndex = startIndex + campsPerPage
    
    // Get sorted camps and slice the next page
    const sortedCamps = sortFilteredCamps(filteredCamps, sortOption)
    
    const newVisibleCamps = [
      ...visibleCamps,
      ...sortedCamps.slice(startIndex, endIndex)
    ]
    
    setVisibleCamps(newVisibleCamps)
    setCurrentPage(nextPage)
    setHasMore(endIndex < filteredCamps.length)
  }

  // Handle sort option change
  const handleSortOptionChange = (option: string) => {
    setSortOption(option)
    // Sorting is now handled by the useEffect that watches sortOption
  }

  // Function to check if a camp's age range overlaps with selected range
  const isInAgeRange = (camp: CampData, selectedRange: typeof ageGroupRanges[0]) => {
    // Use minage and maxage from database fields with proper null handling
    const campMinAge = camp.minage ?? 0;
    const campMaxAge = camp.maxage ?? 18; // Default to 18 if no max age specified
    
    // Validate age range values
    if (campMinAge < 0 || campMaxAge < 0) return false;
    if (campMinAge > campMaxAge) return false;
    
    // A camp matches if its age range overlaps with the selected range
    return campMinAge <= selectedRange.max && campMaxAge >= selectedRange.min;
  };

  const handleAgeRangeToggle = (range: typeof ageGroupRanges[0]) => {
    setSelectedAgeRanges(prev => {
      const isSelected = prev.some(r => r.label === range.label);
      if (isSelected) {
        return prev.filter(r => r.label !== range.label);
      } else {
        return [...prev, range];
      }
    });
  };

  const handleSearch = () => {
    setIsSearching(true);
    setHasSearched(true);

    let results = [...camps];

    // Filter by search term
    if (searchTerm) {
      results = results.filter(camp => 
        camp.camp_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        camp.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    
    // Filter by location
  if (searchLocation) {
    const locationParts = searchLocation.toLowerCase().split(/[\s,]+/);
    if (locationParts.length > 1) {
      // If both town and state are provided, match both
      results = results.filter(camp =>
        camp.town?.toLowerCase() === locationParts[0] &&
        camp.state?.toLowerCase() === locationParts[1]
      );
    } else {
      // Otherwise, match either town or state
      results = results.filter(camp =>
        camp.town?.toLowerCase().includes(locationParts[0]) ||
        camp.state?.toLowerCase().includes(locationParts[0])
      );
    }
  }

    // Filter by age ranges - using database field names
    if (selectedAgeRanges.length > 0) {
      results = results.filter(camp =>
        selectedAgeRanges.some(range => isInAgeRange(camp, range))
      );
    }

    // Filter by activities
    if (selectedActivities.length > 0) {
      results = results.filter(camp => {
        if (!camp.activitiesoffered) return false;
        
        // Handle both string and array types
        const activities = typeof camp.activitiesoffered === 'string'
          ? camp.activitiesoffered.toLowerCase()
          : Array.isArray(camp.activitiesoffered)
            ? camp.activitiesoffered.join(',').toLowerCase()
            : '';
            
        return selectedActivities.some(activity => 
          activities.includes(activity.toLowerCase())
        );
      });
    }

    // Filter by camp type
    if (selectedCampTypes.length > 0) {
      results = results.filter(camp =>
        camp.camptype && selectedCampTypes.includes(camp.camptype)
      );
    }

    setFilteredCamps(results);
    setIsSearching(false);
  };

  // Toggle functions
  const toggleFilter = () => setIsFilterVisible(!isFilterVisible)
  const toggleCampTypes = () => setIsCampTypesVisible(!isCampTypesVisible)
  const toggleAgeGroups = () => setIsAgeGroupsVisible(!isAgeGroupsVisible)

  // Handle selection functions
  const toggleActivity = (activity: string) => {
    setSelectedActivities(prev => 
      prev.includes(activity)
        ? prev.filter(a => a !== activity)
        : [...prev, activity]
    )
  }

  const toggleCampType = (campType: string) => {
    setSelectedCampTypes(prev => 
      prev.includes(campType)
        ? prev.filter(t => t !== campType)
        : [...prev, campType]
    )
  }

  // Apply filter functions
  const applyActivityFilters = () => {
    setIsFilterVisible(false)
    handleSearch()
  }

  const applyCampTypeFilters = () => {
    setIsCampTypesVisible(false)
    handleSearch()
  }

  const applyAgeGroupFilters = () => {
    setIsAgeGroupsVisible(false)
    handleSearch()
  }

  const resetSearch = () => {
    setSearchTerm("");
    setSearchLocation("");
    setSelectedActivities([]);
    setSelectedCampTypes([]);
    setSelectedAgeRanges([]);
    setFilteredCamps(camps);
    setHasSearched(false);
    setSortOption("relevance");
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleCampSelect = async (camp: Camp) => {
    setSelectedCamp(camp);
    
    // Check if camp is already saved
    try {
      // Use getCurrentUser instead of isAuthenticated
      const currentUser = await getCurrentUser();
      
      if (!currentUser) {
        console.log('[DEBUG] No authenticated user when checking saved status');
        return;
      }
      
      console.log('[DEBUG] Found authenticated user:', currentUser.email);
      
      // Get the user ID directly from currentUser
      const userId = currentUser.id;
      console.log('[DEBUG] Using user ID:', userId);
      
      // Check if this camp is saved by the user
      const { data, error: savedError } = await supabase
        .from('saved_camps')
        .select('*')
        .eq('userid', userId)
        .eq('campid', parseInt(camp.id.toString(), 10));
      
      // Always set a boolean value
      setExistingSave(!!data && data.length > 0);
    } catch (error) {
      console.error('[DEBUG] Error checking if camp is saved:', error);
      setExistingSave(false);
    }
    
    // Fetch reviews for this camp
    fetchCampReviews(parseInt(camp.id.toString(), 10));
  };
  
  const fetchCampReviews = async (campId: number) => {
    setLoadingReviews(true);
    try {
      const reviews = await getCampReviews(campId);
      setCampReviews(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
    } finally {
      setLoadingReviews(false);
    }
  };
  
  // Handle opening login dialog when user tries to review
  const handleReviewLoginRequired = () => {
    // Dispatch custom event to trigger the login dialog
    const openLoginEvent = new CustomEvent('openLoginDialog');
    window.dispatchEvent(openLoginEvent);
  };

  // Transform CampData to Camp type for the CampList component
  const transformToCamp = (camp: CampData): Camp => ({
    id: camp.campid,
    name: camp.camp_name,
    program_name: camp.program_name || '',
    website: camp.website || '',
    min_age: camp.minage ?? 0,
    max_age: camp.maxage ?? 18,
    age_group: camp.agegroup || '',
    camp_type: camp.camptype || '',
    duration: camp.duration || '',
    min_price: camp.minprice ?? 0,
    food_provided: camp.food_provided || '',
    address: camp.address || '',
    town: camp.town || '',
    state: camp.state || '',
    phone_number: camp.phonenumber || '',
    email_address: camp.email_address || '',
    activities_offered: camp.activitiesoffered || '',
    description: camp.description || ''
  });

  const handleClearSelectedCamp = () => {
    setSelectedCamp(null);
  };

  const handleCreateAccount = async () => {
    console.log('Create Account button clicked');
    const formData = { email: 'user@example.com', password: 'password123' }; // Example input
    const { email, password } = formData;
    // Continue with the rest of the logic...
  };

  const handleSaveCamp = async (campId: string) => {
    try {
      console.log('[DEBUG] Attempting to save camp:', campId);
      
      // Use getCurrentUser to check if user is logged in
      const currentUser = await getCurrentUser();
      console.log('[DEBUG] Current user check result:', currentUser ? 'User found' : 'No user found');
      
      if (!currentUser) {
        console.log('[DEBUG] No authenticated user for saving camp, opening login dialog');
        // Trigger the login dialog
        const event = new CustomEvent('openLoginDialog');
        window.dispatchEvent(event);
        return;
      }

      console.log('[DEBUG] User authenticated:', currentUser.email);
      console.log('[DEBUG] Found user ID:', currentUser.id);
      
      // Continue with camp saving using the user ID directly
      await proceedWithSaving(currentUser.id, campId);
    } catch (error) {
      console.error('[DEBUG] Error saving camp:', error);
      setSuccessMessage("Failed to save the camp. Please try again.");
    }
  };

  // Helper function to handle the actual saving logic
  const proceedWithSaving = async (userId: number, campId: string) => {
    try {
      // Check if camp is already saved
      const { data: existingSave, error: checkError } = await supabase
        .from('saved_camps')
        .select()
        .eq('userid', userId)
        .eq('campid', parseInt(campId, 10))
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('[DEBUG] Error checking saved status:', checkError);
      }

      // Safely determine if camp is already saved (ensure boolean value)
      const isAlreadySaved = !!existingSave;
      
      if (isAlreadySaved) {
        console.log('[DEBUG] Camp already saved');
        setSuccessMessage("This camp is already in your saved list");
        return;
      }

      console.log('[DEBUG] Saving camp to database...');
      const { error: saveError } = await supabase
        .from('saved_camps')
        .insert([
          { 
            userid: userId,
            campid: parseInt(campId, 10),
            created_at: new Date().toISOString()
          }
        ]);

      if (saveError) {
        console.error('[DEBUG] Database save error:', saveError);
        throw saveError;
      }

      console.log('[DEBUG] Camp saved successfully');
      setSuccessMessage("Camp saved successfully! ✨ View all your saved camps in your profile.");

      // Scroll to the top of the page
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('[DEBUG] Error in proceedWithSaving:', error);
      setSuccessMessage("Failed to save the camp. Please try again.");
    }
  };

  // Effect to handle the timeout for the success message
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null); // Clear the message after 5 seconds
      }, 5000); // 5 seconds

      // Cleanup function to clear the timer if the component unmounts or message changes
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const fetchSavedCamps = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        console.error('Error getting user:', userError);
        throw userError;
      }

      if (!user) {
        setError('You must be logged in to view saved camps.');
        return;
      }

      // Get the integer user ID from the users table
      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('id')
        .eq('email', user.email)
        .single();

      if (userDataError) {
        console.error('Error getting user data:', userDataError);
        setError(`Error getting user data: ${userDataError.message}`);
        return;
      }

      // Use the integer ID from users table
      const userId = userData.id;

      // Fetch saved camp IDs for the logged-in user
      const { data: savedCampIds, error: savedCampError } = await supabase
        .from('saved_camps')
        .select('campid')
        .eq('userid', userId);

      if (savedCampError) {
        setError(`Error fetching saved camps: ${savedCampError.message}`);
        return;
      }

      const campIds = savedCampIds.map(item => item.campid);
      
      // Fetch camp details for the saved camp IDs
      const { data: campsData, error: campsError } = await supabase
        .from('campdata')
        .select('*')
        .in('campid', campIds);

      if (campsError) {
        setError(`Error fetching camps: ${campsError.message}`);
        return;
      }

      setSavedCamps(campsData);
    } catch (err) {
      setError(`An unexpected error occurred: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  function generateRandomToken() {
    return Array.from(window.crypto.getRandomValues(new Uint8Array(32)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  if (loading) {
    return <div>Loading camps...</div>
  }

  if (error) {
    return <div>Error: {error}</div>
  }

  return (
    <div className="container px-4 mx-auto py-8">
      {/* Welcome Message for New Users */}
      {showWelcomeMessage && (
        <div className="mb-6 p-6 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg animate-fade-in-down">
          <div className="flex items-start justify-between">
            <div className="flex items-center">
              <div className="mr-4">
                <div className="h-12 w-12 rounded-full bg-white text-indigo-600 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
                    <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <div>
                <h2 className="text-xl font-bold mb-1">Welcome to SummerCampSpark!</h2>
                <p className="text-blue-100">Thank you for creating an account. Now you can save your favorite camps, write reviews, and get personalized recommendations.</p>
              </div>
            </div>
            <button 
              onClick={() => setShowWelcomeMessage(false)}
              className="text-white hover:text-blue-200 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
      
      {/* Success Message */}
      {successMessage && (
        <div className="mb-6 p-4 bg-green-100 text-green-800 rounded-lg">
          {successMessage}
        </div>
      )}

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
          <div className="flex gap-2">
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
            <Button 
              variant="outline" 
              className="text-sm"
              onClick={resetSearch}
            >
              Clear Search
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <Button
            variant="outline"
            className={`flex items-center justify-center ${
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
            className={`flex items-center justify-center ${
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
            className={`flex items-center justify-center ${
              selectedAgeRanges.length > 0 
                ? "bg-purple-500 text-white hover:bg-purple-600" 
                : "bg-purple-100 text-purple-800 hover:bg-purple-200"
            }`}
            onClick={toggleAgeGroups}
          >
            <Users className="h-4 w-4 mr-2" />
            Age Groups {selectedAgeRanges.length > 0 && `(${selectedAgeRanges.length})`}
          </Button>
        </div>
      </div>

      {/* Display count of found camps */}
      <div className="mb-4 text-gray-700">
        <span className="font-medium">
          Found {filteredCamps.length} {filteredCamps.length === 1 ? 'camp' : 'camps'} near you
        </span>
      </div>

      {/* Filter Dialogs */}
      {isFilterVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white w-[90%] md:w-[70%] max-h-[80vh] overflow-y-auto rounded-lg shadow-xl relative">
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
          <div className="bg-white w-[90%] md:w-[70%] max-h-[80vh] overflow-y-auto rounded-lg shadow-xl relative">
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
          <div className="bg-white w-[90%] md:w-[70%] max-h-[80vh] overflow-y-auto rounded-lg shadow-xl relative">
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
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {ageGroupRanges.map((range) => (
                  <div key={range.label} className="flex items-center">
                    <Checkbox 
                      id={range.label} 
                      checked={selectedAgeRanges.some(r => r.label === range.label)}
                      onCheckedChange={() => {
                        handleAgeRangeToggle(range);
                        handleSearch();
                      }}
                    />
                    <label htmlFor={range.label} className="ml-2 text-sm">
                      {range.label}
                    </label>
                  </div>
                ))}
              </div>
              <Button className="w-full mt-4" onClick={applyAgeGroupFilters}>
                Apply Filters {selectedAgeRanges.length > 0 && `(${selectedAgeRanges.length})`}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Camp List and Details Container */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Camp List Section */}
        <section className={`w-full ${selectedCamp ? "lg:w-[35%]" : ""} transition-all duration-300`}>
          <CampList 
            camps={hasSearched 
              ? visibleCamps.map(transformToCamp)
              : visibleCamps.map(transformToCamp)
            }
            onCampSelect={handleCampSelect}
            onSaveCamp={handleSaveCamp}
            onClearSearch={resetSearch}
            onSortOptionChange={handleSortOptionChange}
          />
          
          {/* Load More button */}
          {hasMore && (
            <div className="flex justify-center mt-8 mb-12">
              <Button 
                onClick={loadMoreCamps}
                className="px-8"
                variant="outline"
              >
                Load More Camps
              </Button>
            </div>
          )}
        </section>

        {/* Desktop Camp Details */}
        {selectedCamp && (
          <section className="hidden lg:block w-[65%] lg:sticky lg:top-4 lg:self-start transition-all duration-300">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">
                  {selectedCamp.name}
                  {existingSave && <Heart className="h-5 w-5 text-red-500 ml-2" />}
                </h2>
              </div>

              <div className="space-y-6">
                {/* Description */}
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">About</h3>
                  <p className="text-gray-600">
                    {selectedCamp.description || "No description available"}
                  </p>
                </div>

                {/* Location */}
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Location</h3>
                  <div className="flex items-center text-gray-600">
                    <MapPin className="h-4 w-4 mr-2" />
                    <p>
                      {selectedCamp.address && `${selectedCamp.address}, `}
                      {selectedCamp.town}, {selectedCamp.state}
                    </p>
                  </div>
                </div>

                {/* Program Details */}
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Program Details</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Age Range:</span>
                      <p className="font-medium">{selectedCamp.min_age}-{selectedCamp.max_age} years</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Camp Type:</span>
                      <p className="font-medium">{selectedCamp.camp_type}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Duration:</span>
                      <p className="font-medium">{selectedCamp.duration}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Price:</span>
                      <p className="font-medium">${selectedCamp.min_price}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Food:</span>
                      <p className="font-medium">{selectedCamp.food_provided}</p>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Contact Information</h3>
                  <div className="space-y-2 text-sm">
                    {selectedCamp.phone_number && (
                      <div>
                        <span className="text-gray-600">Phone: </span>
                        <span className="font-medium">{selectedCamp.phone_number}</span>
                      </div>
                    )}
                    {selectedCamp.email_address && (
                      <div>
                        <span className="text-gray-600">Email: </span>
                        <span className="font-medium">{selectedCamp.email_address}</span>
                      </div>
                    )}
                    {selectedCamp.website && (
                      <div>
                        <span className="text-gray-600">Website: </span>
                        <a 
                          href={selectedCamp.website.startsWith('http') ? selectedCamp.website : `http://${selectedCamp.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline font-medium"
                        >
                          Visit Website
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Activities */}
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Activities</h3>
                  <div className="flex flex-wrap gap-2">
                    {Array.isArray(selectedCamp.activities_offered) ? 
                      selectedCamp.activities_offered.map((activity, index) => (
                        <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                          {activity}
                        </span>
                      )) : 
                      typeof selectedCamp.activities_offered === 'string' ?
                        selectedCamp.activities_offered.split(',').map((activity, index) => (
                          <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                            {activity.trim()}
                          </span>
                        )) : 
                        <span className="text-gray-500">No activities listed</span>
                    }
                  </div>
                </div>
                
                {/* Actions */}
                <div className="flex space-x-4 mt-2">
                  <Button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSaveCamp(selectedCamp.id.toString());
                    }}
                    variant={existingSave ? "outline" : "default"}
                    className="flex-1"
                    disabled={isSearching}
                  >
                    <Heart className={`h-4 w-4 mr-2 ${existingSave ? "fill-red-500 text-red-500" : ""}`} />
                    {existingSave ? "Saved" : "Save Camp"}
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => window.open(
                      selectedCamp.website?.startsWith('http') 
                        ? selectedCamp.website 
                        : `https://${selectedCamp.website}`, 
                      '_blank'
                    )}
                    disabled={!selectedCamp.website}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Visit Website
                  </Button>
                </div>
                
                {/* Reviews Section */}
                <div className="mt-8 border-t pt-6">
                  <ReviewForm 
                    campId={parseInt(selectedCamp.id.toString(), 10)}
                    onSuccess={() => fetchCampReviews(parseInt(selectedCamp.id.toString(), 10))}
                    onNeedLogin={handleReviewLoginRequired}
                  />
                  
                  <div className="mt-6">
                    {loadingReviews ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                      </div>
                    ) : (
                      <ReviewList 
                        campId={parseInt(selectedCamp.id.toString(), 10)}
                        reviews={campReviews}
                        onRefresh={() => fetchCampReviews(parseInt(selectedCamp.id.toString(), 10))}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
        
        {/* Mobile Camp Details - Show as overlay/dialog on mobile */}
        {selectedCamp && (
          <div className="fixed inset-0 bg-white z-40 overflow-auto lg:hidden">
            <div className="p-4">
              <button 
                onClick={() => setSelectedCamp(null)}
                className="mb-4 flex items-center text-blue-600"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1"><path d="m15 18-6-6 6-6"/></svg>
                Back to list
              </button>
              
              <div className="bg-white rounded-lg">
                <div className="flex items-center mb-4">
                  <h2 className="text-2xl font-bold text-gray-800">
                    {selectedCamp.name}
                    {existingSave && <Heart className="h-5 w-5 text-red-500 ml-2" />}
                  </h2>
                </div>
                
                {/* Copy the same camp details content that's in the desktop view */}
                {/* ... */}

                <div className="space-y-6">
                  {/* Description */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">About</h3>
                    <p className="text-gray-600">
                      {selectedCamp.description || "No description available"}
                    </p>
                  </div>

                  {/* Location */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Location</h3>
                    <div className="flex items-center text-gray-600">
                      <MapPin className="h-4 w-4 mr-2" />
                      <p>
                        {selectedCamp.address && `${selectedCamp.address}, `}
                        {selectedCamp.town}, {selectedCamp.state}
                      </p>
                    </div>
                  </div>

                  {/* Program Details */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Program Details</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Age Range:</span>
                        <p className="font-medium">{selectedCamp.min_age}-{selectedCamp.max_age} years</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Camp Type:</span>
                        <p className="font-medium">{selectedCamp.camp_type}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Duration:</span>
                        <p className="font-medium">{selectedCamp.duration}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Price:</span>
                        <p className="font-medium">${selectedCamp.min_price}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Food:</span>
                        <p className="font-medium">{selectedCamp.food_provided}</p>
                      </div>
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Contact Information</h3>
                    <div className="space-y-2 text-sm">
                      {selectedCamp.phone_number && (
                        <div>
                          <span className="text-gray-600">Phone: </span>
                          <span className="font-medium">{selectedCamp.phone_number}</span>
                        </div>
                      )}
                      {selectedCamp.email_address && (
                        <div>
                          <span className="text-gray-600">Email: </span>
                          <span className="font-medium">{selectedCamp.email_address}</span>
                        </div>
                      )}
                      {selectedCamp.website && (
                        <div>
                          <span className="text-gray-600">Website: </span>
                          <a 
                            href={selectedCamp.website.startsWith('http') ? selectedCamp.website : `http://${selectedCamp.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline font-medium"
                          >
                            Visit Website
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Activities */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Activities</h3>
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(selectedCamp.activities_offered) ? 
                        selectedCamp.activities_offered.map((activity, index) => (
                          <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                            {activity}
                          </span>
                        )) : 
                        typeof selectedCamp.activities_offered === 'string' ?
                          selectedCamp.activities_offered.split(',').map((activity, index) => (
                            <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                              {activity.trim()}
                            </span>
                          )) : 
                          <span className="text-gray-500">No activities listed</span>
                      }
                    </div>
                  </div>

                  {/* Save Camp Button */}
                  {!existingSave && (
                    <div className="flex justify-center mt-4">
                      <Button 
                        variant="outline" 
                        className={`w-32 flex items-center justify-center text-sm ${existingSave ? "bg-red-500 text-white hover:bg-red-600" : "bg-white text-red-500 border border-red-500 hover:bg-red-100"}`}
                        onClick={async () => {
                          try {
                            // Use getCurrentUser instead of directly calling supabase.auth.getUser()
                            const currentUser = await getCurrentUser();
                            
                            if (!currentUser) {
                              console.log('[DEBUG] Mobile: No authenticated user, opening login dialog');
                              const event = new CustomEvent('openLoginDialog');
                              window.dispatchEvent(event);
                              return;
                            }

                            console.log('[DEBUG] Mobile: User authenticated:', currentUser.email);
                            
                            // Use user ID directly from currentUser
                            const userId = currentUser.id;
                            console.log('[DEBUG] Mobile: Using user ID:', userId);

                            if (existingSave) {
                              // Logic to remove the camp from saved camps
                              const { error: deleteError } = await supabase
                                .from('saved_camps')
                                .delete()
                                .eq('userid', userId)
                                .eq('campid', parseInt(selectedCamp.id.toString(), 10));

                              if (deleteError) throw deleteError;

                              // Instead of toast, set success message for home page
                              setSuccessMessage("Camp removed from favorites!");
                            } else {
                              // Logic to save the camp
                              // Check if already saved
                              const { data: existingSaveData } = await supabase
                                .from('saved_camps')
                                .select()
                                .eq('userid', userId)
                                .eq('campid', parseInt(selectedCamp.id.toString(), 10))
                                .single();

                              if (existingSaveData) {
                                setSuccessMessage("This camp is already in your saved list");
                                return;
                              }

                              // Save the camp
                              const { error: saveError } = await supabase
                                .from('saved_camps')
                                .insert([{
                                  userid: userId,
                                  campid: parseInt(selectedCamp.id.toString(), 10),
                                  created_at: new Date().toISOString()
                                }]);

                              if (saveError) throw saveError;

                              // Instead of toast, set success message for home page
                              setSuccessMessage("Camp saved successfully! ✨ View all your saved camps in your profile.");
                            }
                          } catch (error) {
                            console.error('Error saving camp:', error);
                            setSuccessMessage("Failed to save the camp. Please try again.");
                          }
                        }}
                      >
                        <Heart className="h-4 w-4 mr-2" />
                        Save Camp
                      </Button>
                    </div>
                  )}

                  {/* Visit Website Button */}
                  {selectedCamp.website && (
                    <div className="mt-4">
                      <Button
                        className="w-full"
                        onClick={() => window.open(
                          selectedCamp.website?.startsWith('http') 
                            ? selectedCamp.website 
                            : `https://${selectedCamp.website}`, 
                          '_blank'
                        )}
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Visit Website
                      </Button>
                    </div>
                  )}
                  
                  {/* Reviews Section for Mobile */}
                  <div className="mt-8 border-t pt-6">
                    <h3 className="font-semibold text-gray-800 mb-4">Reviews</h3>
                    
                    <ReviewForm 
                      campId={parseInt(selectedCamp.id.toString(), 10)}
                      onSuccess={() => fetchCampReviews(parseInt(selectedCamp.id.toString(), 10))}
                      onNeedLogin={handleReviewLoginRequired}
                    />
                    
                    <div className="mt-6">
                      {loadingReviews ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                        </div>
                      ) : (
                        <ReviewList 
                          campId={parseInt(selectedCamp.id.toString(), 10)}
                          reviews={campReviews}
                          onRefresh={() => fetchCampReviews(parseInt(selectedCamp.id.toString(), 10))}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}