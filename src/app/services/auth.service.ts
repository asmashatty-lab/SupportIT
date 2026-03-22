import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/auth';
  private baseUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  login(email: string, password: string) {
    return this.http.post<any>(`${this.apiUrl}/login`, { email, password });
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  getUser(): any {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  updateUser(data: any): void {
    const user = this.getUser();
    if (user) {
      Object.assign(user, data);
      localStorage.setItem('user', JSON.stringify(user));
    }
  }

  getRole(): string {
    const user = this.getUser();
    return user?.role?.toLowerCase() || '';
  }

  isAdmin(): boolean {
    return this.getRole() === 'admin';
  }

  isTechnician(): boolean {
    return this.getRole() === 'technicien' || this.getRole() === 'technician';
  }

  isEmployee(): boolean {
    return this.getRole() === 'employe' || this.getRole() === 'employee';
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  // Photo de profil
  uploadPhoto(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('photo', file);
    return this.http.post<any>(`${this.apiUrl}/upload-photo`, formData);
  }

  getPhotoUrl(path: string | null): string {
    if (!path) return '';
    return `${this.baseUrl}${path}`;
  }

  getMe(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/me`);
  }
}