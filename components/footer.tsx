import Link from "next/link"

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-white border-t">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-lg font-semibold mb-4">About Us</h3>
            <p className="text-gray-600">
              SummerCampSpark helps parents discover the perfect summer camp experience for their children.
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-gray-600 hover:text-[#2B6CB0]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/saved-camps" className="text-gray-600 hover:text-[#2B6CB0]">
                  Saved Camps
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-gray-600 hover:text-[#2B6CB0]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/terms" className="text-gray-600 hover:text-[#2B6CB0]">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-gray-600 hover:text-[#2B6CB0]">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t text-center text-gray-600">
          <p>&copy; {currentYear} SummerCampSpark. All rights reserved.</p>
          <p className="mt-2 text-sm">summercampspark.com</p>
        </div>
      </div>
    </footer>
  )
} 