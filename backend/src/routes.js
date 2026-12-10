import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from './db.js';
import { allowRoles, asyncHandler, authRequired } from './middleware.js';
import { imageUpload } from './upload.js';
import { recommendSpaces } from './ai.js';

const router = Router();
const send = (res, data, status = 200) => res.status(status).json({ success: true, data });
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const publicUser = ({ passwordHash, ...user }) => user;
const tokenFor = (user) => jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const parseList = (value) => {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; }
  catch { return String(value).split(',').map((item) => item.trim()).filter(Boolean); }
};
const imagePaths = (files = []) => files.map((file) => `/uploads/${file.filename}`);
const spaceInclude = { owner: { select: { id: true, name: true } } };
const adminSpaceInclude = { owner: { select: { id: true, name: true, email: true } } };
const ensureOwner = async (spaceId, user) => {
  const space = await prisma.space.findUnique({ where: { id: spaceId } });
  if (!space) throw fail('Space not found.', 404);
  if (space.ownerId !== user.id && user.role !== 'ADMIN') throw fail('You can only manage your own listings.', 403);
  return space;
};

// Authentication
router.post('/auth/register', asyncHandler(async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
    password: z.string().min(8).max(100),
    role: z.enum(['RENTER', 'OWNER']).default('RENTER'),
  });
  const input = schema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
const user = await prisma.user.create({
  data: {
    name: input.name,
    email: input.email,
    role: input.role,
    passwordHash,
  },
});send(res, { token: tokenFor(user), user: publicUser(user) });
}));

router.post('/auth/login', asyncHandler(async (req, res) => {
  const input = z.object({ email: z.string().email().transform((v) => v.toLowerCase()), password: z.string().min(1) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw fail('Email or password is incorrect.', 401);
  if (!user.isActive) throw fail('This account has been disabled. Please contact the administrator.', 403);
  send(res, { token: tokenFor(user), user: publicUser(user) });
}));

router.get('/auth/me', authRequired, (req, res) => send(res, req.user));

router.patch('/users/me', authRequired, asyncHandler(async (req, res) => {
  const input = z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().max(30).optional().nullable() }).parse(req.body);
  const user = await prisma.user.update({ where: { id: req.user.id }, data: input, select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true } });
  send(res, user);
}));

// Space discovery and recommendation. /mine must be declared before /:id.
router.get('/spaces/mine', authRequired, allowRoles('OWNER', 'ADMIN'), asyncHandler(async (req, res) => {
  const where = req.user.role === 'ADMIN' ? {} : { ownerId: req.user.id };
  const spaces = await prisma.space.findMany({ where, include: spaceInclude, orderBy: { createdAt: 'desc' } });
  send(res, spaces);
}));

router.get('/spaces', asyncHandler(async (req, res) => {
  const { q, location, businessType, maxRent, minSize, facilities } = req.query;
  const where = { status: 'APPROVED', isAvailable: true, owner: { isActive: true } };
  if (location) where.location = { contains: String(location), mode: 'insensitive' };
  if (businessType) where.businessType = { contains: String(businessType), mode: 'insensitive' };
  if (maxRent && Number.isFinite(Number(maxRent))) where.rent = { lte: Number(maxRent) };
  if (minSize && Number.isFinite(Number(minSize))) where.size = { gte: Number(minSize) };
  const selectedFacilities = parseList(facilities);
  if (selectedFacilities.length) where.facilities = { hasEvery: selectedFacilities };
  if (q) where.OR = ['name', 'description', 'location', 'businessType'].map((field) => ({ [field]: { contains: String(q), mode: 'insensitive' } }));
  const spaces = await prisma.space.findMany({ where, include: spaceInclude, orderBy: { createdAt: 'desc' } });
  send(res, spaces);
}));

