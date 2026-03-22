import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TicketService } from '../../services/ticket.service';
import { CreateTicketComponent } from '../create-ticket/create-ticket.component';
import { NotificationService } from '../../services/notification.service';
import { TopbarComponent } from '../topbar/topbar.component';
import { FeedbackModalComponent } from '../feedback-modal/feedback-modal.component';
import { FeedbackService } from '../../services/feedback.service';

// Composant du tableau de bord employé
// Affiche la liste des tickets créés par l'utilisateur et permet de créer de nouveaux tickets
@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, CreateTicketComponent, TopbarComponent, FeedbackModalComponent],
  templateUrl: './employee-dashboard.component.html',
  styleUrls: ['./employee-dashboard.component.css']
})
export class EmployeeDashboardComponent implements OnInit {
  // Liste des tickets de l'utilisateur
  myTickets: any[] = [];
  myResolvedTickets: any[] = [];
  // Indicateur de chargement
  isLoading = false;
  activeTab: 'active' | 'history' = 'active';
  
  // Edit modal state
  showEditModal = false;
  editingTicket: any = null;
  editFormData: any = {};

  // Feedback modal state
  showFeedbackModal = false;
  feedbackTicket: any = null;
  /** ticket ids that already have a feedback (Set for O(1) lookup) */
  feedbackDoneIds = new Set<number>();

  constructor(
    private ticketService: TicketService,
    private router: Router,
    private notify: NotificationService,
    private feedbackService: FeedbackService
  ) {}

  // Initialiser le composant et charger les tickets
  ngOnInit(): void {
    this.loadMyTickets();
  }

  // Charger les tickets créés par l'utilisateur depuis la BD
  loadMyTickets(): void {
    this.isLoading = true;
    this.ticketService.getMyTickets().subscribe({
      next: (data: any) => {
        this.myTickets = data;
        // Filtrer les tickets résolus/fermés
        this.myResolvedTickets = data.filter(
          (t: any) => t.statut === 'RESOLU' || t.statut === 'FERME' || t.statut === 'RESOLVED'
        );
        this.isLoading = false;
        this.loadFeedbackStatus();
      },
      error: (error: any) => {
        console.error('Erreur lors du chargement des tickets:', error);
        this.isLoading = false;
      }
    });
  }

  /** Load which resolved tickets already have a feedback */
  loadFeedbackStatus(): void {
    this.feedbackService.getMyTicketsFeedbackStatus().subscribe({
      next: (data: any[]) => {
        this.feedbackDoneIds = new Set(data.filter(d => d.feedback_id).map(d => d.ticket_id));
      },
      error: () => {} // silently ignore
    });
  }

  hasFeedback(ticketId: number): boolean {
    return this.feedbackDoneIds.has(ticketId);
  }

  openFeedbackModal(ticket: any): void {
    this.feedbackTicket = ticket;
    this.showFeedbackModal = true;
  }

  onFeedbackClose(submitted: boolean): void {
    this.showFeedbackModal = false;
    if (submitted) {
      this.feedbackDoneIds.add(this.feedbackTicket.id);
      this.notify.success('Merci pour votre retour !');
    }
    this.feedbackTicket = null;
  }

  // Refresh the ticket list
  refreshTickets(): void {
    this.loadMyTickets();
  }

  // Delete a ticket
  async deleteTicket(ticketId: number): Promise<void> {
    const confirmed = await this.notify.confirm({
      title: 'Supprimer le ticket',
      message: 'Êtes-vous sûr de vouloir supprimer ce ticket ?',
      confirmText: 'Supprimer',
      cancelText: 'Annuler',
      type: 'danger'
    });
    if (confirmed) {
      this.ticketService.deleteTicket(ticketId).subscribe({
        next: () => {
          this.loadMyTickets();
          this.notify.success('Ticket supprimé avec succès !');
        },
        error: (error: any) => {
          console.error('Error deleting ticket:', error);
          const errorMsg = error?.error?.error || error?.message || 'Échec de la suppression du ticket.';
          this.notify.error(errorMsg);
        }
      });
    }
  }

  // Ouvrir le modal d'édition avec les données du ticket
  editTicket(ticketId: number): void {
    const ticket = this.myTickets.find(t => t.id === ticketId);
    if (ticket) {
      this.editingTicket = ticket;
      // Copier les données du ticket dans le formulaire d'édition
      this.editFormData = {
        id: ticket.id,
        titre: ticket.titre,
        description: ticket.description,
        categorie: ticket.categorie,
        type_panne: ticket.type_panne,
        priorite: ticket.priorite,
        statut: ticket.statut,
        date_creation: ticket.date_creation,
        date_updated: ticket.date_updated
      };
      this.showEditModal = true;
    }
  }

  // Close edit modal
  closeEditModal(): void {
    this.showEditModal = false;
    this.editingTicket = null;
    this.editFormData = {};
  }

