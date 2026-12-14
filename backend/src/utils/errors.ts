export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: Record<string, unknown>,
    isOperational = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentification Firebase requise.', code = 'UNAUTHORIZED') {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = 'Accès refusé.',
    code = 'FORBIDDEN',
    details?: Record<string, unknown>
  ) {
    super(403, code, message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Ressource introuvable.', code = 'NOT_FOUND') {
    super(404, code, message);
  }
}

export class ConflictError extends AppError {
  constructor(
    message = 'Conflit d’état détecté.',
    code = 'CONFLICT',
    details?: Record<string, unknown>
  ) {
    super(409, code, message, details);
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Trop de requêtes. Veuillez patienter avant de réessayer.') {
    super(429, 'RATE_LIMIT_EXCEEDED', message);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(
    message = 'Service temporairement indisponible.',
    code = 'SERVICE_UNAVAILABLE'
  ) {
    super(503, code, message);
  }
}

export class NotImplementedError extends AppError {
  constructor(
    message = 'Cette opération serveur n’est pas encore activée en production.',
    code = 'FEATURE_NOT_ENABLED',
    details?: Record<string, unknown>
  ) {
    super(501, code, message, details);
  }
}