router.post('/spaces/recommend', asyncHandler(async (req, res) => {
  const preferences = z.object({
    location: z.string().optional().default(''),
    maxBudget: z.coerce.number().nonnegative().optional().nullable(),
    requiredSize: z.coerce.number().nonnegative().optional().nullable(),
    businessType: z.string().optional().default(''),
    facilities: z.array(z.string()).optional().default([]),
    durationMonths: z.coerce.number().int().positive().optional().nullable(),
    query: z.string().max(300).optional().default(''),
  }).parse(req.body);
  const spaces = await prisma.space.findMany({ where: { status: 'APPROVED', isAvailable: true, owner: { isActive: true } }, include: spaceInclude });
  const ranked = await recommendSpaces(spaces, preferences);
  const scores = new Map(ranked.map((item) => [item.id, item]));
  const result = spaces.map((space) => ({ ...space, recommendation: scores.get(space.id) || null }))
    .sort((a, b) => (b.recommendation?.matchScore || 0) - (a.recommendation?.matchScore || 0));
  send(res, { spaces: result, method: 'multi-criteria + semantic similarity', total: result.length });
}));

router.get('/spaces/:id', asyncHandler(async (req, res) => {
  const space = await prisma.space.findUnique({ where: { id: req.params.id }, include: spaceInclude });
  if (!space) throw fail('Space not found.', 404);
  const canViewPrivate = req.user && (req.user.role === 'ADMIN' || req.user.id === space.ownerId);
  if ((space.status !== 'APPROVED' || !space.isAvailable) && !canViewPrivate) throw fail('This space is not currently available.', 404);
  send(res, space);
}));

router.post('/spaces', authRequired, allowRoles('OWNER'), imageUpload.array('images', 5), asyncHandler(async (req, res) => {
  const input = z.object({
    name: z.string().trim().min(3).max(100),
    description: z.string().trim().min(20).max(2000),
    location: z.string().trim().min(2).max(80),
    address: z.string().trim().min(4).max(180),
    rent: z.coerce.number().positive().max(100000000),
    size: z.coerce.number().int().positive().max(1000000),
    businessType: z.string().trim().min(2).max(80),
    minDurationMonths: z.coerce.number().int().min(1).max(120).default(1),
    maxDurationMonths: z.coerce.number().int().min(1).max(120).default(12),
  }).parse(req.body);
  if (input.maxDurationMonths < input.minDurationMonths) throw fail('Maximum rental duration must be greater than or equal to the minimum duration.');
  const space = await prisma.space.create({ data: {
    ...input,
    ownerId: req.user.id,
    facilities: parseList(req.body.facilities),
    images: imagePaths(req.files),
    status: 'PENDING',
  }, include: spaceInclude });
  send(res, space, 201);
}));

router.patch('/spaces/:id', authRequired, allowRoles('OWNER'), imageUpload.array('images', 5), asyncHandler(async (req, res) => {
  const existing = await ensureOwner(req.params.id, req.user);
  const input = z.object({
    name: z.string().trim().min(3).max(100),
    description: z.string().trim().min(20).max(2000),
    location: z.string().trim().min(2).max(80),
    address: z.string().trim().min(4).max(180),
    rent: z.coerce.number().positive().max(100000000),
    size: z.coerce.number().int().positive().max(1000000),
    businessType: z.string().trim().min(2).max(80),
    minDurationMonths: z.coerce.number().int().min(1).max(120),
    maxDurationMonths: z.coerce.number().int().min(1).max(120),
  }).parse(req.body);
  if (input.maxDurationMonths < input.minDurationMonths) throw fail('Maximum rental duration must be greater than or equal to the minimum duration.');
  const keepImages = parseList(req.body.keepImages);
  const images = [...keepImages, ...imagePaths(req.files)];
  if (images.length > 5) throw fail('A listing can have a maximum of five photos. Remove an existing photo before adding another.');
  const space = await prisma.space.update({ where: { id: existing.id }, data: {
    ...input,
    facilities: parseList(req.body.facilities),
    images,
    status: 'PENDING', // Material edits are reviewed again before appearing publicly.
  }, include: spaceInclude });
  send(res, space);
}));

