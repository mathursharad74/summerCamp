"use client"

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold font-playfair text-center mb-8">About Us</h1>
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-xl text-gray-600 mb-8">
            SummerCampSpark helps parents discover the perfect summer camp experience for their children.
          </p>
          <p className="text-lg text-gray-600 mb-8">
            Shweat Mahtur is the founder.
          </p>
          <p className="text-gray-600">
            Our mission is to make it easy for families to find and connect with the best summer camps that match their children's interests, needs, and schedules.
          </p>
        </div>
      </div>
    </div>
  )
} 