import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Nur die Backend-Tests (convex-test braucht Vite). Alle anderen Tests laufen mit `node --test`.
export default defineConfig({
  // Convex bündelt Funktionen ohne "use node" für die Browser-Plattform; Stripe liefert dort seinen Worker-Build.
  resolve: { alias: { stripe: fileURLToPath(new URL('./node_modules/stripe/esm/stripe.esm.worker.js', import.meta.url)) } },
  test: {
    environment: 'node',
    testTimeout: 30_000, // Passwort-Hashing (scrypt) ist auf CI-Rechnern langsam
    include: ['tests/backend/**/*.test.ts'],
    server: { deps: { inline: ['convex-test'] } },
  },
});
