import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { FeedbackService } from '../../services/feedback.service';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-admin-feedback',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TopbarComponent],
  templateUrl: './admin-feedback.component.html',
  styleUrls: ['./admin-feedback.component.css']
})
export class AdminFeedbackComponent implements OnInit {
  stats: any     = null;
  feedbacks: any[] = [];
  isLoading      = true;
  error          = '';

  // Table filters
  searchText = '';
  filterNote = 0; // 0 = all

  get filteredFeedbacks(): any[] {
    return this.feedbacks.filter(f => {
      const matchText = !this.searchText ||
        `${f.employe_prenom} ${f.employe_nom} ${f.ticket_titre} ${f.categorie} ${f.commentaire || ''}`
          .toLowerCase()
          .includes(this.searchText.toLowerCase());
      const matchNote = this.filterNote === 0 || f.note === this.filterNote;
      return matchText && matchNote;
    });
  }

  get averageLabel(): string {
    const avg = this.stats?.overall?.moyenne_generale;
    if (!avg) return '—';
    if (avg >= 4.5) return 'Excellent';
    if (avg >= 3.5) return 'Bon';
    if (avg >= 2.5) return 'Moyen';
    return 'À améliorer';
  }

  get averageColor(): string {
    const avg = this.stats?.overall?.moyenne_generale;
    if (!avg) return 'text-muted';
    if (avg >= 4.5) return 'text-success';
    if (avg >= 3.5) return 'text-teal';
    if (avg >= 2.5) return 'text-warning';
    return 'text-danger';
  }

  get satisfactionRate(): number {
    const o = this.stats?.overall;
    if (!o || !o.total_feedbacks) return 0;
    return Math.round(((o.note_4 + o.note_5) / o.total_feedbacks) * 100);
  }

  /** Percentage for each star (for the progress bars) */
  starPercent(star: number): number {
    const o = this.stats?.overall;
    if (!o || !o.total_feedbacks) return 0;
    const key = `note_${star}` as keyof typeof o;
    return Math.round((o[key] / o.total_feedbacks) * 100);
  }

  starCount(star: number): number {
    const o = this.stats?.overall;
    if (!o) return 0;
    const key = `note_${star}` as keyof typeof o;
    return o[key] || 0;
  }

  stars(n: number): number[] {
    return Array.from({ length: n }, (_, i) => i + 1);
  }

  noteColor(note: number): string {
    const map: Record<number, string> = {
      1: 'text-danger bg-danger-subtle',
      2: 'text-warning bg-warning-subtle',
      3: 'text-secondary bg-light',
      4: 'text-success bg-success-subtle',
      5: 'text-success bg-success-subtle'
    };
    return map[note] || 'text-secondary bg-light';
  }

  noteLabel(note: number): string {
    const map: Record<number, string> = {
      1: 'Très insatisfait',
      2: 'Insatisfait',
      3: 'Neutre',
      4: 'Satisfait',
      5: 'Très satisfait'
    };
    return map[note] || '';
  }

  constructor(private feedbackService: FeedbackService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.error     = '';
    let done       = 0;
    const finish   = () => { if (++done === 2) this.isLoading = false; };

    this.feedbackService.getFeedbackStats().subscribe({
      next: (data) => { this.stats = data; finish(); },
      error: (err)  => { this.error = err.error?.error || 'Erreur chargement statistiques.'; finish(); }
    });

    this.feedbackService.getAllFeedbacks().subscribe({
      next: (data) => { this.feedbacks = data; finish(); },
      error: (err)  => { this.error = err.error?.error || 'Erreur chargement feedbacks.'; finish(); }
    });
  }
}
