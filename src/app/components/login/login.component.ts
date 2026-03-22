import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  message = '';
  isLoading = false;

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.pattern(/^[^@]+@(alight\.eu|615v2s\.onmicrosoft\.com)$/)]],
    password: ['', [Validators.required]]
  });

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {}

  onSubmit() {
    if (this.loginForm.invalid) {
      this.message = "Tous les champs sont obligatoires.";
      return;
    }

    const email = this.loginForm.value.email || '';
    const password = this.loginForm.value.password || '';

    this.message = '';
    this.isLoading = true;

    this.http.post<any>('http://localhost:3000/api/auth/login', {
      email,
      password
    }).pipe(
      finalize(() => {
        this.isLoading = false;
      })
    ).subscribe({
      next: (res) => {
        localStorage.clear();
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));

        setTimeout(() => {
          const role = res.user?.role?.toLowerCase() || 'admin';
          if (role === 'technicien' || role === 'technician') {
            this.router.navigate(['/technician']);
          } else if (role === 'employe' || role === 'employee') {
            this.router.navigate(['/employee']);
          } else {
            this.router.navigate(['/dashboard']);
          }
        }, 100);
      },
      error: (err) => {
        this.message = err?.error?.message || "Erreur de connexion";
      }
    });
  }
}