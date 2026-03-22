import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../services/admin.service';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-admin-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  templateUrl: './admin-logs.component.html',
  styleUrls: ['./admin-logs.component.css']
})
export class AdminLogsComponent implements OnInit {
  logs: any[] = [];
  filteredLogs: any[] = [];
  logSearchTerm = '';
  logActionFilter = '';
  logSourceFilter = '';
  logSortColumn = 'date_creation';
  logSortDirection: 'asc' | 'desc' = 'desc';
  logCurrentPage = 1;
  logPageSize = 20;
  logTotalPages = 1;

  constructor(
    private adminService: AdminService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.adminService.getLogs().subscribe(
      (data: any) => {
        this.logs = data;
        this.filterLogs();
      },
      (error: any) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        }
      }
    );
  }

  filterLogs(): void {
    let result = [...this.logs];

    if (this.logSearchTerm) {
      const term = this.logSearchTerm.toLowerCase();
      result = result.filter(log =>
        (log.action || '').toLowerCase().includes(term) ||
        (log.description || '').toLowerCase().includes(term) ||
        (log.ticket_titre || '').toLowerCase().includes(term) ||
        (log.utilisateur_prenom || '').toLowerCase().includes(term) ||
        (log.utilisateur_nom || '').toLowerCase().includes(term) ||
        (log.utilisateur_email || '').toLowerCase().includes(term) ||
        (log.ancienne_valeur || '').toLowerCase().includes(term) ||
        (log.nouvelle_valeur || '').toLowerCase().includes(term)
      );
    }

    if (this.logActionFilter) {
      result = result.filter(log => log.action === this.logActionFilter);
    }

    if (this.logSourceFilter) {
      result = result.filter(log => log.source === this.logSourceFilter);
    }

    result.sort((a, b) => {
      let valA = a[this.logSortColumn];
      let valB = b[this.logSortColumn];
      if (this.logSortColumn === 'date_creation') {
        valA = new Date(valA).getTime();
        valB = new Date(valB).getTime();
      } else {
        valA = (valA || '').toString().toLowerCase();
        valB = (valB || '').toString().toLowerCase();
      }
      const cmp = valA > valB ? 1 : valA < valB ? -1 : 0;
      return this.logSortDirection === 'asc' ? cmp : -cmp;
    });

    this.logTotalPages = Math.max(1, Math.ceil(result.length / this.logPageSize));
    if (this.logCurrentPage > this.logTotalPages) this.logCurrentPage = 1;

    const start = (this.logCurrentPage - 1) * this.logPageSize;
    this.filteredLogs = result.slice(start, start + this.logPageSize);
  }

  sortLogs(column: string): void {
    if (this.logSortColumn === column) {
      this.logSortDirection = this.logSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.logSortColumn = column;
      this.logSortDirection = 'desc';
    }
    this.filterLogs();
  }

  logPrevPage(): void {
    if (this.logCurrentPage > 1) {
      this.logCurrentPage--;
      this.filterLogs();
    }
  }

  logNextPage(): void {
    if (this.logCurrentPage < this.logTotalPages) {
      this.logCurrentPage++;
      this.filterLogs();
    }
  }

  getUniqueLogActions(): string[] {
    return [...new Set(this.logs.map(l => l.action))].sort();
  }

  getLogActionBadgeClass(action: string): string {
    const a = action?.toLowerCase() || '';
    if (a.includes('creat') || a.includes('ajout') || a.includes('nouveau')) return 'text-success bg-success-subtle border border-success-subtle';
    if (a.includes('assign') || a.includes('affect')) return 'text-primary bg-primary-subtle border border-primary-subtle';
    if (a.includes('modif') || a.includes('updat') || a.includes('chang')) return 'text-warning bg-warning-subtle border border-warning-subtle';
    if (a.includes('suppr') || a.includes('delet')) return 'text-danger bg-danger-subtle border border-danger-subtle';
    if (a.includes('resol') || a.includes('ferme') || a.includes('clos')) return 'text-success bg-success-subtle border border-success-subtle';
    if (a.includes('escal')) return 'text-warning bg-warning-subtle border border-warning-subtle';
    if (a.includes('login') || a.includes('connex') || a.includes('auth')) return 'text-secondary bg-secondary-subtle border border-secondary-subtle';
    return 'text-secondary bg-light border border-secondary-subtle';
  }

  getSourceBadgeClass(source: string): string {
    return source === 'ticket_activity'
      ? 'text-primary bg-primary-subtle border border-primary-subtle'
      : 'text-secondary bg-secondary-subtle border border-secondary-subtle';
  }

  getSourceLabel(source: string): string {
    return source === 'ticket_activity' ? 'Activité Ticket' : 'Log Système';
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }
}
