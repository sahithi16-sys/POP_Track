import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import { findFreePort } from './config/findFreePort.js';
import './models/index.js';
import apiV1 from './routes/v1/index.js';
import reportRoutes from './routes/v1/report.routes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();
const PREFERRED_PORT = Number(process.env.PORT) || 5055;

if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
  console.warn(
    'Warning: JWT_SECRET and JWT_REFRESH_SECRET should be set in .env (required for auth).'
  );
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '12mb' }));

// Health
app.get('/', (req, res) => {
  res.json({ message: 'POPTrack API', status: 'ok', docs: '/api/v1' });
});

// API v1
app.use('/api/reports', reportRoutes);
app.use('/api/v1', apiV1);

app.use(notFoundHandler);
app.use(errorHandler);

connectDB()
  .then(async () => {
    const port = await findFreePort(PREFERRED_PORT, 40);
    if (port !== PREFERRED_PORT) {
      console.warn(
        `Port ${PREFERRED_PORT} is in use — starting on ${port} instead (set PORT in .env to choose another).`
      );
    }
    const server = app.listen(port, () => {
      console.log(`Server running on port ${port}`);
      console.log(`API base: http://localhost:${port}/api/v1`);
    });
    server.on('error', (err) => {
      console.error('Server listen error:', err);
      process.exit(1);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
