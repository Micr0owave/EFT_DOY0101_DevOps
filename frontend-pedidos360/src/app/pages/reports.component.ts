import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-head"><div><p class="eyebrow">Analítica</p><h1>Reportes</h1><p class="hint">Métricas calculadas desde eventos Kafka <code>orders.events</code>. El servicio de reportería no consulta la base operacional.</p></div></div>
    <div class="metrics" *ngIf="lead() as l">
      <div class="metric"><span class="m-label">Lead time promedio</span><b>{{ l.promedioMin }} min</b><small>Creación a entrega</small></div>
      <div class="metric"><span class="m-label">Mediana</span><b>{{ l.medianaMin }} min</b><small>Tiempo típico</small></div>
      <div class="metric"><span class="m-label">Máximo</span><b>{{ l.maxMin }} min</b><small>Mayor espera</small></div>
      <div class="metric"><span class="m-label">Muestras</span><b>{{ l.muestras }}</b><small>Pedidos entregados</small></div>
    </div>
    <section class="panel">
      <div class="panel-head"><div><h2>Ventas por hora</h2><p>Distribución de ventas en la ventana reciente.</p></div></div>
      <p class="empty" *ngIf="sales().length === 0">Sin datos todavía.</p>
      <div class="barras" *ngIf="sales().length">
        <div class="barra" *ngFor="let p of sales()">
          <span class="valor">{{ p.ventas | number }}</span>
          <div class="riel"><div class="relleno" [style.height.%]="alto(p.ventas)"></div></div>
          <span class="etiqueta">{{ p.hora }}</span>
        </div>
      </div>
    </section>
    <div class="grid2">
      <section class="panel"><div class="panel-head"><div><h2>Pedidos por estado</h2><p>Conteo por estado actual.</p></div></div>
        <p class="empty" *ngIf="(states() | keyvalue).length === 0">Sin datos.</p>
        <table *ngIf="(states() | keyvalue).length"><thead><tr><th>Estado</th><th>Cantidad</th></tr></thead><tbody>
          <tr *ngFor="let e of states() | keyvalue"><td><span class="status" [attr.data-s]="e.key">{{ e.key }}</span></td><td class="mono">{{ e.value }}</td></tr>
        </tbody></table>
      </section>
      <section class="panel"><div class="panel-head"><div><h2>Productos más vendidos</h2><p>Top por unidades vendidas.</p></div></div>
        <p class="empty" *ngIf="top().length === 0">Sin datos.</p>
        <table *ngIf="top().length"><thead><tr><th>Producto</th><th>Unidades</th></tr></thead><tbody>
          <tr *ngFor="let p of top()"><td class="mono">{{ p.productId }}</td><td class="mono">{{ p.unidades }}</td></tr>
        </tbody></table>
      </section>
    </div>
  `,
  styles: [`
    .m-label{display:block;font-size:.8125rem;color:var(--muted);font-weight:500;margin-bottom:.5rem}.metric b{font-size:1.6rem;margin-bottom:.35rem}.metric small{font-size:.75rem;color:#94a3b8}
    .barras{display:flex;gap:.5rem;align-items:flex-end;overflow-x:auto;padding:1rem 0 .25rem}.barra{display:flex;flex-direction:column;align-items:center;gap:.35rem;min-width:3rem}
    .riel{width:2rem;height:140px;background:#f1f5f9;border-radius:8px;display:flex;align-items:flex-end;overflow:hidden}.relleno{width:100%;background:linear-gradient(180deg,#60a5fa,#2563eb);border-radius:8px;min-height:2px}
    .valor{font-size:.72rem;color:var(--muted)}.etiqueta{font-size:.72rem;color:#64748b;font-weight:500}
    .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:1.25rem}.grid2 .panel{margin-bottom:0}
  `]
})
export class ReportsComponent implements OnInit {
  private api = inject(ApiService);
  sales = signal<any[]>([]);
  lead = signal<any>(null);
  states = signal<Record<string, number>>({});
  top = signal<any[]>([]);

  ngOnInit(): void {
    this.api.salesByHour().subscribe(d => this.sales.set(d));
    this.api.leadTime().subscribe(d => this.lead.set(d));
    this.api.activeStates().subscribe(d => this.states.set(d));
    this.api.topProducts().subscribe(d => this.top.set(d));
  }

  alto(v: number): number {
    const max = Math.max(...this.sales().map(s => s.ventas), 1);
    return Math.max(4, (v / max) * 100);
  }
}
