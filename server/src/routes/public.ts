import { Router } from 'express';
import { asyncHandler } from '../lib/errors';
import { getDatabaseStatus, loadPortfolio } from '../lib/portfolio';

export const publicRouter = Router();

publicRouter.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const database = await getDatabaseStatus();
    res.json({
      status: 'ok',
      time: new Date().toISOString(),
      database,
    });
  }),
);

publicRouter.get(
  '/portfolio',
  asyncHandler(async (_req, res) => {
    res.json(await loadPortfolio());
  }),
);
