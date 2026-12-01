import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MsalService } from '@azure/msal-angular';
import { ApiService, Order } from '../core/api.service';
import { currentRoles } from '../core/role.guard';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-head">
      <div>
        <p class="eyebrow">Resumen</p>
        <h1>{{ saludo() }}</h1>
        <p class="hint">{{ contexto() }}</p>
      </div>
      <a routerLink="/orders" class="btn">Ver pedidos</a>
    </div>

    <div class="metrics">
      <div class="metric"><span class="m-label">Pedidos visibles</span><b>{{ orders().length }}</b><small>Total en tu alcance</small></div>
      <div class="metric"><span class="m-label">En curso</span><b>{{ enCurso() }}</b><small>Requieren seguimiento</small></div>
      <div class="metric"><span class="m-label">Entregados</span><b>{{ entregados() }}</b><small>Completados</small></div>
      <div class="metric"><span class="m-label">Total acumulado</span><b>$ {{ ventas() | number }}</b><small>Valor de pedidos visibles</small></div>
    </div>

    <section class="panel">
      <div class="panel-head"><div><h2>Actividad reciente</h2><p>Últimos pedidos registrados en el sistema.</p></div></div>
      <p class="empty" *ngIf="cargando()">Cargando información…</p>
      <p class="empty" *ngIf="!cargando() && orders().length === 0">Sin pedidos todavía. <a routerLink="/orders">Crear el primero</a>.</p>
      <table *ngIf="orders().length">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Total</th><th>Fecha</th></tr></thead>
        <tbody>
          <tr *ngFor="let o of recientes()">
            <td class="mono id">#{{ o.id.slice(0, 8) }}</td>
            <td>{{ o.customerEmail || o.customerId || '—' }}</td>
            <td><span class="status" [attr.data-s]="o.status">{{ o.status }}</span></td>
            <td class="mono">$ {{ o.total | number }}</td>
            <td>{{ o.createdAt | date:'dd MMM yyyy, HH:mm' }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; margin-bottom: .25rem; }
    .eyebrow { font-size: .75rem; font-weight: 600; color: var(--accent); text-transform: uppercase; letter-spacing: .06em; margin-bottom: .35rem; }
    .hint { margin-bottom: 1.5rem; }
    .m-label { display: block; font-size: .8125rem; color: var(--muted); font-weight: 500; margin-bottom: .5rem; }
    .metric b { margin-bottom: .35rem; font-size: 1.7rem; }
    .metric small { font-size: .75rem; color: #94a3b8; }
    .panel-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
    .panel-head p { font-size: .85rem; color: var(--muted); margin-top: .2rem; }
    .panel-head h2 { margin: 0; }
    .id { font-weight: 500; color: #0f172a; }
    @media (max-width: 700px) { .page-head { flex-direction: column; } }
  `]
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  private msal = inject(MsalService);

  orders = signal<Order[]>([]);
  cargando = signal(true);
  roles = signal<string[]>([]);
  nombre = signal('');

  recientes = computed(() => this.orders().slice(0, 10));
  enCurso = computed(() => this.orders().filter(o =>
    !['ENTREGADO', 'CANCELADO'].includes(o.status)).length);
  entregados = computed(() => this.orders().filter(o => o.status === 'ENTREGADO').length);
  ventas = computed(() => this.orders().reduce((s, o) => s + (o.total ?? 0), 0));

  saludo = computed(() => {
    const n = this.nombre().split(/[@.]/)[0];
    return n ? `Hola, ${n.charAt(0).toUpperCase() + n.slice(1)}` : 'Resumen';
  });

  contexto = computed(() => {
    const r = this.roles().map(x => x.toLowerCase());
    if (r.includes('admin')) return 'Como administrador ves todos los pedidos, los KPIs y el registro de auditoría.';
    if (r.includes('operador')) return 'Como operador puedes aceptar, preparar y despachar los pedidos en curso.';
    if (r.includes('auditor')) return 'Como auditor tienes acceso de solo lectura al registro de eventos.';
    if (r.includes('cliente')) return 'Aquí ves el estado de los pedidos que has creado.';
    return 'Tu cuenta no tiene un rol asignado en Pedidos360. Pídele a un administrador que te lo asigne.';
  });

  ngOnInit(): void {
    currentRoles(this.msal).subscribe(r => this.roles.set(r));
    const acc = this.msal.instance.getActiveAccount() ?? this.msal.instance.getAllAccounts()[0];
    this.nombre.set(acc?.username ?? '');

    this.api.listOrders().subscribe({
      next: d => { this.orders.set(d); this.cargando.set(false); },
      error: () => this.cargando.set(false)
    });
  }
}
