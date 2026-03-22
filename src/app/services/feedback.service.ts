import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private apiUrl = 'http://localhost:3000/api/feedback';

  constructor(private http: HttpClient) {}

  /** Employee: submit a feedback for a resolved ticket */
  submitFeedback(ticketId: number, note: number, commentaire?: string): Observable<any> {
    return this.http.post(this.apiUrl, { ticket_id: ticketId, note, commentaire });
  }

  /** Employee: list of resolved tickets with their feedback status */
  getMyTicketsFeedbackStatus(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/my-tickets`);
  }

  /** Admin: all feedbacks with full details */
  getAllFeedbacks(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  /** Admin: aggregated statistics */
  getFeedbackStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/stats`);
  }
}
