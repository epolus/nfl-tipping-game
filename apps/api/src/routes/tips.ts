import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, requirePlayer, AuthRequest } from '../middleware/auth';
import { routeParam } from '../lib/params';

const router = Router();

function isGameLocked(kickoff: Date): boolean {
  return new Date() >= kickoff;
}

function withGameDetails() {
  return prisma.orm.public.Tip.include('pickedTeam').include('game', (game) =>
    game.include('homeTeam').include('awayTeam').include('winnerTeam')
  );
}

router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const week = req.query.week ? parseInt(req.query.week as string, 10) : undefined;

  let query = prisma.orm.public.Tip.where({ userId });

  if (week !== undefined) {
    const season = req.query.season
      ? parseInt(req.query.season as string, 10)
      : (await prisma.orm.public.Game.orderBy((g) => g.season.desc()).first())?.season ??
        new Date().getFullYear();
    query = query.where((t) => t.game.some((g) => g.week.eq(week) && g.season.eq(season)));
  }

  const tips = await query
    .include('pickedTeam')
    .include('game', (game) => game.include('homeTeam').include('awayTeam').include('winnerTeam'))
    .orderBy((t) => t.game.kickoff.desc())
    .all();

  const enriched = tips.map((tip) => ({
    ...tip,
    isCorrect: tip.game?.status === 'FINAL' && tip.game.winnerTeamId === tip.pickedTeamId,
    pointsEarned:
      tip.game?.status === 'FINAL' && tip.game.winnerTeamId === tip.pickedTeamId ? 1 : 0,
  }));

  res.json({ tips: enriched });
});

router.post('/', requirePlayer, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const { gameId, pickedTeamId } = req.body;

  if (!gameId || !pickedTeamId) {
    res.status(400).json({ error: 'gameId and pickedTeamId required' });
    return;
  }

  const game = await prisma.orm.public.Game.whereUnique({ id: gameId })
    .include('homeTeam')
    .include('awayTeam')
    .first();

  if (!game) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  if (isGameLocked(game.kickoff)) {
    res.status(403).json({ error: 'Tips are locked — kickoff has passed' });
    return;
  }

  if (pickedTeamId !== game.homeTeamId && pickedTeamId !== game.awayTeamId) {
    res.status(400).json({ error: 'pickedTeamId must be home or away team' });
    return;
  }

  const existing = await prisma.orm.public.Tip.where({ userId, gameId }).first();
  if (existing) {
    res.status(409).json({ error: 'Tip already exists — use PUT to update' });
    return;
  }

  const created = await prisma.orm.public.Tip.create({ userId, gameId, pickedTeamId });
  const tip = await withGameDetails().whereUnique({ id: created.id }).first();
  res.status(201).json({ tip });
});

router.put('/:id', requirePlayer, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const id = routeParam(req.params.id);
  const { pickedTeamId } = req.body;

  if (!pickedTeamId) {
    res.status(400).json({ error: 'pickedTeamId required' });
    return;
  }

  const tip = await prisma.orm.public.Tip.whereUnique({ id }).include('game').first();

  if (!tip || tip.userId !== userId) {
    res.status(404).json({ error: 'Tip not found' });
    return;
  }

  if (isGameLocked(tip.game.kickoff)) {
    res.status(403).json({ error: 'Tips are locked — kickoff has passed' });
    return;
  }

  if (pickedTeamId !== tip.game.homeTeamId && pickedTeamId !== tip.game.awayTeamId) {
    res.status(400).json({ error: 'pickedTeamId must be home or away team' });
    return;
  }

  await prisma.orm.public.Tip.whereUnique({ id }).updateFirst({ pickedTeamId });
  const updated = await withGameDetails().whereUnique({ id }).first();
  res.json({ tip: updated });
});

export default router;
