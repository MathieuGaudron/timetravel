const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();


app.use(express.json());


mongoose
  .connect(process.env.MONGODB_URI || 'mongodb://localhost:27018/timetravel')
  .then(() => console.log('Connecté à MongoDB'))
  .catch((err) => {
    console.error('Erreur de connexion à MongoDB:', err);
    process.exit(1);
  });


mongoose.connection.on('error', (err) => console.error('Erreur MongoDB:', err));
mongoose.connection.on('disconnected', () => console.log('MongoDB déconnecté'));


app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/v1/timelines', require('./routes/timelines'));
app.use('/api/v1/characters', require('./routes/characters'));
app.use('/api/v1/artefacts', require('./routes/artefacts'));
app.use('/api/v1/voyages', require('./routes/voyages'));
app.use('/api/v1/stats', require('./routes/stats'));
app.use('/api/v1/auth', require('./routes/auth'));






app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable' });
});


app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Une erreur est survenue' });
});


if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Serveur démarré sur le port ${PORT}`));
}

module.exports = app;
