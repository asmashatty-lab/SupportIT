import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css']
})
export class TopbarComponent implements OnInit {
  user: any = null;
  photoUrl = '';
  menuOpen = false;

  constructor(public auth: AuthService, private router: Router, private notify: NotificationService) {}

  ngOnInit(): void {
    this.user = this.auth.getUser();
    if (this.user?.photo_profil) {
      this.photoUrl = this.auth.getPhotoUrl(this.user.photo_profil);
    }
    // Fetch latest profile data from server
    if (this.user) {
      this.auth.getMe().subscribe({
        next: (me) => {
          if (me?.photo_profil) {
            this.photoUrl = this.auth.getPhotoUrl(me.photo_profil);
            this.auth.updateUser({ photo_profil: me.photo_profil });
          }
          if (me?.prenom) this.user.prenom = me.prenom;
          if (me?.nom) this.user.nom = me.nom;
        },
        error: () => {}
      });
    }
  }

  get initials(): string {
    if (!this.user) return '?';
    return ((this.user.prenom?.[0] || '') + (this.user.nom?.[0] || '')).toUpperCase();
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];

    this.auth.uploadPhoto(file).subscribe({
      next: (res) => {
        this.photoUrl = this.auth.getPhotoUrl(res.photo_profil);
        this.auth.updateUser({ photo_profil: res.photo_profil });
        this.menuOpen = false;
      },
      error: () => this.notify.error('Erreur lors de l\'upload de la photo.')
    });
  }

  logout(): void {
    this.auth.logout();
    this.user = null;
    this.photoUrl = '';
    this.menuOpen = false;
    this.router.navigate(['/login']);
  }
}
