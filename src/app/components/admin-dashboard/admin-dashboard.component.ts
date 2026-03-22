import { Component, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../services/admin.service';
import { TicketService } from '../../services/ticket.service';
import { TopbarComponent } from '../topbar/topbar.component';
import { NotificationService } from '../../services/notification.service';

// Composant du tableau de bord administrateur
// Affiche les statistiques des tickets, la liste de tous les tickets,
// permet d'assigner les tickets aux techniciens et de gérer les priorités
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, TopbarComponent],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  // Statistiques des tickets par statut
  stats = {
    total: 0,
    nouveau: 0,
    assigne: 0,
    enCours: 0,
    resolu: 0
  };

  // Listes de données
  tickets: any[] = [];
  filteredTickets: any[] = [];
  resolvedTickets: any[] = [];
  filteredResolvedTickets: any[] = [];
  technicians: any[] = [];
  techniciansByCategory: any = {};
  techCache: { [category: string]: any[] } = {};
  specialites: any[] = [];
  
  // Contrôle du formulaire et de l'interface
  showNewTechnicianForm = false;
  technicianForm: FormGroup;
  technicianError = '';
  editingTechnicianId: string | null = null;
  editTechnicianForm: FormGroup;
  editTechnicianError = '';
  searchTerm = '';
  statusFilter = '';
  activeTab: 'active' | 'history' = 'active'; // Tab control
  autoAssignOnCreation = true; // Auto-assign tickets immediately upon creation

  // Injection des services
  constructor(
    private adminService: AdminService,
    private ticketService: TicketService,
    private fb: FormBuilder,
    private router: Router,
    private notify: NotificationService
  ) {
    // Initialiser le formulaire pour créer un nouveau technicien
    this.technicianForm = this.fb.group({
      prenom: ['', Validators.required],
      nom: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      specialite_id: ['', Validators.required],
      compte_actif: [true]
    });
    this.editTechnicianForm = this.fb.group({
      prenom: ['', Validators.required],
      nom: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: [''],
      specialite_id: ['', Validators.required],
      compte_actif: [true]
    });
  }

  // Référence au canvas du graphique
  @ViewChild('ticketsChart') ticketsChartRef!: ElementRef<HTMLCanvasElement>;
  private ticketsChart: any = null;

  // Créer le graphique après que la vue soit initialisée
  ngAfterViewInit(): void {
    setTimeout(() => this.createChart(), 500);
  }

  // Initialiser le composant: charger les données
  ngOnInit(): void {
    this.loadStats();
    this.loadTickets();
    this.loadTechnicians();
    this.loadTechniciansByCategory();
    this.loadSpecialites();
  }

  // Charger les statistiques des tickets
  loadStats(): void {
    this.adminService.getDashboardStats().subscribe(
      (data: any) => {
        this.stats = {
          total: data.total,
          nouveau: data.nouveau,
          assigne: data.assigne,
          enCours: data.enCours,
          resolu: data.resolu
        };
        if (this.ticketsChart) {
          this.ticketsChart.data.datasets[0].data = [this.stats.nouveau, this.stats.assigne, this.stats.enCours, this.stats.resolu];
          this.ticketsChart.update();
        }
      },
      (error: any) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        }
      }
    );
  }

  private async createChart() {
    try {
      const { Chart } = await import('chart.js/auto');
      const canvas = this.ticketsChartRef?.nativeElement;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (this.ticketsChart) {
        this.ticketsChart.destroy();
      }

      this.ticketsChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Nouveau', 'Assignés', 'En cours', 'Résolus'],
          datasets: [{
            data: [this.stats.nouveau, this.stats.assigne, this.stats.enCours, this.stats.resolu],
            backgroundColor: ['#10b981', '#f59e0b', '#0066CC', '#FF6B35'],
            hoverOffset: 8,
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });
    } catch (err) {
      console.error('Chart.js load error', err);
    }
  }

  loadTickets(): void {
    this.adminService.getAllTickets().subscribe(
      (data: any) => {
        this.tickets = data;
        this.resolvedTickets = data.filter((t: any) => t.statut === 'RESOLU');
        this.filterTickets();
        
        // Auto-assign new tickets immediately upon creation
        if (this.autoAssignOnCreation) {
          this.autoAssignNewTickets();
        }
      },
      (error: any) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        }
      }
    );
  }

  filterTickets(): void {
    // Filter active tickets (exclude RESOLVED unless specifically filtering for them)
    this.filteredTickets = this.tickets.filter(ticket => {
      const matchesSearch = !this.searchTerm ||
        ticket.titre.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        ticket.description.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      const matchesStatus = !this.statusFilter || ticket.statut === this.statusFilter;
      const isNotResolved = ticket.statut !== 'RESOLU' || this.statusFilter === 'RESOLU';
      
      return matchesSearch && matchesStatus && isNotResolved;
    });

    // Filter resolved tickets for history
    this.filteredResolvedTickets = this.resolvedTickets.filter(ticket => {
      const matchesSearch = !this.searchTerm ||
        ticket.titre.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        ticket.description.toLowerCase().includes(this.searchTerm.toLowerCase());
      return matchesSearch;
    });
  }

  updateStatus(ticketId: string, status: string): void {
    this.ticketService.updateTicketStatus(ticketId, status).subscribe(
      () => {
        const ticket = this.tickets.find(t => t.id === ticketId);
        if (ticket) {
          ticket.statut = status;
          this.filterTickets();
          this.loadStats();
        }
      },
      (error: any) => console.error('Erreur:', error)
    );
  }

  updatePriority(ticketId: string, priority: string): void {
    this.adminService.updateTicketPriority(ticketId, priority).subscribe(
      () => {
        const ticket = this.tickets.find(t => t.id === ticketId);
        if (ticket) {
          ticket.priorite = priority;
          this.filterTickets();
        }
      },
      (error: any) => console.error('Erreur:', error)
    );
  }

  assignTicket(ticketId: string, technicianId: string): void {
    this.adminService.assignTicket(ticketId, technicianId).subscribe(
      () => {
        const ticket = this.tickets.find(t => t.id === ticketId);
        if (ticket) {
          ticket.technicien_id = technicianId;
          ticket.statut = 'ASSIGNE';
          this.filterTickets();
          this.loadStats();
        }
      },
      (error: any) => console.error('Erreur:', error)
    );
  }

  getTechnicianTicketCount(technicianId: string): number {
    return this.tickets.filter(ticket => ticket.technicien_id === technicianId).length;
  }

  getFilteredTechnicians(category: string): any[] {
    // Prefer cached per-category list, fall back to all technicians
    if (this.techCache[category] && this.techCache[category].length > 0) {
      return this.techCache[category];
    }
    return this.technicians;
  }

  getTicketsByCategory(): any {
    const grouped: any = {};
    this.filteredTickets.forEach(ticket => {
      const cat = ticket.categorie_nom || 'Autre';
      if (!grouped[cat]) {
        grouped[cat] = [];
      }
      grouped[cat].push(ticket);
    });
    return grouped;
  }

  // Return the ticket categories as an array of keys so template can iterate safely
  getTicketCategories(): string[] {
    const grouped = this.getTicketsByCategory();
    return Object.keys(grouped || {});
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'NOUVEAU':
        return 'badge badge-new';
      case 'ASSIGNE':
        return 'badge badge-assigned';
      case 'EN_COURS':
        return 'badge badge-progress';
      case 'RESOLU':
        return 'badge badge-done';
      case 'FERME':
        return 'badge badge-closed';
      default:
        return 'badge';
    }
  }

  navigateToStatistics(): void {
    this.router.navigate(['/admin/statistics']);
  }

  navigateToLogs(): void {
    this.router.navigate(['/admin/logs']);
  }

  navigateToFeedback(): void {
    this.router.navigate(['/admin/feedback']);
  }

  loadTechnicians(): void {
    this.adminService.getAllTechnicians().subscribe(
      (data: any) => {
        this.technicians = data;
      },
      (error: any) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        }
      }
    );
  }

  loadTechniciansByCategory(): void {
    this.adminService.getTechniciansByCategory().subscribe(
      (data: any) => {
        this.techniciansByCategory = data;
        setTimeout(() => this.prefetchTechsForTicketCategories(), 0);
      },
      () => {}
    );
  }


  loadSpecialites(): void {
    this.adminService.getSpecialites().subscribe(
      (data: any[]) => { this.specialites = data; },
      () => {}
    );
  }

  // Prefetch technicians for each category present in tickets (fills techCache)
  prefetchTechsForTicketCategories(): void {
    const categories = Object.keys(this.getTicketsByCategory());
    categories.forEach(cat => {
      if (this.techCache[cat]) return;
      this.adminService.getTechniciansForCategory(cat).subscribe(
        (list: any[]) => {
          this.techCache[cat] = list || [];
        },
        () => {
          this.techCache[cat] = this.technicians;
        }
      );
    });
  }

  async deleteTicket(ticketId: string): Promise<void> {
    const confirmed = await this.notify.confirm({
      title: 'Supprimer le ticket',
      message: 'Êtes-vous sûr de vouloir supprimer ce ticket ?',
      confirmText: 'Supprimer',
      cancelText: 'Annuler',
      type: 'danger'
    });
    if (confirmed) {
      this.adminService.deleteTicket(ticketId).subscribe(
        () => {
          this.tickets = this.tickets.filter(t => t.id !== ticketId);
          this.loadStats();
          this.notify.success('Ticket supprimé avec succès !');
        },
        (error: any) => {
          console.error('Erreur:', error);
          this.notify.error('Erreur lors de la suppression du ticket.');
        }
      );
    }
  }

  toggleNewTechnician(): void {
    this.showNewTechnicianForm = !this.showNewTechnicianForm;
    this.technicianError = '';
    this.editingTechnicianId = null;
    if (!this.showNewTechnicianForm) {
      this.technicianForm.reset();
    }
  }

  addTechnician(): void {
    if (this.technicianForm.invalid) {
      this.technicianError = 'Tous les champs obligatoires doivent être remplis, spécialité incluse.';
      return;
    }
    this.technicianError = '';
    this.adminService.createTechnician(this.technicianForm.value).subscribe(
      (newTech: any) => {
        this.technicians.push(newTech);
        this.technicianForm.reset();
        this.showNewTechnicianForm = false;
      },
      (error: any) => {
        this.technicianError = error?.error?.error || 'Erreur lors de la création du technicien.';
      }
    );
  }

  editTechnician(tech: any): void {
    this.editingTechnicianId = tech.id;
    this.editTechnicianError = '';
    this.showNewTechnicianForm = false;
    this.editTechnicianForm.patchValue({
      prenom: tech.prenom,
      nom: tech.nom,
      email: tech.email,
      specialite_id: tech.specialite_id || '',
      password: ''
    });
  }

  cancelEdit(): void {
    this.editingTechnicianId = null;
    this.editTechnicianError = '';
    this.editTechnicianForm.reset();
  }

  saveTechnician(): void {
    if (this.editTechnicianForm.invalid) {
      this.editTechnicianError = 'Prénom, nom, email et spécialité sont obligatoires.';
      return;
    }
    this.adminService.updateTechnician(this.editingTechnicianId!, this.editTechnicianForm.value).subscribe(
      (updated: any) => {
        const idx = this.technicians.findIndex(t => t.id === updated.id);
        if (idx !== -1) this.technicians[idx] = updated;
        this.cancelEdit();
      },
      (error: any) => {
        this.editTechnicianError = error?.error?.error || 'Erreur lors de la mise à jour.';
      }
    );
  }

  async removeTechnician(techId: string): Promise<void> {
    const confirmed = await this.notify.confirm({
      title: 'Supprimer le technicien',
      message: 'Supprimer ce technicien ? Ses tickets seront remis en statut NOUVEAU.',
      confirmText: 'Supprimer',
      cancelText: 'Annuler',
      type: 'danger'
    });
    if (!confirmed) return;
    this.adminService.deleteTechnician(techId).subscribe(
      () => {
        this.technicians = this.technicians.filter(t => t.id !== techId);
        this.loadTickets();
        this.loadStats();
        this.notify.success('Technicien supprimé avec succès !');
      },
      (error: any) => {
        console.error('Erreur suppression technicien:', error);
        this.notify.error('Erreur lors de la suppression du technicien.');
      }
    );
  }

  /**
   * Toggle technician active status
   */
  toggleTechnicianStatus(tech: any): void {
    tech.compte_actif = !tech.compte_actif;
    this.adminService.updateTechnician(tech.id, { compte_actif: tech.compte_actif }).subscribe(
      () => {
        console.log(`Technicien ${tech.prenom} ${tech.nom} est maintenant ${tech.compte_actif ? 'actif' : 'inactif'}`);
      },
      (error: any) => {
        tech.compte_actif = !tech.compte_actif;
        console.error('Erreur mise à jour statut:', error);
      }
    );
  }

  /**
   * Auto-assign unassigned tickets (NEW status) to the most suitable technician
   * Based on: Category match + Lowest workload + Priority consideration
   */
  autoAssignTickets(): void {
    const unassignedTickets = this.tickets.filter(t => t.statut === 'NOUVEAU' && !t.technicien_id);
    
    if (unassignedTickets.length === 0) {
      this.notify.warning('Aucun ticket non assigné disponible pour l\'assignation automatique.');
      return;
    }

    let assignmentCount = 0;

    const priorityOrder: { [key: string]: number } = {
      'Critique': 0,
      'Haute': 1,
      'Moyenne': 2,
      'Basse': 3
    };

    unassignedTickets.sort((a, b) => {
      const aPriority = priorityOrder[a.priorite] ?? 99;
      const bPriority = priorityOrder[b.priorite] ?? 99;
      return aPriority - bPriority;
    });

    // Assign each ticket to the best available technician
    unassignedTickets.forEach(ticket => {
      const bestTech = this.findBestTechnician(ticket);
      if (bestTech) {
        this.assignTicket(ticket.id, bestTech.id);
        assignmentCount++;
      }
    });

    if (assignmentCount > 0) {
      this.notify.success(`${assignmentCount} ticket(s) assigné(s) automatiquement avec succès !`);
    }
  }

  /**
   * Auto-assign new tickets silently (no confirmation dialog)
   * Called automatically when tickets are loaded if autoAssignOnCreation is enabled
   */
  private autoAssignNewTickets(): void {
    const unassignedTickets = this.tickets.filter(t => t.statut === 'NOUVEAU' && !t.technicien_id);
    
    if (unassignedTickets.length === 0) {
      return;
    }

    let assignmentCount = 0;

    const priorityOrder: { [key: string]: number } = {
      'Critique': 0,
      'Haute': 1,
      'Moyenne': 2,
      'Basse': 3
    };

    unassignedTickets.sort((a, b) => {
      const aPriority = priorityOrder[a.priorite] ?? 99;
      const bPriority = priorityOrder[b.priorite] ?? 99;
      return aPriority - bPriority;
    });

    // Assign each ticket to the best available technician
    unassignedTickets.forEach(ticket => {
      const bestTech = this.findBestTechnician(ticket);
      if (bestTech) {
        this.assignTicket(ticket.id, bestTech.id);
        assignmentCount++;
      }
    });

    if (assignmentCount > 0) {
      console.log(`✓ ${assignmentCount} nouveau(x) ticket(s) assigné(s) automatiquement!`);
    }
  }

  /**
   * Find the best technician for a ticket based on:
   * 1. Category/Department match
   * 2. Active status (online/available)
   * 3. Lowest current workload
   * 4. Best average response time
   * 5. Availability consideration
   */
  private findBestTechnician(ticket: any): any {
    if (this.technicians.length === 0) return null;

    // Filtrer par catégorie/département
    let candidateTechs = this.technicians.filter(
      tech => tech.specialite === ticket.categorie_nom
    );

    // Si aucun technicien pour cette catégorie, utiliser tous
    if (candidateTechs.length === 0) {
      candidateTechs = this.technicians;
    }

    // Séparer techniciens actifs et inactifs
    const activeTechs = candidateTechs.filter(tech => tech.compte_actif !== false);
    const preferredTechs = activeTechs.length > 0 ? activeTechs : candidateTechs;

    // Calculate score for each technician (lower score = better)
    let bestTech = preferredTechs[0];
    let bestScore = this.calculateTechnicianScore(bestTech);

    for (let i = 1; i < preferredTechs.length; i++) {
      const currentScore = this.calculateTechnicianScore(preferredTechs[i]);
      if (currentScore < bestScore) {
        bestScore = currentScore;
        bestTech = preferredTechs[i];
      }
    }

    return bestTech;
  }

  /**
   * Calculate technician assignment score
   * Considers: workload (40%), response time (35%), active status (25%)
   * Lower score = better candidate
   */
  private calculateTechnicianScore(tech: any): number {
    const workload = this.getTechnicianTicketCount(tech.id);
    const responseTime = tech.avgResponseTime || 24;
    const isActive = tech.compte_actif !== false ? 0 : 100;

    // Normalize scores (0-100)
    const maxWorkload = this.tickets.length / Math.max(this.technicians.length, 1);
    const workloadScore = (workload / Math.max(maxWorkload, 1)) * 40; // 40% weight
    const responseScore = Math.min((responseTime / 24) * 35, 35); // 35% weight, max 24h
    const activeScore = isActive * 0.25; // 25% weight for active status

    return workloadScore + responseScore + activeScore;
  }
}
