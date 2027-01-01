import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth';
import gamesRoutes from './routes/games';
import tipsRoutes from './routes/tips';
import leaderboardRoutes from './routes/leaderboard';
import standingsRoutes from './routes/standings';
import newsRoutes from './routes/news';
import adminRoutes from './routes/admin';
import { startScheduler } from './jobs/scheduler';
import { AuthRequest } from './middleware/auth';
import { COOKIE_NAME, verifyToken } from './lib/jwt';
import { prisma } from './lib/prisma';
import { sanitizeUser } from './lib/sanitize';

const app = express();
const PORT = parseInt(process.env.PORT ?? '3001', 10);

// Behind nginx / Docker so req.ip reflects the real client for rate limiting
app.set('trust proxy', 1);

app.use(
  cors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Session probe: always 200 so unauthenticated page loads don't spam the
// browser console with a failed GET /api/me (browsers log non-2xx fetch).
app.get('/api/me', async (req: AuthRequest, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    res.json({ user: null });
    return;
  }

  try {
    const payload = verifyToken(token);
    const user = await prisma.orm.public.User.whereUnique({ id: payload.userId }).first();

    if (!user || !user.isActive) {
      res.json({ user: null });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  } catch {
    res.json({ user: null });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/tips', tipsRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/standings', standingsRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/admin', adminRoutes);

app.listen(PORT, () => {
  console.log(`API listening on port ${PORT}`);
  startScheduler();
});
