const express = require("express");
const router = express.Router();
const db = require("../db");
const PDFDocument = require("pdfkit");
const { body, validationResult, param } = require("express-validator");

/* -------------------- Middlewares -------------------- */
// Middleware de logging détaillé
const detailedLogger = (req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  console.log('Query params:', req.params);
  console.log('Query string:', req.query);
  console.log('Body:', req.body);
  next();
};

router.use(detailedLogger);
// Middleware de debug détaillé
router.use((req, res, next) => {
  console.log('=== DEBUG MIDDLEWARE ===');
  console.log('URL:', req.url);
  console.log('Method:', req.method);
  console.log('Params:', req.params);
  console.log('Query:', req.query);
  console.log('Body:', req.body);
  next();
});
// Validation des erreurs
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: "Données invalides", 
      details: errors.array() 
    });
  }
  next();
};

// Logger des requêtes
const requestLogger = (req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - Body: ${JSON.stringify(req.body)}`);
  next();
};

router.use(requestLogger);

/* -------------------- Routes Machines -------------------- */

// Lister toutes les machines
router.get("/", async (req, res, next) => {
  try {
    const result = await db.query("SELECT * FROM machines ORDER BY name ASC");
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error("Erreur dans GET /:", error);
    next(error);
  }
});

// Créer une nouvelle machine
router.post("/", 
  [
    body("id").notEmpty().withMessage("L'ID est requis"),
    body("name").notEmpty().withMessage("Le nom est requis"),
    body("id").isLength({ max: 50 }).withMessage("L'ID ne doit pas dépasser 50 caractères"),
    body("name").isLength({ max: 100 }).withMessage("Le nom ne doit pas dépasser 100 caractères")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id, name } = req.body;
      
      const existingMachine = await db.query(
        "SELECT id FROM machines WHERE id = $1", 
        [id]
      );
      
      if (existingMachine.rows.length > 0) {
        return res.status(409).json({ 
          error: "Une machine avec cet ID existe déjà" 
        });
      }
      
      await db.query(
        "INSERT INTO machines (id, name) VALUES ($1, $2)", 
        [id, name]
      );
      
      res.status(201).json({ 
        success: true, 
        message: "Machine créée avec succès",
        data: { id, name }
      });
    } catch (error) {
      console.error("Erreur dans POST /:", error);
      next(error);
    }
  }
);

// Supprimer une machine
router.delete("/:id", 
  [
    param("id").notEmpty().withMessage("L'ID de la machine est requis")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const machineResult = await db.query(
        "SELECT id FROM machines WHERE id = $1", 
        [id]
      );
      
      if (machineResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Machine non trouvée" 
        });
      }
      
      await db.query(
        "DELETE FROM operations WHERE machine_id = $1", 
        [id]
      );
      
      await db.query(
        "DELETE FROM machines WHERE id = $1", 
        [id]
      );
      
      res.json({ 
        success: true, 
        message: "Machine et ses opérations supprimées avec succès" 
      });
    } catch (error) {
      console.error("Erreur dans DELETE /:id:", error);
      next(error);
    }
  }
);

// Récupérer une machine spécifique
router.get("/:id", 
  [
    param("id").notEmpty().withMessage("L'ID de la machine est requis")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await db.query(
        "SELECT * FROM machines WHERE id = $1", 
        [id]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ 
          error: "Machine non trouvée" 
        });
      }
      
      res.json({ 
        success: true, 
        data: result.rows[0] 
      });
    } catch (error) {
      console.error("Erreur dans GET /:id:", error);
      next(error);
    }
  }
);

/* -------------------- Routes Opérations -------------------- */

// Lister opérations d'une machine
router.get("/:id/operations", 
  [
    param("id").notEmpty().withMessage("L'ID de la machine est requis")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { type, page = 1, limit = 1000 } = req.query;
      
      const machineResult = await db.query(
        "SELECT id FROM machines WHERE id = $1", 
        [id]
      );
      
      if (machineResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Machine non trouvée" 
        });
      }
      
      let query = "SELECT * FROM operations WHERE machine_id = $1";
      let params = [id];
      let countQuery = "SELECT COUNT(*) FROM operations WHERE machine_id = $1";
      let countParams = [id];
      
      if (type && ['preventive', 'corrective'].includes(type)) {
        query += " AND type = $2";
        countQuery += " AND type = $2";
        params.push(type);
        countParams.push(type);
      }
      
      const offset = (page - 1) * limit;
      query += ` ORDER BY id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      params.push(limit, offset);
      
      const [result, countResult] = await Promise.all([
        db.query(query, params),
        db.query(countQuery, countParams)
      ]);
      
      const total = parseInt(countResult.rows[0].count);
      const totalPages = Math.ceil(total / limit);
      
      res.json({
        success: true,
        data: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages
        }
      });
    } catch (error) {
      console.error("Erreur dans GET /:id/operations:", error);
      next(error);
    }
  }
);

