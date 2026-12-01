import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { MsalService } from '@azure/msal-angular';
import { filter } from 'rxjs';
import { currentRoles } from './core/role.guard';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="layout" [class.bare]="bare()">
      <aside class="rail" *ngIf="!bare()">
        <div class="mark">
          <div class="logo">P</div>
          <div><strong>Pedidos360</strong><span>Panel operativo</span></div>
        </div>

        <nav>
          <p class="nav-label">General</p>
          <a routerLink="/dashboard" routerLinkActive="on"><span class="dot"></span>Resumen</a>
          <a routerLink="/orders" routerLinkActive="on"><span class="dot"></span>Pedidos</a>
          <a routerLink="/catalog" routerLinkActive="on" *ngIf="can('Admin','Operador')"><span class="dot"></span>Catálogo</a>
          <p class="nav-label" *ngIf="can('Admin','Auditor')">Control</p>
          <a routerLink="/reports" routerLinkActive="on" *ngIf="can('Admin')"><span class="dot"></span>Reportes</a>
          <a routerLink="/audit" routerLinkActive="on" *ngIf="can('Admin','Auditor')"><span class="dot"></span>Auditoría</a>
          <a routerLink="/mensajeria" routerLinkActive="on" *ngIf="can('Admin')"><span class="dot"></span>Mensajería</a>
          <a routerLink="/diagnostico" routerLinkActive="on"><span class="dot"></span>Diagnóstico</a>
        </nav>

        <div class="who" *ngIf="email()">
          <div class="avatar">{{ (email()[0] || 'U').toUpperCase() }}</div>
          <div class="who-info">
            <span class="name">{{ email() }}</span>
            <span class="role">{{ roles().join(', ') || 'sin rol' }}</span>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" (click)="logout()">Salir</button>
        </div>
      </aside>

      <main><router-outlet /></main>
    </div>
  `,
  styles: [`
    .layout { display: grid; grid-template-columns: 250px 1fr; min-height: 100vh; }
    .layout.bare { grid-template-columns: 1fr; }
    .layout.bare main { max-width: none; padding: 0; background: var(--paper); }
    .rail { background: #fff; border-right: 1px solid var(--line); display: flex; flex-direction: column; padding: 1.5rem 1rem; position: sticky; top: 0; height: 100vh; }
    .mark { display: flex; gap: .75rem; align-items: center; padding: 0 .5rem 1.25rem; border-bottom: 1px solid var(--line-soft); margin-bottom: 1rem; }
    .logo { width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg, #2563eb, #1d4ed8); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: .95rem; box-shadow: 0 4px 12px rgba(37,99,235,.25); }
    .mark strong { display: block; font-size: 1rem; font-weight: 700; color: #0f172a; letter-spacing: -.02em; }
    .mark span { font-size: .75rem; color: var(--muted); }
    nav { display: flex; flex-direction: column; gap: .15rem; overflow-y: auto; }
    .nav-label { font-size: .7rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: .06em; padding: .75rem .75rem .35rem; margin: 0; }
    nav a { display: flex; align-items: center; gap: .65rem; padding: .6rem .75rem; color: #475569; text-decoration: none; font-size: .875rem; border-radius: 8px; font-weight: 500; transition: .15s; }
    nav a:hover { background: #f8fafc; color: #0f172a; }
    nav a.on { background: var(--accent-soft); color: var(--accent); }
    .dot { width: 6px; height: 6px; border-radius: 50%; background: #cbd5e1; flex: 0 0 6px; }
    nav a.on .dot { background: var(--accent); box-shadow: 0 0 0 3px rgba(37,99,235,.12); }
    .who { margin-top: auto; padding: 1rem .5rem 0; border-top: 1px solid var(--line-soft); display: grid; grid-template-columns: auto 1fr; gap: .65rem; align-items: center; }
    .avatar { width: 32px; height: 32px; border-radius: 50%; background: #e2e8f0; color: #475569; display: grid; place-items: center; font-size: .78rem; font-weight: 600; }
    .who-info { min-width: 0; }
    .name { display: block; font-size: .8125rem; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .role { display: block; font-size: .75rem; color: var(--muted); }
    .who .btn { grid-column: 1 / -1; margin-top: .25rem; width: 100%; }
    main { padding: 2rem 2.5rem; max-width: 1320px; width: 100%; }
    @media (max-width: 900px) {
      .layout { grid-template-columns: 1fr; }
      .rail { position: static; height: auto; border-right: none; border-bottom: 1px solid var(--line); padding: 1rem; }
      nav { flex-direction: row; flex-wrap: wrap; }
      .nav-label { display: none; }
      .who { grid-template-columns: auto 1fr auto; }
      .who .btn { grid-column: auto; width: auto; margin-top: 0; }
      main { padding: 1.25rem; }
    }
  `]
})
export class AppComponent {
  private msal = inject(MsalService);
  private router = inject(Router);

  bare = signal(true);
  roles = signal<string[]>([]);
  email = signal('');

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => {
        const url = this.router.url;
        this.bare.set(url.startsWith('/login') || url.startsWith('/auth'));
        this.refresh();
      });
  }

  private refresh(): void {
    const acc = this.msal.instance.getActiveAccount() ?? this.msal.instance.getAllAccounts()[0];
    this.email.set(acc?.username ?? '');
    currentRoles(this.msal).subscribe(r => this.roles.set(r));
  }

  can(...allowed: string[]): boolean {
    return this.roles().some(r => allowed.some(a => a.toLowerCase() === r.toLowerCase()));
  }

  logout(): void { this.msal.logoutRedirect(); }
}
