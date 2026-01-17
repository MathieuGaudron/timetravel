const mongoose = require('mongoose');

const MATERIAL_ENUM = ['pierre', 'métal', 'textile', 'papier', 'numérique'];

const artefactSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },

    discoveryYear: { type: Number, required: true },

 
    century: { type: Number },

    material: { type: String, required: true, enum: MATERIAL_ENUM },

    character: { type: mongoose.Schema.Types.ObjectId, ref: 'Character', required: true },
    timeline: { type: mongoose.Schema.Types.ObjectId, ref: 'Timeline', required: true },

    value: { type: Number, min: 0, max: 1000, default: 0 },

    virtualLock: { type: Date, default: null }
  },
  { timestamps: true }
);


artefactSchema.path('discoveryYear').validate(function (v) {
  const currentYear = new Date().getFullYear();
  return v <= currentYear;
}, 'discoveryYear doit être ≤ currentYear');


artefactSchema.pre('validate', function (next) {
  if (this.discoveryYear !== null && this.discoveryYear !== undefined) {
    this.century = Math.ceil(this.discoveryYear / 100);
  }
  next();
});


artefactSchema.index({ discoveryYear: -1 });

module.exports = mongoose.model('Artefact', artefactSchema);
