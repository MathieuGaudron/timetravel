const mongoose = require('mongoose');

const ERA_ENUM = ['Antiquité', 'Moyen-Âge', 'Renaissance', 'Moderne', 'Contemporain'];

const timelineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    startYear: { type: Number, required: true, min: -3000, max: 2024 },
    endYear: { type: Number, required: true },
    era: { type: String, required: true, enum: ERA_ENUM },

    isActive: { type: Boolean, default: true },


    virtualLock: { type: Date, default: null }
  },
  { timestamps: true }
);


timelineSchema.path('endYear').validate(function (v) {
  return v >= this.startYear;
}, 'endYear doit être ≥ startYear');


timelineSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { virtualLock: null } }
);


timelineSchema.statics.findActive = function () {
  return this.find({ virtualLock: null, isActive: true });
};

module.exports = mongoose.model('Timeline', timelineSchema);
