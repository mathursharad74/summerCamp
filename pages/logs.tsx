"use client"

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

interface LogEntry {
  timestamp?: string;
  level?: string;
  message?: string;
  data?: any;
  raw?: string;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [rawLogs, setRawLogs] = useState<string>('');

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/logs?raw=true');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch logs: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      setLogs(data.logs || []);
      setRawLogs(data.raw || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      console.error('Error fetching logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = activeTab === 'all' 
    ? logs 
    : logs.filter(log => log.level === activeTab.toUpperCase());

  const getLevelColor = (level?: string) => {
    switch (level) {
      case 'ERROR': return 'bg-red-500';
      case 'WARN': return 'bg-yellow-500';
      case 'INFO': return 'bg-blue-500';
      case 'DEBUG': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Application Logs</h1>
        <Button onClick={fetchLogs} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh Logs'}
        </Button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <p>{error}</p>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All Logs</TabsTrigger>
          <TabsTrigger value="error">Errors</TabsTrigger>
          <TabsTrigger value="warn">Warnings</TabsTrigger>
          <TabsTrigger value="info">Info</TabsTrigger>
          <TabsTrigger value="debug">Debug</TabsTrigger>
          <TabsTrigger value="raw">Raw Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="raw">
          <Card>
            <CardHeader>
              <CardTitle>Raw Log Output</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-[70vh] text-sm">
                {rawLogs || 'No logs available'}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>

        {['all', 'error', 'warn', 'info', 'debug'].includes(activeTab) && (
          <TabsContent value={activeTab}>
            <div className="space-y-4">
              {loading ? (
                <p>Loading logs...</p>
              ) : filteredLogs.length === 0 ? (
                <p>No logs found for this level.</p>
              ) : (
                filteredLogs.map((log, index) => (
                  <Card key={index}>
                    <CardContent className="pt-6">
                      {log.raw ? (
                        <div>
                          <pre className="whitespace-pre-wrap break-words">{log.raw}</pre>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={getLevelColor(log.level)}>
                              {log.level || 'UNKNOWN'}
                            </Badge>
                            <span className="text-sm text-gray-500">
                              {log.timestamp}
                            </span>
                          </div>
                          <p className="font-medium mb-2">{log.message}</p>
                          {log.data && (
                            <div className="mt-2">
                              <p className="text-sm font-medium text-gray-500 mb-1">Additional Data:</p>
                              <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                                {JSON.stringify(log.data, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
} 