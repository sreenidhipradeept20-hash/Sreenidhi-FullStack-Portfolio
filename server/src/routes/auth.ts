import { Router } from 'express';
import { ApiError, asyncHandler } from '../lib/errors';
import { getBearerUser, revokeToken, signInAdmin } from '../lib/auth';
import { rateLimit } from '../lib/rateLimit';
import { asRecord, requireString, requiredEmail } from '../lib/validation';

export const authRouter = Router();

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    rateLimit(req, 'admin-login', 10, 15 * 60 * 1000);
    const body = asRecord(req.body);
    const email = requiredEmail(body.email, 'Email');
    const password = requireString(body.password, 'Password', { min: 1, max: 200 });
    const session = await signInAdmin(email, password);
    res.json(session);
  }),
);

authRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    const user = await getBearerUser(req);
    if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Not signed in.');
    res.json({ user });
  }),
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const header = req.headers.authorization ?? '';
    if (header.toLowerCase().startsWith('bearer ')) {
      await revokeToken(header.slice(7).trim());
    }
    res.status(204).end();
  }),
);