// Ajouter une opération
router.post("/:id/operations", 
  [
    param("id").notEmpty().withMessage("L'ID de la machine est requis"),
    body("type").isIn(['preventive', 'corrective']).withMessage("Le type doit être 'preventive' ou 'corrective'"),
    body("name").notEmpty().withMessage("Le nom de l'opération est requis"),
    body("name").isLength({ max: 200 }).withMessage("Le nom ne doit pas dépasser 200 caractères"),
    body("state").optional().isIn(['En marche', 'Arrêt']).withMessage("L'état doit être 'En marche' ou 'Arrêt'"),
    body("intervenant").optional().isLength({ max: 100 }).withMessage("L'intervenant ne doit pas dépasser 100 caractères"),
    body("details").optional().isString().withMessage("Les détails doivent être une chaîne"),
    body("periodicity").optional().isIn(['Quotidienne', 'Hebdomadaire', 'Mensuelle', 'Trimestrielle', 'Annuelle']).withMessage("Périodicité invalide"),
    body("duration").optional().isInt({ min: 1 }).withMessage("La durée doit être un nombre positif"),
    body("last_intervention").optional().isISO8601().withMessage("Date de dernière intervention invalide"),
    body("next_intervention").optional().isISO8601().withMessage("Date de prochaine intervention invalide"),
    body("stop_date").optional().isISO8601().withMessage("Date d'arrêt invalide"),
    body("start_date").optional().isISO8601().withMessage("Date de début invalide"),
    body("end_date").optional().isISO8601().withMessage("Date de fin invalide"),
    body("mttr").optional().isFloat({ min: 0 }).withMessage("MTTR doit être un nombre positif"),
    body("mtri").optional().isFloat({ min: 0 }).withMessage("MTRI doit être un nombre positif")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const machineId = req.params.id;
      const {
        type, name, state, intervenant, details,
        periodicity, duration,
        last_intervention, next_intervention,
        stop_date, start_date, end_date,
        mttr, mtri
      } = req.body;

      const machineResult = await db.query(
        "SELECT id FROM machines WHERE id = $1", 
        [machineId]
      );
      
      if (machineResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Machine non trouvée" 
        });
      }

      const cols = ["machine_id", "type", "name"];
      const vals = [machineId, type, name];
      const add = (col, val) => { 
        if (val !== undefined && val !== null && val !== "") { 
          cols.push(col); 
          vals.push(val); 
        } 
      };

      add("state", state);
      add("intervenant", intervenant);
      add("details", details);
      add("periodicity", periodicity);
      add("duration", duration);
      add("last_intervention", last_intervention);
      add("next_intervention", next_intervention);
      add("stop_date", stop_date);
      add("start_date", start_date);
      add("end_date", end_date);
      add("mttr", mttr ? parseFloat(mttr) : null);
      add("mtri", mtri ? parseFloat(mtri) : null);

      const placeholders = vals.map((_, i) => `$${i + 1}`).join(",");
      const sql = `INSERT INTO operations (${cols.join(",")}) VALUES (${placeholders}) RETURNING *`;

      console.log("SQL généré pour POST /:id/operations:", sql);
      console.log("Valeurs envoyées:", vals);

      const opRes = await db.query(sql, vals);
      const newOperation = opRes.rows[0];

      await db.query(
        "INSERT INTO operation_history (operation_id, action, details) VALUES ($1, $2, $3)",
        [newOperation.id, "Création", `Opération ${name} créée`]
      );

      res.status(201).json({ 
        success: true, 
        message: "Opération créée avec succès",
        data: newOperation
      });
    } catch (error) {
      console.error("Erreur dans POST /:id/operations:", error);
      next(error);
    }
  }
);

// Récupérer une opération spécifique
router.get("/operations/:opId", 
  [
    param("opId").isInt({ min: 1 }).withMessage("ID d'opération invalide")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { opId } = req.params;
      
      const result = await db.query(
        "SELECT * FROM operations WHERE id = $1", 
        [opId]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ 
          error: "Opération non trouvée" 
        });
      }
      
      res.json({ 
        success: true, 
        data: result.rows[0] 
      });
    } catch (error) {
      console.error("Erreur dans GET /operations/:opId:", error);
      next(error);
    }
  }
);

