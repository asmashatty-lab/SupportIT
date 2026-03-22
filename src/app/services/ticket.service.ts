import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private apiUrl = 'http://localhost:3000/api/ticket';

  constructor(private http: HttpClient) {}

  createTicket(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  getAllTickets(filters?: any): Observable<any> {
    let url = this.apiUrl;
    if (filters) {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.category) params.append('category', filters.category);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.assignedTo) params.append('assignedTo', filters.assignedTo);
      if (filters.search) params.append('search', filters.search);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
      if (params.toString()) {
        url += '?' + params.toString();
      }
    }
    return this.http.get(url);
  }

  getMyTickets(): Observable<any> {
    return this.http.get(`${this.apiUrl}/my-tickets`);
  }

  getTicketById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  updateTicketStatus(id: string, status: string, resolutionNotes?: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/status`, { status, resolutionNotes });
  }

  assignTicket(id: string, assignedTo: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}/assign`, { assignedTo });
  }

  escalateTicket(id: string, reason: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/escalate`, { reason });
  }

  getDashboardStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/stats`);
  }

  deleteTicket(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
