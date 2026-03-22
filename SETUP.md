# Configuration du Frontend Angular

## Installation

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement
ng serve
# ou
npm start

# Accéder à l'application
# http://localhost:4200
```

## Configuration API

L'API backend est configurée dans les fichiers de service:

- Backend URL: `http://localhost:3000/api`

Pour changer l'URL:
1. Ouvrir `src/app/services/auth.service.ts`
2. Modifier `private apiUrl = 'http://localhost:3000/api/auth'`

## Build Production

```bash
ng build --configuration production
# Résultat dans: dist/alight-ticket-management/
```

## Structure des Composants

### Components avec @for et @if

```html
<!-- Condition simple -->
@if (condition) {
  <div>Affiché si vrai</div>
} @else {
  <div>Affiché sinon</div>
}

<!-- Boucle -->
@for (item of items; track item.id) {
  <div>{{ item.name }}</div>
}
```

## Services

### AuthService
- `login(email, password)`
- `register(firstName, lastName, email, password)`
- `logout()`
- `getCurrentUser()`
- `isLoggedIn()`

### TicketService
- `createTicket(data)`
- `getAllTickets(filters?)`
- `getMyTickets()`
- `getTicketById(id)`
- `updateTicketStatus(id, status)`
- `addComment(ticketId, text)`

### AdminService
- `getDashboardStats()`
- `getAllTickets()`
- `deleteTicket(ticketId)`
- `updateTicketPriority(ticketId, priority)`
- `getAllTechnicians()`
- `createTechnician(data)`

### TechnicianService
- `getAssignedTickets()`
- `updateTicketStatus(ticketId, status)`

## Routes

- `/login` - Authentification
- `/dashboard` - Dashboard Admin
- `/technician` - Dashboard Technicien
- `/employee` - Dashboard Employé
- `/tickets` - Liste des tickets

## Authentification

### Bearer Token
Les tokens sont stockés dans localStorage et ajoutés automatiquement aux headers:
```
Authorization: Bearer <token>
```

### Guard
Routes protégées par `authGuardFn`:
```typescript
{
  path: 'dashboard',
  component: AdminDashboardComponent,
  canActivate: [authGuardFn]
}
```

## Styles

### Global Styles
Fichier: `src/styles.css`
- Variables de couleur
- Utilitaires CSS
- Responsive design

### Component Styles
Chaque composant a ses propres styles encapsulés:
```typescript
@Component({
  ...
  styles: [`...`]
})
```

## Debug

### Console Angular
```bash
# Dans la console du navigateur
ng.getComponent(element)
ng.probe(element).injector
```

### Network
Ouvrir DevTools (F12) -> Network pour voir les requêtes API

## Troubleshooting

**Problème**: Erreur CORS
**Solution**: Vérifier que le backend est lancé et la configuration CORS est correcte

**Problème**: Token expiré
**Solution**: Se reconnecter pour obtenir un nouveau token

**Problème**: Composants non affichés
**Solution**: Vérifier que le composant est importé dans `app.routes.ts`
