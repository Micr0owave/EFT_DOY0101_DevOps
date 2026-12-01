import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MsalService } from '@azure/msal-angular';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="pantalla">
      <div class="bg"></div>
      <section class="acceso">
        <div class="brand"><div class="logo">P</div><div><strong>Pedidos360</strong><span>Gestión operativa</span></div></div>
        <h1>Bienvenido de nuevo</h1>
        <p class="bajada">Accede a la consola para gestionar pedidos, catálogo, auditoría y reportes.</p>
        <button type="button" class="btn btn-login" (click)="login()">
          <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#f25022"/><rect x="11" y="1" width="9" height="9" fill="#7fba00"/><rect x="1" y="11" width="9" height="9" fill="#00a4ef"/><rect x="11" y="11" width="9" height="9" fill="#ffb900"/></svg>
          Continuar con Microsoft
        </button>
        <div class="info">
          <div><b>Seguro</b><span>Autenticación corporativa con Entra ID</span></div>
          <div><b>Roles</b><span>Acceso según perfil asignado</span></div>
        </div>
        <p class="foot">Uso interno · Pedidos360 DSY1107</p>
      </section>
    </div>
  `,
  styles: [`
    .pantalla { min-height: 100vh; display: grid; place-items: center; padding: 2rem; background: linear-gradient(180deg,#f8fafc 0%,#eef4ff 100%); position: relative; overflow: hidden; }
    .bg { position: absolute; inset: auto -10% -30% auto; width: 520px; height: 520px; background: radial-gradient(circle, rgba(37,99,235,.12), transparent 68%); pointer-events: none; }
    .acceso { width: min(100%, 460px); background: rgba(255,255,255,.92); backdrop-filter: blur(8px); border: 1px solid rgba(229,231,235,.8); border-radius: 20px; padding: 2.5rem; box-shadow: var(--shadow-lg); position: relative; }
    .brand { display: flex; gap: .75rem; align-items: center; margin-bottom: 2rem; }
    .logo { width: 40px; height: 40px; border-radius: 12px; background: linear-gradient(135deg,#2563eb,#1d4ed8); color: #fff; display: grid; place-items: center; font-weight: 700; box-shadow: 0 8px 20px rgba(37,99,235,.25); }
    .brand strong { display: block; font-size: 1.05rem; color: #0f172a; letter-spacing: -.02em; }
    .brand span { font-size: .8rem; color: var(--muted); }
    h1 { font-size: 1.875rem; margin-bottom: .5rem; letter-spacing: -.03em; }
    .bajada { color: var(--muted); margin-bottom: 1.75rem; line-height: 1.65; font-size: .95rem; }
    .btn-login { width: 100%; padding: .8rem 1rem; font-size: .95rem; justify-content: center; }
    .info { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--line-soft); }
    .info div { background: #f8fafc; border: 1px solid #edf2f7; border-radius: 10px; padding: .875rem; }
    .info b { display: block; font-size: .8125rem; color: #0f172a; margin-bottom: .15rem; }
    .info span { display: block; font-size: .75rem; color: var(--muted); line-height: 1.45; }
    .foot { margin-top: 1.5rem; text-align: center; font-size: .75rem; color: #94a3b8; }
  `]
})
export class LoginComponent {
  private msal = inject(MsalService);
  private router = inject(Router);

  constructor() {
    if (this.msal.instance.getAllAccounts().length > 0) {
      this.router.navigate(['/dashboard']);
    }
  }

  login(): void {
    this.msal.loginRedirect({ scopes: [environment.apiScope] });
  }
}
