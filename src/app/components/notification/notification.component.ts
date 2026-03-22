import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { NotificationService, Toast, ConfirmDialog } from '../../services/notification.service';

@Component({
  selector: 'app-notification',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Toast Notifications -->
    <div class="fixed top-4 right-4 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      @for (toast of toasts; track toast.id) {
        <div class="pointer-events-auto animate-slide-in rounded-xl shadow-lg border-2 px-5 py-4 flex items-start gap-3 transition-all"
             [ngClass]="{
               'bg-emerald-50 border-emerald-300 text-emerald-800': toast.type === 'success',
               'bg-red-50 border-red-300 text-red-800': toast.type === 'error',
               'bg-amber-50 border-amber-300 text-amber-800': toast.type === 'warning',
               'bg-blue-50 border-blue-300 text-blue-800': toast.type === 'info'
             }">
          <!-- Icon -->
          <div class="flex-shrink-0 mt-0.5">
            @if (toast.type === 'success') {
              <svg class="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
              </svg>
            } @else if (toast.type === 'error') {
              <svg class="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            } @else if (toast.type === 'warning') {
              <svg class="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/>
              </svg>
            } @else {
              <svg class="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            }
          </div>
          <!-- Message -->
          <p class="text-sm font-semibold flex-1">{{ toast.message }}</p>
          <!-- Close button -->
          <button (click)="dismiss(toast.id)" class="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
      }
    </div>

    <!-- Confirm Dialog Overlay -->
    @if (confirmDialog) {
      <div class="fixed inset-0 bg-black/40 z-[10000] flex items-center justify-center p-4" (click)="onCancel()">
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full border-2 border-gray-200 overflow-hidden animate-scale-in"
             (click)="$event.stopPropagation()">
          <!-- Header -->
          <div class="px-6 py-5 flex items-start gap-4">
            <div class="flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center"
                 [ngClass]="{
                   'bg-red-100': confirmDialog.type === 'danger',
                   'bg-amber-100': confirmDialog.type === 'warning',
                   'bg-blue-100': confirmDialog.type === 'info' || !confirmDialog.type
                 }">
              @if (confirmDialog.type === 'danger') {
                <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/>
                </svg>
              } @else if (confirmDialog.type === 'warning') {
                <svg class="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/>
                </svg>
              } @else {
                <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              }
            </div>
            <div>
              <h3 class="text-lg font-bold text-gray-900">{{ confirmDialog.title }}</h3>
              <p class="text-sm text-gray-600 mt-1">{{ confirmDialog.message }}</p>
            </div>
          </div>
          <!-- Actions -->
          <div class="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
            <button (click)="onCancel()"
                    class="px-5 py-2.5 text-sm font-bold text-gray-700 bg-white border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors">
              {{ confirmDialog.cancelText || 'Annuler' }}
            </button>
            <button (click)="onConfirm()"
                    class="px-5 py-2.5 text-sm font-bold text-white rounded-xl transition-colors shadow-sm"
                    [ngClass]="{
                      'bg-red-500 hover:bg-red-600 border-2 border-red-600': confirmDialog.type === 'danger',
                      'bg-amber-500 hover:bg-amber-600 border-2 border-amber-600': confirmDialog.type === 'warning',
                      'bg-teal-500 hover:bg-teal-600 border-2 border-teal-600': confirmDialog.type === 'info' || !confirmDialog.type
                    }">
              {{ confirmDialog.confirmText || 'Confirmer' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(100%); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.9); }
      to { opacity: 1; transform: scale(1); }
    }
    .animate-slide-in {
      animation: slideIn 0.3s ease-out;
    }
    .animate-scale-in {
      animation: scaleIn 0.2s ease-out;
    }
  `]
})
export class NotificationComponent implements OnInit, OnDestroy {
  toasts: Toast[] = [];
  confirmDialog: ConfirmDialog | null = null;

  private toastSub!: Subscription;
  private confirmSub!: Subscription;

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    this.toastSub = this.notificationService.toasts$.subscribe(toasts => {
      this.toasts = toasts;
    });
    this.confirmSub = this.notificationService.confirm$.subscribe(dialog => {
      this.confirmDialog = dialog;
    });
  }

  ngOnDestroy(): void {
    this.toastSub?.unsubscribe();
    this.confirmSub?.unsubscribe();
  }

  dismiss(id: number): void {
    this.notificationService.removeToast(id);
  }

  onConfirm(): void {
    this.confirmDialog = null;
    this.notificationService.respondToConfirm(true);
  }

  onCancel(): void {
    this.confirmDialog = null;
    this.notificationService.respondToConfirm(false);
  }
}
