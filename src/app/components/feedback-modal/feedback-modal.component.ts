import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FeedbackService } from '../../services/feedback.service';

@Component({
  selector: 'app-feedback-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './feedback-modal.component.html',
  styleUrls: ['./feedback-modal.component.css']
})
export class FeedbackModalComponent implements OnInit {
  /** The resolved ticket to evaluate */
  @Input() ticket!: { id: number; titre: string };
  /** Emitted when the modal should close */
  @Output() close = new EventEmitter<boolean>(); // true = submitted

  form!: FormGroup;
  hoverStar  = 0;
  selectedStar = 0;
  isLoading  = false;
  error      = '';
  success    = false;

  readonly labels: Record<number, string> = {
    1: 'Très insatisfait',
    2: 'Insatisfait',
    3: 'Neutre',
    4: 'Satisfait',
    5: 'Très satisfait'
  };

  readonly colors: Record<number, string> = {
    1: 'text-red-500',
    2: 'text-orange-500',
    3: 'text-yellow-500',
    4: 'text-teal-500',
    5: 'text-emerald-500'
  };

  constructor(private fb: FormBuilder, private feedbackService: FeedbackService) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      note:        [null, [Validators.required, Validators.min(1), Validators.max(5)]],
      commentaire: ['']
    });
  }

  setStar(star: number): void {
    this.selectedStar = star;
    this.form.get('note')!.setValue(star);
  }

  get ratingLabel(): string {
    return this.selectedStar ? this.labels[this.selectedStar] : '';
  }

  get ratingColor(): string {
    return this.selectedStar ? this.colors[this.selectedStar] : 'text-gray-400';
  }

  submit(): void {
    if (this.form.invalid || this.selectedStar === 0) {
      this.error = 'Veuillez sélectionner une note avant de soumettre.';
      return;
    }
    this.isLoading = true;
    this.error = '';

    const { note, commentaire } = this.form.value;

    this.feedbackService.submitFeedback(this.ticket.id, note, commentaire).subscribe({
      next: () => {
        this.isLoading = false;
        this.success   = true;
        setTimeout(() => this.close.emit(true), 1800);
      },
      error: (err) => {
        this.isLoading = false;
        this.error = err.error?.error || 'Erreur lors de l\'envoi. Veuillez réessayer.';
      }
    });
  }

  dismiss(): void {
    this.close.emit(false);
  }
}
