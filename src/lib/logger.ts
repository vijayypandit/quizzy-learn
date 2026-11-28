/**
 * Quizzy Learning Application - Centralized Structured & Traceable Logger
 * Provides standardized logging with trace IDs, stack traces, and request context
 * across API routes, middleware, server components, and error boundaries.
 */

export type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

export interface ErrorTraceMeta {
  traceId?: string;
  path?: string;
  method?: string;
  userId?: string;
  statusCode?: number;
  extra?: Record<string, unknown>;
}

export interface StoredErrorTrace {
  traceId: string;
  timestamp: string;
  context: string;
  message: string;
  errorName?: string;
  errorMessage?: string;
  errorCode?: string;
  stack?: string;
  meta?: ErrorTraceMeta;
}

const MAX_RECENT_ERRORS = 50;
const globalForLogger = globalThis as unknown as { __qmRecentErrors?: StoredErrorTrace[] };
if (!globalForLogger.__qmRecentErrors) {
  globalForLogger.__qmRecentErrors = [];
}

export function generateTraceId(): string {
  return `tr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function extractErrorDetails(err: unknown): {
  name?: string;
  message: string;
  code?: string;
  stack?: string;
  cause?: string;
} {
  if (err instanceof Error) {
    const anyErr = err as Error & { code?: unknown; cause?: unknown };
    return {
      name: err.name,
      message: err.message,
      code: anyErr.code !== undefined ? String(anyErr.code) : undefined,
      stack: err.stack,
      cause: anyErr.cause !== undefined ? String(anyErr.cause) : undefined,
    };
  }
  if (typeof err === "object" && err !== null) {
    try {
      return { message: JSON.stringify(err) };
    } catch {
      return { message: "[Unserializable Error Object]" };
    }
  }
  return { message: String(err) };
}

class AppLogger {
  private format(level: LogLevel, context: string, message: string, data?: unknown): string {
    const timestamp = new Date().toISOString();
    let dataString = "";

    if (data !== undefined && data !== null) {
      if (data instanceof Error) {
        const details = extractErrorDetails(data);
        dataString = ` | ${details.name || "Error"}${details.code ? ` (${details.code})` : ""}: ${details.message}${
          details.cause ? ` | Cause: ${details.cause}` : ""
        }${details.stack ? `\nStack: ${details.stack}` : ""}`;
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

  /**
   * Logs a full structured error with a unique traceId and stores it in the
   * recent-errors buffer for debugging. Returns the traceId for API responses.
   */
  traceError(
    context: string,
    message: string,
    error: unknown,
    meta?: ErrorTraceMeta
  ): string {
    const traceId = meta?.traceId || generateTraceId();
    const details = extractErrorDetails(error);
    const timestamp = new Date().toISOString();

    const record: StoredErrorTrace = {
      traceId,
      timestamp,
      context,
      message,
      errorName: details.name,
      errorMessage: details.message,
      errorCode: details.code,
      stack: details.stack,
      meta: { ...meta, traceId },
    };

    const buf = globalForLogger.__qmRecentErrors!;
    buf.unshift(record);
    if (buf.length > MAX_RECENT_ERRORS) {
      buf.length = MAX_RECENT_ERRORS;
    }

    const metaSummary = {
      traceId,
      ...(meta?.method ? { method: meta.method } : {}),
      ...(meta?.path ? { path: meta.path } : {}),
      ...(meta?.userId ? { userId: meta.userId } : {}),
      ...(details.code ? { code: details.code } : {}),
      ...(meta?.extra ? meta.extra : {}),
    };

    console.error(
      `[${timestamp}] [ERROR] [${context}] [${traceId}] ${message} | ${details.name || "Error"}: ${details.message} | Meta: ${JSON.stringify(
        metaSummary
      )}${details.stack ? `\nStack: ${details.stack}` : ""}`
    );

    return traceId;
  }

  getRecentErrors(): StoredErrorTrace[] {
    return [...(globalForLogger.__qmRecentErrors || [])];
  }

  debug(context: string, message: string, data?: unknown): void {
    if (process.env.NODE_ENV !== "production") {
      console.debug(this.format("DEBUG", context, message, data));
    }
  }
}

export const logger = new AppLogger();
export default logger;
