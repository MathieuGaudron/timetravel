const mongoose = require('mongoose');

const ROLE_ENUM = ['visitor', 'admin'];

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLE_ENUM, default: 'visitor' },

    virtualLock: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
