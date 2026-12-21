export class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const badRequest = (message = 'Bad request', details) => new ApiError(400, message, details);
export const unauthorized = (message = 'Not authenticated') => new ApiError(401, message);
export const forbidden = (message = 'You do not have permission to perform this action') => new ApiError(403, message);
export const notFound = (message = 'Resource not found') => new ApiError(404, message);
export const conflict = (message = 'Request could not be completed due to a conflict') => new ApiError(409, message);
export const unprocessable = (message = 'Validation failed', details) => new ApiError(422, message, details);
export const serviceUnavailable = (message = 'Service unavailable') => new ApiError(503, message);

export default ApiError;
