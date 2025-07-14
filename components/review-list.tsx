"use client"

import { useState, useEffect } from "react"
import { Star } from "lucide-react"
import { formatDistanceToNow } from 'date-fns'
import { CampReview } from "@/lib/api"
import { getCurrentUser } from "@/lib/auth"

interface ReviewListProps {
  campId: number;
  reviews: CampReview[];
  onRefresh?: () => void;
}

export function ReviewList({ campId, reviews, onRefresh }: ReviewListProps) {
  const [currentUser, setCurrentUser] = useState<any>(null)
  
  useEffect(() => {
    const checkUser = async () => {
      const user = await getCurrentUser()
      setCurrentUser(user)
    }
    checkUser()
  }, [])

  if (!reviews || reviews.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-4 mb-4">
        <p className="text-gray-500 text-center py-4">
          No reviews yet. Be the first to share your experience!
        </p>
      </div>
    )
  }

  // Sort reviews by date - newest first
  const sortedReviews = [...reviews].sort((a, b) => {
    const dateA = new Date(a.created_at || "").getTime()
    const dateB = new Date(b.created_at || "").getTime()
    return dateB - dateA
  })

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold">
        Reviews ({reviews.length})
      </h3>
      
      {sortedReviews.map((review) => (
        <div key={review.id} className="bg-white rounded-lg shadow p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
            <div className="flex items-center mb-2 sm:mb-0">
              {[1, 2, 3, 4, 5].map((index) => (
                <Star
                  key={index}
                  className={`h-5 w-5 ${
                    review.rating >= index
                      ? "text-yellow-500 fill-yellow-500"
                      : "text-gray-300"
                  }`}
                />
              ))}
              <span className="ml-2 text-sm font-medium text-gray-600">
                {review.rating}/5
              </span>
            </div>
            <div className="text-sm text-gray-500">
              {review.created_at && formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}
            </div>
          </div>
          
          {review.review && (
            <p className="text-gray-700 whitespace-pre-line">{review.review}</p>
          )}
          
          {review.is_flagged && (
            <div className="mt-2 text-sm text-amber-600">
              This review has been flagged for review by our moderators.
            </div>
          )}
          
          {currentUser && currentUser.id === review.userid && !review.is_deleted && (
            <div className="mt-3 pt-2 border-t border-gray-100 flex justify-end space-x-2">
              <button 
                className="text-sm text-blue-600 hover:text-blue-800"
                onClick={() => {
                  // Edit functionality would be implemented here
                  console.log("Edit review", review.id)
                }}
              >
                Edit
              </button>
              <button 
                className="text-sm text-red-600 hover:text-red-800"
                onClick={() => {
                  // Delete functionality would be implemented here
                  console.log("Delete review", review.id)
                }}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
} 