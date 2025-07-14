"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Star } from "lucide-react"
import { addCampReview } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { getCurrentUser } from "@/lib/auth"

interface ReviewFormProps {
  campId: number;
  onSuccess?: () => void;
  onNeedLogin?: () => void;
}

export function ReviewForm({ campId, onSuccess, onNeedLogin }: ReviewFormProps) {
  const [rating, setRating] = useState<number>(0)
  const [hoverRating, setHoverRating] = useState<number>(0)
  const [review, setReview] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [user, setUser] = useState<any>(null)
  const [charCount, setCharCount] = useState<number>(0)
  const MAX_CHARS = 1000
  const { toast } = useToast()

  useEffect(() => {
    const checkUser = async () => {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
    }
    checkUser()
  }, [])

  const handleHover = (index: number) => {
    setHoverRating(index)
  }

  const handleRatingClick = (index: number) => {
    setRating(index)
  }

  const handleReviewChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value
    if (text.length <= MAX_CHARS) {
      setReview(text)
      setCharCount(text.length)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate form
    if (rating === 0) {
      toast({
        title: "Rating required",
        description: "Please select a rating between 1 and 5 stars.",
        variant: "destructive"
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Check for authentication at submission time
      const currentUser = await getCurrentUser()
      
      if (!currentUser) {
        setIsSubmitting(false)
        if (onNeedLogin) {
          onNeedLogin()
        } else {
          toast({
            title: "Login required",
            description: "Please log in to submit a review.",
            variant: "destructive"
          })
        }
        return
      }

      const success = await addCampReview({
        campid: campId,
        userid: currentUser.id,
        rating: rating,
        review: review,
      })

      if (success) {
        toast({
          title: "Review submitted",
          description: "Thank you for sharing your experience!",
        })
        
        // Reset form
        setRating(0)
        setReview("")
        
        if (onSuccess) {
          onSuccess()
        }
      } else {
        toast({
          title: "Error submitting review",
          description: "There was a problem saving your review. Please try again.",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error("Error submitting review:", error)
      toast({
        title: "Error submitting review",
        description: "There was a problem saving your review. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-6">
      <h3 className="text-lg font-bold mb-2">Write a Review</h3>
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <div className="flex items-center mb-2">
            {[1, 2, 3, 4, 5].map((index) => (
              <button
                key={index}
                type="button"
                className="p-1 focus:outline-none"
                onMouseEnter={() => handleHover(index)}
                onMouseLeave={() => handleHover(0)}
                onClick={() => handleRatingClick(index)}
              >
                <Star
                  className={`h-8 w-8 ${
                    (hoverRating || rating) >= index
                      ? "text-yellow-500 fill-yellow-500"
                      : "text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>
          {rating === 0 && <p className="text-sm text-gray-500">Please select a rating</p>}
        </div>
        
        <div className="mb-4">
          <Textarea
            placeholder="Share your experience with this camp (optional)"
            value={review}
            onChange={handleReviewChange}
            className="w-full min-h-32"
          />
          <p className="text-sm text-gray-500 mt-1 text-right">
            {charCount}/{MAX_CHARS} characters
          </p>
        </div>
        
        <Button 
          type="submit" 
          disabled={isSubmitting || rating === 0}
          className="w-full"
        >
          {isSubmitting ? "Submitting..." : "Submit Review"}
        </Button>
      </form>
    </div>
  )
} 