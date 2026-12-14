export type LogLevel = 'info' | 'warn' | 'error';

const SENSITIVE_KEY_PATTERN =
  /private[_-]?key|secret|password|authorization|token|credential|cookie|email|client[_-]?email/i;

const PRIVATE_KEY_CONTENT_PATTERN = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const BEARER_PATTERN = /^Bearer\s+.+/i;

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) {
    return '[TRUNCATED]';
  }
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string') {
    if (PRIVATE_KEY_CONTENT_PATTERN.test(value) || BEARER_PATTERN.test(value)) {
      return '[REDACTED]';
    }
    if (value.length > 512) {
      return `${value.slice(0, 512)}...[TRUNCATED]`;
    }
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = sanitizeValue(val, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

export interface Logger {
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
}

export function createLogger(silent = false): Logger {
  function emit(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (silent) {
      return;
    }
    const payload = {
      level,
      timestamp: new Date().toISOString(),
      message,
      ...(context ? { context: sanitizeValue(context) } : {}),
    };
    const serialized = JSON.stringify(payload);
    if (level === 'error') {
      console.error(serialized);
    } else if (level === 'warn') {
      console.warn(serialized);
    } else {
      console.info(serialized);
    }
  }

  return {
    info: (message, context) => emit('info', message, context),
    warn: (message, context) => emit('warn', message, context),
    error: (message, context) => emit('error', message, context),
  };
}

export { sanitizeValue };
