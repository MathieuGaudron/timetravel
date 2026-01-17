const express = require('express');
const router = express.Router();

const Voyage = require('../models/Voyage');
const { isValidObjectId } = require('../utils/http');
const { authenticateJWT } = require('../middlewares/auth');
const {
  requireActiveTimeline,
  requireCharacterBelongsToTimeline,
} = require('../utils/timeValidator');


router.post('/reserver', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { timelineId, characterId, dateVoyage } = req.body;

    if (!isValidObjectId(timelineId)) return res.status(400).json({ error: 'timelineId invalide' });
    if (!isValidObjectId(characterId)) return res.status(400).json({ error: 'characterId invalide' });

    const d = new Date(dateVoyage);
    if (Number.isNaN(d.getTime())) return res.status(400).json({ error: 'dateVoyage invalide' });

    const now = new Date();
    if (d <= now) return res.status(400).json({ error: 'dateVoyage doit être dans le futur' });

    await requireActiveTimeline(timelineId);
    await requireCharacterBelongsToTimeline(characterId, timelineId);

    const futureCount = await Voyage.countDocuments({
      user: userId,
      status: 'programmé',
      virtualLock: null,
      dateVoyage: { $gt: now },
    });

    if (futureCount >= 3) {
      return res.status(400).json({ error: 'Limite atteinte: maximum 3 voyages futurs par utilisateur' });
    }

    const created = await Voyage.create({
      user: userId,
      timeline: timelineId,
      character: characterId,
      dateVoyage: d,
      status: 'programmé',
      rating: null,
      virtualLock: null,
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});


router.get('/historique', authenticateJWT, async (req, res) => {
  const userId = req.user.id;
  const now = new Date();

  const voyages = await Voyage.find({
    user: userId,
    virtualLock: null,
    $or: [{ dateVoyage: { $lt: now } }, { status: { $in: ['annulé', 'terminé'] } }],
  })
    .populate('timeline')
    .populate('character')
    .sort({ dateVoyage: -1 });

  res.json(voyages);
});


router.post('/:id/annuler', authenticateJWT, async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ error: 'ID invalide' });

  const voyage = await Voyage.findOne({ _id: id, virtualLock: null }).populate('user');
  if (!voyage) return res.status(404).json({ error: 'Voyage introuvable' });


  if (String(voyage.user._id) !== String(req.user.id)) {
    return res.status(403).json({ error: 'Accès interdit' });
  }

  const now = new Date();
  if (voyage.dateVoyage <= now) return res.status(400).json({ error: 'Impossible d’annuler un voyage passé' });

  voyage.status = 'annulé';
  await voyage.save();

  res.json({ message: 'Voyage annulé', voyage });
});


router.post('/:id/terminer', authenticateJWT, async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ error: 'ID invalide' });

  const { rating } = req.body;

  const voyage = await Voyage.findOne({ _id: id, virtualLock: null }).populate('user');
  if (!voyage) return res.status(404).json({ error: 'Voyage introuvable' });

  if (String(voyage.user._id) !== String(req.user.id)) {
    return res.status(403).json({ error: 'Accès interdit' });
  }

  const now = new Date();
  if (voyage.dateVoyage > now) return res.status(400).json({ error: 'Impossible de terminer un voyage futur' });

  if (rating !== undefined && rating !== null) {
    const r = Number(rating);
    if (Number.isNaN(r) || r < 1 || r > 5) return res.status(400).json({ error: 'rating doit être entre 1 et 5' });
    voyage.rating = r;
  }

  voyage.status = 'terminé';
  await voyage.save();

  res.json({ message: 'Voyage terminé', voyage });
});

module.exports = router;
