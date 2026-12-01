import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MsalService } from '@azure/msal-angular';
import { environment } from '../../environments/environment';

interface Chequeo { nombre: string; url: string; estado: 'pendiente' | 'ok' | 'falla'; detalle: string; }

/**
 * Pagina de diagnostico. Cumple dos funciones:
 *  1. Entrega el access_token en pantalla, con boton de copiar, para poder
 *     probar la API en Swagger, curl o el API Gateway sin pelear con la
 *     pestaña Network del navegador.
 *  2. Verifica de un vistazo que cada servicio responde, lo que sirve como
 *     evidencia durante la presentacion.
 */
@Component({
  selector: 'app-diagnostico',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-head"><div><p class="eyebrow">Sistema</p><h1>Diagnóstico</h1><p class="hint">Herramientas de verificación para la demo: token de acceso actual y estado de conectividad de servicios.</p></div></div>
    <section class="panel">
      <div class="panel-head"><div><h2>Token de acceso</h2><p>Usa este token para probar endpoints en Swagger, curl o API Gateway.</p></div></div>
      <div class="claims" *ngIf="claims() as c">
        <dt>Usuario</dt><dd>{{ c['preferred_username'] || c['upn'] || '—' }}</dd>
        <dt>Roles</dt><dd>{{ (c['roles'] || []).join(', ') || 'sin roles' }}</dd>
        <dt>Audiencia</dt><dd class="mono">{{ c['aud'] || '—' }}</dd>
        <dt>Versión</dt><dd><span [class.ok]="esV2()" [class.mal]="!esV2()">{{ c['ver'] || '—' }}</span> <span class="hint inline" *ngIf="!esV2()">— se espera v2.0</span></dd>
        <dt>Expira</dt><dd>{{ expira() }}</dd>
      </div>
      <div class="acciones"><button type="button" class="btn btn-ghost btn-sm" (click)="copiar(token())">{{ copiado() ? 'Copiado' : 'Copiar token' }}</button><button type="button" class="btn btn-ghost btn-sm" (click)="verToken.set(!verToken())">{{ verToken() ? 'Ocultar' : 'Mostrar token' }}</button></div>
      <pre class="token" [class.corto]="!verToken()">{{ token() }}</pre>
    </section>
    <section class="panel">
      <div class="panel-head row-head"><div><h2>Estado de servicios</h2><p>Verificación rápida de endpoints detrás del BFF.</p></div><button type="button" class="btn btn-ghost btn-sm" (click)="revisar()">Volver a probar</button></div>
      <table>
        <thead><tr><th>Servicio</th><th>Estado</th><th>Detalle</th></tr></thead>
        <tbody><tr *ngFor="let c of chequeos()">
          <td><strong style="color:#0f172a;font-weight:500">{{ c.nombre }}</strong><span class="ruta mono">{{ c.url }}</span></td>
          <td><span class="status" [attr.data-s]="c.estado === 'ok' ? 'ENTREGADO' : c.estado === 'falla' ? 'CANCELADO' : 'CREADO'">{{ c.estado === 'ok' ? 'OK' : c.estado === 'falla' ? 'Error' : 'Probando' }}</span></td>
          <td class="detalle">{{ c.detalle }}</td>
        </tr></tbody>
      </table>
    </section>
  `,
  styles: [`
    .acciones{display:flex;gap:.5rem;margin-bottom:.75rem;flex-wrap:wrap}.token{max-height:none}.token.corto{max-height:5.5rem;overflow:hidden}
    .claims{display:grid;grid-template-columns:9rem 1fr;gap:.35rem .75rem;margin:0 0 1rem;font-size:.875rem;padding:1rem;background:#f8fafc;border:1px solid var(--line-soft);border-radius:10px}
    dt{color:var(--muted)} dd{margin:0;overflow-wrap:anywhere;color:#0f172a}.ok{color:var(--jade);font-weight:500}.mal{color:var(--clay);font-weight:500}
    .ruta{display:block;font-size:.75rem;color:var(--muted);margin-top:.15rem}.detalle{font-size:.8125rem;color:var(--muted)}.hint.inline{margin:0;display:inline}
    .row-head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}
  `]
})
export class DiagnosticoComponent implements OnInit {
  private msal = inject(MsalService);
  private http = inject(HttpClient);

  token = signal('');
  claims = signal<Record<string, any> | null>(null);
  copiado = signal(false);
  verToken = signal(false);
  chequeos = signal<Chequeo[]>([]);

  ngOnInit(): void { this.pedirToken(); this.revisar(); }

  pedirToken(): void {
    const cuenta = this.msal.instance.getActiveAccount() ?? this.msal.instance.getAllAccounts()[0];
    if (!cuenta) { return; }
    this.msal.acquireTokenSilent({ scopes: [environment.apiScope], account: cuenta })
      .subscribe({
        next: r => { this.token.set(r.accessToken); this.claims.set(this.decodificar(r.accessToken)); },
        error: () => this.msal.acquireTokenRedirect({ scopes: [environment.apiScope] }).subscribe()
      });
  }

  copiar(t: string): void {
    navigator.clipboard.writeText(t).then(() => {
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    });
  }

  esV2(): boolean {
    return this.claims()?.['ver'] === '2.0';
  }

  expira(): string {
    const exp = this.claims()?.['exp'];
    return exp ? new Date(exp * 1000).toLocaleString('es-CL') : '—';
  }

  private decodificar(t: string): Record<string, any> | null {
    try {
      let cuerpo = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (cuerpo.length % 4) { cuerpo += '='; }
      const bytes = Uint8Array.from(atob(cuerpo), ch => ch.charCodeAt(0));
      return JSON.parse(new TextDecoder('utf-8').decode(bytes));
    } catch { return null; }
  }

  revisar(): void {
    const base = environment.apiBaseUrl;
    const lista: Chequeo[] = [
      { nombre: 'BFF - Ping', url: `${base}/api/ping`, estado: 'pendiente', detalle: '' },
      { nombre: 'BFF - Identidad', url: `${base}/api/me`, estado: 'pendiente', detalle: '' },
      { nombre: 'Catalogo', url: `${base}/api/catalog/products`, estado: 'pendiente', detalle: '' },
      { nombre: 'Pedidos', url: `${base}/api/orders`, estado: 'pendiente', detalle: '' },
      { nombre: 'Reportes (Kafka)', url: `${base}/api/report/kpi/active-states`, estado: 'pendiente', detalle: '' },
      { nombre: 'Auditoria (Kafka)', url: `${base}/api/audit/events`, estado: 'pendiente', detalle: '' }
    ];
    this.chequeos.set(lista);
    lista.forEach((c, i) => {
      this.http.get(c.url, { responseType: 'text' }).subscribe({
        next: r => this.actualizar(i, 'ok', this.resumen(r)),
        error: e => this.actualizar(i, 'falla', `HTTP ${e.status || 0} ${e.statusText || ''}`.trim())
      });
    });
  }

  private resumen(r: string): string {
    const limpio = (r || '').trim();
    if (!limpio) return 'respuesta vacia';
    return limpio.length > 70 ? limpio.slice(0, 70) + '...' : limpio;
  }

  private actualizar(i: number, estado: Chequeo['estado'], detalle: string): void {
    const copia = [...this.chequeos()];
    copia[i] = { ...copia[i], estado, detalle };
    this.chequeos.set(copia);
  }
}