router.patch('/spaces/:id/availability', authRequired, allowRoles('OWNER'), asyncHandler(async (req, res) => {
  const existing = await ensureOwner(req.params.id, req.user);
  const { isAvailable } = z.object({ isAvailable: z.boolean() }).parse(req.body);
  if (isAvailable) {
    const accepted = await prisma.booking.count({ where: { spaceId: existing.id, status: 'ACCEPTED' } });
    if (accepted) throw fail('This space has an accepted booking. Cancel or resolve it before making the space available.');
  }
  const updated = await prisma.space.update({ where: { id: existing.id }, data: { isAvailable } });
  send(res, updated);
}));

router.delete('/spaces/:id', authRequired, allowRoles('OWNER'), asyncHandler(async (req, res) => {
  const existing = await ensureOwner(req.params.id, req.user);
  const activeBookings = await prisma.booking.count({ where: { spaceId: existing.id, status: { in: ['PENDING', 'ACCEPTED'] } } });
  if (activeBookings) throw fail('This listing has active booking requests. Resolve them before deleting the listing.', 409);
  await prisma.space.delete({ where: { id: existing.id } });
  send(res, { id: existing.id, deleted: true });
}));

// Booking workflow
router.get('/bookings/mine', authRequired, allowRoles('RENTER'), asyncHandler(async (req, res) => {
  const bookings = await prisma.booking.findMany({ where: { renterId: req.user.id }, include: { space: { include: spaceInclude } }, orderBy: { createdAt: 'desc' } });
  send(res, bookings);
}));

router.get('/bookings/incoming', authRequired, allowRoles('OWNER'), asyncHandler(async (req, res) => {
  const bookings = await prisma.booking.findMany({ where: { space: { ownerId: req.user.id } }, include: { renter: { select: { id: true, name: true, email: true, phone: true } }, space: true }, orderBy: { createdAt: 'desc' } });
  send(res, bookings);
}));

router.post('/bookings', authRequired, allowRoles('RENTER'), asyncHandler(async (req, res) => {
  const { spaceId, message } = z.object({ spaceId: z.string().min(1), message: z.string().max(1000).optional() }).parse(req.body);
  const space = await prisma.space.findUnique({ where: { id: spaceId }, include: { owner: { select: { isActive: true } } } });
  if (!space || !space.owner?.isActive || space.status !== 'APPROVED' || !space.isAvailable) throw fail('This space is no longer available.', 409);
  const existing = await prisma.booking.findFirst({ where: { renterId: req.user.id, spaceId, status: { in: ['PENDING', 'ACCEPTED'] } } });
  if (existing) throw fail('You already have an active request for this space.', 409);
  const booking = await prisma.booking.create({ data: { renterId: req.user.id, spaceId, message }, include: { space: true } });
  send(res, booking, 201);
}));

router.patch('/bookings/:id/status', authRequired, allowRoles('OWNER'), asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['ACCEPTED', 'REJECTED']) }).parse(req.body);
  const booking = await prisma.booking.findUnique({ where: { id: req.params.id }, include: { space: true } });
  if (!booking) throw fail('Booking request not found.', 404);
  if (booking.space.ownerId !== req.user.id) throw fail('You can only respond to requests for your own spaces.', 403);
  if (booking.status !== 'PENDING') throw fail('This request has already been processed.', 409);
  const updated = await prisma.$transaction(async (tx) => {
    if (status === 'ACCEPTED') {
      // Atomic claim prevents two owners' requests from accepting the same space at once.
      const claimed = await tx.space.updateMany({
        where: { id: booking.spaceId, isAvailable: true, status: 'APPROVED' },
        data: { isAvailable: false },
      });
      if (claimed.count !== 1) throw fail('This space is no longer available.', 409);
      await tx.booking.updateMany({
        where: { spaceId: booking.spaceId, id: { not: booking.id }, status: 'PENDING' },
        data: { status: 'REJECTED' },
      });
    }
    return tx.booking.update({ where: { id: booking.id }, data: { status }, include: { renter: { select: { id: true, name: true, email: true } }, space: true } });
  });
  send(res, updated);
}));

