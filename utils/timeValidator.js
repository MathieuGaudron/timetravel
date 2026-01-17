const Timeline = require('../models/Timeline');
const Character = require('../models/Character');

function currentYear() {
  return new Date().getFullYear();
}

function getCentury(year) {
  if (typeof year !== 'number') return null;
  return Math.ceil(year / 100);
}

function throwHttp(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  throw err;
}


function validateTimelineRange(startYear, endYear) {
  if (typeof startYear !== 'number') throwHttp('startYear doit être un nombre');
  if (typeof endYear !== 'number') throwHttp('endYear doit être un nombre');

  if (startYear < -3000 || startYear > 2024) throwHttp('startYear doit être entre -3000 et 2024');
  if (endYear < -3000 || endYear > 2024) throwHttp('endYear doit être entre -3000 et 2024');

  if (endYear < startYear) throwHttp('endYear doit être ≥ startYear');
}


function validateCharacterLife(birthYear, deathYear) {
  if (typeof birthYear !== 'number') throwHttp('birthYear doit être un nombre');
  if (deathYear !== null && deathYear !== undefined) {
    if (typeof deathYear !== 'number') throwHttp('deathYear doit être un nombre');
    if (deathYear < birthYear) throwHttp('Paradoxe: deathYear ne peut pas être < birthYear');
  }
}


function validateArtefactVsCharacter(discoveryYear, characterBirthYear) {
  if (typeof discoveryYear !== 'number') throwHttp('discoveryYear doit être un nombre');
  if (discoveryYear > currentYear()) throwHttp('discoveryYear ne peut pas être dans le futur');
  if (typeof characterBirthYear !== 'number') throwHttp('birthYear du personnage invalide');

  if (discoveryYear < characterBirthYear) {
    throwHttp("Paradoxe: un artefact ne peut pas être découvert avant la naissance du personnage lié");
  }
}


async function requireActiveTimeline(timelineId) {
  const tl = await Timeline.findOne({ _id: timelineId, virtualLock: null, isActive: true });
  if (!tl) throwHttp('Timeline introuvable ou inactive/verrouillée', 404);
  return tl;
}


async function requireActiveCharacter(characterId) {
  const ch = await Character.findOne({ _id: characterId, virtualLock: null });
  if (!ch) throwHttp('Personnage introuvable ou verrouillé', 404);
  return ch;
}


async function requireCharacterBelongsToTimeline(characterId, timelineId) {
  const ch = await requireActiveCharacter(characterId);
  if (String(ch.timeline) !== String(timelineId)) {
    throwHttp("Incohérence: ce personnage n’appartient pas à cette timeline");
  }
  return ch;
}

module.exports = {
  currentYear,
  getCentury,
  validateTimelineRange,
  validateCharacterLife,
  validateArtefactVsCharacter,
  requireActiveTimeline,
  requireActiveCharacter,
  requireCharacterBelongsToTimeline
};
