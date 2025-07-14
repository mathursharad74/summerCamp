'use client';

import { useState, useEffect } from 'react';
import { supabase, testConnection } from '@/lib/supabase';

export default function DatabaseTest() {
  const [connectionStatus, setConnectionStatus] = useState<string>('Checking...');
  const [error, setError] = useState<string | null>(null);
  const [tableInfo, setTableInfo] = useState<any>(null);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        setConnectionStatus('Testing connection...');
        
        const result = await testConnection();
        
        if (result.success) {
          setConnectionStatus('Connected successfully');
          setTableInfo({
            tableExists: result.tableExists,
            fields: result.fields,
            sampleRecord: result.sampleRecord
          });
        } else {
          setConnectionStatus('Connection failed');
          setError(result.error?.message || 'Unknown error');
        }
      } catch (err) {
        setConnectionStatus('Connection failed');
        setError(err instanceof Error ? err.message : 'Unknown error');
      }
    };

    checkConnection();
  }, []);

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold mb-4">Database Connection Test</h2>
      
      <div className="mb-4">
        <p className="font-semibold">Status: {connectionStatus}</p>
        {error && (
          <div className="mt-2 p-2 bg-red-100 text-red-700 rounded">
            Error: {error}
          </div>
        )}
      </div>

      {tableInfo && (
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold">Table Information</h3>
            <p>Table exists: {tableInfo.tableExists ? 'Yes' : 'No'}</p>
          </div>

          {tableInfo.fields && tableInfo.fields.length > 0 && (
            <div>
              <h3 className="font-semibold">Available Fields</h3>
              <ul className="list-disc list-inside">
                {tableInfo.fields.map((field: string) => (
                  <li key={field}>{field}</li>
                ))}
              </ul>
            </div>
          )}

          {tableInfo.sampleRecord && (
            <div>
              <h3 className="font-semibold">Sample Record</h3>
              <pre className="bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify(tableInfo.sampleRecord, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
} 