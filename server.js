const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Charger les variables d'environnement depuis un fichier .env si présent (optionnel)
try { require('dotenv').config(); } catch (e) { /* dotenv non installé, on continue */ }

const config = require('./config.json');

const app = express();

// Middleware
// CORS: permettre de restreindre les origines en production via la variable `CORS_ORIGINS`
const corsOptions = process.env.CORS_ORIGINS ? { origin: process.env.CORS_ORIGINS.split(',') } : undefined;
app.use(cors(corsOptions));
app.use(express.json());

// Servir les fichiers statiques depuis `public` si disponible, sinon la racine (fallback)
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
} else {
    app.use(express.static(__dirname));
}

// Connexion à MySQL
const dbConfig = {
    host: process.env.DB_HOST || config.database.host,
    user: process.env.DB_USER || config.database.user,
    password: process.env.DB_PASS || config.database.password,
    database: process.env.DB_NAME || config.database.database,
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : (config.database.port || 3306),
    waitForConnections: true,
    connectionLimit: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT, 10) : 10,
    queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// Test de la connexion à la base de données
async function testerConnexion() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Connecté à la base de données MySQL');
        connection.release();
        
        // Vérifier si les tables existent
        await verifierTables();
    } catch (error) {
        console.error('❌ Erreur de connexion à MySQL:', error.message);
        console.log('Vérifiez que:');
        console.log('1. MySQL est démarré');
        console.log('2. La base de données "gestion_absences" existe');
        console.log('3. Les identifiants dans config.json sont corrects');
        process.exit(1);
    }
}

// Vérifier que les tables existent
async function verifierTables() {
    try {
        const [rows] = await pool.execute('SHOW TABLES LIKE "groupes"');
        if (rows.length === 0) {
            console.log('⚠️  Les tables ne semblent pas exister. Vérifiez que vous avez exécuté database.sql');
        } else {
            console.log('✅ Tables trouvées dans la base de données');
            
            // Compter les groupes
            const [groupes] = await pool.execute('SELECT COUNT(*) as count FROM groupes');
            console.log(`📊 ${groupes[0].count} groupes dans la base`);
            
            // Compter les élèves
            const [eleves] = await pool.execute('SELECT COUNT(*) as count FROM eleves');
            console.log(`👨‍🎓 ${eleves[0].count} élèves dans la base`);
        }
    } catch (error) {
        console.error('Erreur lors de la vérification des tables:', error.message);
    }
}

// Routes API

// GET /api/groupes - Récupérer tous les groupes
app.get('/api/groupes', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM groupes ORDER BY id');
        console.log(`📊 ${rows.length} groupes envoyés`);
        res.json(rows);
    } catch (error) {
        console.error('Erreur récupération groupes:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET /api/eleves - Récupérer tous les élèves
app.get('/api/eleves', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT e.*, g.nom as groupe_nom 
            FROM eleves e 
            LEFT JOIN groupes g ON e.groupe_id = g.id 
            ORDER BY e.nom
        `);
        console.log(`👨‍🎓 ${rows.length} élèves envoyés`);
        res.json(rows);
    } catch (error) {
        console.error('Erreur récupération élèves:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/eleves - Ajouter un élève
app.post('/api/eleves', async (req, res) => {
    try {
        const { code_eleve, nom, date_naissance, groupe_id } = req.body;
        
        console.log('Nouvel élève:', { code_eleve, nom, date_naissance, groupe_id });
        
        const [result] = await pool.execute(
            'INSERT INTO eleves (code_eleve, nom, date_naissance, groupe_id) VALUES (?, ?, ?, ?)',
            [code_eleve, nom, date_naissance, groupe_id]
        );
        
        console.log(`✅ Élève ajouté avec ID: ${result.insertId}`);
        res.json({ id: result.insertId, message: 'Élève ajouté avec succès' });
    } catch (error) {
        console.error('Erreur ajout élève:', error);
        res.status(500).json({ error: error.message });
    }
});

// PUT /api/eleves/:id - Modifier un élève
app.put('/api/eleves/:id', async (req, res) => {
    try {
        const { code_eleve, nom, date_naissance, groupe_id } = req.body;
        const eleveId = req.params.id;
        
        console.log('Modification élève ID:', eleveId, { code_eleve, nom, date_naissance, groupe_id });
        
        await pool.execute(
            'UPDATE eleves SET code_eleve = ?, nom = ?, date_naissance = ?, groupe_id = ? WHERE id = ?',
            [code_eleve, nom, date_naissance, groupe_id, eleveId]
        );
        
        console.log(`✅ Élève ${eleveId} modifié`);
        res.json({ message: 'Élève modifié avec succès' });
    } catch (error) {
        console.error('Erreur modification élève:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/eleves/:id - Supprimer un élève
app.delete('/api/eleves/:id', async (req, res) => {
    try {
        const eleveId = req.params.id;
        
        console.log('Suppression élève ID:', eleveId);
        
        // D'abord supprimer les absences de l'élève
        await pool.execute('DELETE FROM absences WHERE eleve_id = ?', [eleveId]);
        
        // Puis supprimer l'élève
        await pool.execute('DELETE FROM eleves WHERE id = ?', [eleveId]);
        
        console.log(`✅ Élève ${eleveId} supprimé`);
        res.json({ message: 'Élève supprimé avec succès' });
    } catch (error) {
        console.error('Erreur suppression élève:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET /api/absences - Récupérer toutes les absences
app.get('/api/absences', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT a.*, e.nom as eleve_nom, e.code_eleve 
            FROM absences a 
            JOIN eleves e ON a.eleve_id = e.id 
            ORDER BY a.date_absence DESC
        `);
        console.log(`📅 ${rows.length} absences envoyées`);
        res.json(rows);
    } catch (error) {
        console.error('Erreur récupération absences:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/absences - Ajouter une absence
app.post('/api/absences', async (req, res) => {
    try {
        const { eleve_id, date_absence } = req.body;
        
        console.log('Nouvelle absence:', { eleve_id, date_absence });
        
        const [result] = await pool.execute(
            'INSERT INTO absences (eleve_id, date_absence) VALUES (?, ?)',
            [eleve_id, date_absence]
        );
        
        console.log(`✅ Absence enregistrée avec ID: ${result.insertId}`);
        res.json({ id: result.insertId, message: 'Absence enregistrée' });
    } catch (error) {
        console.error('Erreur ajout absence:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/absences - Supprimer une absence
app.delete('/api/absences', async (req, res) => {
    try {
        const { eleve_id, date_absence } = req.body;
        
        console.log('Suppression absence:', { eleve_id, date_absence });
        
        await pool.execute(
            'DELETE FROM absences WHERE eleve_id = ? AND date_absence = ?',
            [eleve_id, date_absence]
        );
        
        console.log(`✅ Absence supprimée`);
        res.json({ message: 'Absence supprimée' });
    } catch (error) {
        console.error('Erreur suppression absence:', error);
        res.status(500).json({ error: error.message });
    }
});

// Route pour servir index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Démarrer le serveur (prioriser les variables d'environnement)
const PORT = process.env.PORT || config.app.port || 3001;
const SCHOOL_NAME = process.env.SCHOOL_NAME || (config.app && config.app.school_name) || 'École';

app.listen(PORT, async () => {
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
    console.log(`🏫 ${SCHOOL_NAME}`);
    console.log(`📊 Connexion à MySQL...`);

    await testerConnexion();
});