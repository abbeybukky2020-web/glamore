import http from 'node:http';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSocket } from './config/socket.js';
import { createApp } from './app.js';
import { startJobs } from './jobs/expireOrders.js';

const app = createApp();
const server = http.createServer(app);

initSocket(server);

async function start() {
  await connectDB(env.mongoUri);
  startJobs();
  server.listen(env.port, () => {
    console.log('');
    console.log('  ✦ GLAMORE API');
    console.log(`  ✦ Environment : ${env.nodeEnv}`);
    console.log(`  ✦ API         : http://localhost:${env.port}/api`);
    console.log(`  ✦ Storefront  : ${env.clientUrl}`);
    console.log('');
  });
}

start().catch((error) => {
  console.error('✖ Failed to start GLAMORE server:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

export { app, server };
