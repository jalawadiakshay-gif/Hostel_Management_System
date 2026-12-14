import express from 'express';
import { dailyDigest, requireCronSecret } from '../controllers/cronController.js';

const router = express.Router();

// Scheduled in vercel.json ("crons"); Vercel sends the CRON_SECRET bearer token.
router.get('/daily-digest', requireCronSecret, dailyDigest);

export default router;
