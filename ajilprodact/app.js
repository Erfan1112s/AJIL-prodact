import('./scripts/start-production.mjs').catch((error) => {
  console.error('Production startup failed:', error);
  process.exitCode = 1;
});
