import { Router } from 'express';
import { asyncHandler } from '../lib/errors';
import { createContactMessage } from '../lib/portfolio';
import { rateLimit } from '../lib/rateLimit';
import { asRecord, optionalString, requireString, requiredEmail } from '../lib/validation';

export const contactRouter = Router();

contactRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    rateLimit(req, 'contact', 5, 10 * 60 * 1000);
    const body = asRecord(req.body);

    const name = requireString(body.name, 'Name', { min: 2, max: 100 });
    const email = requiredEmail(body.email, 'Email');
    const subject = optionalString(body.subject, 'Subject', { max: 150 });
    const message = requireString(body.message, 'Message', { min: 10, max: 3000 });

    const saved = await createContactMessage({ name, email, subject, message });
    res.status(201).json({
      id: saved.id,
      createdAt: saved.createdAt,
      message: 'Your message has been saved. Thank you for reaching out!',
    });
  }),
);
