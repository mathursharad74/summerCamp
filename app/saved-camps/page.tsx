"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase-client'
import { getCurrentUser } from "@/lib/auth"
import { Camp } from '@/types/camp'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Info, Heart, Trash2, ExternalLink, MapPin } from 'lucide-react'

export default function SavedCampsPage() {
  const [camps, setCamps] = useState<Camp[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const router = useRouter()

  const fetchSavedCamps = async () => {
    setLoading(true);
    try {
      // Use getCurrentUser to get the authenticated user
      const currentUser = await getCurrentUser();
      
      if (!currentUser) {
        router.push('/');
        return;
      }

      // Get user ID directly from currentUser
      const userId = currentUser.id;

      const { data: savedCamps, error: savedError } = await supabase
        .from('saved_camps')
        .select(`
          campid,
          campdata (
            campid,
            camp_name,
            program_name,
            website,
            minage,
            maxage,
            agegroup,
            camptype,
            duration,
            minprice,
            food_provided,
            address,
            town,
            state,
            phonenumber,
            email_address,
            activitiesoffered,
            description
          )
        `)
        .eq('userid', userId) as { data: any[] | null, error: any }

      if (savedError) throw savedError

      if (savedCamps) {
        const transformedCamps = savedCamps.map(savedCamp => ({
          id: savedCamp.campdata.campid,
          name: savedCamp.campdata.camp_name,
          program_name: savedCamp.campdata.program_name,
          website: savedCamp.campdata.website,
          min_age: savedCamp.campdata.minage,
          max_age: savedCamp.campdata.maxage,
          age_group: savedCamp.campdata.agegroup,
          camp_type: savedCamp.campdata.camptype,
          duration: savedCamp.campdata.duration,
          min_price: savedCamp.campdata.minprice,
          food_provided: savedCamp.campdata.food_provided,
          address: savedCamp.campdata.address,
          town: savedCamp.campdata.town,
          state: savedCamp.campdata.state,
          phone_number: savedCamp.campdata.phonenumber,
          email_address: savedCamp.campdata.email_address,
          activities_offered: savedCamp.campdata.activitiesoffered,
          description: savedCamp.campdata.description
        }))
        setCamps(transformedCamps)
      }
    } catch (err) {
      console.error('Error fetching saved camps:', err)
      setError('Failed to fetch saved camps')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSavedCamps()
  }, [router])

  const handleViewDetails = (camp: Camp) => {
    setSelectedCamp(camp);
    window.scrollTo(0, 0);
  };

  const handleBackToList = () => {
    setSelectedCamp(null);
  };

  const handleRemoveCamp = async (campId: string | number) => {
    try {
      setIsDeleting(true);
      const currentUser = await getCurrentUser();
      
      if (!currentUser) {
        router.push('/');
        return;
      }

      const userId = currentUser.id;
      
      const { error } = await supabase
        .from('saved_camps')
        .delete()
        .eq('userid', userId)
        .eq('campid', parseInt(campId.toString(), 10));

      if (error) throw error;
      
      // Update the camps list
      setCamps(camps.filter(camp => camp.id.toString() !== campId.toString()));
      
      // If we're in detail view for the removed camp, go back to list
      if (selectedCamp && selectedCamp.id.toString() === campId.toString()) {
        setSelectedCamp(null);
      }
    } catch (err) {
      console.error('Error removing camp:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Loading your saved camps...</h2>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Error</h2>
            <p className="text-gray-600 mb-8">{error}</p>
            <Button onClick={() => router.push('/')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Detail view
  if (selectedCamp) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <Button variant="ghost" onClick={handleBackToList} className="hover:bg-gray-100">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Saved Camps
            </Button>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-800">{selectedCamp.name}</h2>
              <Button 
                variant="outline" 
                size="sm"
                className="text-red-500 border-red-500 hover:bg-red-50"
                onClick={() => handleRemoveCamp(selectedCamp.id)}
                disabled={isDeleting}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Remove from Saved
              </Button>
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
              
              {/* Visit Website Button */}
              {selectedCamp.website && (
                <div className="pt-4">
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
            </div>
          </div>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Your Saved Camps</h2>
          <p className="mt-4 text-gray-600">
            {camps.length === 0 
              ? "You haven't saved any camps yet."
              : `You have ${camps.length} saved camp${camps.length === 1 ? '' : 's'}.`}
          </p>
        </div>

        {camps.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {camps.map((camp) => (
              <div 
                key={camp.id} 
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex flex-col md:flex-row justify-between items-start md:items-center"
              >
                <div className="mb-4 md:mb-0">
                  <h3 className="font-semibold text-lg">{camp.name}</h3>
                  <div className="text-gray-500 text-sm mt-1">
                    <span>{camp.town}, {camp.state}</span>
                    <span className="mx-2">•</span>
                    <span>{camp.camp_type}</span>
                    <span className="mx-2">•</span>
                    <span>Ages {camp.min_age}-{camp.max_age}</span>
                  </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                  <Button 
                    variant="outline" 
                    className="flex-1 md:flex-none"
                    onClick={() => handleViewDetails(camp)}
                  >
                    <Info className="h-4 w-4 mr-2" />
                    View Details
                  </Button>
                  <Button 
                    variant="outline" 
                    className="flex-1 md:flex-none text-red-500 border-red-500 hover:bg-red-50"
                    onClick={() => handleRemoveCamp(camp.id)}
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center bg-white rounded-lg shadow-sm border border-gray-200 p-8 max-w-xl mx-auto">
            <Heart className="h-12 w-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-xl font-semibold mb-2">No saved camps yet</h3>
            <p className="text-gray-500 mb-6">Browse summer camps and click "Save Camp" to add them to your saved list.</p>
            <Button onClick={() => router.push('/')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Browse Camps
            </Button>
          </div>
        )}
      </div>
    </div>
  )
} 