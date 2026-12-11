import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';

let serviceAccount: admin.ServiceAccount | undefined;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  } catch (e) {
    console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT environment variable:', e);
  }
}

if (!serviceAccount) {
  const keyPath = path.resolve(__dirname, '../../firebase_key.json');
  if (fs.existsSync(keyPath)) {
    try {
      serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    } catch (e) {
      console.error('Failed to read or parse firebase_key.json:', e);
    }
  }
}

if (!serviceAccount) {
  throw new Error(
    'Firebase credentials missing: provide FIREBASE_SERVICE_ACCOUNT env var or backend/firebase_key.json.'
  );
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

export { admin, db };
