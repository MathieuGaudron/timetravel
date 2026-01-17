const mongoose = require('mongoose');

const ROLE_ENUM = ['souverain', 'scientifique', 'artiste', 'explorateur', 'révolutionnaire'];

const characterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    birthYear: { type: Number, required: true },
    deathYear: { type: Number, default: null },

    timeline: { type: mongoose.Schema.Types.ObjectId, ref: 'Timeline', required: true },

    role: { type: String, required: true, enum: ROLE_ENUM },

    importanceScore: { type: Number, required: true, min: 1, max: 100 },

    virtualLock: { type: Date, default: null }
  },
  { timestamps: true }
);


characterSchema.path('deathYear').validate(function (v) {
  if (v === null || v === undefined) return true;
  return v >= this.birthYear;
}, 'deathYear doit être ≥ birthYear');


characterSchema.index({ timeline: 1, birthYear: 1 });


characterSchema.virtual('age').get(function () {
  const currentYear = new Date().getFullYear();
  const end = this.deathYear ?? currentYear;
  if (this.birthYear === undefined || this.birthYear === null) return null;
  return end - this.birthYear;
});

module.exports = mongoose.model('Character', characterSchema);
