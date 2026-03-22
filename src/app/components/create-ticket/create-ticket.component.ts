import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TicketService } from '../../services/ticket.service';

// Composant de création de ticket
// Permet aux employés de créer un nouveau ticket de support IT
@Component({
  selector: 'app-create-ticket',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-ticket.component.html',
  styleUrls: ['./create-ticket.component.css']
})
export class CreateTicketComponent implements OnInit {
  // Formulaire pour créer un ticket
  ticketForm: FormGroup;
  // Indicateurs d'état
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private ticketService: TicketService
  ) {
    // Initialiser le formulaire avec validation
    this.ticketForm = this.fb.group({
      titre: ['', Validators.required],
      categorie_id: ['', Validators.required],
      type_panne: [''],
      priorite: ['Moyenne'],
      description: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    // Initialisation si nécessaire
  }

  // Vérifier si un champ du formulaire est invalide
  isFieldInvalid(fieldName: string): boolean {
    const field = this.ticketForm.get(fieldName);
    return !!(field && field.hasError('required') && (field.dirty || field.touched));
  }

  // Soumettre le formulaire et créer un ticket
  onSubmit(): void {
    if (!this.ticketForm.valid) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formData = this.ticketForm.value;

    this.ticketService.createTicket(formData).subscribe(
      (response: any) => {
        this.isLoading = false;
        // Show success message with auto-assignment details
        if (response.autoAssignedTechnicianName) {
          this.successMessage = `Ticket créé! Assigné à ${response.autoAssignedTechnicianName} qui a été notifié par email.`;
        } else {
          this.successMessage = 'Ticket créé avec succès! Il sera assigné à un technicien dès que possible.';
        }
        // Reset form
        this.ticketForm.reset({ priorite: 'Moyenne' });
        
        // Hide message after 5 seconds
        setTimeout(() => this.successMessage = '', 5000);
      },
      (error: any) => {
        this.isLoading = false;
        // Afficher l'erreur
        this.errorMessage = error.error?.error || 'Erreur lors de la création du ticket';
      }
    );
  }

  // Obtenir les types de pannes basé sur la catégorie
  getIssueTypes(categorieId: string): string[] {
    const issueTypesMap: { [key: string]: string[] } = {
      '1': [
        'Problème SharePoint',
        'Problème OneDrive',
        'Problème Teams',
        'Problème Outlook',
        'Problème Power Apps',
        'Problème Power Automate'
      ],
      '2': [
        'Mot de passe oublié',
        'Compte bloqué',
        'Accès refusé'
      ],
      '3': [
        'Pas de connexion Internet',
        'Connexion lente',
        'Problème VPN'
      ],
      '4': [
        'Application ne démarre pas',
        'Bug fonctionnel',
        'Bug d\'affichage',
        'Performance lente',
        'Crash application',
        'Erreur de déploiement'
      ],
      '5': [
        'Panne imprimante',
        'Écran noir',
        'PC ne démarre pas',
        'PC lent',
        'Clavier HS',
        'Souris HS'
      ]
    };
    return issueTypesMap[categorieId] || ['Autre'];
  }
}
