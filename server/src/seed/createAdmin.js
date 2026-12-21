import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { seedAdmin } from './ensureAdmin.js';

async function run() {
  if (!env.mongoUri) throw new Error('MONGODB_URI is missing. Add it to server/.env first.');
  await connectDB(env.mongoUri);
  const result = await seedAdmin();
  console.log(`✔ ${result.message}`);
  await disconnectDB();
}

run().catch(async (error) => {
  console.error('✖ Could not create administrator:', error.message);
  try {
    await disconnectDB();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
