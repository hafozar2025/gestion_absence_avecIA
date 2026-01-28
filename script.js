// Configuration
const API_BASE_URL = 'http://localhost:3001/api';

// Éléments DOM
let groupes = [];
let eleves = [];
let absences = [];

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

async function initApp() {
    // Configuration de la date d'aujourd'hui par défaut
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date-select').value = today;
    
    // Configuration du mois actuel par défaut
    const currentMonth = new Date().toISOString().substring(0, 7);
    document.getElementById('mois-select').value = currentMonth;
    
    // Initialisation des écouteurs d'événements
    initEventListeners();
    
    // Chargement des données initiales
    await chargerDonneesInitiales();
}

// Gestion des onglets
function initEventListeners() {
    // Navigation par onglets
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', function() {
            // Désactiver tous les onglets et contenus
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            // Activer l'onglet et le contenu sélectionnés
            this.classList.add('active');
            const tabId = this.getAttribute('data-tab');
            document.getElementById(tabId).classList.add('active');
        });
    });
    
    // Formulaire d'ajout d'élève
    document.getElementById('form-eleve').addEventListener('submit', ajouterEleve);
    
    // Recherche d'élèves
    document.getElementById('search-eleve').addEventListener('input', filtrerEleves);
    
    // Modal
    const modal = document.getElementById('modal-eleve');
    const span = document.getElementsByClassName('close')[0];
    
    span.onclick = function() {
        modal.style.display = 'none';
    }
    
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    }
    
    // Formulaire de modification d'élève
    document.getElementById('form-edit-eleve').addEventListener('submit', modifierEleve);
    
    // Changement de groupe dans la saisie
    document.getElementById('groupe-select').addEventListener('change', function() {
        const groupeId = parseInt(this.value);
        chargerElevesGroupe(groupeId);
    });
    
    // Changement de groupe dans la visualisation
    document.getElementById('groupe-visu-select').addEventListener('change', function() {
        const groupeId = parseInt(this.value);
        chargerElevesVisualisation(groupeId);
    });
    
    // Changement d'élève dans la visualisation
    document.getElementById('eleve-select').addEventListener('change', function() {
        const eleveId = parseInt(this.value);
        afficherCalendrierEleve(eleveId);
    });
    
    // Changement de mois dans les statistiques
    document.getElementById('mois-select').addEventListener('change', function() {
        genererStatsGroupes(this.value);
    });
    
    // Enregistrement des absences
    document.getElementById('enregistrer-absences').addEventListener('click', enregistrerAbsences);
    
    // Cocher toutes les cases
    document.getElementById('tout-cocher').addEventListener('click', function() {
        document.querySelectorAll('.checkbox-absence').forEach(checkbox => {
            checkbox.checked = true;
            mettreAJourStatut(checkbox);
        });
    });
    
    // Décocher toutes les cases
    document.getElementById('tout-decochier').addEventListener('click', function() {
        document.querySelectorAll('.checkbox-absence').forEach(checkbox => {
            checkbox.checked = false;
            mettreAJourStatut(checkbox);
        });
    });
}

// Chargement des données initiales
async function chargerDonneesInitiales() {
    try {
        console.log('Chargement des données initiales...');
        
        // Charger les groupes
        groupes = await fetchAPI('/groupes');
        console.log('Groupes chargés:', groupes);
        peuplerSelectGroupes();
        
        // Charger tous les élèves
        await chargerTousLesEleves();
        
        // Charger les absences
        absences = await fetchAPI('/absences');
        console.log('Absences chargées:', absences);
        
        // Initialiser les interfaces
        if (groupes.length > 0) {
            chargerElevesGroupe(groupes[0].id);
            chargerElevesVisualisation(groupes[0].id);
        }
        genererStatsGroupes(document.getElementById('mois-select').value);
        
        console.log('Données initiales chargées avec succès');
        
    } catch (error) {
        console.error('Erreur lors du chargement des données:', error);
        alert('Erreur de connexion à la base de données. Vérifiez que le serveur fonctionne.');
    }
}

