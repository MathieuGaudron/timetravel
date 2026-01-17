FROM node:18-alpine

WORKDIR /app

# Installer les dépendances système nécessaires
RUN apk add --no-cache python3 make g++

# Copier les fichiers de dépendances
COPY package*.json ./

# D'abord, générer le package-lock.json avec npm install
RUN npm install

# Copier le reste de l'application
COPY . .

# Créer un utilisateur non-root pour plus de sécurité
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

# Exposer le port
EXPOSE 3000

# Commande par défaut
CMD ["npm", "start"]