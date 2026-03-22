import { Component, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../services/admin.service';
import { NotificationService } from '../../services/notification.service';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-admin-statistics',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  templateUrl: './admin-statistics.component.html',
  styleUrls: ['./admin-statistics.component.css']
})
export class AdminStatisticsComponent implements OnInit, AfterViewInit {
  stats = {
    total: 0,
    nouveau: 0,
    assigne: 0,
    enCours: 0,
    resolu: 0
  };

  technicians: any[] = [];
  topTechnician: any = null;
  topLoading: boolean = true;
  topError: string | null = null;
  monthlyStats: any[] = [];
  performanceKPI: any = null;

  // Data table
  tableSearch = '';
  sortColumn = 'ticketsResolved';
  sortAsc = false;
  currentPage = 1;
  pageSize = 5;

  get filteredTechnicians(): any[] {
    let rows = this.technicians.filter(t =>
      `${t.prenom} ${t.nom} ${t.email} ${t.departement || ''}`
        .toLowerCase()
        .includes(this.tableSearch.toLowerCase())
    );
    rows = [...rows].sort((a, b) => {
      const va = a[this.sortColumn] ?? 0;
      const vb = b[this.sortColumn] ?? 0;
      if (typeof va === 'string') return this.sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return this.sortAsc ? va - vb : vb - va;
    });
    return rows;
  }

