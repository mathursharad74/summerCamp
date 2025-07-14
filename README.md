# Summer Camp Finder

A Next.js application for finding and exploring summer camps, with Supabase integration for data storage.

## Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- A Supabase account

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```

### Setting up Supabase

1. Create a new Supabase project at [https://supabase.com](https://supabase.com)
2. Once your project is created, go to the SQL Editor in the Supabase dashboard
3. Copy the contents of the `supabase-schema.sql` file from this project
4. Paste and run the SQL in the Supabase SQL Editor to create the necessary tables and sample data
5. Go to Project Settings > API to get your project URL and anon key
6. Create a `.env.local` file in the root of your project with the following content:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
   Replace `your_supabase_url` and `your_supabase_anon_key` with the values from your Supabase project.

### Running the Application

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser to see the application.

## Project Structure

- `app/` - Next.js app directory with pages and layouts
- `components/` - UI components
- `lib/` - Utility functions and API services
  - `supabase.ts` - Supabase client configuration
  - `api.ts` - API functions for interacting with Supabase
- `public/` - Static assets
- `styles/` - CSS and styling files

## Database Schema

### Camps Table

Stores information about summer camps:

- `id` - Primary key
- `name` - Camp name
- `location` - Camp location
- `activities` - Array of activities offered
- `duration` - Length of camp session
- `price` - Cost of attendance
- `food` - Food information
- `waitlist` - Whether the camp has a waitlist
- `rating` - Average rating (1-5)
- `reviews` - Number of reviews
- `testimonial` - Featured testimonial
- Additional fields for detailed information

### Detailed Reviews Table

Stores reviews for camps:

- `id` - Primary key
- `camp_id` - Foreign key referencing camps
- `author` - Name of reviewer
- `rating` - Rating (1-5)
- `comment` - Review text

## Features

- Browse and search for summer camps
- Filter camps by activities, age groups, and camp types
- View detailed information about each camp
- Read reviews from other parents
- Mobile-responsive design 