router.patch('/bookings/:id/cancel', authRequired, allowRoles('RENTER'), asyncHandler(async (req, res) => {
  const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
  if (!booking || booking.renterId !== req.user.id) throw fail('Booking request not found.', 404);
  if (!['PENDING', 'ACCEPTED'].includes(booking.status)) throw fail('This request can no longer be cancelled.', 409);
  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.booking.update({ where: { id: booking.id }, data: { status: 'CANCELLED' } });
    if (booking.status === 'ACCEPTED') await tx.space.update({ where: { id: booking.spaceId }, data: { isAvailable: true } });
    return next;
  });
  send(res, updated);
}));

// Reports
router.post('/reports', authRequired, asyncHandler(async (req, res) => {
  const input = z.object({ spaceId: z.string().min(1), reason: z.string().trim().min(3).max(100), details: z.string().max(1000).optional() }).parse(req.body);
  const space = await prisma.space.findUnique({ where: { id: input.spaceId } });
  if (!space) throw fail('Space not found.', 404);
  const report = await prisma.report.create({ data: { ...input, reporterId: req.user.id } });
  send(res, report, 201);
}));

// Administration
router.get('/admin/overview', authRequired, allowRoles('ADMIN'), asyncHandler(async (_req, res) => {
  const [users, owners, renters, spaces, pendingSpaces, bookings, pendingBookings, openReports] = await Promise.all([
    prisma.user.count(), prisma.user.count({ where: { role: 'OWNER' } }), prisma.user.count({ where: { role: 'RENTER' } }),
    prisma.space.count(), prisma.space.count({ where: { status: 'PENDING' } }), prisma.booking.count(),
    prisma.booking.count({ where: { status: 'PENDING' } }), prisma.report.count({ where: { status: 'OPEN' } }),
  ]);
  send(res, { users, owners, renters, spaces, pendingSpaces, bookings, pendingBookings, openReports });
}));

router.get('/admin/spaces', authRequired, allowRoles('ADMIN'), asyncHandler(async (req, res) => {
  const status = ['PENDING', 'APPROVED', 'REJECTED'].includes(req.query.status) ? req.query.status : undefined;
  const spaces = await prisma.space.findMany({ where: status ? { status } : {}, include: adminSpaceInclude, orderBy: { createdAt: 'desc' } });
  send(res, spaces);
}));

router.patch('/admin/spaces/:id/status', authRequired, allowRoles('ADMIN'), asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
  const current = await prisma.space.findUnique({ where: { id: req.params.id } });
  if (!current) throw fail('Space not found.', 404);
  if (status === 'REJECTED') {
    const activeBookings = await prisma.booking.count({ where: { spaceId: current.id, status: { in: ['PENDING', 'ACCEPTED'] } } });
    if (activeBookings) throw fail('This listing has active booking requests. Resolve them before rejecting the listing.', 409);
  }
  const space = await prisma.space.update({ where: { id: req.params.id }, data: { status }, include: adminSpaceInclude });
  send(res, space);
}));

router.get('/admin/users', authRequired, allowRoles('ADMIN'), asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true }, orderBy: { createdAt: 'desc' } });
  send(res, users);
}));

router.patch('/admin/users/:id/active', authRequired, allowRoles('ADMIN'), asyncHandler(async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  if (req.params.id === req.user.id && !isActive) throw fail('You cannot disable your own administrator account.');
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { isActive }, select: { id: true, name: true, email: true, role: true, isActive: true } });
  send(res, user);
}));

router.get('/admin/bookings', authRequired, allowRoles('ADMIN'), asyncHandler(async (_req, res) => {
  const bookings = await prisma.booking.findMany({ include: { renter: { select: { id: true, name: true, email: true } }, space: { include: spaceInclude } }, orderBy: { createdAt: 'desc' } });
  send(res, bookings);
}));

router.get('/admin/reports', authRequired, allowRoles('ADMIN'), asyncHandler(async (_req, res) => {
  const reports = await prisma.report.findMany({ include: { reporter: { select: { id: true, name: true, email: true } }, space: true }, orderBy: { createdAt: 'desc' } });
  send(res, reports);
}));

router.patch('/admin/reports/:id/status', authRequired, allowRoles('ADMIN'), asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['RESOLVED', 'DISMISSED']) }).parse(req.body);
  const report = await prisma.report.update({ where: { id: req.params.id }, data: { status } });
  send(res, report);
}));

export default router;
