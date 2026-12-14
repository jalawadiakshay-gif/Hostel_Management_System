// Vercel serverless entry point: every /api/* request is handled by the Express app.
// Configuration comes from the project's Environment Variables in Vercel; the app
// checks it when it loads (backend/config/checkConfig.js) and answers 503 with a
// clear log message if a required setting is missing.
import app from '../backend/app.js';

export default app;
