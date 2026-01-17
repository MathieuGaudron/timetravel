const express = require('express');
const router = express.Router();

const Character = require('../models/Character');
const Artefact = require('../models/Artefact');
const Voyage = require('../models/Voyage');


function centuryExprFromYear(fieldPath) {

  return { $ceil: { $divide: [fieldPath, 100] } };
}


router.get('/densite-temporelle', async (req, res) => {
  try {
    const [charactersByCentury, artefactsByCentury, avgImportanceByTimeline] = await Promise.all([
      Character.aggregate([
        { $match: { virtualLock: null } },
        {
          $addFields: {
            century: centuryExprFromYear('$birthYear'),
          },
        },
        {
          $group: {
            _id: '$century',
            countCharacters: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Artefact.aggregate([
        { $match: { virtualLock: null } },
        {
          $group: {
            _id: '$century',
            countArtefacts: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Character.aggregate([
        { $match: { virtualLock: null } },
        {
          $group: {
            _id: '$timeline',
            avgImportanceScore: { $avg: '$importanceScore' },
            countCharacters: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'timelines',
            localField: '_id',
            foreignField: '_id',
            as: 'timeline',
          },
        },
        { $unwind: { path: '$timeline', preserveNullAndEmptyArrays: true } },
        { $sort: { avgImportanceScore: -1 } },
      ]),
    ]);

    res.json({
      charactersByCentury,
      artefactsByCentury,
      avgImportanceByTimeline,
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur stats densité temporelle' });
  }
});


router.get('/top-personnages', async (req, res) => {
  try {
    const top = await Character.aggregate([
      { $match: { virtualLock: null } },
      { $sort: { importanceScore: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'artefacts',
          localField: '_id',
          foreignField: 'character',
          as: 'artefacts',
          pipeline: [{ $match: { virtualLock: null } }],
        },
      },
      {
        $addFields: {
          artefactsCount: { $size: '$artefacts' },
        },
      },
      {
        $project: {
          artefacts: 0, 
        },
      },
      {
        $lookup: {
          from: 'timelines',
          localField: 'timeline',
          foreignField: '_id',
          as: 'timeline',
        },
      },
      { $unwind: { path: '$timeline', preserveNullAndEmptyArrays: true } },
    ]);

    res.json(top);
  } catch (err) {
    res.status(500).json({ error: 'Erreur stats top personnages' });
  }
});


router.get('/voyages-populaires', async (req, res) => {
  try {
    const stats = await Voyage.aggregate([
      { $match: { virtualLock: null } },

      {
        $group: {
          _id: '$timeline',
          totalVoyages: { $sum: 1 },

          avgRating: { $avg: '$rating' },

          programmed: {
            $sum: { $cond: [{ $eq: ['$status', 'programmé'] }, 1, 0] },
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'annulé'] }, 1, 0] },
          },
          finished: {
            $sum: { $cond: [{ $eq: ['$status', 'terminé'] }, 1, 0] },
          },
        },
      },

      { $sort: { totalVoyages: -1 } },

      {
        $lookup: {
          from: 'timelines',
          localField: '_id',
          foreignField: '_id',
          as: 'timeline',
        },
      },
      { $unwind: { path: '$timeline', preserveNullAndEmptyArrays: true } },

      {
        $project: {
          _id: 0,
          timelineId: '$_id',
          timeline: 1,
          totalVoyages: 1,
          programmed: 1,
          cancelled: 1,
          finished: 1,
          avgRating: 1,
        },
      },
    ]);

    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Erreur stats voyages populaires' });
  }
});

module.exports = router;
