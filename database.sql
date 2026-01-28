-- Création de la base de données
CREATE DATABASE gestion_absences;
USE gestion_absences;

-- Table des groupes
CREATE TABLE groupes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des élèves
CREATE TABLE eleves (
    id INT PRIMARY KEY AUTO_INCREMENT,
    code_eleve VARCHAR(20) UNIQUE NOT NULL,
    nom VARCHAR(100) NOT NULL,
    date_naissance DATE NOT NULL,
    groupe_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (groupe_id) REFERENCES groupes(id)
);

-- Table des absences
CREATE TABLE absences (
    id INT PRIMARY KEY AUTO_INCREMENT,
    eleve_id INT,
    date_absence DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (eleve_id) REFERENCES eleves(id),
    UNIQUE KEY unique_absence (eleve_id, date_absence)
);

-- Insertion des groupes
INSERT INTO groupes (nom) VALUES 
('Groupe 1'),
('Groupe 2'),
('Groupe 3'),
('Groupe 4');

-- Insertion d'élèves d'exemple
INSERT INTO eleves (code_eleve, nom, date_naissance, groupe_id) VALUES
('ELEVE001', 'Alice Martin', '2008-03-15', 1),
('ELEVE002', 'Bruno Lefebvre', '2007-11-22', 1),
('ELEVE003', 'Clara Dubois', '2008-06-30', 1),
('ELEVE004', 'David Moreau', '2007-12-10', 1),
('ELEVE005', 'Emma Laurent', '2008-01-25', 2),
('ELEVE006', 'Fabien Girard', '2007-09-18', 2),
('ELEVE007', 'Gabrielle Roux', '2008-04-05', 2),
('ELEVE008', 'Hugo Bernard', '2007-08-12', 2),
('ELEVE009', 'Inès Petit', '2008-02-28', 3),
('ELEVE010', 'Julien Leroy', '2007-10-15', 3),
('ELEVE011', 'Karine Morel', '2008-07-22', 3),
('ELEVE012', 'Lucas Fournier', '2007-05-08', 3),
('ELEVE013', 'Manon Garnier', '2008-09-14', 4),
('ELEVE014', 'Nicolas Chevalier', '2007-04-30', 4),
('ELEVE015', 'Olivia Roussel', '2008-11-11', 4),
('ELEVE016', 'Pierre Gauthier', '2007-07-03', 4);