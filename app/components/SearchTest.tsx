'use client';

import { useState, useEffect } from 'react';
import { searchCamps } from '@/lib/api';

export default function SearchTest() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load all camps when component mounts
  useEffect(() => {
    const loadInitialCamps = async () => {
      setLoading(true);
      try {
        const camps = await searchCamps();
        setResults(camps);
        console.log('Initial camps loaded:', camps);
      } catch (err) {
        setError('Error loading camps');
        console.error('Load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadInitialCamps();
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const camps = await searchCamps(searchTerm);
      setResults(camps);
      console.log('Search results:', camps);
    } catch (err) {
      setError('Error searching camps');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Test Camp Search</h2>
      
      <div className="mb-4">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Enter search term"
          className="border p-2 rounded mr-2"
        />
        <button
          onClick={handleSearch}
          disabled={loading}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {error && (
        <div className="text-red-500 mb-4">
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading camps...</p>
      ) : results.length > 0 ? (
        <div>
          <h3 className="font-bold mb-2">Results ({results.length}):</h3>
          <div className="space-y-4">
            {results.map((camp) => (
              <div key={camp.id} className="border p-4 rounded">
                <h4 className="font-bold">{camp.name}</h4>
                <p>{camp.description}</p>
                <p>Location: {camp.town}, {camp.state}</p>
                <p>Age Group: {camp.age_group}</p>
                <p>Activities: {camp.activities_offered.join(', ')}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p>No camps found</p>
      )}
    </div>
  );
} 