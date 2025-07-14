import { Camp } from "@/types/camp"
import { Button } from "@/components/ui/button"
import { MapPin, Heart } from "lucide-react"
import { supabase } from "@/lib/supabase-client"
import { useToast } from "@/components/ui/use-toast"
import { useState, useEffect } from 'react'
import { getCurrentUser } from "@/lib/auth"

interface CampCardProps {
  camp: Camp
}

export function CampCard({ camp }: CampCardProps) {
  const { toast } = useToast()
  const [isSaved, setIsSaved] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  
  // Check if the camp is already saved when component mounts
  useEffect(() => {
    const checkIfSaved = async () => {
      try {
        console.log('[DEBUG] Checking if camp is saved:', camp.id);
        
        // Use getCurrentUser instead of the auth helper
        const currentUser = await getCurrentUser();
        
        if (!currentUser) {
          console.log('[DEBUG] No authenticated user for saved check');
          setIsSaved(false);
          return;
        }
        
        console.log('[DEBUG] Found authenticated user:', currentUser.email);
        
        // Get the user ID directly from currentUser
        const userId = currentUser.id;
        console.log('[DEBUG] Using user ID:', userId);
        
        // Check if camp is already saved
        const { data: existingSave, error: saveError } = await supabase
          .from('saved_camps')
          .select()
          .eq('userid', userId)
          .eq('campid', parseInt(camp.id.toString(), 10))
          .single();
          
        if (saveError && saveError.code !== 'PGRST116') {
          // PGRST116 means no rows returned, which is expected if not saved
          console.error('[DEBUG] Error checking saved status:', saveError);
        }
        
        const isAlreadySaved = !!existingSave;
        console.log('[DEBUG] Camp saved status:', isAlreadySaved);
        setIsSaved(isAlreadySaved);
      } catch (error) {
        console.error('[DEBUG] Error checking saved status:', error);
        setIsSaved(false);
      }
    }
    
    checkIfSaved();
  }, [camp.id])

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering parent onClick
    setIsLoading(true);
    console.log('[DEBUG] Save button clicked for camp:', camp.id);
    
    try {
      // Use getCurrentUser to check if user is logged in
      const currentUser = await getCurrentUser();
      console.log('[DEBUG] Current user check result:', currentUser ? 'User found' : 'No user found');
      
      if (!currentUser) {
        console.log('[DEBUG] User not logged in, showing login prompt');
        toast({
          title: "Please log in",
          description: "You need to be logged in to save camps",
          variant: "destructive"
        });
        
        // Dispatch event to open login dialog
        console.log('[DEBUG] Dispatching openLoginDialog event');
        const event = new CustomEvent('openLoginDialog');
        window.dispatchEvent(event);
        
        setIsLoading(false);
        return;
      }

      console.log('[DEBUG] User is logged in:', currentUser.email);
      console.log('[DEBUG] User ID:', currentUser.id);
      
      // Use user ID directly from currentUser
      const userId = currentUser.id;
      
      // Handle the save logic with the user ID
      await handleSaveLogic(userId);
    } catch (error) {
      console.error('[DEBUG] Error in handleSave:', error);
      toast({
        title: "Error",
        description: "Failed to save the camp. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Separate function for the save/unsave logic
  const handleSaveLogic = async (userId: number) => {
    try {
      // Check if camp is already saved
      const { data: existingSave, error: checkError } = await supabase
        .from('saved_camps')
        .select()
        .eq('userid', userId)
        .eq('campid', parseInt(camp.id.toString(), 10))
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('[DEBUG] Card error checking if camp is saved:', checkError);
      }

      if (existingSave) {
        console.log('[DEBUG] Card camp already saved, removing from saved list');
        // Remove from saved camps
        const { error: deleteError } = await supabase
          .from('saved_camps')
          .delete()
          .eq('userid', userId)
          .eq('campid', parseInt(camp.id.toString(), 10));
        
        if (deleteError) {
          console.error('[DEBUG] Card error deleting saved camp:', deleteError);
          throw deleteError;
        }
        
        console.log('[DEBUG] Card camp removed successfully');
        setIsSaved(false);
        toast({
          title: "Removed",
          description: "Camp has been removed from your saved list",
          variant: "default"
        });
      } else {
        console.log('[DEBUG] Card camp not saved yet, adding to saved list');
        // Add to saved camps
        const { error: saveError } = await supabase
          .from('saved_camps')
          .insert([
            { 
              userid: userId,
              campid: parseInt(camp.id.toString(), 10),
              created_at: new Date().toISOString()
            }
          ]);

        if (saveError) {
          console.error('[DEBUG] Card error saving camp:', saveError);
          throw saveError;
        }
        
        console.log('[DEBUG] Card camp saved successfully');
        setIsSaved(true);
        toast({
          title: "Success!",
          description: "Camp has been saved to your list",
          variant: "default"
        });
      }
    } catch (error) {
      console.error('[DEBUG] Card error in save/unsave logic:', error);
      throw error;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 max-h-[500px] overflow-y-auto">
      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 pr-2">
            {camp.name}
          </h3>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleSave}
            disabled={isLoading}
            className="p-1.5 h-auto"
            aria-label={isSaved ? "Remove from saved camps" : "Save camp"}
          >
            <Heart className={`h-5 w-5 ${isSaved ? "fill-red-500 text-red-500" : "text-gray-400"}`} />
          </Button>
        </div>
        
        <div className="flex items-center text-gray-600 text-sm">
          <MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
          <span>{camp.town}, {camp.state}</span>
        </div>

        {/* Description */}
        <div className="mt-1.5">
          {camp.description ? (
            <p className="text-sm text-gray-600 line-clamp-2">
              {camp.description}
            </p>
          ) : (
            <p className="text-sm text-gray-500 italic">
              No description available
            </p>
          )}
        </div>

        {/* Essential Info */}
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-sm text-gray-600 mt-1.5">
          <div>Age: {camp.min_age}-{camp.max_age} years</div>
          <div>Type: {camp.camp_type}</div>
          <div>Duration: {camp.duration}</div>
          <div>Price: ${camp.min_price}</div>
          {camp.food_provided && <div>Food: {camp.food_provided}</div>}
        </div>
        
        {camp.website && (
          <div className="text-sm mt-1.5">
            <a 
              href={camp.website.startsWith('http://') || camp.website.startsWith('https://') ? camp.website : `https://${camp.website}`} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-blue-600 hover:underline text-sm"
            >
              Visit Website
            </a>
          </div>
        )}

        {/* Activities */}
        {(typeof camp.activities_offered === 'string' && camp.activities_offered.trim() !== '') || 
         (Array.isArray(camp.activities_offered) && camp.activities_offered.length > 0) ? (
          <div className="mt-2">
            <p className="text-xs text-gray-500 mb-1">Activities:</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {typeof camp.activities_offered === 'string' 
                ? camp.activities_offered.split(',').map((activity: string, index: number) => (
                    <span 
                      key={index}
                      className="bg-blue-100 text-blue-800 text-xs px-1.5 py-0.5 rounded-full"
                    >
                      {activity.trim()}
                    </span>
                  ))
                : Array.isArray(camp.activities_offered)
                  ? camp.activities_offered.map((activity: string, index: number) => (
                      <span 
                        key={index}
                        className="bg-blue-100 text-blue-800 text-xs px-1.5 py-0.5 rounded-full"
                      >
                        {activity}
                      </span>
                    ))
                  : null}
            </div>
          </div>
        ) : null}
        
        {/* Review Link/Button - Add if needed */}
        <div className="mt-3 pt-2 border-t border-gray-100">
          <Button
            variant="outline"
            size="sm"
            className="text-xs w-full"
            onClick={() => {
              // Scroll to review section or open review modal
              const reviewSection = document.getElementById('write-review');
              if (reviewSection) {
                reviewSection.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            Write a Review
          </Button>
        </div>
      </div>
    </div>
  )
} 