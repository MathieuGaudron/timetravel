const express = require('express');
const router = express.Router();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');

function isValidEmail(email) {
  return typeof email === 'string' && email.includes('@') && email.includes('.');
}


router.post('/register', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!isValidEmail(email)) return res.status(400).json({ error: 'Email invalide' });
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Mot de passe trop court (min 6)' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email déjà utilisé' });

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash,
      role: role ?? 'visitor',
      virtualLock: null,
    });

    res.status(201).json({
      message: 'Utilisateur créé',
      user: { id: user._id, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur register' });
  }
});


router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!isValidEmail(email)) return res.status(400).json({ error: 'Email invalide' });
    if (typeof password !== 'string') return res.status(400).json({ error: 'Mot de passe invalide' });

    const user = await User.findOne({ email: email.toLowerCase(), virtualLock: null });
    if (!user) return res.status(401).json({ error: 'Identifiants invalides' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Identifiants invalides' });

    const token = jwt.sign(
      { id: String(user._id), email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: 'Erreur login' });
  }
});

module.exports = router;
