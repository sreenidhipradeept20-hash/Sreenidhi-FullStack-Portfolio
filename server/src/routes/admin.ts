import { Router, type Request, type Response, type NextFunction } from 'express';
import { ApiError, asyncHandler } from '../lib/errors';
import { authenticateAdmin } from '../lib/auth';
import {
  createResource,
  deleteMessage,
  deleteResource,
  listMessages,
  listResource,
  updateMessageStatus,
  updateProfile,
  updateResource,
  type ResourceKey,
} from '../lib/portfolio';
import { asRecord, requireString } from '../lib/validation';
import type { MessageStatus } from '../types';

export const adminRouter = Router();

// Express 5 types route params as string | string[]; our routes use a single :id segment.
function idParam(req: Request): string {
  const value = req.params.id;
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

// Every admin route requires a valid Supabase session for an allow-listed admin.
adminRouter.use(async (req: Request, _res: Response, next: NextFunction) => {
  try {
    await authenticateAdmin(req);
    next();
  } catch (err) {
    next(err);
  }
});

adminRouter.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const profile = await updateProfile(req.body);
    res.json({ profile });
  }),
);

adminRouter.get(
  '/messages',
  asyncHandler(async (_req, res) => {
    res.json({ items: await listMessages() });
  }),
);

adminRouter.patch(
  '/messages/:id',
  asyncHandler(async (req, res) => {
    const body = asRecord(req.body);
    const status = requireString(body.status, 'Status', { min: 3, max: 20 });
    if (status !== 'new' && status !== 'read' && status !== 'archived') {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Status must be new, read or archived.');
    }
    const message = await updateMessageStatus(idParam(req), status as MessageStatus);
    res.json({ item: message });
  }),
);

adminRouter.delete(
  '/messages/:id',
  asyncHandler(async (req, res) => {
    const id = idParam(req);
    await deleteMessage(id);
    res.json({ deleted: true, id });
  }),
);

const RESOURCE_KEYS: ResourceKey[] = ['projects', 'skills', 'education', 'certifications'];

for (const key of RESOURCE_KEYS) {
  adminRouter.get(
    `/${key}`,
    asyncHandler(async (_req, res) => {
      res.json({ items: await listResource(key) });
    }),
  );

  adminRouter.post(
    `/${key}`,
    asyncHandler(async (req, res) => {
      const item = await createResource(key, req.body);
      res.status(201).json({ item });
    }),
  );

  adminRouter.put(
    `/${key}/:id`,
    asyncHandler(async (req, res) => {
      const item = await updateResource(key, idParam(req), req.body);
      res.json({ item });
    }),
  );

  adminRouter.delete(
    `/${key}/:id`,
    asyncHandler(async (req, res) => {
      const id = idParam(req);
      await deleteResource(key, id);
      res.json({ deleted: true, id });
    }),
  );
}
