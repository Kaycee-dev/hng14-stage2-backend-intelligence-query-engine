const { createApp } = require('./app');
const { runMigrations } = require('./migrate');

const PORT = Number(process.env.PORT) || 3000;

async function main() {
  if (process.env.DATABASE_URL) {
    await runMigrations();
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[server] listening on :${PORT}`);
  });
}

main().catch((err) => {
  console.error('[server] fatal:', err.message);
  process.exit(1);
});