  get pagedTechnicians(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredTechnicians.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredTechnicians.length / this.pageSize));
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  sortBy(col: string): void {
    if (this.sortColumn === col) {
      this.sortAsc = !this.sortAsc;
    } else {
      this.sortColumn = col;
      this.sortAsc = false;
    }
    this.currentPage = 1;
  }

  onSearchChange(): void {
    this.currentPage = 1;
  }

  get pageEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredTechnicians.length);
  }

  @ViewChild('performanceChart') performanceChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('monthlyChart') monthlyChartRef!: ElementRef<HTMLCanvasElement>;
  private performanceChart: any = null;
  private monthlyChart: any = null;

  constructor(private adminService: AdminService, private notify: NotificationService) {}

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.createCharts();
    }, 1000);
  }

  ngOnInit(): void {
    this.loadStats();
    this.loadTechnicians();
    this.loadMonthlyStats();
    this.loadPerformanceKPI();
    this.calculateTopTechnician();
  }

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
      },
      (error: any) => { /* handled silently */ }
    );
  }

  loadTechnicians(): void {
    this.adminService.getTechniciansStats().subscribe(
      (data: any) => {
        this.technicians = data;
        this.calculateTopTechnician();
      },
      (error: any) => { /* handled silently */ }
    );
  }

  loadMonthlyStats(): void {
    this.adminService.getMonthlyStats().subscribe(
      (data: any) => {
        this.monthlyStats = data;
        // Recréer les graphiques quand les données arrivent
        this.recreateCharts();
      },
      () => {
        this.monthlyStats = [];
      }
    );
  }

  loadPerformanceKPI(): void {
    this.adminService.getPerformanceKPI().subscribe(
      (data: any) => {
        this.performanceKPI = data;
        this.recreateCharts();
      },
      () => {}
    );
  }

  private async recreateCharts() {
    // Only recreate when both datasets are loaded
    if (!this.performanceKPI || !this.monthlyStats.length) return;
    try {
      const { Chart } = await import('chart.js/auto');
      this.createPerformanceChart(Chart);
      this.createMonthlyChart(Chart);
    } catch (err) {
      console.error('Chart.js load error', err);
    }
  }

  calculateTopTechnician(): void {
    this.topLoading = true;
    this.topError = null;
    this.topTechnician = null;

    this.adminService.getTopPerformer().subscribe(
      (data: any) => {
        if (data && data.technician) {
          this.topTechnician = {
            ...data.technician,
            ...data.metrics
          };
        } else if (data && data.message) {
          this.topError = data.message;
        } else {
          this.topError = 'Aucun technicien trouvé';
        }
        this.topLoading = false;
      },
      (error: any) => {
        this.topLoading = false;
        if (error?.error?.error) {
          this.topError = error.error.error;
        } else if (error?.message) {
          this.topError = error.message;
        } else {
          this.topError = 'Erreur lors du chargement du technicien du mois';
        }
      }
    );
  }

  private async createCharts() {
    try {
      const { Chart } = await import('chart.js/auto');
      this.createPerformanceChart(Chart);
      this.createMonthlyChart(Chart);
    } catch (err) {
      console.error('Chart.js load error', err);
    }
  }

  private createPerformanceChart(Chart: any) {
    const canvas = this.performanceChartRef?.nativeElement;
    if (!canvas || !this.performanceKPI) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (this.performanceChart) {
      this.performanceChart.destroy();
    }

    const kpi = this.performanceKPI;
    // Calculer des scores réalistes à partir des vrais KPI
    const tauxResolution = Math.min(kpi.taux_resolution || 0, 100);
    const tempsReponse = Math.max(0, 100 - (kpi.temps_moyen_reponse || 0) * 2); // Plus bas = meilleur
    const respectSLA = Math.min(kpi.taux_sla || 0, 100);
    const faibleEscalade = Math.max(0, 100 - (kpi.taux_escalade || 0) * 5); // Moins d'escalade = meilleur
    const efficacite = kpi.total > 0
      ? Math.min(Math.round(((kpi.critique + kpi.haute) / kpi.total) * 50 + tauxResolution * 0.5), 100)
      : 0;

    this.performanceChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: [
          `Résolution (${tauxResolution}%)`,
          `Respect SLA (${respectSLA}%)`,
          'Temps de réponse',
          'Faible escalade',
          'Efficacité'
        ],
        datasets: [{
          label: 'Performance réelle',
          data: [tauxResolution, respectSLA, tempsReponse, faibleEscalade, efficacite],
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: 'rgba(59, 130, 246, 1)',
          borderWidth: 2,
          pointBackgroundColor: 'rgba(59, 130, 246, 1)',
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          r: {
            beginAtZero: true,
            max: 100,
            ticks: {
              stepSize: 20
            }
          }
        }
      }
    });
  }

  private createMonthlyChart(Chart: any) {
    const canvas = this.monthlyChartRef?.nativeElement;
    if (!canvas || !this.monthlyStats.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (this.monthlyChart) {
      this.monthlyChart.destroy();
    }

    this.monthlyChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: this.monthlyStats.map(s => s.mois_label),
        datasets: [
          {
            label: 'Tickets créés',
            data: this.monthlyStats.map(s => s.tickets_crees),
            borderColor: 'rgba(59, 130, 246, 1)',
            backgroundColor: 'rgba(59, 130, 246, 0.08)',
            tension: 0.4,
            fill: true,
            borderWidth: 2
          },
          {
            label: 'Tickets résolus',
            data: this.monthlyStats.map(s => s.tickets_resolus),
            borderColor: 'rgba(34, 197, 94, 1)',
            backgroundColor: 'rgba(34, 197, 94, 0.08)',
            tension: 0.4,
            fill: true,
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { usePointStyle: true, pointStyle: 'circle', font: { size: 11, weight: 'bold' } }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1 }
          }
        }
      }
    });
  }

  awardBonus(technician: any): void {
    const amount = 500; // Montant fixe pour la prime du mois
    const reason = 'Prime du technicien du mois - Performance exceptionnelle';

    this.adminService.awardBonus(technician.id, amount, reason).subscribe(
      (response: any) => {
        // Afficher le message de succès
        this.notify.success(response.message);
        // Recharger les statistiques après attribution de la prime
        this.loadTechnicians();
        this.calculateTopTechnician();
      },
      (error: any) => {
        console.error('Erreur lors de l\'attribution de la prime:', error);
        this.notify.error('Erreur lors de l\'attribution de la prime.');
      }
    );
  }

  formatResponseTime(hours: number | null): string {
    if (!hours || hours === 0) return '0h';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m > 0 ? `${h}h${m}m` : `${h}h`;
  }
}