// Modifier une opération
router.put("/operations/:opId", 
  [
    param("opId").isInt({ min: 1 }).withMessage("ID d'opération invalide"),
    body("type").optional().isIn(['preventive', 'corrective']).withMessage("Le type doit être 'preventive' ou 'corrective'"),
    body("name").optional().isLength({ max: 200 }).withMessage("Le nom ne doit pas dépasser 200 caractères"),
    body("state").optional().isIn(['En marche', 'Arrêt']).withMessage("L'état doit être 'En marche' ou 'Arrêt'"),
    body("intervenant").optional().isLength({ max: 100 }).withMessage("L'intervenant ne doit pas dépasser 100 caractères"),
    body("details").optional().isString().withMessage("Les détails doivent être une chaîne"),
    body("periodicity").optional().isIn(['Quotidienne', 'Hebdomadaire', 'Mensuelle', 'Trimestrielle', 'Annuelle']).withMessage("Périodicité invalide"),
    body("duration").optional().isInt({ min: 1 }).withMessage("La durée doit être un nombre positif"),
    body("last_intervention").optional().isISO8601().withMessage("Date de dernière intervention invalide"),
    body("next_intervention").optional().isISO8601().withMessage("Date de prochaine intervention invalide"),
    body("stop_date").optional().isISO8601().withMessage("Date d'arrêt invalide"),
    body("start_date").optional().isISO8601().withMessage("Date de début invalide"),
    body("end_date").optional().isISO8601().withMessage("Date de fin invalide"),
    body("mttr").optional().isFloat({ min: 0 }).withMessage("MTTR doit être un nombre positif"),
    body("mtri").optional().isFloat({ min: 0 }).withMessage("MTRI doit être un nombre positif")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const opId = req.params.opId;

      const opResult = await db.query(
        "SELECT id, name, type FROM operations WHERE id = $1", 
        [opId]
      );
      
      if (opResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Opération non trouvée" 
        });
      }

      const allowedFields = {
        type: req.body.type,
        name: req.body.name,
        state: req.body.state,
        intervenant: req.body.intervenant,
        details: req.body.details,
        periodicity: req.body.periodicity,
        duration: req.body.duration,
        last_intervention: req.body.last_intervention,
        next_intervention: req.body.next_intervention,
        stop_date: req.body.stop_date,
        start_date: req.body.start_date,
        end_date: req.body.end_date,
        mttr: req.body.mttr ? parseFloat(req.body.mttr) : null,
        mtri: req.body.mtri ? parseFloat(req.body.mtri) : null
      };

      const sets = [];
      const vals = [];
      let idx = 1;

      for (const [k, v] of Object.entries(allowedFields)) {
        if (v !== undefined && v !== null) {
          sets.push(`${k} = $${idx++}`);
          vals.push(v);
        }
      }

      if (sets.length === 0) {
        return res.json({ 
          success: true, 
          message: "Aucune modification effectuée" 
        });
      }

      vals.push(opId);
      const sql = `UPDATE operations SET ${sets.join(", ")} WHERE id = $${idx} RETURNING *`;

      console.log("SQL généré pour PUT /operations/:opId:", sql);
      console.log("Valeurs envoyées:", vals);

      const result = await db.query(sql, vals);
      const updatedOperation = result.rows[0];

      let actionText = "Modification";
      let detailsText = `Opération ${updatedOperation.name} modifiée`;
      
      if (req.body.__fromComplete) {
        // UTILISER L'INTERVENANT ENVOYÉ DANS LE CORPS DE LA REQUÊTE
        const intervenant = req.body.intervenant || "inconnu";
        actionText = `Réalisé par ${intervenant}`;
        detailsText = `Opération ${updatedOperation.name} marquée comme réalisée par ${intervenant}${req.body.details ? `: ${req.body.details}` : ""}`;
      }

      await db.query(
        "INSERT INTO operation_history (operation_id, action, details) VALUES ($1, $2, $3)",
        [opId, actionText, detailsText]
      );

      res.json({ 
        success: true, 
        message: "Opération modifiée avec succès",
        data: updatedOperation
      });
    } catch (error) {
      console.error("Erreur dans PUT /operations/:opId:", error);
      next(error);
    }
  }
);

// Supprimer une opération
router.delete("/operations/:opId", 
  [
    param("opId").isInt({ min: 1 }).withMessage("ID d'opération invalide")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { opId } = req.params;
      
      const opResult = await db.query(
        "SELECT id, name FROM operations WHERE id = $1", 
        [opId]
      );
      
      if (opResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Opération non trouvée" 
        });
      }
      
      const opName = opResult.rows[0].name;
      
      await db.query(
        "DELETE FROM operation_history WHERE operation_id = $1", 
        [opId]
      );
      
      await db.query(
        "DELETE FROM operations WHERE id = $1", 
        [opId]
      );
      
      res.json({ 
        success: true, 
        message: `Opération "${opName}" supprimée avec succès` 
      });
    } catch (error) {
      console.error("Erreur dans DELETE /operations/:opId:", error);
      next(error);
    }
  }
);

