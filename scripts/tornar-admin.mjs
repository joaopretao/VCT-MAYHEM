import fs from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

/**
 * Concede ou remove o marcador de admin (Custom Claim `admin: true`) no Firebase Auth.
 * Uso:
 *   $env:FIREBASE_SERVICE_ACCOUNT = Get-Content service-account.json -Raw
 *   node scripts/tornar-admin.mjs seu@email.com
 *   node scripts/tornar-admin.mjs seu@email.com --remove
 */
const emailArg = process.argv[2];
const shouldRemove = process.argv.includes('--remove');

if (!emailArg || emailArg.startsWith('--')) {
  console.error('Uso: node scripts/tornar-admin.mjs <email> [--remove]');
  process.exit(1);
}

let serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT;
const keyPathIndex = process.argv.indexOf('--key');
if (!serviceAccountRaw && keyPathIndex !== -1 && process.argv[keyPathIndex + 1]) {
  serviceAccountRaw = fs.readFileSync(process.argv[keyPathIndex + 1], 'utf8');
}

if (!serviceAccountRaw) {
  console.error(
    'Defina FIREBASE_SERVICE_ACCOUNT (JSON da conta de serviço) ou passe --key caminho/para/chave.json.'
  );
  process.exit(1);
}

const app = initializeApp({ credential: cert(JSON.parse(serviceAccountRaw)) });
const auth = getAuth(app);

const user = await auth.getUserByEmail(emailArg.trim());
const currentClaims = user.customClaims || {};

if (shouldRemove) {
  const { admin: _removed, ...rest } = currentClaims;
  await auth.setCustomUserClaims(user.uid, rest);
  await auth.revokeRefreshTokens(user.uid);
  console.log(`Permissão admin removida de: ${user.email} (${user.uid})`);
} else {
  await auth.setCustomUserClaims(user.uid, { ...currentClaims, admin: true });
  await auth.revokeRefreshTokens(user.uid);
  console.log(`Admin ativado para: ${user.email} (${user.uid})`);
  console.log('Importante: faça logout e login novamente no site para atualizar o token.');
}
