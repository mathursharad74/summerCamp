import type { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs';
import path from 'path';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Define the path to the log file
    const logFilePath = path.join(process.cwd(), 'logs', 'app.log');
    
    // Check if the log file exists
    if (!fs.existsSync(logFilePath)) {
      return res.status(404).json({ error: 'Log file not found' });
    }
    
    // Read the log file
    const logContent = fs.readFileSync(logFilePath, 'utf-8');
    
    // Split the log file into lines and parse each line
    const logLines = logContent.split('\n').filter(line => line.trim() !== '');
    
    // Parse each line into a structured format
    const parsedLogs = logLines.map(line => {
      try {
        // Extract timestamp, level, and message
        const timestampMatch = line.match(/\[(.*?)\]/);
        const levelMatch = line.match(/\[.*?\] \[(.*?)\]/);
        
        if (!timestampMatch || !levelMatch) {
          return { raw: line };
        }
        
        const timestamp = timestampMatch[1];
        const level = levelMatch[1];
        
        // Extract the message and data
        const messageStart = line.indexOf('] ', line.indexOf('] [') + 3) + 2;
        let message = line.substring(messageStart);
        let data = null;
        
        // Try to extract JSON data if present
        const jsonMatch = message.match(/\{.*\}$/);
        if (jsonMatch) {
          try {
            const jsonStr = jsonMatch[0];
            data = JSON.parse(jsonStr);
            message = message.substring(0, message.length - jsonStr.length).trim();
          } catch (e) {
            // If JSON parsing fails, keep the original message
          }
        }
        
        return {
          timestamp,
          level,
          message,
          data
        };
      } catch (e) {
        // If parsing fails, return the raw line
        return { raw: line };
      }
    });
    
    // Return the logs
    return res.status(200).json({
      logs: parsedLogs,
      count: parsedLogs.length,
      raw: req.query.raw === 'true' ? logContent : undefined
    });
  } catch (error) {
    console.error('Error reading logs:', error);
    return res.status(500).json({ error: 'Failed to read logs' });
  }
} 