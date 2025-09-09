const express = require("express");
const cors = require("cors");
const path = require("path");

// Initialisation de l'app
const app = express();

// Middleware CORS (pour autoriser les requêtes depuis ton frontend)
app.use(cors());

// Middleware pour parser le JSON AVANT de passer aux routes
app.use(express.json());

// Test de log à chaque requête pour debug
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log("Payload reçu :", req.body);
  }
  next();
});

// Import des routes
const machinesRoutes = require("./routes/machines");
app.use("/api/machines", machinesRoutes);

// Lancement du serveur
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend en ligne sur http://localhost:${PORT}`);
});
