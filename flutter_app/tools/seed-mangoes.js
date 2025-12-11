// seed-mangoes.js
// Usage:
// 1) For real Firestore: put service-account.json next to this file and run:
//      node seed-mangoes.js
// 2) For Firestore emulator: run the emulator and then:
//      export FIRESTORE_EMULATOR_HOST=localhost:8080
//      node seed-mangoes.js
// (on Windows use set instead of export)

const admin = require('firebase-admin');
let serviceAccount;
try {
  serviceAccount = require('./service-account.json'); // production/service account
} catch (e) {
  serviceAccount = null;
}

if (process.env.FIRESTORE_EMULATOR_HOST) {
  // If using emulator, initialize with projectId only
  admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-project' });
  console.log('Initialized admin sdk for Firestore emulator');
} else {
  if (!serviceAccount) {
    console.error('service-account.json not found and FIRESTORE_EMULATOR_HOST not set. Aborting.');
    process.exit(1);
  }
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  console.log('Initialized admin sdk with service account');
}

const db = admin.firestore();

const mangoes = [
  {
    name: "Alphonso",
    slug: "alphonso",
    // matches MangoVariety.pricePerKg (double)
    pricePerKg: 199.0,
    // optional extra fields
    mrp: 249,
    currency: "INR",
    imageUrl: "https://via.placeholder.com/600x600.png?text=Alphonso",
    description: "Sweet, aromatic Alphonso mango from Ratnagiri",
    category: "Premium",
    weight: 1.0,
    unit: "kg",
    stock: 50,
    isFeatured: true,
    rating: 4.8,
    // fields matching MangoVariety model
    tasteProfile: "Sweet, floral, rich",
    farmerName: "Karnataka Farms",
    isAvailable: true,
    isOrganic: true,
    minOrderKg: 1,
  },
  {
    name: "Langra",
    slug: "langra",
    pricePerKg: 139.0,
    mrp: 169,
    currency: "INR",
    imageUrl: "https://via.placeholder.com/600x600.png?text=Langra",
    description: "Traditional Langra mango",
    category: "Classic",
    weight: 1.0,
    unit: "kg",
    stock: 80,
    isFeatured: false,
    rating: 4.2,
    tasteProfile: "Tangy, sweet",
    farmerName: "Green Orchards",
    isAvailable: true,
    isOrganic: false,
    minOrderKg: 1,
  },
  // add more as needed...
];

async function seed() {
  const batch = db.batch();
  const col = db.collection('mangoes');

  mangoes.forEach((m) => {
    const ref = col.doc(); // autogen id
    // we add createdAt as a server timestamp
    batch.set(ref, { ...m, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  });

  await batch.commit();
  console.log('Seed complete — inserted', mangoes.length, 'documents into mangoes collection');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});