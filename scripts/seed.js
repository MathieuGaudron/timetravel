// scripts/seed.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Timeline = require('../models/Timeline');
const Character = require('../models/Character');
const Artefact = require('../models/Artefact');
const User = require('../models/User');
const Voyage = require('../models/Voyage');

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI manquant');

  await mongoose.connect(uri);
  console.log('Seed connecté à MongoDB');
}

async function resetIfNeeded() {
  const reset = String(process.env.SEED_RESET || '').toLowerCase() === 'true';
  if (!reset) return;

  console.log('SEED_RESET=true -> suppression des données (collections du projet)');

  await Promise.all([
    Timeline.deleteMany({}),
    Character.deleteMany({}),
    Artefact.deleteMany({}),
    User.deleteMany({}),
    Voyage.deleteMany({}),
  ]);
}

async function upsertTimeline(data) {
  const { virtualLock, ...safe } = data; 
  return Timeline.findOneAndUpdate(
    { name: safe.name },
    { $set: safe, $setOnInsert: { virtualLock: null } },
    { new: true, upsert: true }
  );
}

async function upsertUser({ email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 10);

  return User.findOneAndUpdate(
    { email: email.toLowerCase() },
    {
      $set: { email: email.toLowerCase(), passwordHash, role },
      $setOnInsert: { virtualLock: null },
    },
    { new: true, upsert: true }
  );
}

async function upsertCharacter({ name, birthYear, deathYear, timeline, role, importanceScore }) {
  return Character.findOneAndUpdate(
    { name, timeline },
    {
      $set: {
        name,
        birthYear,
        deathYear: deathYear ?? null,
        timeline,
        role,
        importanceScore,
      },
      $setOnInsert: { virtualLock: null },
    },
    { new: true, upsert: true }
  );
}

async function upsertArtefact({ title, discoveryYear, material, character, timeline, value }) {
  return Artefact.findOneAndUpdate(
    { title, timeline },
    {
      $set: {
        title,
        discoveryYear,
        material,
        character,
        timeline,
        value: value ?? 0,
      },
      $setOnInsert: { virtualLock: null },
    },
    { new: true, upsert: true, runValidators: true }
  );
}

async function createVoyage({ user, timeline, character, dateVoyage, status, rating }) {
  return Voyage.create({
    user,
    timeline,
    character,
    dateVoyage,
    status,
    rating: rating ?? null,
    virtualLock: null,
  });
}

async function main() {
  await connect();
  await resetIfNeeded();


  const renaissance = await upsertTimeline({
    name: 'Renaissance Italienne',
    startYear: 1400,
    endYear: 1600,
    era: 'Renaissance',
    isActive: true,
  });

  const revolution = await upsertTimeline({
    name: 'Révolution Française',
    startYear: 1789,
    endYear: 1799,
    era: 'Moderne',
    isActive: true,
  });


  const leonardo = await upsertCharacter({
    name: 'Leonardo da Vinci',
    birthYear: 1452,
    deathYear: 1519,
    timeline: renaissance._id,
    role: 'artiste',
    importanceScore: 98,
  });

  const napoleon = await upsertCharacter({
    name: 'Napoleon Bonaparte',
    birthYear: 1769,
    deathYear: 1821,
    timeline: revolution._id,
    role: 'souverain',
    importanceScore: 96,
  });


  await upsertArtefact({
    title: 'Mona Lisa',
    discoveryYear: 1503,
    material: 'papier',
    character: leonardo._id,
    timeline: renaissance._id,
    value: 900,
  });

  await upsertArtefact({
    title: 'Code Napoléon',
    discoveryYear: 1804,
    material: 'papier',
    character: napoleon._id,
    timeline: revolution._id,
    value: 700,
  });


  const admin = await upsertUser({
    email: 'admin@museum.test',
    password: 'admin123',
    role: 'admin',
  });

  const u1 = await upsertUser({
    email: 'visitor1@museum.test',
    password: 'visitor123',
    role: 'visitor',
  });

  const u2 = await upsertUser({
    email: 'visitor2@museum.test',
    password: 'visitor123',
    role: 'visitor',
  });


  await createVoyage({
    user: u1._id,
    timeline: revolution._id,
    character: napoleon._id,
    dateVoyage: new Date('2030-01-01T10:00:00.000Z'),
    status: 'programmé',
  });

  await createVoyage({
    user: u2._id,
    timeline: renaissance._id,
    character: leonardo._id,
    dateVoyage: new Date('2030-02-01T10:00:00.000Z'),
    status: 'programmé',
  });


  await createVoyage({
    user: u1._id,
    timeline: renaissance._id,
    character: leonardo._id,
    dateVoyage: new Date('2020-01-01T10:00:00.000Z'),
    status: 'terminé',
    rating: 5,
  });

  await createVoyage({
    user: u2._id,
    timeline: revolution._id,
    character: napoleon._id,
    dateVoyage: new Date('2021-01-01T10:00:00.000Z'),
    status: 'terminé',
    rating: 4,
  });

  console.log('Seed terminé');
  await mongoose.disconnect();
  process.exit(0);
}

main().catch(async (err) => {
  console.error('Seed error:', err);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
