import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ZodError, type ZodType } from 'zod';
import { AppError } from '../../shared/errors';
import { config } from './config';

export { AppError };

interface AdminToken {
  sub: number;
  role: 'admin';
}

export function signAdminToken(adminId: number): string {
  return jwt.sign({ sub: adminId, role: 'admin' } satisfies AdminToken, config.jwtSecret, { expiresIn: '12h' });
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError(401, 'unauthorized');
  let payload: AdminToken;
  try {
    payload = jwt.verify(token, config.jwtSecret) as unknown as AdminToken;
  } catch {
    throw new AppError(401, 'session_expired');
  }
  if (payload.role !== 'admin') throw new AppError(403, 'forbidden');
  next();
}

export function parse<T>(schema: ZodType<T>, data: unknown): T {
  return schema.parse(data);
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'validation_error',
      message: err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
      fields: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.code, message: err.message });
    return;
  }
  if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    res.status(409).json({ error: 'conflict', message: 'A product with that slug already exists.' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'server_error', message: 'Something went wrong.' });
};
