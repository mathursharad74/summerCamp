// Define log levels
export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

// Configuration for the logger
interface LoggerConfig {
  logToConsole: boolean;
  logToFile: boolean;
  logFilePath: string;
  minLevel: LogLevel;
}

// Default configuration
const defaultConfig: LoggerConfig = {
  logToConsole: true,
  logToFile: typeof window === 'undefined', // Only log to file on server
  logFilePath: './logs/app.log',
  minLevel: LogLevel.DEBUG,
};

// The Logger class
export class Logger {
  private config: LoggerConfig;
  private static instance: Logger;
  private fs: any;
  private path: any;

  private constructor(config: Partial<LoggerConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
    
    // Only import fs and path on the server side
    if (typeof window === 'undefined' && this.config.logToFile) {
      try {
        // Dynamic imports for server-side only
        this.fs = require('fs');
        this.path = require('path');
        
        // Ensure log directory exists (server-side only)
        const logDir = this.path.dirname(this.config.logFilePath);
        if (!this.fs.existsSync(logDir)) {
          try {
            this.fs.mkdirSync(logDir, { recursive: true });
          } catch (error) {
            console.error('Failed to create log directory:', error);
            this.config.logToFile = false;
          }
        }
      } catch (error) {
        console.error('Failed to load fs/path modules:', error);
        this.config.logToFile = false;
      }
    } else {
      // In browser environment, disable file logging
      this.config.logToFile = false;
    }
  }

  // Get singleton instance
  public static getInstance(config?: Partial<LoggerConfig>): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger(config);
    }
    return Logger.instance;
  }

  // Log a message
  private log(level: LogLevel, message: string, data?: any): void {
    // Skip if below minimum level
    if (this.getLevelValue(level) < this.getLevelValue(this.config.minLevel)) {
      return;
    }

    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      data: data || null,
    };

    const formattedLog = `[${timestamp}] [${level}] ${message}${data ? ' ' + JSON.stringify(data) : ''}`;

    // Log to console
    if (this.config.logToConsole) {
      switch (level) {
        case LogLevel.ERROR:
          console.error(formattedLog);
          break;
        case LogLevel.WARN:
          console.warn(formattedLog);
          break;
        case LogLevel.INFO:
          console.info(formattedLog);
          break;
        default:
          console.log(formattedLog);
      }
    }

    // Log to file (server-side only)
    if (this.config.logToFile && this.fs) {
      try {
        this.fs.appendFileSync(this.config.logFilePath, formattedLog + '\n');
      } catch (error) {
        console.error('Failed to write to log file:', error);
      }
    }
  }

  // Helper to convert log level to numeric value for comparison
  private getLevelValue(level: LogLevel): number {
    switch (level) {
      case LogLevel.DEBUG: return 0;
      case LogLevel.INFO: return 1;
      case LogLevel.WARN: return 2;
      case LogLevel.ERROR: return 3;
      default: return 0;
    }
  }

  // Public logging methods
  public debug(message: string, data?: any): void {
    this.log(LogLevel.DEBUG, message, data);
  }

  public info(message: string, data?: any): void {
    this.log(LogLevel.INFO, message, data);
  }

  public warn(message: string, data?: any): void {
    this.log(LogLevel.WARN, message, data);
  }

  public error(message: string, data?: any): void {
    this.log(LogLevel.ERROR, message, data);
  }
}

// Export a default logger instance
export const logger = Logger.getInstance();

// Helper function to log API errors
export function logApiError(functionName: string, error: any, additionalData?: any): void {
  logger.error(
    `API Error in ${functionName}`,
    {
      error: error?.message || error,
      stack: error?.stack,
      ...additionalData
    }
  );
} 