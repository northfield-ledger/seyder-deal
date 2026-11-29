export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { ensureSchema } = await import('./lib/store');
    const { startBodacc } = await import('./lib/bodacc');
    const { startSuccession } = await import('./lib/succession');
    void ensureSchema().then(() => { startBodacc(); startSuccession(); });
  }
}
