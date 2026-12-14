// Vercel serverless entry point: every /api/* request is handled by the Express app.
// Configuration comes from the project's Environment Variables in Vercel.
import app from '../backend/app.js';

export default app;
