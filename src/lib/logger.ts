/**
 * Quizzy Learning Application - Centralized Structured Logger
 * Provides standardized logging across API routes, server actions, and UI components.
 */

export type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  context: string;
  message: string;
  data?: unknown;
}

class AppLogger {
  private format(level: LogLevel, context: string, message: string, data?: unknown): string {
    const timestamp = new Date().toISOString();
    let dataString = "";

    if (data !== undefined && data !== null) {
      if (data instanceof Error) {
        dataString = ` | Error: ${data.message}${data.stack ? `\nStack: ${data.stack}` : ""}`;
      } else if (typeof data === "object") {
        try {
          dataString = ` | ${JSON.stringify(data)}`;
        } catch {
          dataString = ` | [Unserializable Object]`;
        }
      } else {
        dataString = ` | ${String(data)}`;
      }
    }

    return `[${timestamp}] [${level}] [${context}] ${message}${dataString}`;
  }

  info(context: string, message: string, data?: unknown): void {
    console.log(this.format("INFO", context, message, data));
  }

  warn(context: string, message: string, data?: unknown): void {
    console.warn(this.format("WARN", context, message, data));
  }

  error(context: string, message: string, error?: unknown): void {
    console.error(this.format("ERROR", context, message, error));
  }

  debug(context: string, message: string, data?: unknown): void {
    if (process.env.NODE_ENV !== "production") {
      console.debug(this.format("DEBUG", context, message, data));
    }
  }
}

export const logger = new AppLogger();
export default logger;
