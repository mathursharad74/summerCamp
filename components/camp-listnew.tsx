'use client';

import { Camp } from '@/types/camp';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { CampCard } from '@/components/camp-card';
import { Heart, Eye } from 'lucide-react';
import { supabase } from '@/lib/supabase-client';
import { getCurrentUser } from '@/lib/auth';
import { useToast } from '@/components/ui/use-toast';

interface CampListProps {
  camps: Camp[];
  onCampSelect: (camp: Camp) => void;
  onClearSearch?: () => void;
  onSaveCamp?: (campId: string) => Promise<void>;
  onSortOptionChange?: (option: string) => void;
}

export function CampList({ camps, onCampSelect, onClearSearch, onSaveCamp, onSortOptionChange }: CampListProps) {
  const { toast } = useToast();
  const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null);
  const [sortedCamps, setSortedCamps] = useState<Camp[]>(camps);
  const [sortOption, setSortOption] = useState('relevance');
  const [selectedCampTypes, setSelectedCampTypes] = useState<string[]>([]);
  const [savedCampIds, setSavedCampIds] = useState<Set<number>>(new Set());
  const [isSaving, setIsSaving] = useState<{[key: string]: boolean}>({});

  useEffect(() => {
    setSortedCamps(camps);
    checkSavedCamps();
  }, [camps]);

  // Check which camps are saved
  const checkSavedCamps = async () => {
    try {
      const currentUser = await getCurrentUser();
      if (!currentUser) {
        return;
      }

      const userId = currentUser.id;
      
      // Get all saved camps for the user
      const { data, error } = await supabase
        .from('saved_camps')
        .select('campid')
        .eq('userid', userId);
      
      if (error) {
        console.error('[DEBUG] Error fetching saved camps:', error);
        return;
      }
      
      if (data) {
        const campIds = new Set(data.map(item => parseInt(item.campid.toString(), 10)));
        setSavedCampIds(campIds);
      }
    } catch (error) {
      console.error('[DEBUG] Error checking saved camps:', error);
    }
  };

  const handleSort = (option: string) => {
    setSortOption(option);
    
    // If parent provided a sort handler, call it
    if (onSortOptionChange) {
      onSortOptionChange(option);
      return; // Let the parent handle the sorting
    }
    
    // Otherwise, sort locally
    let sorted = [...camps];
    
    switch (option) {
      case 'price-low':
        sorted.sort((a, b) => (a.min_price || 0) - (b.min_price || 0));
        break;
      case 'price-high':
        sorted.sort((a, b) => (b.min_price || 0) - (a.min_price || 0));
        break;
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        // Keep original order for relevance
        sorted = [...camps];
    }
    
    setSortedCamps(sorted);
  };

  const handleClearSearch = () => {
    setSortOption('relevance');
    if (onClearSearch) {
      onClearSearch();
    }
  };

  const handleCampSelect = (camp: Camp) => {
    setSelectedCamp(camp);
    onCampSelect(camp);
  };

  const handleSearch = () => {
    let results = [...camps];

    if (selectedCampTypes.length > 0) {
      results = results.filter(camp =>
        camp.camp_type && selectedCampTypes.includes(camp.camp_type)
      );
    }

    setSortedCamps(results);
  };

  const handleSaveCamp = async (e: React.MouseEvent, camp: Camp) => {
    e.stopPropagation(); // Prevent triggering parent onClick
    
    // If already saving, don't do anything
    if (isSaving[camp.id.toString()]) {
      return;
    }
    
    setIsSaving(prev => ({ ...prev, [camp.id.toString()]: true }));
    
    try {
      // First check if user is logged in
      const currentUser = await getCurrentUser();
      
      if (!currentUser) {
        console.log('[DEBUG] User not logged in, showing login prompt');
        toast({
          title: "Please log in",
          description: "You need to be logged in to save camps",
          variant: "destructive"
        });
        
        // Dispatch event to open login dialog
        const event = new CustomEvent('openLoginDialog');
        window.dispatchEvent(event);
        setIsSaving(prev => ({ ...prev, [camp.id.toString()]: false }));
        return;
      }

      // Get user ID
      const userId = currentUser.id;
      
      // Check if camp is already saved
      const isSaved = savedCampIds.has(parseInt(camp.id.toString(), 10));
      
      if (isSaved) {
        // Remove camp from saved
        const { error } = await supabase
          .from('saved_camps')
          .delete()
          .eq('userid', userId)
          .eq('campid', parseInt(camp.id.toString(), 10));
        
        if (error) {
          console.error('[DEBUG] Error removing saved camp:', error);
          toast({
            title: "Error",
            description: "Failed to remove camp from saved list",
            variant: "destructive"
          });
        } else {
          // Update local state
          setSavedCampIds(prev => {
            const newIds = new Set(prev);
            newIds.delete(parseInt(camp.id.toString(), 10));
            return newIds;
          });
          
          toast({
            title: "Removed",
            description: "Camp has been removed from your saved list",
            variant: "default"
          });
        }
      } else {
        // Save camp
        const { error } = await supabase
          .from('saved_camps')
          .insert([{ 
            userid: userId,
            campid: parseInt(camp.id.toString(), 10),
            created_at: new Date().toISOString()
          }]);
        
        if (error) {
          console.error('[DEBUG] Error saving camp:', error);
          toast({
            title: "Error",
            description: "Failed to save camp",
            variant: "destructive"
          });
        } else {
          // Update local state
          setSavedCampIds(prev => {
            const newIds = new Set(prev);
            newIds.add(parseInt(camp.id.toString(), 10));
            return newIds;
          });
          
          toast({
            title: "Success!",
            description: "Camp has been saved to your list",
            variant: "default"
          });
          
          // Also call the parent's onSaveCamp if provided
          if (onSaveCamp) {
            await onSaveCamp(camp.id.toString());
          }
        }
      }
    } catch (error) {
      console.error('[DEBUG] Error in handleSaveCamp:', error);
      toast({
        title: "Error",
        description: "Failed to update saved status",
        variant: "destructive"
      });
    } finally {
      setIsSaving(prev => ({ ...prev, [camp.id.toString()]: false }));
    }
  };

  return (
    <div className="flex flex-col">
      <div className="mt-4 mb-6">
        <div className="flex justify-end items-center">
          <select 
            className="border rounded-md p-2 w-48 text-sm text-gray-600"
            value={sortOption}
            onChange={(e) => handleSort(e.target.value)}
          >
            <option value="relevance">Relevance</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      {camps.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 font-poppins text-lg">
            No camps found matching your criteria.
          </p>
        </div>
      ) : (
        <div className="flex flex-col space-y-4">
          {sortedCamps.map((camp) => {
            const isSaved = savedCampIds.has(parseInt(camp.id.toString(), 10));
            const isLoading = isSaving[camp.id.toString()];
            
            return (
              <div 
                key={camp.id}
                className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex flex-col transition-all duration-300 ${
                  selectedCamp?.id === camp.id ? 'ring-2 ring-blue-500' : ''
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-lg">{camp.name}</h3>
                    <div className="text-gray-500 text-sm mt-1">
                      <span>{camp.town}, {camp.state}</span>
                      <span className="mx-2">•</span>
                      <span>{camp.camp_type}</span>
                      <span className="mx-2">•</span>
                      <span>Ages {camp.min_age}-{camp.max_age}</span>
                      {camp.min_price && (
                        <>
                          <span className="mx-2">•</span>
                          <span>Price ${camp.min_price}</span>
                        </>
                      )}
                    </div>
                    {camp.description && (
                      <p className="text-gray-600 text-sm mt-2 line-clamp-2">
                        {camp.description}
                      </p>
                    )}
                    
                    {/* Activities */}
                    {(camp.activities_offered && 
                      (Array.isArray(camp.activities_offered) || 
                      typeof camp.activities_offered === 'string')) && (
                      <div className="mt-2">
                        <span className="text-xs text-gray-500 mr-2">Activities:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {Array.isArray(camp.activities_offered) ? 
                            camp.activities_offered.slice(0, 4).map((activity, index) => (
                              <span key={index} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded">
                                {activity}
                              </span>
                            )) : 
                            typeof camp.activities_offered === 'string' ?
                              camp.activities_offered.split(',').slice(0, 4).map((activity, index) => (
                                <span key={index} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded">
                                  {activity.trim()}
                                </span>
                              )) : null
                          }
                          {Array.isArray(camp.activities_offered) && camp.activities_offered.length > 4 || 
                          (typeof camp.activities_offered === 'string' && camp.activities_offered.split(',').length > 4) ? (
                            <span className="text-xs text-blue-600">+more</span>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex mt-4 justify-end space-x-2">
                  <Button 
                    variant="outline" 
                    className="text-blue-600 border-blue-200 hover:bg-blue-50"
                    onClick={() => handleCampSelect(camp)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className={isSaved ? "text-red-500 border-red-200 hover:bg-red-50" : "text-gray-600 border-gray-200 hover:bg-gray-50"}
                    onClick={(e) => handleSaveCamp(e, camp)}
                    disabled={isLoading}
                  >
                    <Heart className={`h-4 w-4 mr-2 ${isSaved ? "fill-red-500 text-red-500" : ""}`} />
                    {isSaved ? "Saved" : "Save Camp"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
} 