// Fonctions API avec meilleur gestion d'erreurs
async function fetchAPI(endpoint, options = {}) {
    try {
        console.log(`Appel API: ${endpoint}`);
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            throw new Error(`Erreur API: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log(`Réponse API ${endpoint}:`, data);
        return data;
        
    } catch (error) {
        console.error(`Erreur fetchAPI ${endpoint}:`, error);
        throw error;
    }
}

// Peupler les selects de groupes
function peuplerSelectGroupes() {
    const selects = [
        'groupe-eleve', 'groupe-select', 'groupe-visu-select', 'edit-groupe'
    ];
    
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (select) {
            select.innerHTML = '<option value="">Sélectionner un groupe</option>';
            
            groupes.forEach(groupe => {
                const option = document.createElement('option');
                option.value = groupe.id;
                option.textContent = groupe.nom;
                select.appendChild(option);
            });
            
            console.log(`Select ${selectId} peuplé avec ${groupes.length} groupes`);
        }
    });
}

// Gestion des élèves
async function chargerTousLesEleves() {
    eleves = await fetchAPI('/eleves');
    afficherEleves(eleves);
}

function afficherEleves(listeEleves) {
    const tbody = document.getElementById('tbody-eleves');
    tbody.innerHTML = '';
    
    if (listeEleves.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Aucun élève trouvé</td></tr>';
        return;
    }
    
    listeEleves.forEach(eleve => {
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td>${eleve.code_eleve}</td>
            <td>${eleve.nom}</td>
            <td>${formaterDate(eleve.date_naissance)}</td>
            <td>${eleve.groupe_nom || 'Groupe ' + eleve.groupe_id}</td>
            <td>
                <button class="btn-edit" onclick="ouvrirModalModification(${eleve.id})">Modifier</button>
                <button class="btn-delete" onclick="supprimerEleve(${eleve.id})">Supprimer</button>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
}

function filtrerEleves() {
    const searchTerm = document.getElementById('search-eleve').value.toLowerCase();
    const elevesFiltres = eleves.filter(eleve => 
        eleve.nom.toLowerCase().includes(searchTerm) || 
        eleve.code_eleve.toLowerCase().includes(searchTerm)
    );
    afficherEleves(elevesFiltres);
}

async function ajouterEleve(event) {
    event.preventDefault();
    
    const formData = {
        code_eleve: document.getElementById('code-eleve').value,
        nom: document.getElementById('nom-eleve').value,
        date_naissance: document.getElementById('date-naissance').value,
        groupe_id: parseInt(document.getElementById('groupe-eleve').value)
    };
    
    try {
        await fetchAPI('/eleves', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        
        // Réinitialiser le formulaire
        document.getElementById('form-eleve').reset();
        
        // Recharger la liste
        await chargerTousLesEleves();
        
        // Mettre à jour les autres interfaces
        const groupeSelect = document.getElementById('groupe-select');
        if (groupeSelect.value) {
            chargerElevesGroupe(parseInt(groupeSelect.value));
        }
        
        const groupeVisuSelect = document.getElementById('groupe-visu-select');
        if (groupeVisuSelect.value) {
            chargerElevesVisualisation(parseInt(groupeVisuSelect.value));
        }
        
        alert('Élève ajouté avec succès!');
        
    } catch (error) {
        console.error('Erreur lors de l\'ajout:', error);
        alert('Erreur lors de l\'ajout de l\'élève: ' + error.message);
    }
}

async function supprimerEleve(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet élève ?')) {
        return;
    }
    
    try {
        await fetchAPI(`/eleves/${id}`, {
            method: 'DELETE'
        });
        
        await chargerTousLesEleves();
        
        // Mettre à jour les autres interfaces
        const groupeSelect = document.getElementById('groupe-select');
        if (groupeSelect.value) {
            chargerElevesGroupe(parseInt(groupeSelect.value));
        }
        
        const groupeVisuSelect = document.getElementById('groupe-visu-select');
        if (groupeVisuSelect.value) {
            chargerElevesVisualisation(parseInt(groupeVisuSelect.value));
        }
        
        alert('Élève supprimé avec succès!');
        
    } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        alert('Erreur lors de la suppression de l\'élève: ' + error.message);
    }
}

function ouvrirModalModification(id) {
    const eleve = eleves.find(e => e.id === id);
    if (!eleve) return;
    
    document.getElementById('edit-id').value = eleve.id;
    document.getElementById('edit-code').value = eleve.code_eleve;
    document.getElementById('edit-nom').value = eleve.nom;
    document.getElementById('edit-date-naissance').value = eleve.date_naissance;
    
    // Peupler le select des groupes dans le modal
    const select = document.getElementById('edit-groupe');
    select.innerHTML = '<option value="">Sélectionner un groupe</option>';
    groupes.forEach(groupe => {
        const option = document.createElement('option');
        option.value = groupe.id;
        option.textContent = groupe.nom;
        if (groupe.id === eleve.groupe_id) {
            option.selected = true;
        }
        select.appendChild(option);
    });
    
    document.getElementById('modal-eleve').style.display = 'block';
}

async function modifierEleve(event) {
    event.preventDefault();
    
    const formData = {
        code_eleve: document.getElementById('edit-code').value,
        nom: document.getElementById('edit-nom').value,
        date_naissance: document.getElementById('edit-date-naissance').value,
        groupe_id: parseInt(document.getElementById('edit-groupe').value)
    };
    
    const id = document.getElementById('edit-id').value;
    
    try {
        await fetchAPI(`/eleves/${id}`, {
            method: 'PUT',
            body: JSON.stringify(formData)
        });
        
        document.getElementById('modal-eleve').style.display = 'none';
        await chargerTousLesEleves();
        
        // Mettre à jour les autres interfaces
        const groupeSelect = document.getElementById('groupe-select');
        if (groupeSelect.value) {
            chargerElevesGroupe(parseInt(groupeSelect.value));
        }
        
        const groupeVisuSelect = document.getElementById('groupe-visu-select');
        if (groupeVisuSelect.value) {
            chargerElevesVisualisation(parseInt(groupeVisuSelect.value));
        }
        
        alert('Élève modifié avec succès!');
        
    } catch (error) {
        console.error('Erreur lors de la modification:', error);
        alert('Erreur lors de la modification de l\'élève: ' + error.message);
    }
}

// Formater une date
function formaterDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
}

// Charger les élèves d'un groupe pour la saisie
async function chargerElevesGroupe(groupeId) {
    const container = document.getElementById('eleves-container');
    container.innerHTML = '';
    
    const elevesGroupe = eleves.filter(e => e.groupe_id === groupeId);
    const date = document.getElementById('date-select').value;
    
    if (elevesGroupe.length === 0) {
        container.innerHTML = '<p>Aucun élève dans ce groupe.</p>';
        return;
    }
    
    for (const eleve of elevesGroupe) {
        const eleveItem = document.createElement('div');
        eleveItem.className = 'eleve-item';
        eleveItem.dataset.eleveId = eleve.id;
        
        const checkboxContainer = document.createElement('div');
        checkboxContainer.className = 'checkbox-container';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'checkbox-absence';
        checkbox.id = `absence-${eleve.id}`;
        
        // Vérifier si l'élève est déjà marqué absent pour cette date
        const absenceExistante = absences.find(a => 
            a.eleve_id === eleve.id && a.date_absence === date
        );
        
        if (absenceExistante) {
            checkbox.checked = true;
        }
        
        checkbox.addEventListener('change', function() {
            mettreAJourStatut(this);
        });
        
        const label = document.createElement('label');
        label.htmlFor = `absence-${eleve.id}`;
        label.textContent = 'Absent';
        
        checkboxContainer.appendChild(checkbox);
        checkboxContainer.appendChild(label);
        
        const eleveNom = document.createElement('div');
        eleveNom.className = 'eleve-nom';
        eleveNom.textContent = `${eleve.nom} (${eleve.code_eleve})`;
        
        const statut = document.createElement('div');
        statut.className = `statut-absence ${checkbox.checked ? 'statut-absent' : 'statut-present'}`;
        statut.textContent = checkbox.checked ? 'Absent' : 'Présent';
        statut.id = `statut-${eleve.id}`;
        
        eleveItem.appendChild(checkboxContainer);
        eleveItem.appendChild(eleveNom);
        eleveItem.appendChild(statut);
        
        container.appendChild(eleveItem);
    }
}

// Mettre à jour le statut d'un élève
function mettreAJourStatut(checkbox) {
    const eleveId = checkbox.closest('.eleve-item').dataset.eleveId;
    const statut = document.getElementById(`statut-${eleveId}`);
    
    if (checkbox.checked) {
        statut.textContent = 'Absent';
        statut.className = 'statut-absence statut-absent';
    } else {
        statut.textContent = 'Présent';
        statut.className = 'statut-absence statut-present';
    }
}

// Charger les élèves d'un groupe pour la visualisation
function chargerElevesVisualisation(groupeId) {
    const select = document.getElementById('eleve-select');
    select.innerHTML = '';
    
    const elevesGroupe = eleves.filter(e => e.groupe_id === groupeId);
    
    if (elevesGroupe.length === 0) {
        select.innerHTML = '<option value="">Aucun élève dans ce groupe</option>';
        return;
    }
    
    elevesGroupe.forEach(eleve => {
        const option = document.createElement('option');
        option.value = eleve.id;
        option.textContent = `${eleve.nom} (${eleve.code_eleve})`;
        select.appendChild(option);
    });
    
    // Afficher le calendrier du premier élève
    if (elevesGroupe.length > 0) {
        afficherCalendrierEleve(elevesGroupe[0].id);
    }
}

// Afficher le calendrier d'un élève
function afficherCalendrierEleve(eleveId) {
    const container = document.getElementById('calendrier-eleve');
    container.innerHTML = '';
    
    // Trouver l'élève
    const eleve = eleves.find(e => e.id === eleveId);
    if (!eleve) return;
    
    // Créer le titre
    const titre = document.createElement('h3');
    titre.textContent = `Calendrier de présence de ${eleve.nom} (${eleve.code_eleve})`;
    container.appendChild(titre);
    
    // Créer le calendrier pour le mois en cours
    const maintenant = new Date();
    const mois = maintenant.getMonth();
    const annee = maintenant.getFullYear();
    
    const calendrier = document.createElement('div');
    calendrier.className = 'calendar';
    
    // En-têtes des jours de la semaine
    const joursSemaine = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    joursSemaine.forEach(jour => {
        const div = document.createElement('div');
        div.className = 'calendar-day calendar-day-header';
        div.textContent = jour;
        calendrier.appendChild(div);
    });
    
    // Premier jour du mois
    const premierJour = new Date(annee, mois, 1);
    // Dernier jour du mois
    const dernierJour = new Date(annee, mois + 1, 0);
    
    // Décalage pour le premier jour (0 = dimanche, 1 = lundi, etc.)
    let decalage = premierJour.getDay();
    // Ajuster pour que lundi soit le premier jour (0)
    decalage = decalage === 0 ? 6 : decalage - 1;
    
    // Jours vides avant le premier jour du mois
    for (let i = 0; i < decalage; i++) {
        const div = document.createElement('div');
        div.className = 'calendar-day';
        calendrier.appendChild(div);
    }
    
    // Jours du mois
    for (let jour = 1; jour <= dernierJour.getDate(); jour++) {
        const div = document.createElement('div');
        div.className = 'calendar-day';
        div.textContent = jour;
        
        // Vérifier si l'élève était absent ce jour
        const date = `${annee}-${String(mois + 1).padStart(2, '0')}-${String(jour).padStart(2, '0')}`;
        const absenceExistante = absences.find(a => 
            a.eleve_id === eleveId && a.date_absence === date
        );
        
        if (absenceExistante) {
            div.classList.add('absent');
        }
        
        calendrier.appendChild(div);
    }
    
    container.appendChild(calendrier);
    
    // Afficher les statistiques de l'élève
    afficherStatsEleve(eleveId, mois, annee);
}

// Afficher les statistiques d'un élève
function afficherStatsEleve(eleveId, mois, annee) {
    const container = document.getElementById('stats-eleve');
    container.innerHTML = '';
    
    // Calculer le nombre de jours d'école dans le mois (exclure les week-ends)
    const premierJour = new Date(annee, mois, 1);
    const dernierJour = new Date(annee, mois + 1, 0);
    
    let joursEcole = 0;
    let joursAbsents = 0;
    
    for (let jour = 1; jour <= dernierJour.getDate(); jour++) {
        const date = new Date(annee, mois, jour);
        // Exclure les samedis (6) et dimanches (0)
        if (date.getDay() !== 0 && date.getDay() !== 6) {
            joursEcole++;
            
            const dateStr = `${annee}-${String(mois + 1).padStart(2, '0')}-${String(jour).padStart(2, '0')}`;
            const absenceExistante = absences.find(a => 
                a.eleve_id === eleveId && a.date_absence === dateStr
            );
            
            if (absenceExistante) {
                joursAbsents++;
            }
        }
    }
    
    const joursPresents = joursEcole - joursAbsents;
    const tauxPresence = joursEcole > 0 ? (joursPresents / joursEcole * 100).toFixed(1) : 0;
    
    // Créer la carte de statistiques
    const statCard = document.createElement('div');
    statCard.className = 'stat-card';
    
    let classePresence = 'presence-high';
    if (tauxPresence < 80) {
        classePresence = 'presence-low';
    } else if (tauxPresence < 90) {
        classePresence = 'presence-medium';
    }
    
    statCard.innerHTML = `
        <h3>Statistiques du mois</h3>
        <div class="stat-value ${classePresence}">${tauxPresence}%</div>
        <p>Jours présents: ${joursPresents} / ${joursEcole}</p>
        <p>Jours absents: ${joursAbsents}</p>
    `;
    
    container.appendChild(statCard);
}

// Enregistrer les absences
async function enregistrerAbsences() {
    const date = document.getElementById('date-select').value;
    const groupeId = parseInt(document.getElementById('groupe-select').value);
    
    if (!date) {
        alert('Veuillez sélectionner une date');
        return;
    }
    
    try {
        // Parcourir tous les élèves du groupe
        const elevesGroupe = eleves.filter(e => e.groupe_id === groupeId);
        const checkboxes = document.querySelectorAll('.checkbox-absence');
        
        for (const checkbox of checkboxes) {
            const eleveItem = checkbox.closest('.eleve-item');
            const eleveId = parseInt(eleveItem.dataset.eleveId);
            
            const absenceExistante = absences.find(a => 
                a.eleve_id === eleveId && a.date_absence === date
            );
            
            if (checkbox.checked && !absenceExistante) {
                // Ajouter l'absence
                await fetchAPI('/absences', {
                    method: 'POST',
                    body: JSON.stringify({
                        eleve_id: eleveId,
                        date_absence: date
                    })
                });
            } else if (!checkbox.checked && absenceExistante) {
                // Supprimer l'absence
                await fetchAPI('/absences', {
                    method: 'DELETE',
                    body: JSON.stringify({
                        eleve_id: eleveId,
                        date_absence: date
                    })
                });
            }
        }
        
        // Recharger les absences
        absences = await fetchAPI('/absences');
        
        alert('Absences enregistrées avec succès!');
        
    } catch (error) {
        console.error('Erreur lors de l\'enregistrement des absences:', error);
        alert('Erreur lors de l\'enregistrement des absences: ' + error.message);
    }
}

// Générer les statistiques par groupe
async function genererStatsGroupes(mois) {
    const container = document.getElementById('stats-groupes');
    container.innerHTML = '';
    
    // Extraire l'année et le mois
    const [anneeStr, moisStr] = mois.split('-');
    const annee = parseInt(anneeStr);
    const moisNum = parseInt(moisStr) - 1; // Mois en JS: 0-11
    
    // Pour chaque groupe
    for (let groupeId = 1; groupeId <= 4; groupeId++) {
        const elevesGroupe = eleves.filter(e => e.groupe_id === groupeId);
        
        if (elevesGroupe.length === 0) {
            const statCard = document.createElement('div');
            statCard.className = `stat-card group-${groupeId}`;
            statCard.innerHTML = `
                <h3>Groupe ${groupeId}</h3>
                <div class="stat-value">Aucun élève</div>
                <p>Veuillez ajouter des élèves</p>
            `;
            container.appendChild(statCard);
            continue;
        }
        
        let totalJoursEcole = 0;
        let totalJoursPresents = 0;
        
        // Pour chaque élève du groupe
        for (const eleve of elevesGroupe) {
            // Calculer le nombre de jours d'école dans le mois (exclure les week-ends)
            const premierJour = new Date(annee, moisNum, 1);
            const dernierJour = new Date(annee, moisNum + 1, 0);
            
            let joursEcoleEleve = 0;
            let joursPresentsEleve = 0;
            
            for (let jour = 1; jour <= dernierJour.getDate(); jour++) {
                const date = new Date(annee, moisNum, jour);
                // Exclure les samedis (6) et dimanches (0)
                if (date.getDay() !== 0 && date.getDay() !== 6) {
                    joursEcoleEleve++;
                    
                    const dateStr = `${annee}-${String(moisNum + 1).padStart(2, '0')}-${String(jour).padStart(2, '0')}`;
                    const absenceExistante = absences.find(a => 
                        a.eleve_id === eleve.id && a.date_absence === dateStr
                    );
                    
                    if (!absenceExistante) {
                        joursPresentsEleve++;
                    }
                }
            }
            
            totalJoursEcole += joursEcoleEleve;
            totalJoursPresents += joursPresentsEleve;
        }
        
        const tauxPresenceGroupe = totalJoursEcole > 0 ? (totalJoursPresents / totalJoursEcole * 100).toFixed(1) : 0;
        
        // Créer la carte de statistiques du groupe
        const statCard = document.createElement('div');
        statCard.className = `stat-card group-${groupeId}`;
        
        let classePresence = 'presence-high';
        if (tauxPresenceGroupe < 80) {
            classePresence = 'presence-low';
        } else if (tauxPresenceGroupe < 90) {
            classePresence = 'presence-medium';
        }
        
        statCard.innerHTML = `
            <h3>Groupe ${groupeId}</h3>
            <div class="stat-value ${classePresence}">${tauxPresenceGroupe}%</div>
            <p>Présence moyenne</p>
            <p>${elevesGroupe.length} élèves</p>
        `;
        
        container.appendChild(statCard);
    }
}