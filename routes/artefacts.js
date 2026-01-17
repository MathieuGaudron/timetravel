const express = require('express');
const router = express.Router();

const Artefact = require('../models/Artefact');
const { isValidObjectId } = require('../utils/http');
const checkTimeParadox = require('../middlewares/checkTimeParadox');


router.get('/', async (req, res) => {
  const artefacts = await Artefact.find({ virtualLock: null })
    .populate('timeline')
    .populate('character')
    .sort({ discoveryYear: -1 });

  res.json(artefacts);
});


router.post('/', checkTimeParadox('artefact'), async (req, res) => {
  try {
    const { title, discoveryYear, material, character, timeline, value } = req.body;

    const created = await Artefact.create({
      title,
      discoveryYear,
      material,
      character,
      timeline,
      value: value ?? 0,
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

  const artefact = await Artefact.findOne({ _id: id, virtualLock: null })
    .populate('timeline')
    .populate('character');

  if (!artefact) return res.status(404).json({ error: 'Artefact introuvable' });

  res.json(artefact);
});


router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ error: 'ID invalide' });

  const updated = await Artefact.findOneAndUpdate(
    { _id: id, virtualLock: null },
    { virtualLock: new Date() },
    { new: true }
  );

  if (!updated) return res.status(404).json({ error: 'Artefact introuvable ou déjà verrouillé' });
  res.json({ message: 'Artefact verrouillé (soft delete)', artefact: updated });
});

module.exports = router;
