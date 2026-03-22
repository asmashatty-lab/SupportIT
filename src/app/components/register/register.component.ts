import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  message = '';
  isSuccess = false;
  isLoading = false;
  step = 1;

  selectedFile: File | null = null;
  photoPreview: string | null = null;

  registerForm = this.fb.group({
    prenom:    ['', [Validators.required]],
    nom:       ['', [Validators.required]],
    email:     ['', [Validators.required, Validators.email, Validators.pattern(/^[^@]+@(alight\.eu|615v2s\.onmicrosoft\.com)$/)]],
    password:  ['', [Validators.required, Validators.minLength(6)]],
    telephone: ['']
  });

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {}

  nextStep(): void {
    const step1Controls = ['prenom', 'nom', 'email', 'password'];
    step1Controls.forEach(c => this.registerForm.get(c)?.markAsTouched());
    const allValid = step1Controls.every(c => this.registerForm.get(c)?.valid);
    if (allValid) this.step = 2;
  }

  prevStep(): void {
    this.step = 1;
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.selectedFile = input.files[0];
    const reader = new FileReader();
    reader.onload = () => this.photoPreview = reader.result as string;
    reader.readAsDataURL(this.selectedFile);
  }

  removePhoto(): void {
    this.selectedFile = null;
    this.photoPreview = null;
  }

  onSubmit() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.message = '';

    this.http.post<any>('http://localhost:3000/api/auth/register', this.registerForm.value)
      .subscribe({
        next: (res) => {
          localStorage.clear();
          localStorage.setItem('token', res.token);
          localStorage.setItem('user', JSON.stringify(res.user));

          if (this.selectedFile) {
            const formData = new FormData();
            formData.append('photo', this.selectedFile);
            this.http.post<any>('http://localhost:3000/api/auth/upload-photo', formData, {
              headers: new HttpHeaders({ 'Authorization': `Bearer ${res.token}` })
            }).subscribe({
              next: (photoRes) => {
                const user = res.user;
                user.photo_profil = photoRes.photo_profil;
                localStorage.setItem('user', JSON.stringify(user));
                this.done(res.user.prenom);
              },
              error: () => this.done(res.user.prenom)
            });
          } else {
            this.done(res.user.prenom);
          }
        },
        error: (err) => {
          this.isLoading = false;
          this.message = err?.error?.message || 'Erreur lors de la création du compte.';
        }
      });
  }

  private done(prenom: string): void {
    this.isLoading = false;
    this.isSuccess = true;
    this.message = `Compte créé avec succès. Bienvenue ${prenom}`;
    setTimeout(() => this.router.navigate(['/employee']), 1800);
  }
}
