import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TechnicianService } from '../../services/technician.service';
import { NotificationService } from '../../services/notification.service';
import { TopbarComponent } from '../topbar/topbar.component';

interface Ticket {
  id: number;
  titre: string;
  description: string;
  categorie_nom: string;
  categorie_id: number;
  priorite: string;
  statut: string;
  technicien_id: number;
  utilisateur_id: number;
  date_echeance_sla: string;
  escalade: boolean;
  notes_resolution?: string;
  date_creation: string;
  date_modification: string;
  date_resolution?: string;
  creatorPrenom?: string;
  creatorNom?: string;
  creatorEmail?: string;
}

interface DashboardStats {
  assigned: number;
  inProgress: number;
  resolved: number;
  overdue: number;
  criticalOpen: number;
  avgResolutionTime: number;
  avgFirstResponseTime: number;
}

@Component({
  selector: 'app-technician-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, TopbarComponent],
  templateUrl: './technician-dashboard.component.html',
  styleUrls: ['./technician-dashboard.component.css']
})
export class TechnicianDashboardComponent implements OnInit {
  tickets: Ticket[] = [];
  filteredTickets: Ticket[] = [];
  dashboardStats: DashboardStats = {
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    overdue: 0,
    criticalOpen: 0,
    avgResolutionTime: 0,
    avgFirstResponseTime: 0
  };

  // Filters
  filters = {
    status: '',
    priority: '',
    category: '',
    search: '',
    sortBy: 'date_creation',
    sortOrder: 'DESC'
  };

  // Tab
  activeTab: 'tickets' | 'history' = 'tickets';

  // History
  resolvedTickets: Ticket[] = [];
  historySearch = '';
  historyPage = 1;
  historyPageSize = 10;
  historySortField = 'date_modification';
  historySortDir: 'asc' | 'desc' = 'desc';

  // Status update form
  statusUpdateForm: FormGroup;
  selectedTicket: Ticket | null = null;
  showStatusModal = false;
  validNextStatuses: { value: string; label: string }[] = [];

  // Transitions autorisées pour les techniciens
  private readonly VALID_TRANSITIONS: Record<string, { value: string; label: string }[]> = {
    'ASSIGNE':  [{ value: 'EN_COURS', label: 'En cours' }],
    'EN_COURS': [{ value: 'RESOLU', label: 'Résolu' }],
  };

  // Available options (fallback for filters)
  statusOptions = [
    { value: 'ASSIGNE', label: 'Assigné' },
    { value: 'EN_COURS', label: 'En cours' },
    { value: 'RESOLU', label: 'Résolu' }
  ];

  priorityOptions = [
    { value: 'Basse', label: 'Basse' },
    { value: 'Moyenne', label: 'Moyenne' },
    { value: 'Haute', label: 'Haute' },
    { value: 'Critique', label: 'Critique' }
  ];

  categoryOptions = [
    'Accès',
    'Réseau',
    'Logiciel',
    'Matériel'
  ];

  sortOptions = [
    { value: 'date_creation', label: 'Date de création' },
    { value: 'date_modification', label: 'Dernière modification' },
    { value: 'date_echeance_sla', label: 'Échéance SLA' },
    { value: 'priorite', label: 'Priorité' }
  ];

