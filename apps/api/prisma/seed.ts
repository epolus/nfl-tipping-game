import 'dotenv/config';
import bcrypt from 'bcrypt';
import { db } from '../src/lib/db';

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.warn('ADMIN_EMAIL and ADMIN_PASSWORD not set — skipping admin seed');
    return;
  }

  const existing = await db.orm.public.User.where({ email }).first();
  if (existing) {
    console.log(`Admin user already exists: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await db.orm.public.User.create({
    email,
    passwordHash,
    displayName: 'Admin',
    isAdmin: true,
  });
  console.log(`Created admin user: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.close());
