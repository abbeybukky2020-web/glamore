import { ZodError } from 'zod';
import ApiError from '../utils/ApiError.js';

/**
 * Validates and coerces request parts against Zod schemas.
 * Usage: router.post('/', validate({ body: schema }), controller)
 */
export const validate = (schemas = {}) => (req, _res, next) => {
  try {
    for (const key of ['params', 'query', 'body']) {
      if (!schemas[key]) continue;
      const parsed = schemas[key].parse(req[key] ?? {});
      if (key === 'query') {
        for (const existing of Object.keys(req.query)) delete req.query[existing];
        Object.assign(req.query, parsed);
      } else {
        req[key] = parsed;
      }
    }
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const details = err.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new ApiError(422, details[0]?.message || 'Validation failed', details));
    }
    next(err);
  }
};

export default validate;
