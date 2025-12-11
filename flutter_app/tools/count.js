// count.js
const admin = require('firebase-admin');
if (process.env.FIRESTORE_EMULATOR_HOST) {
  admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-project' });
} else {
  admin.initializeApp({ credential: admin.credential.cert(require('./service-account.json')) });
}
const db = admin.firestore();
async function count() {
  const snap = await db.collection('mangoes').get();
  console.log('Mango docs:', snap.size);
  snap.forEach(d => console.log(d.id, d.data().name));
  process.exit(0);
}
count().catch(e=>{console.error(e); process.exit(1);});