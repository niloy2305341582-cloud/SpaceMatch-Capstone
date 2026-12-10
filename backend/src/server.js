import 'dotenv/config';
import app from './app.js';
import { prisma } from './db.js';

const port = Number(process.env.PORT || 5000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  console.error('JWT_SECRET is missing or too short. Copy .env.example to .env and set a long random secret.');
  process.exit(1);
}

const server = app.listen(port, () => console.log(`SpaceMatch API running at http://localhost:${port}`));

async function shutdown() {
  console.log('Shutting down SpaceMatch API...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