// Historique d'une opération
router.get("/operations/:opId/history", 
  [
    param("opId").isInt({ min: 1 }).withMessage("ID d'opération invalide")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { opId } = req.params;
      
      const opResult = await db.query(
        "SELECT id FROM operations WHERE id = $1", 
        [opId]
      );
      
      if (opResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Opération non trouvée" 
        });
      }
      
      const result = await db.query(
        "SELECT * FROM operation_history WHERE operation_id = $1 ORDER BY date DESC",
        [opId]
      );
      
      res.json({ 
        success: true, 
        data: result.rows,
        count: result.rows.length
      });
    } catch (error) {
      console.error("Erreur dans GET /operations/:opId/history:", error);
      next(error);
    }
  }
);

// Statistiques des opérations par machine
router.get("/:id/operations/stats", 
  [
    param("id").notEmpty().withMessage("L'ID de la machine est requis")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const machineResult = await db.query(
        "SELECT id FROM machines WHERE id = $1", 
        [id]
      );
      
      if (machineResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Machine non trouvée" 
        });
      }
      
      const statsResult = await db.query(
        `SELECT 
          type,
          COUNT(*) as total,
          COUNT(CASE WHEN state = 'En marche' THEN 1 END) as en_marche,
          COUNT(CASE WHEN state = 'Arrêt' THEN 1 END) as arret,
          AVG(mttr) as avg_mttr,
          AVG(mtri) as avg_mtri
         FROM operations
         WHERE machine_id = $1
         GROUP BY type`,
        [id]
      );
      
      res.json({ 
        success: true, 
        data: statsResult.rows 
      });
    } catch (error) {
      console.error("Erreur dans GET /:id/operations/stats:", error);
      next(error);
    }
  }
);

// Statistiques globales pour toutes les machines
router.get("/stats", async (req, res, next) => {
  try {
    const statsResult = await db.query(`
      SELECT 
        m.id,
        m.name,
        COUNT(o.id) as total_operations,
        COUNT(CASE WHEN o.type = 'preventive' THEN 1 END) as preventive_operations,
        COUNT(CASE WHEN o.type = 'corrective' THEN 1 END) as corrective_operations,
        COUNT(CASE WHEN o.state = 'En marche' THEN 1 END) as en_marche,
        COUNT(CASE WHEN o.state = 'Arrêt' THEN 1 END) as arret,
        ROUND((COUNT(CASE WHEN o.state = 'Arrêt' THEN 1 END)::FLOAT / NULLIF(COUNT(o.id), 0) * 100), 2) as arret_percentage,
        ROUND(AVG(o.mttr), 2) as avg_mttr,
        ROUND(AVG(o.mtri), 2) as avg_mtri
      FROM machines m
      LEFT JOIN operations o ON m.id = o.machine_id
      GROUP BY m.id, m.name
      ORDER BY m.name ASC
    `);
    
    res.json({
      success: true,
      data: statsResult.rows,
      count: statsResult.rows.length
    });
  } catch (error) {
    console.error("Erreur dans GET /stats:", error);
    next(error);
  }
});

