const {
  validateCharacterLife,
  validateArtefactVsCharacter,
  requireCharacterBelongsToTimeline,
  requireActiveTimeline
} = require('../utils/timeValidator');


function checkTimeParadox(type) {
  return async (req, res, next) => {
    try {
      if (type === 'character') {
        const { birthYear, deathYear } = req.body;
        validateCharacterLife(birthYear, deathYear);
      }

      if (type === 'artefact') {
        const { discoveryYear, character: characterId, timeline: timelineId } = req.body;

        if (!timelineId) {
          return res.status(400).json({ error: 'timeline est requis' });
        }
        if (!characterId) {
          return res.status(400).json({ error: 'character est requis' });
        }

        await requireActiveTimeline(timelineId);
        const ch = await requireCharacterBelongsToTimeline(characterId, timelineId);

        validateArtefactVsCharacter(discoveryYear, ch.birthYear);
      }

      next();
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  };
}

module.exports = checkTimeParadox;
