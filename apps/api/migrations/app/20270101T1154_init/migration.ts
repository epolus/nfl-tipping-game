#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/f217a5611bce946ce4697ed649713fdc5f7bf9aad345bc67500390a0c6b6d23b/contract';
import endContract from '../../snapshots/f217a5611bce946ce4697ed649713fdc5f7bf9aad345bc67500390a0c6b6d23b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'GameStatus',
        members: ['SCHEDULED', 'LIVE', 'FINAL'],
      }),
      this.createTable({
        schema: 'public',
        table: 'Game',
        columns: [
          col('awayRecord', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('awayScore', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('awayTeamId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('externalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('homeRecord', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('homeScore', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('homeTeamId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('kickoff', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('season', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', '"GameStatus"', {
            notNull: true,
            default: lit('SCHEDULED'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'GameStatus' } },
          }),
          col('week', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('winnerTeamId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Team',
        columns: [
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('logoUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('nflAbbreviation', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Tip',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('gameId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pickedTeamId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('displayName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isAdmin', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Game',
        index: 'Game_externalId_key',
        columns: ['externalId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Game',
        index: 'Game_season_week_idx',
        columns: ['season', 'week'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Team',
        index: 'Team_nflAbbreviation_key',
        columns: ['nflAbbreviation'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Tip',
        index: 'Tip_userId_gameId_key',
        columns: ['userId', 'gameId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'User_email_key',
        columns: ['email'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Game',
        foreignKey: {
          name: 'Game_awayTeamId_fkey',
          columns: ['awayTeamId'],
          references: { schema: 'public', table: 'Team', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Game',
        foreignKey: {
          name: 'Game_homeTeamId_fkey',
          columns: ['homeTeamId'],
          references: { schema: 'public', table: 'Team', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Game',
        foreignKey: {
          name: 'Game_winnerTeamId_fkey',
          columns: ['winnerTeamId'],
          references: { schema: 'public', table: 'Team', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Tip',
        foreignKey: {
          name: 'Tip_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Tip',
        foreignKey: {
          name: 'Tip_gameId_fkey',
          columns: ['gameId'],
          references: { schema: 'public', table: 'Game', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Tip',
        foreignKey: {
          name: 'Tip_pickedTeamId_fkey',
          columns: ['pickedTeamId'],
          references: { schema: 'public', table: 'Team', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
