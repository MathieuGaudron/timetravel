const express = require('express');
const router = express.Router();

const Character = require('../models/Character');
const Timeline = require('../models/Timeline');
const { isValidObjectId } = require('../utils/http');
const checkTimeParadox = require('../middlewares/checkTimeParadox');
const { requireActiveTimeline } = require('../utils/timeValidator');


router.get('/', async (req, res) => {
  const characters = await Character.find({ virtualLock: null }).populate('timeline');
  res.json(characters);
});


router.post('/', checkTimeParadox('character'), async (req, res) => {
  try {
    const { name, birthYear, deathYear, timeline, role, importanceScore } = req.body;


    await requireActiveTimeline(timeline);

    const created = await Character.create({
      name,
      birthYear,
      deathYear: deathYear ?? null,
      timeline,
      role,
      importanceScore,
      virtualLock: null,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});


router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ error: 'ID invalide' });

  const character = await Character.findOne({ _id: id, virtualLock: null }).populate('timeline');
  if (!character) return res.status(404).json({ error: 'Personnage introuvable' });

  res.json(character);
});


router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ error: 'ID invalide' });

  const updated = await Character.findOneAndUpdate(
    { _id: id, virtualLock: null },
    { virtualLock: new Date() },
    { new: true }
  );

  if (!updated) return res.status(404).json({ error: 'Personnage introuvable ou déjà verrouillé' });
  res.json({ message: 'Personnage verrouillé (soft delete)', character: updated });
});

module.exports = router;
