import { LogLevel } from './logger';

// Configuration for the browser logger
interface BrowserLoggerConfig {
  logToConsole: boolean;
  logToServer: boolean;
  serverEndpoint: string;
  minLevel: LogLevel;
  bufferSize: number;
}

// Default configuration
const defaultConfig: BrowserLoggerConfig = {
  logToConsole: true,
  logToServer: true, // Enable server logging by default
  serverEndpoint: '/api/client-logs',
  minLevel: LogLevel.DEBUG,
  bufferSize: 50, // Number of logs to buffer before sending to server
};

// The BrowserLogger class
export class BrowserLogger {
  private config: BrowserLoggerConfig;
  private static instance: BrowserLogger;
  private logBuffer: Array<{level: LogLevel, message: string, data?: any, timestamp: string}> = [];
  private sendTimer: NodeJS.Timeout | null = null;

  private constructor(config: Partial<BrowserLoggerConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  // Get singleton instance
  public static getInstance(config?: Partial<BrowserLoggerConfig>): BrowserLogger {
    if (!BrowserLogger.instance) {
      BrowserLogger.instance = new BrowserLogger(config);
    }
    return BrowserLogger.instance;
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

    // Log to console
    if (this.config.logToConsole) {
      const formattedLog = `[${timestamp}] [${level}] ${message}${data ? ' ' + JSON.stringify(data) : ''}`;
      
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

    // Add to buffer for server logging
    if (this.config.logToServer && typeof window !== 'undefined') {
      this.logBuffer.push({
        level,
        message,
        data,
        timestamp
      });

      // If buffer is full, send logs to server
      if (this.logBuffer.length >= this.config.bufferSize) {
        this.flushLogs();
      } else if (!this.sendTimer) {
        // Set a timer to flush logs after 10 seconds if buffer isn't full
        this.sendTimer = setTimeout(() => this.flushLogs(), 10000);
      }
    }
  }

  // Flush logs to server
  private flushLogs(): void {
    if (this.logBuffer.length === 0 || typeof window === 'undefined') return;
    
    if (this.sendTimer) {
      clearTimeout(this.sendTimer);
      this.sendTimer = null;
    }

    const logsToSend = [...this.logBuffer];
    this.logBuffer = [];

    // Send logs to server
    fetch(this.config.serverEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ logs: logsToSend }),
    }).catch(error => {
      console.error('Failed to send logs to server:', error);
      // Put logs back in buffer
      this.logBuffer = [...logsToSend, ...this.logBuffer];
    });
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

// Export a default browser logger instance
export const browserLogger = BrowserLogger.getInstance(); 