// Statistiques détaillées pour une machine spécifique - VERSION CORRIGÉE
router.get("/:id/statistics", 
  [
    param("id").notEmpty().withMessage("L'ID de la machine est requis")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      console.log(`Chargement des statistiques pour la machine: ${id}`);
      
      // Vérifier si la machine existe
      const machineResult = await db.query(
        "SELECT id, name FROM machines WHERE id = $1", 
        [id]
      );
      
      if (machineResult.rows.length === 0) {
        return res.status(404).json({ 
          error: "Machine non trouvée" 
        });
      }
      
      // Statistiques générales - SIMPLIFIÉE
      const statsResult = await db.query(`
        SELECT 
          COUNT(*) as total_operations,
          COUNT(CASE WHEN type = 'preventive' THEN 1 END) as preventive_count,
          COUNT(CASE WHEN type = 'corrective' THEN 1 END) as corrective_count,
          COUNT(CASE WHEN state = 'En marche' THEN 1 END) as running_count,
          COUNT(CASE WHEN state = 'Arrêt' THEN 1 END) as stopped_count,
          COALESCE(AVG(mttr), 0) as avg_mttr,
          COALESCE(AVG(mtri), 0) as avg_mtri
        FROM operations 
        WHERE machine_id = $1
      `, [id]);
      
      console.log('Stats générales:', statsResult.rows[0]);
      
      // Répartition par type - SIMPLIFIÉE
      const typeDistributionResult = await db.query(`
        SELECT 
          type,
          COUNT(*) as count
        FROM operations 
        WHERE machine_id = $1
        GROUP BY type
      `, [id]);
      
      console.log('Répartition type:', typeDistributionResult.rows);
      
      // Top 5 des opérations les plus longues - SIMPLIFIÉE
      const longestOpsResult = await db.query(`
        SELECT 
          name,
          duration,
          mttr,
          mtri,
          type
        FROM operations 
        WHERE machine_id = $1 
        ORDER BY COALESCE(duration, 0) DESC, COALESCE(mttr, 0) DESC
        LIMIT 5
      `, [id]);
      
      console.log('Opérations longues:', longestOpsResult.rows);
      
      // Données par défaut pour éviter les erreurs
      const defaultStats = {
        total_operations: 0,
        preventive_count: 0,
        corrective_count: 0,
        running_count: 0,
        stopped_count: 0,
        avg_mttr: 0,
        avg_mtri: 0,
        stop_percentage: 0
      };
      
      const statsData = statsResult.rows[0] || defaultStats;
      
      // Calculer le pourcentage d'arrêt
      if (statsData.total_operations > 0) {
        statsData.stop_percentage = Math.round(
          (statsData.stopped_count / statsData.total_operations) * 100 * 100
        ) / 100;
      }
      
      res.json({
        success: true,
        data: {
          machine: machineResult.rows[0],
          general_stats: statsData,
          recent_activity: [], // Temporairement vide
          type_distribution: typeDistributionResult.rows,
          longest_operations: longestOpsResult.rows,
          monthly_trend: [] // Temporairement vide
        }
      });
      
    } catch (error) {
      console.error("Erreur détaillée dans GET /:id/statistics:", error);
      res.status(500).json({ 
        error: "Erreur interne du serveur",
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Export PDF
router.get("/:id/export/pdf", 
  [
    param("id").notEmpty().withMessage("L'ID de la machine est requis")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const machineId = req.params.id;
      const { type } = req.query;

      const machineRes = await db.query("SELECT * FROM machines WHERE id = $1", [machineId]);
      if (machineRes.rows.length === 0) {
        return res.status(404).json({ error: "Machine introuvable" });
      }
      
      const machine = machineRes.rows[0];

      let query = "SELECT * FROM operations WHERE machine_id = $1";
      let params = [machineId];
      
      if (type && ['preventive', 'corrective'].includes(type)) {
        query += " AND type = $2";
        params.push(type);
      }
      
      query += " ORDER BY id DESC";
      
      const opsRes = await db.query(query, params);
      const operations = opsRes.rows;

      const doc = new PDFDocument();
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename=machine_${machineId}_operations.pdf`);
      
      doc.pipe(res);
      
      doc.fontSize(18).text(`Rapport des opérations - Machine ${machine.name}`, { align: "center" });
      doc.moveDown();
      
      operations.forEach(op => {
        doc.fontSize(14).text(`Opération: ${op.name} (${op.type})`);
        doc.fontSize(12).text(`État: ${op.state || "N/A"}`);
        if (op.intervenant) doc.text(`Intervenant: ${op.intervenant}`);
        if (op.details) doc.text(`Détails: ${op.details}`);
        if (op.last_intervention) doc.text(`Dernière intervention: ${op.last_intervention}`);
        if (op.next_intervention) doc.text(`Prochaine intervention: ${op.next_intervention}`);
        if (op.start_date) doc.text(`Début: ${op.start_date}`);
        if (op.end_date) doc.text(`Fin: ${op.end_date}`);
        doc.moveDown();
      });
      
      doc.end();
    } catch (error) {
      console.error("Erreur dans GET /:id/export/pdf:", error);
      next(error);
    }
  }
);

/* -------------------- Gestionnaire d'erreurs -------------------- */
router.use((error, req, res, next) => {
  console.error("Erreur serveur:", error);
  
  if (error.code === '23505') {
    return res.status(409).json({ 
      error: "Une ressource avec cet identifiant existe déjà" 
    });
  }
  
  res.status(500).json({ 
    error: "Erreur interne du serveur",
    message: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// Gestion des routes non trouvées
router.use((req, res) => {
  res.status(404).json({ 
    error: "Route non trouvée" 
  });
});

module.exports = router;