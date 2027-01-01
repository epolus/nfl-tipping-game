import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { fetchGameRecap } from '../services/nfl/recap';
import { routeParam } from '../lib/params';

const router = Router();

router.get('/weeks', requireAuth, async (req: AuthRequest, res: Response) => {
  const seasonParam = req.query.season ? parseInt(req.query.season as string, 10) : undefined;

  const latestGame = await prisma.orm.public.Game.orderBy([
    (g) => g.season.desc(),
    (g) => g.week.desc(),
  ]).first();

  const season = seasonParam ?? latestGame?.season ?? new Date().getFullYear();

  const weekRows = await prisma.orm.public.Game.where({ season })
    .select('week')
    .distinct('week')
    .orderBy((g) => g.week.asc())
    .all();

  const weeks = weekRows.map((r) => r.week);

  // Default week: latest week with a non-final game, else the latest week in the season
  const activeGame = await prisma.orm.public.Game.where({ season })
    .where((g) => g.status.in(['SCHEDULED', 'LIVE']))
    .orderBy((g) => g.week.asc())
    .first();
  const currentWeek =
    activeGame?.week ??
    (latestGame?.season === season ? latestGame.week : weeks[weeks.length - 1] ?? 1);

  res.json({ season, weeks, currentWeek });
});

router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const week = req.query.week ? parseInt(req.query.week as string, 10) : undefined;
  const season = req.query.season ? parseInt(req.query.season as string, 10) : undefined;

  let targetWeek = week;
  let targetSeason = season;

  if (targetWeek === undefined || targetSeason === undefined) {
    const latest = await prisma.orm.public.Game.orderBy([
      (g) => g.season.desc(),
      (g) => g.week.desc(),
    ]).first();
    if (latest) {
      targetWeek = targetWeek ?? latest.week;
      targetSeason = targetSeason ?? latest.season;
    } else {
      targetWeek = targetWeek ?? 1;
      targetSeason = targetSeason ?? new Date().getFullYear();
    }
  }

  const games = await prisma.orm.public.Game.where({ week: targetWeek, season: targetSeason })
    .include('homeTeam')
    .include('awayTeam')
    .include('winnerTeam')
    .orderBy((g) => g.kickoff.asc())
    .all();

  res.json({ games, week: targetWeek, season: targetSeason });
});

router.get('/:id/recap', requireAuth, async (req: AuthRequest, res: Response) => {
  const game = await prisma.orm.public.Game.whereUnique({ id: routeParam(req.params.id) }).first();
  if (!game) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  try {
    const recap = await fetchGameRecap(game.externalId);
    res.json({ recap });
  } catch (err) {
    console.error('Recap fetch failed:', err);
    res.status(502).json({ error: 'Failed to fetch game recap' });
  }
});

export default router;
