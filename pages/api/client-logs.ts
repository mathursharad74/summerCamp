import type { NextApiRequest, NextApiResponse } from 'next';
import { logger, LogLevel } from '@/lib/logger';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { logs } = req.body;
    
    if (!logs || !Array.isArray(logs)) {
      return res.status(400).json({ error: 'Invalid logs format' });
    }
    
    // Process each log entry
    logs.forEach((log: any) => {
      const { level, message, data, timestamp } = log;
      
      // Validate log entry
      if (!level || !message) {
        return;
      }
      
      // Map to server log level
      let logLevel: LogLevel;
      switch (level) {
        case 'ERROR':
          logLevel = LogLevel.ERROR;
          break;
        case 'WARN':
          logLevel = LogLevel.WARN;
          break;
        case 'INFO':
          logLevel = LogLevel.INFO;
          break;
        case 'DEBUG':
          logLevel = LogLevel.DEBUG;
          break;
        default:
          logLevel = LogLevel.INFO;
      }
      
      // Add client prefix to distinguish from server logs
      const clientMessage = `[CLIENT] ${message}`;
      
      // Log to server log
      switch (logLevel) {
        case LogLevel.ERROR:
          logger.error(clientMessage, data);
          break;
        case LogLevel.WARN:
          logger.warn(clientMessage, data);
          break;
        case LogLevel.INFO:
          logger.info(clientMessage, data);
          break;
        case LogLevel.DEBUG:
          logger.debug(clientMessage, data);
          break;
      }
    });
    
    return res.status(200).json({ success: true, count: logs.length });
  } catch (error) {
    logger.error('Error processing client logs', { 
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    return res.status(500).json({ error: 'Failed to process logs' });
  }
} 