import rateLimit from 'express-rate-limit';

export const reportRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 emergency reports per 15 min window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many emergency reports submitted from this IP. Please call 112 immediately if life-threatening.',
  },
});
