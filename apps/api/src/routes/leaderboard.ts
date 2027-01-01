import { Router, Response } from 'express';
import { and } from '@prisma/orm-postgres/orm-client';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, async (req, res: Response) => {
  const season = req.query.season
    ? parseInt(req.query.season as string, 10)
    : (await prisma.orm.public.Game.orderBy((g) => g.season.desc()).first())?.season ??
      new Date().getFullYear();

  const users = await prisma.orm.public.User.where({ isActive: true, isAdmin: false })
    .select('id', 'displayName', 'email')
    .all();

  const finalGames = await prisma.orm.public.Game.where({ season, status: 'FINAL' })
    .where((g) => g.winnerTeamId.isNotNull())
    .select('id', 'week', 'winnerTeamId')
    .all();

  const userIds = users.map((u) => u.id);
  const gameIds = finalGames.map((g) => g.id);
  const tips =
    userIds.length === 0 || gameIds.length === 0
      ? []
      : await prisma.orm.public.Tip.where((t) =>
          and(t.userId.in(userIds), t.gameId.in(gameIds))
        )
          .select('userId', 'gameId', 'pickedTeamId')
          .all();

  const gameMap = new Map(finalGames.map((g) => [g.id, g]));
  const userStats = new Map<
    string,
    { totalPoints: number; weeklyPoints: Map<number, number> }
  >();

  for (const user of users) {
    userStats.set(user.id, { totalPoints: 0, weeklyPoints: new Map() });
  }

  for (const tip of tips) {
    const game = gameMap.get(tip.gameId);
    if (!game || !game.winnerTeamId) continue;
    if (tip.pickedTeamId === game.winnerTeamId) {
      const stats = userStats.get(tip.userId)!;
      stats.totalPoints += 1;
      stats.weeklyPoints.set(game.week, (stats.weeklyPoints.get(game.week) ?? 0) + 1);
    }
  }

  const maxWeek = finalGames.reduce((max, g) => Math.max(max, g.week), 0);

  const leaderboard = users
    .map((user) => {
      const stats = userStats.get(user.id)!;
      return {
        userId: user.id,
        displayName: user.displayName,
        email: user.email,
        totalPoints: stats.totalPoints,
        lastWeekPoints: stats.weeklyPoints.get(maxWeek) ?? 0,
      };
    })
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return b.lastWeekPoints - a.lastWeekPoints;
    })
    .map((entry, index) => ({ rank: index + 1, ...entry }));

  res.json({ season, leaderboard });
});

export default router;
