import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {

  stats = {
    total: 0,
    resolved: 0,
    resolutionRate: 0,
    avgResponseTime: 0,
    technicians: 0
  };
  statsLoaded = false;

  constructor(private router: Router, private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>('http://localhost:3000/api/public/stats').subscribe({
      next: (data) => {
        this.stats = data;
        this.statsLoaded = true;
      },
      error: () => { this.statsLoaded = true; }
    });
  }

  navigateToLogin() {
    this.router.navigate(['/login']);
  }

  navigateToDashboard() {
    this.router.navigate(['/dashboard']);
  }
}