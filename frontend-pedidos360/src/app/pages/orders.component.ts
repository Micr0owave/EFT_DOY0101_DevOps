import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Order, OrderStatus, Product } from '../core/api.service';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <div>
        <p class="eyebrow">Operación</p>
        <h1>Pedidos</h1>
        <p class="hint">Gestiona pedidos y transiciones de estado. Las transiciones inválidas son rechazadas por el servidor.</p>
      </div>
    </div>

    <div class="alert alert-error" *ngIf="error()">{{ error() }}</div>
    <div class="alert alert-ok" *ngIf="ok()">{{ ok() }}</div>

    <section class="panel">
      <div class="panel-head"><div><h2>Crear pedido</h2><p>Registra un nuevo pedido para seguimiento.</p></div></div>
      <div class="form">
        <label class="field"><span>Producto</span>
          <select [(ngModel)]="productId" name="productId">
            <option *ngFor="let p of products()" [value]="p.id">{{ p.name }} — $ {{ p.price | number }} ({{ p.stock }} disp.)</option>
          </select>
        </label>
        <label class="field" style="max-width:130px"><span>Cantidad</span><input type="number" [(ngModel)]="quantity" name="quantity" min="1"></label>
        <label class="field"><span>Correo cliente (opcional)</span><input type="email" [(ngModel)]="customerEmail" name="customerEmail" placeholder="cliente@dominio.com"></label>
        <button type="button" class="btn" (click)="crear()" [disabled]="creando() || !emailValido()">{{ creando() ? 'Creando…' : 'Crear pedido' }}</button>
      </div>
      <p class="alert alert-error" *ngIf="customerEmail && !emailValido()" style="margin:.75rem 0 0">El correo no tiene un formato válido.</p>
    </section>

    <section class="panel">
      <div class="panel-head"><div><h2>Listado de pedidos</h2><p>{{ orders().length }} pedidos visibles.</p></div></div>
      <p class="empty" *ngIf="cargando()">Cargando pedidos…</p>
      <p class="empty" *ngIf="!cargando() && orders().length === 0">Aún no hay pedidos registrados.</p>
      <table *ngIf="orders().length">
        <thead><tr><th>Pedido</th><th>Estado</th><th>Total</th><th>Cambiar estado</th></tr></thead>
        <tbody>
          <tr *ngFor="let o of orders()">
            <td><div class="id mono">#{{ o.id.slice(0, 8) }}</div><div class="sub">{{ o.createdAt | date:'dd MMM yyyy, HH:mm' }}</div></td>
            <td><span class="status" [attr.data-s]="o.status">{{ label(o.status) }}</span></td>
            <td class="mono">$ {{ o.total | number }}</td>
            <td>
              <span class="hint inline" *ngIf="terminal(o.status)">Estado final</span>
              <div class="pasos" *ngIf="!terminal(o.status)">
                <button type="button" class="paso" *ngFor="let s of todos" [disabled]="s === o.status" [class.bloqueado]="s !== o.status && !permite(o.status, s)" (click)="cambiar(o, s)">{{ label(s) }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  `,
  styles: [`
    .page-head { margin-bottom: .25rem; } .eyebrow { font-size:.75rem;font-weight:600;color:var(--accent);text-transform:uppercase;letter-spacing:.06em;margin-bottom:.35rem; }
    .panel-head { margin-bottom: 1rem; } .panel-head p { font-size: .85rem; color: var(--muted); margin-top: .2rem; }
    .id { font-weight: 500; color: #0f172a; } .sub { font-size: .78rem; color: var(--muted); margin-top: .15rem; }
    .hint.inline { margin:0; font-size: .8125rem; }
    .pasos { display: flex; gap: .4rem; flex-wrap: wrap; }
    .paso { padding: .3rem .6rem; font-size: .75rem; border-radius: 6px; border: 1px solid var(--line); background: #fff; cursor: pointer; color: var(--ink-soft); font-weight: 500; }
    .paso:hover:not(:disabled) { background: #f8fafc; border-color: #cbd5e1; color: var(--ink); }
    .paso:disabled { opacity: .4; cursor: not-allowed; }
    .paso.bloqueado { color: #94a3b8; border-style: dashed; background: #fcfcfd; }
  `]
})
export class OrdersComponent implements OnInit {
  private api = inject(ApiService);

  orders = signal<Order[]>([]);
  products = signal<Product[]>([]);
  error = signal('');
  ok = signal('');
  cargando = signal(true);
  creando = signal(false);

  productId = 'P-001';
  quantity = 1;
  customerEmail = '';

  todos: OrderStatus[] = ['CREADO', 'ACEPTADO', 'EN_PREPARACION', 'DESPACHADO', 'ENTREGADO', 'CANCELADO'];

  private grafo: Record<OrderStatus, OrderStatus[]> = {
    CREADO: ['ACEPTADO', 'CANCELADO'],
    ACEPTADO: ['EN_PREPARACION', 'CANCELADO'],
    EN_PREPARACION: ['DESPACHADO', 'CANCELADO'],
    DESPACHADO: ['ENTREGADO'],
    ENTREGADO: [],
    CANCELADO: []
  };

  ngOnInit(): void {
    this.load();
    this.api.listProducts().subscribe({
      next: p => { this.products.set(p); if (p.length) this.productId = p[0].id; },
      error: () => { }
    });
  }

  label(s: OrderStatus): string {
    return s === 'EN_PREPARACION' ? 'En preparación' : s.charAt(0) + s.slice(1).toLowerCase();
  }

  permite(desde: OrderStatus, hacia: OrderStatus): boolean {
    return (this.grafo[desde] ?? []).includes(hacia);
  }

  terminal(s: OrderStatus): boolean {
    return (this.grafo[s] ?? []).length === 0;
  }

  emailValido(): boolean {
    const v = (this.customerEmail || '').trim();
    if (!v) return true; // opcional: si vacío, no bloquea
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  load(): void {
    this.cargando.set(true);
    this.api.listOrders().subscribe({
      next: d => { this.orders.set(d); this.cargando.set(false); },
      error: e => { this.error.set(this.msg(e, 'No se pudieron cargar los pedidos')); this.cargando.set(false); }
    });
  }

  crear(): void {
    this.error.set(''); this.ok.set(''); this.creando.set(true);
    const precio = this.products().find(p => p.id === this.productId)?.price ?? 0;
    this.api.createOrder({
      customerEmail: this.customerEmail || undefined,
      items: [{ productId: this.productId, quantity: this.quantity, unitPrice: precio }]
    }).subscribe({
      next: o => {
        this.ok.set(`Pedido ${o.id.slice(0, 8)} creado. Se publicó OrderCreated en Kafka y un comando email.send en RabbitMQ.`);
        this.creando.set(false);
        this.load();
      },
      error: e => { this.error.set(this.msg(e, 'No se pudo crear el pedido')); this.creando.set(false); }
    });
  }

  cambiar(o: Order, destino: OrderStatus): void {
    this.error.set(''); this.ok.set('');
    this.api.changeStatus(o.id, destino).subscribe({
      next: () => { this.ok.set(`Pedido ${o.id.slice(0, 8)} movido a ${this.label(destino)}.`); this.load(); },
      error: e => this.error.set(this.msg(e, 'El servidor rechazó el movimiento'))
    });
  }

  private msg(e: any, fallback: string): string {
    if (e?.status === 409) return e.error?.message ?? 'Transición inválida (409).';
    if (e?.status === 403) return 'Tu rol no permite esta acción (403).';
    if (e?.status === 401) return 'El token no fue aceptado (401). Revisa la página de Diagnóstico.';
    return `${fallback}: ${e?.error?.message ?? e?.message ?? 'error desconocido'}`;
  }
}
