const express = require('express');
const router = express.Router();

const Timeline = require('../models/Timeline');
const Character = require('../models/Character');
const Artefact = require('../models/Artefact');
const { isValidObjectId } = require('../utils/http');
const { validateTimelineRange } = require('../utils/timeValidator');



router.get('/', async (req, res) => {
  const timelines = await Timeline.find({ virtualLock: null, isActive: true }).sort({ startYear: 1 });
  res.json(timelines);
});

router.post('/', async (req, res) => {
  try {
    const { name, startYear, endYear, era, isActive } = req.body;

    validateTimelineRange(startYear, endYear);

    const created = await Timeline.create({
      name,
      startYear,
      endYear,
      era,
      isActive: isActive ?? true,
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

  const timeline = await Timeline.findOne({ _id: id, virtualLock: null });
  if (!timeline) return res.status(404).json({ error: 'Timeline introuvable' });

  const [characters, artefacts] = await Promise.all([
    Character.find({ timeline: id, virtualLock: null }).sort({ birthYear: 1 }),
    Artefact.find({ timeline: id, virtualLock: null }).sort({ discoveryYear: -1 }),
  ]);

  res.json({ timeline, characters, artefacts });
});


router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ error: 'ID invalide' });

  const updated = await Timeline.findOneAndUpdate(
    { _id: id, virtualLock: null },
    { virtualLock: new Date(), isActive: false },
    { new: true }
  );

  if (!updated) return res.status(404).json({ error: 'Timeline introuvable ou déjà verrouillée' });
  res.json({ message: 'Timeline verrouillée (soft delete)', timeline: updated });
});

module.exports = router;
