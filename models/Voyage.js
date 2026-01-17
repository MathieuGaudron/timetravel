const mongoose = require('mongoose');

const STATUS_ENUM = ['programmé', 'annulé', 'terminé'];

const voyageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    timeline: { type: mongoose.Schema.Types.ObjectId, ref: 'Timeline', required: true },
    character: { type: mongoose.Schema.Types.ObjectId, ref: 'Character', required: true },

    dateVoyage: { type: Date, required: true },

    status: { type: String, enum: STATUS_ENUM, default: 'programmé' },
    rating: { type: Number, min: 1, max: 5, default: null },

    virtualLock: { type: Date, default: null }
  },
  { timestamps: true }
);

voyageSchema.index({ user: 1, dateVoyage: -1 });

module.exports = mongoose.model('Voyage', voyageSchema);
