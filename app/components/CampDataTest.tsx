'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Camp } from '@/types/camp';

export default function CampDataTest() {
  const [camps, setCamps] = useState<Camp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCamps = async () => {
      try {
        console.log('Fetching camps...');
        
        const { data, error } = await supabase
          .from('campdata')
          .select('*')
          .limit(10);

        if (error) {
          console.error('Error fetching camps:', error);
          setError(`Error fetching camps: ${error.message}`);
          return;
        }

        if (!data || data.length === 0) {
          console.log('No camps found in the database');
          setError('No camps found in the database');
          return;
        }

        // Transform the data to match our Camp type
        const transformedCamps: Camp[] = data.map(camp => ({
          id: camp.campid,
          name: camp.camp_name || 'Unnamed Camp',
          program_name: camp.program_name || '',
          website: camp.website || '',
          min_age: camp.minage || 0,
          max_age: camp.maxage || 0,
          age_group: camp.agegroup || '',
          camp_type: camp.camptype || '',
          duration: camp.duration || '',
          min_price: camp.minprice || 0,
          food_provided: camp.food_provided || '',
          address: camp.address || '',
          town: camp.town || '',
          state: camp.state || '',
          phone_number: camp.phonenumber || '',
          email_address: camp.email_address || '',
          activities_offered: typeof camp.activitiesoffered === 'string' 
            ? camp.activitiesoffered.split(',').map((a: string) => a.trim()).filter((a: string) => a.length > 0)
            : [],
          description: camp.description || ''
        }));

        setCamps(transformedCamps);
      } catch (err) {
        console.error('Unexpected error:', err);
        setError(`An unexpected error occurred: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        setLoading(false);
      }
    };

    fetchCamps();
  }, []);

  if (loading) {
    return <div className="p-4">Loading camps...</div>;
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="text-red-500 font-bold">Error:</div>
        <div className="text-red-500">{error}</div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Camp Data Test</h2>
      <div className="space-y-4">
        {camps.map((camp) => (
          <div key={camp.id} className="border p-4 rounded">
            <h3 className="font-bold text-lg">{camp.name}</h3>
            <p className="text-gray-600">{camp.description}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <p><span className="font-semibold">Location:</span> {camp.town}, {camp.state}</p>
                <p><span className="font-semibold">Ages:</span> {camp.min_age}-{camp.max_age}</p>
                <p><span className="font-semibold">Type:</span> {camp.camp_type}</p>
              </div>
              <div>
                <p><span className="font-semibold">Duration:</span> {camp.duration}</p>
                <p><span className="font-semibold">Price:</span> ${camp.min_price}</p>
                <p><span className="font-semibold">Food:</span> {camp.food_provided}</p>
              </div>
            </div>
            <div className="mt-2">
              <p className="font-semibold">Activities:</p>
              <div className="flex flex-wrap gap-1">
                {camp.activities_offered.map((activity, index) => (
                  <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                    {activity}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 