import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head"><div><p class="eyebrow">Control</p><h1>Auditoría</h1><p class="hint">Registro de eventos consumidos desde <code>audit.timeline</code>. Vista de solo lectura para trazabilidad.</p></div></div>
    <section class="panel">
      <div class="panel-head"><div><h2>Filtros</h2><p>Acota la búsqueda por pedido, actor o tipo.</p></div></div>
      <div class="form">
        <label class="field"><span>ID de pedido</span><input [(ngModel)]="entityId" name="entityId" placeholder="uuid / prefijo"></label>
        <label class="field"><span>Actor</span><input [(ngModel)]="actor" name="actor" placeholder="usuario / oid"></label>
        <label class="field"><span>Tipo de evento</span>
          <select [(ngModel)]="tipo" name="tipo"><option value="">Todos</option><option value="OrderCreated">OrderCreated</option><option value="OrderStatusChanged">OrderStatusChanged</option><option value="OrderCancelled">OrderCancelled</option></select>
        </label>
        <button type="button" class="btn" (click)="load()">Aplicar filtros</button>
        <button type="button" class="btn btn-ghost" (click)="limpiar()">Limpiar</button>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h2>Eventos <span class="cuenta">{{ events().length }}</span></h2><p>Historial ordenado por ocurrencia.</p></div></div>
      <p class="empty" *ngIf="events().length === 0">No hay eventos para los filtros seleccionados.</p>
      <ul class="linea" *ngIf="events().length">
        <li *ngFor="let e of events()">
          <span class="punto"></span>
          <div class="cuerpo">
            <div class="evento"><strong>{{ e.type }}</strong><span class="status" [attr.data-s]="estado(e)">{{ estado(e) }}</span><span class="meta">{{ e.occurredAt | date:'dd MMM yyyy, HH:mm:ss' }}</span></div>
            <p class="detalle"><span class="mono">pedido {{ e.entityId?.slice(0,8) }}</span> · actor <span class="mono">{{ e.actor || '—' }}</span></p>
          </div>
        </li>
      </ul>
    </section>
  `,
  styles: [`
    .cuenta{font-size:.8rem;color:var(--muted);font-weight:500;margin-left:.35rem}
    .linea{list-style:none;margin:0;padding:0}.linea li{position:relative;padding:.75rem 0 .75rem 1.25rem;border-left:2px solid #e5e7eb}.linea li:last-child{border-left-color:transparent;padding-bottom:0}
    .punto{position:absolute;left:-6px;top:1.1rem;width:10px;height:10px;border-radius:50%;background:#cbd5e1;border:2px solid #fff;box-shadow:0 0 0 1px #e5e7eb}
    .evento{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}.evento strong{font-size:.9rem;color:#0f172a}
    .meta{font-size:.78rem;color:var(--muted)}.detalle{font-size:.84rem;color:var(--muted);margin:.2rem 0 0}.cuerpo{min-width:0}
  `]
})
export class AuditComponent implements OnInit {
  private api = inject(ApiService);
  events = signal<any[]>([]);
  entityId = '';
  actor = '';
  tipo = '';

  ngOnInit(): void { this.load(); }
  limpiar(): void { this.entityId = ''; this.actor = ''; this.tipo = ''; this.load(); }
  load(): void {
    const params: Record<string, string> = {};
    if (this.entityId) params['entityId'] = this.entityId;
    if (this.actor) params['actor'] = this.actor;
    if (this.tipo) params['type'] = this.tipo;
    this.api.auditEvents(params).subscribe({ next: d => this.events.set(d), error: () => this.events.set([]) });
  }
  estado(e: any): string {
    const t = e?.type || '';
    if (t.includes('Created')) return 'CREADO';
    if (t.includes('Accepted')) return 'ACEPTADO';
    if (t.includes('Preparing')) return 'EN_PREPARACION';
    if (t.includes('Dispatched')) return 'DESPACHADO';
    if (t.includes('Delivered')) return 'ENTREGADO';
    if (t.includes('Cancelled')) return 'CANCELADO';
    return 'CREADO';
  }
}
