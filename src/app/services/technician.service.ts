import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TechnicianService {
  private apiUrl = 'http://localhost:3000/api/technician';

  constructor(private http: HttpClient) {}

  getAssignedTickets(filters?: any): Observable<any> {
    let url = `${this.apiUrl}/assigned`;
    if (filters) {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.category) params.append('category', filters.category);
      if (filters.search) params.append('search', filters.search);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
      if (params.toString()) {
        url += '?' + params.toString();
      }
    }
    return this.http.get(url);
  }

  updateTicketStatus(ticketId: number, status: string, resolutionNotes?: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${ticketId}/status`, { status, resolutionNotes });
  }

  reassignTicket(ticketId: number, newTechnicianId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/${ticketId}/reassign`, { newTechnicianId });
  }

  escalateTicket(ticketId: number, reason: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${ticketId}/escalate`, { reason });
  }

  getDashboardStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/stats`);
  }
}