  // Sauvegarder les modifications du ticket
  saveEditedTicket(): void {
    if (!this.editingTicket) return;
    const index = this.myTickets.findIndex(t => t.id === this.editingTicket.id);
    if (index !== -1) {
      // Mettre à jour les champs du ticket avec les nouvelles valeurs de la BD
      this.myTickets[index] = { 
        ...this.editingTicket, 
        titre: this.editFormData.titre,
        description: this.editFormData.description,
        categorie: this.editFormData.categorie,
        type_panne: this.editFormData.type_panne,
        priorite: this.editFormData.priorite,
        statut: this.editFormData.statut
      };
      // TODO: Appeler ticketService.updateTicket() quand l'API backend est prête
    }
    this.notify.success('Ticket mis à jour avec succès !');
    this.closeEditModal();
  }

  // Update ticket status
  updateTicketStatus(ticketId: number, newStatus: string): void {
    this.ticketService.updateTicketStatus(ticketId.toString(), newStatus).subscribe({
      next: () => {
        console.log('Ticket status updated successfully');
        this.loadMyTickets();
      },
      error: (error: any) => {
        console.error('Error updating ticket status:', error);
      }
    });
  }

  // Getter pour les tickets actifs (non résolus ni fermés)
  get activeTickets(): any[] {
    const resolved = ['RESOLU', 'FERME', 'RESOLVED'];
    return this.myTickets.filter(t => !resolved.includes(t.statut));
  }

  /** Resolved tickets that have NOT been rated yet — shown as a rating prompt */
  get pendingFeedbackTickets(): any[] {
    return this.myResolvedTickets.filter(t => !this.hasFeedback(t.id));
  }

  // Récupérer les statistiques des tickets
  getTicketStats() {
    return {
      total:   this.myTickets.length,
      nouveau: this.myTickets.filter(t => ['NOUVEAU', 'NEW'].includes(t.statut)).length,
      enCours: this.myTickets.filter(t => ['EN_COURS', 'ASSIGNE', 'IN_PROGRESS', 'ASSIGNED'].includes(t.statut)).length,
      resolu:  this.myTickets.filter(t => ['RESOLU', 'FERME', 'RESOLVED'].includes(t.statut)).length
    };
  }

  // Formater une date en format français
  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  // Obtenir les classes CSS pour afficher le statut avec la bonne couleur
  getStatusClass(status: string): string {
    switch (status) {
      case 'NEW':
        return 'bg-blue-100 text-blue-800';
      case 'ASSIGNED':
        return 'bg-purple-100 text-purple-800';
      case 'IN_PROGRESS':
        return 'bg-orange-100 text-orange-800';
      case 'RESOLVED':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  // Obtenir la couleur du point de statut
  getStatusColor(status: string): string {
    switch (status) {
      case 'NEW':
        return 'bg-blue-500';
      case 'ASSIGNED':
        return 'bg-purple-500';
      case 'IN_PROGRESS':
        return 'bg-orange-500';
      case 'RESOLVED':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  }

  // Obtenir les classes CSS pour la priorité (facilite la lecture)
  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'Basse':
        return 'text-green-800 font-medium';
      case 'Moyenne':
        return 'text-yellow-800 font-medium';
      case 'Haute':
        return 'text-red-800 font-medium';
      case 'Critique':
        return 'text-red-900 font-medium';
      default:
        return 'text-gray-800 font-medium';
    }
  }

  // Obtenir un badge pour la priorité
  getPriorityBadge(priority: string): string {
    switch (priority) {
      case 'Basse':
        return 'Basse';
      case 'Moyenne':
        return 'Moyenne';
      case 'Haute':
        return 'Haute';
      case 'Critique':
        return 'Critique';
      default:
        return 'Inconnue';
    }
  }

  // Obtenir les types de pannes basé sur la catégorie
  // Cette méthode retourne une liste de types de pannes spécifiques
  // selon la catégorie sélectionnée pour mieux cibler le problème
  getIssueTypes(category: string): string[] {
    // Dictionnaire des types de pannes par catégorie
    const issueTypesMap: { [key: string]: string[] } = {
      'Support Microsoft': [
        'Problème SharePoint',
        'Problème OneDrive',
        'Problème Teams',
        'Problème Outlook',
        'Problème Power Apps',
        'Problème Power Automate'
      ],
      'Accès': [
        'Mot de passe oublié',
        'Compte bloqué',
        'Accès refusé'
      ],
      'Réseau': [
        'Pas de connexion Internet',
        'Connexion lente',
        'Problème VPN'
      ],
      'Logiciel': [
        'Application ne démarre pas',
        'Bug fonctionnel',
        'Bug d\'affichage',
        'Performance lente',
        'Crash application',
        'Erreur de déploiement'
      ],
      'Matériel': [
        'Panne imprimante',
        'Écran noir',
        'PC ne démarre pas',
        'PC lent',
        'Clavier HS',
        'Souris HS'
      ]
    };
    // Retourner les types pour la catégorie sélectionnée, ou 'Autre' par défaut
    return issueTypesMap[category] || ['Autre'];
  }
}
