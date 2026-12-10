import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { prisma } from './db.js';

export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export const authRequired = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Please sign in to continue.' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Your session has expired. Please sign in again.' });
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
  });
  if (!user || !user.isActive) return res.status(401).json({ success: false, message: 'This account is unavailable.' });
  req.user = user;
  next();
});

export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
  }
  next();
};

export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    return res.status(400).json({ success: false, message: 'Please check the submitted information.', errors: error.issues });
  }
  if (error.code === 'P2002') return res.status(409).json({ success: false, message: 'That value is already in use.' });
  if (error.code === 'P2025') return res.status(404).json({ success: false, message: 'The requested record was not found.' });
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ success: false, message: 'Each image must be 5 MB or smaller.' });
  if (error.status && error.status < 500) return res.status(error.status).json({ success: false, message: error.message });
  console.error(error);
  res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
}
