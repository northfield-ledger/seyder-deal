export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { ensureSchema } = await import('./lib/store');
    const { startBodacc } = await import('./lib/bodacc');
    void ensureSchema().then(startBodacc);
  }
}
