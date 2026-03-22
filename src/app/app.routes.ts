import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { HomeComponent } from './components/home/home.component';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { AdminStatisticsComponent } from './components/admin-statistics/admin-statistics.component';
import { AdminLogsComponent } from './components/admin-logs/admin-logs.component';
import { AdminFeedbackComponent } from './components/admin-feedback/admin-feedback.component';
import { TechnicianDashboardComponent } from './components/technician-dashboard/technician-dashboard.component';
import { EmployeeDashboardComponent } from './components/employee-dashboard/employee-dashboard.component';
import { TicketListComponent } from './components/ticket-list/ticket-list.component';
import { AdminGuard, TechnicianGuard, EmployeeGuard } from './services/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: HomeComponent
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'register',
    component: RegisterComponent
  },
  {
    path: 'dashboard',
    component: AdminDashboardComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'admin/statistics',
    component: AdminStatisticsComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'admin/logs',
    component: AdminLogsComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'admin/feedback',
    component: AdminFeedbackComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'technician',
    component: TechnicianDashboardComponent,
    canActivate: [TechnicianGuard]
  },
  {
    path: 'employee',
    component: EmployeeDashboardComponent,
    canActivate: [EmployeeGuard]
  },
  {
    path: 'tickets',
    component: TicketListComponent
  },
  {
    path: '**',
    redirectTo: ''
  }
];
