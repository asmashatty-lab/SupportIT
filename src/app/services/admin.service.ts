import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private apiUrl = 'http://localhost:3000/api/admin';

  constructor(private http: HttpClient) {}

  getDashboardStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/stats`);
  }

  getAllTickets(): Observable<any> {
    return this.http.get(`${this.apiUrl}/tickets`);
  }

  deleteTicket(ticketId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/tickets/${ticketId}`);
  }

  updateTicketPriority(ticketId: string, priority: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/tickets/${ticketId}/priority`, { priority });
  }

  assignTicket(ticketId: string, technicianId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/tickets/${ticketId}/assign`, { technicianId });
  }

  getAllTechnicians(): Observable<any> {
    return this.http.get(`${this.apiUrl}/technicians`);
  }

  getTechniciansForCategory(category: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/technicians/for-category/${encodeURIComponent(category)}`);
  }

  createTechnician(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/technicians`, data);
  }

  updateTechnician(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/technicians/${id}`, data);
  }

  deleteTechnician(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/technicians/${id}`);
  }

  getTechniciansStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/technicians/stats`);
  }

  getTechniciansByCategory(): Observable<any> {
    return this.http.get(`${this.apiUrl}/technicians/by-category`);
  }

  getTopPerformer(): Observable<any> {
    return this.http.get(`${this.apiUrl}/technicians/top-performer`);
  }

  awardBonus(technicianId: string, amount: number, reason: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/technicians/${technicianId}/bonus`, { amount, reason });
  }

  getLogs(): Observable<any> {
    return this.http.get(`${this.apiUrl}/logs`);
  }

  getMonthlyStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/stats/monthly`);
  }

  getPerformanceKPI(): Observable<any> {
    return this.http.get(`${this.apiUrl}/stats/performance`);
  }

  getSpecialites(): Observable<any> {
    return this.http.get(`${this.apiUrl}/specialites`);
  }
}
