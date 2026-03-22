import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';

export interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

export interface ConfirmDialog {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private toasts: Toast[] = [];
  private toastsSubject = new Subject<Toast[]>();
  private nextId = 0;

  // Confirm dialog
  private confirmSubject = new Subject<ConfirmDialog>();
  private confirmResponseSubject = new Subject<boolean>();

  get toasts$(): Observable<Toast[]> {
    return this.toastsSubject.asObservable();
  }

  get confirm$(): Observable<ConfirmDialog> {
    return this.confirmSubject.asObservable();
  }

  success(message: string, duration = 3500): void {
    this.addToast(message, 'success', duration);
  }

  error(message: string, duration = 5000): void {
    this.addToast(message, 'error', duration);
  }

  warning(message: string, duration = 4000): void {
    this.addToast(message, 'warning', duration);
  }

  info(message: string, duration = 3500): void {
    this.addToast(message, 'info', duration);
  }

  private addToast(message: string, type: Toast['type'], duration: number): void {
    const toast: Toast = { id: this.nextId++, message, type, duration };
    this.toasts.push(toast);
    this.toastsSubject.next([...this.toasts]);

    setTimeout(() => this.removeToast(toast.id), duration);
  }

  removeToast(id: number): void {
    this.toasts = this.toasts.filter(t => t.id !== id);
    this.toastsSubject.next([...this.toasts]);
  }

  /**
   * Show a confirm dialog and return a Promise<boolean>
   */
  confirm(options: ConfirmDialog): Promise<boolean> {
    this.confirmSubject.next(options);
    return new Promise<boolean>((resolve) => {
      const sub = this.confirmResponseSubject.subscribe((result) => {
        sub.unsubscribe();
        resolve(result);
      });
    });
  }

  /** Called by the confirm dialog component */
  respondToConfirm(result: boolean): void {
    this.confirmResponseSubject.next(result);
  }
}
