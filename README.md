# Gestion des Tickets IT - ALIGHT MEA

Système complet de gestion de tickets IT pour l'entreprise ALIGHT MEA.

## Structure du Projet

```
SUPPORTIT v2/
├── backend/              # Node.js Express API
│   ├── src/
│   │   ├── controllers/  # Logique métier
│   │   ├── models/       # Modèles Sequelize (MySQL)
│   │   ├── routes/       # Définition des routes
│   │   ├── services/     # Services (auth, email)
│   │   ├── middleware/   # Middlewares (auth)
│   │   └── server.js     # Point d'entrée
│   ├── config/           # Configuration
│   ├── package.json
│   └── .env.example
│
└── frontend/             # Angular 17+
    ├── src/
    │   ├── app/
    │   │   ├── components/     # Composants Angular
    │   │   ├── services/       # Services HTTP
    │   │   ├── app.component.ts
    │   │   ├── app.routes.ts
    │   │   └── app.config.ts
    │   ├── main.ts
    │   ├── index.html
    │   └── styles.css
    ├── angular.json
    ├── tsconfig.json
    └── package.json
```

## Installation et Configuration

### Backend (Node.js)

1. Naviguer dans le répertoire backend:
```bash
cd backend
```

2. Installer les dépendances:
```bash
npm install
```

3. Créer un fichier `.env` basé sur `.env.example`:
```bash
cp .env.example .env
```

4. Configurer les variables d'environnement:
```
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=alight_tickets
DB_USER=root
DB_PASSWORD=your_db_password
JWT_SECRET=your_secret_key_here
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_SERVICE=gmail
```

5. S'assurer que MySQL est en cours d'exécution et que la base de données existe.

6. Démarrer le serveur:
```bash
npm run dev      # Mode développement avec nodemon
# ou
npm start        # Production
```

Le serveur démarre sur `http://localhost:3000`

### Frontend (Angular)

1. Naviguer dans le répertoire frontend:
```bash
cd frontend
```

2. Installer les dépendances:
```bash
npm install
```

3. Démarrer le serveur de développement:
```bash
npm start
```

L'application démarre sur `http://localhost:4200`

## Authentification

### Domaines Acceptés

- **Employés ALIGHT**: `@alight.eu`
- **Stagiaires**: `@615v2s.onmicrosoft.com`

### Exemple de Connexion

1. Créer un compte avec un email @alight.eu
2. Accéder au dashboard selon votre rôle:
   - **Admin**: `/dashboard`
   - **Technicien**: `/technician`
   - **Employé**: `/employee`

## Fonctionnalités

### Employés
- ✅ Créer des tickets
- ✅ Suivre l'état de leurs tickets
- ✅ Recevoir des notifications email

### Techniciens
- ✅ Voir les tickets assignés
- ✅ Modifier le statut des tickets
- ✅ Ajouter des commentaires
- ✅ Marquer les tickets comme résolus

### Administrateurs
- ✅ Gérer tous les tickets (CRUD)
- ✅ Assigner les tickets aux techniciens
- ✅ Modifier les priorités
- ✅ Gérer les techniciens
- ✅ Voir le dashboard avec statistiques
- ✅ Supprimer des tickets

## Catégories de Tickets

- Accès
- Réseau
- Logiciel
- Matériel

## Priorités

- Basse
- Moyenne
- Haute
- Critique

## Statuts

- Nouveau
- Assigné
- En cours
- Résolu
- Clos

## Notifications Email

L'application envoie des emails automatiques pour:
- Création d'un ticket (à l'admin)
- Assignation d'un ticket (au technicien)
- Résolution d'un ticket (à l'employé)

## API Endpoints

### Authentification
- `POST /api/auth/register` - Création de compte
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - Utilisateur actuel

### Tickets
- `POST /api/ticket` - Créer un ticket
- `GET /api/ticket` - Lister tous les tickets
- `GET /api/ticket/my-tickets` - Mes tickets
- `GET /api/ticket/:id` - Détails du ticket
- `PUT /api/ticket/:id/status` - Modifier le statut
- `POST /api/ticket/:id/comments` - Ajouter un commentaire

### Admin
- `GET /api/admin/dashboard/stats` - Statistiques
- `GET /api/admin/tickets` - Tous les tickets
- `DELETE /api/admin/tickets/:id` - Supprimer
- `PUT /api/admin/tickets/:id/priority` - Modifier priorité
- `GET /api/admin/technicians` - Liste des techniciens
- `POST /api/admin/technicians` - Créer technicien

### Technicien
- `GET /api/technicians/assigned` - Tickets assignés
- `PUT /api/technicians/:id/status` - Modifier statut

## Composants Angular

### Components avec @for et @if

Tous les composants utilisent la syntaxe new Control Flow d'Angular:

```typescript
// @if - Condition simple
@if (condition) {
  <div>Contenu affiché si vrai</div>
}

// @for - Boucle sur un array
@for (item of items; track item.id) {
  <div>{{ item.name }}</div>
}
```

### Composants Disponibles

- **LoginComponent**: Authentification
- **AdminDashboardComponent**: Dashboard admin
- **TechnicianDashboardComponent**: Dashboard technicien
- **EmployeeDashboardComponent**: Dashboard employé
- **CreateTicketComponent**: Créer un ticket
- **TicketListComponent**: Lister les tickets
- **TicketDetailComponent**: Détails d'un ticket

## Sécurité

- Authentification JWT
- Validation des emails par domaine
- Hachage des mots de passe avec bcryptjs
- Intercepteur pour ajouter automatiquement le token aux requêtes

## Développement

### Outils Recommandés

- **Backend**: VS Code + Rest Client extension
- **Frontend**: VS Code + Angular Language Service
- **Base de données**: MySQL Workbench ou phpMyAdmin

### Debug

1. Backend: `npm run dev` démarre avec nodemon
2. Frontend: `ng serve` avec hot reload activé automatiquement

## Déploiement

### Production Backend

1. Configurer `.env` pour production
2. Déployer sur Heroku, AWS, ou DigitalOcean
3. Provider: Heroku (gratuit initialement)

### Production Frontend

1. `ng build --configuration production`
2. Servir le contenu de `dist/` avec un serveur web
3. Provider: Vercel, Netlify, ou AWS S3 + CloudFront

## Support et Documentation

Pour plus d'informations sur:
- **Angular**: https://angular.io
- **Express**: https://expressjs.com
- **MySQL**: https://dev.mysql.com/doc
- **Nodemailer**: https://nodemailer.com

## License

Propriété d'ALIGHT MEA
"# SUPPORT_IT" 