  constructor(
    private technicianService: TechnicianService,
    private fb: FormBuilder,
    private notify: NotificationService,
    private cdr: ChangeDetectorRef
  ) {
    this.statusUpdateForm = this.fb.group({
      status: ['', Validators.required],
      resolutionNotes: ['']
    });

    // Dynamically require resolutionNotes when status is RESOLU
    this.statusUpdateForm.get('status')?.valueChanges.subscribe(val => {
      const notesCtrl = this.statusUpdateForm.get('resolutionNotes');
      if (val === 'RESOLU') {
        notesCtrl?.setValidators([Validators.required, Validators.minLength(3)]);
      } else {
        notesCtrl?.clearValidators();
      }
      notesCtrl?.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    this.loadAssignedTickets();
    this.loadDashboardStats();
  }

  loadAssignedTickets(): void {
    // Load ALL tickets (no backend filter) so we can split active vs resolved client-side
    this.technicianService.getAssignedTickets({}).subscribe(
      (data: any) => {
        this.resolvedTickets = data.filter((t: Ticket) => ['RESOLU', 'FERME'].includes(t.statut));
        this.tickets = data.filter((t: Ticket) => !['RESOLU', 'FERME'].includes(t.statut));
        this.applyFilters();
      },
      (error: any) => console.error('Error:', error)
    );
  }

  // ── History helpers ──────────────────────────────────────────────────────
  get filteredHistory(): Ticket[] {
    const q = this.historySearch.toLowerCase();
    let rows = q
      ? this.resolvedTickets.filter(t =>
          t.titre.toLowerCase().includes(q) ||
          (t.categorie_nom || '').toLowerCase().includes(q) ||
          t.priorite.toLowerCase().includes(q) ||
          (t.creatorPrenom + ' ' + t.creatorNom).toLowerCase().includes(q)
        )
      : [...this.resolvedTickets];

    rows.sort((a, b) => {
      let av: any = a[this.historySortField as keyof Ticket];
      let bv: any = b[this.historySortField as keyof Ticket];
      if (av == null) av = '';
      if (bv == null) bv = '';
      if (this.historySortField === 'priorite') {
        const order: any = { Basse: 1, Moyenne: 2, Haute: 3, Critique: 4 };
        av = order[av] || 0; bv = order[bv] || 0;
      }
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return this.historySortDir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }

  get pagedHistory(): Ticket[] {
    const start = (this.historyPage - 1) * this.historyPageSize;
    return this.filteredHistory.slice(start, start + this.historyPageSize);
  }

  get historyTotalPages(): number {
    return Math.max(1, Math.ceil(this.filteredHistory.length / this.historyPageSize));
  }

  sortHistory(field: string): void {
    if (this.historySortField === field) {
      this.historySortDir = this.historySortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.historySortField = field;
      this.historySortDir = 'desc';
    }
    this.historyPage = 1;
  }

  onHistorySearch(): void {
    this.historyPage = 1;
  }

  historyPages(): number[] {
    return Array.from({ length: this.historyTotalPages }, (_, i) => i + 1);
  }

  loadDashboardStats(): void {
    this.technicianService.getDashboardStats().subscribe(
      (data: DashboardStats) => {
        this.dashboardStats = {
          assigned: data.assigned ?? 0,
          inProgress: data.inProgress ?? 0,
          resolved: data.resolved ?? 0,
          overdue: data.overdue ?? 0,
          criticalOpen: data.criticalOpen ?? 0,
          avgResolutionTime: data.avgResolutionTime ?? 0,
          avgFirstResponseTime: data.avgFirstResponseTime ?? 0
        };
      },
      (error: any) => console.error('Error:', error)
    );
  }

  applyFilters(): void {
    let filtered = [...this.tickets];

    if (this.filters.status) {
      filtered = filtered.filter(t => t.statut === this.filters.status);
    }
    if (this.filters.priority) {
      filtered = filtered.filter(t => t.priorite === this.filters.priority);
    }
    if (this.filters.category) {
      filtered = filtered.filter(t => t.categorie_nom === this.filters.category);
    }
    if (this.filters.search) {
      const search = this.filters.search.toLowerCase();
      filtered = filtered.filter(t =>
        t.titre.toLowerCase().includes(search) ||
        t.description.toLowerCase().includes(search)
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: any = a[this.filters.sortBy as keyof Ticket];
      let bValue: any = b[this.filters.sortBy as keyof Ticket];

      if (this.filters.sortBy === 'date_echeance_sla') {
        aValue = new Date(aValue || '9999-12-31');
        bValue = new Date(bValue || '9999-12-31');
      } else if (this.filters.sortBy === 'priorite') {
        const priorityOrder = { 'Basse': 1, 'Moyenne': 2, 'Haute': 3, 'Critique': 4 };
        aValue = priorityOrder[aValue as keyof typeof priorityOrder] || 0;
        bValue = priorityOrder[bValue as keyof typeof priorityOrder] || 0;
      }

      if (this.filters.sortOrder === 'DESC') {
        return bValue > aValue ? 1 : bValue < aValue ? -1 : 0;
      } else {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      }
    });

    this.filteredTickets = filtered;
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  onSortChange(): void {
    this.applyFilters();
  }

  openStatusModal(ticket: Ticket): void {
    this.selectedTicket = ticket;
    this.validNextStatuses = this.VALID_TRANSITIONS[ticket.statut] || [];
    const nextStatus = this.validNextStatuses.length > 0 ? this.validNextStatuses[0].value : '';
    this.statusUpdateForm.patchValue({
      status: nextStatus,
      resolutionNotes: ticket.notes_resolution || ''
    });
    this.showStatusModal = true;
    this.cdr.detectChanges();
  }

  closeStatusModal(): void {
    this.showStatusModal = false;
    this.selectedTicket = null;
    this.statusUpdateForm.reset();
  }

  updateStatus(): void {
    if (!this.selectedTicket || !this.statusUpdateForm.valid) return;

    const { status, resolutionNotes } = this.statusUpdateForm.value;

    // Prevent submission without resolution notes for RESOLU
    if (status === 'RESOLU' && (!resolutionNotes || resolutionNotes.trim() === '')) {
      this.notify.error('Les notes de résolution sont obligatoires pour le statut Résolu.');
      return;
    }

    this.technicianService.updateTicketStatus(this.selectedTicket.id, status, resolutionNotes).subscribe(
      () => {
        this.notify.success('Statut mis à jour avec succès !');
        this.closeStatusModal();
        this.loadAssignedTickets();
        this.loadDashboardStats();
      },
      (error: any) => {
        console.error('Error updating status:', error);
        this.notify.error(error.error?.error || 'Erreur lors de la mise à jour du statut.');
      }
    );
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'NOUVEAU':
        return 'bg-blue-100 text-blue-800';
      case 'ASSIGNE':
        return 'bg-purple-100 text-purple-800';
      case 'EN_COURS':
        return 'bg-orange-100 text-orange-800';
      case 'RESOLU':
        return 'bg-green-100 text-green-800';
      case 'FERME':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'Basse':
        return 'bg-gray-100 text-gray-800';
      case 'Moyenne':
        return 'bg-yellow-100 text-yellow-800';
      case 'Haute':
        return 'bg-red-100 text-red-800';
      case 'Critique':
        return 'bg-red-200 text-red-900';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getSLAStatus(ticket: Ticket): { status: string, class: string } {
    if (!ticket.date_echeance_sla) return { status: 'N/A', class: 'bg-gray-100 text-gray-800' };

    const now = new Date();
    const dueDate = new Date(ticket.date_echeance_sla);
    const diffHours = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours < 0) {
      return { status: 'EN RETARD', class: 'bg-red-100 text-red-800' };
    } else if (diffHours <= 24) {
      return { status: 'À RISQUE', class: 'bg-yellow-100 text-yellow-800' };
    } else {
      return { status: 'DANS LES TEMPS', class: 'bg-green-100 text-green-800' };
    }
  }

  getCountByStatus(status: string): number {
    return this.tickets.filter(t => t.statut === status).length;
  }

  canEscalate(ticket: Ticket): boolean {
    return ticket.priorite === 'Critique' && !ticket.escalade;
  }

  escalateTicket(ticket: Ticket): void {
    const reason = prompt('Please provide a reason for escalation:');
    if (!reason) return;

    this.technicianService.escalateTicket(ticket.id, reason).subscribe(
      () => {
        this.loadAssignedTickets();
        this.notify.success('Ticket escaladé avec succès !');
      },
      (error: any) => {
        console.error('Error escalating ticket:', error);
        this.notify.error('Erreur lors de l\'escalade du ticket.');
      }
    );
  }
}
