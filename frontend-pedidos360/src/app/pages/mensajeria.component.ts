import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService, MqEvent, MqScenario, PeekedMessage, QueueSummary } from '../core/api.service';

@Component({
  selector: 'app-mensajeria',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head"><div><p class="eyebrow">Infraestructura</p><h1>Mensajería</h1><p class="hint">Monitoreo de colas RabbitMQ y actividad de consumidores. Actualización automática cada 3 segundos.</p></div></div>
    <div class="alert alert-error" *ngIf="error()">{{ error() }}</div>
    <div class="alert alert-ok" *ngIf="info()">{{ info() }}</div>
    <section class="panel">
      <div class="panel-head"><div><h2>Probar escenarios</h2><p>Envía comandos de prueba al consumidor.</p></div></div>
      <div class="row">
        <label class="field"><span>Cola destino</span><select [(ngModel)]="destino" name="destino"><option *ngFor="let q of colas()" [value]="q.name">{{ q.name }}</option></select></label>
        <button type="button" class="btn btn-ghost btn-sm" (click)="probar('ok')">OK</button>
        <button type="button" class="btn btn-ghost btn-sm" (click)="probar('transient')">Reintento</button>
        <button type="button" class="btn btn-ghost btn-sm" (click)="probar('invalid')">DLQ</button>
        <button type="button" class="btn btn-ghost btn-sm" (click)="probar('duplicate')">Duplicado</button>
      </div>
      <form class="row" style="margin-top:.75rem" (ngSubmit)="crear()">
        <label class="field"><span>Nueva cola</span><input [(ngModel)]="nueva" name="nueva" placeholder="nombre.cola"></label>
        <button type="submit" class="btn btn-ghost btn-sm">Crear cola</button>
      </form>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h2>Colas <span class="cuenta">{{ colas().length }}</span></h2><p>Estado actual del broker.</p></div></div>
      <p class="empty" *ngIf="colas().length === 0">No se pudo consultar RabbitMQ.</p>
      <table *ngIf="colas().length">
        <thead><tr><th>Cola</th><th>Listos</th><th>Sin ACK</th><th>Total</th><th>Consumidores</th><th></th></tr></thead>
        <tbody><tr *ngFor="let q of colas()" [class.muerta]="q.deadLetter">
          <td><strong style="color:#0f172a">{{ q.name }}</strong> <span class="tag" *ngIf="q.deadLetter">DLQ</span></td>
          <td class="mono">{{ q.ready }}</td><td class="mono">{{ q.unacked }}</td><td class="mono">{{ q.messages }}</td><td class="mono">{{ q.consumers }}</td>
          <td class="acciones"><button type="button" class="btn btn-ghost btn-sm" (click)="ver(q.name)">Ver</button><button type="button" class="btn btn-ghost btn-sm" (click)="borrar(q.name)" [disabled]="q.deadLetter">Eliminar</button></td>
        </tr></tbody>
      </table>
    </section>
    <section class="panel" *ngIf="seleccion()">
      <div class="panel-head"><div><h2>Mensajes: <span class="mono">{{ seleccion() }}</span></h2><p>Inspección sin consumir (peek).</p></div></div>
      <p class="empty" *ngIf="mensajes().length === 0">La cola está vacía.</p>
      <div class="msg" *ngFor="let m of mensajes()">
        <div class="meta"><span class="mono">{{ m.routingKey || 'sin routing key' }}</span> · redelivered: {{ m.redelivered ? 'sí' : 'no' }}</div>
        <pre>{{ m.payload }}</pre>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h2>Actividad reciente</h2><p>Últimos eventos procesados por consumidores.</p></div></div>
      <p class="empty" *ngIf="eventos().length === 0">Aún no hay actividad.</p>
      <table *ngIf="eventos().length"><thead><tr><th>Hora</th><th>Cola</th><th>Resultado</th><th>Detalle</th></tr></thead><tbody>
        <tr *ngFor="let e of eventos()"><td class="mono">{{ e.time | date:'HH:mm:ss' }}</td><td class="mono">{{ e.queue }}</td><td><span class="res" [attr.data-r]="e.result">{{ e.result }}</span></td><td>{{ e.reason }} <span class="mono" *ngIf="e.correlationId">({{ e.correlationId.slice(0,8) }})</span></td></tr>
      </tbody></table>
    </section>
  `,
  styles: [`
    .cuenta{font-size:.8rem;color:var(--muted);font-weight:500;margin-left:.35rem}.acciones{display:flex;gap:.4rem;justify-content:flex-end}
    tr.muerta td{background:#fff8f8}.msg{padding:.75rem 0;border-bottom:1px solid var(--line-soft)}.msg:last-child{border-bottom:none;padding-bottom:0}.meta{font-size:.78rem;color:var(--muted);margin-bottom:.4rem}
    .res{display:inline-flex;padding:.2rem .55rem;border-radius:999px;font-size:.72rem;font-weight:600}.res[data-r="ACK"]{background:var(--jade-bg);color:var(--jade)}.res[data-r="DUPLICADO"]{background:var(--steel-bg);color:var(--steel)}.res[data-r="REINTENTO"]{background:var(--signal-bg);color:var(--signal)}.res[data-r^="DLQ"]{background:var(--clay-bg);color:var(--clay)}
  `]
})
export class MensajeriaComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private timer?: ReturnType<typeof setInterval>;

  colas = signal<QueueSummary[]>([]);
  eventos = signal<MqEvent[]>([]);
  mensajes = signal<PeekedMessage[]>([]);
  seleccion = signal('');
  error = signal('');
  info = signal('');

  destino = 'email';
  nueva = '';

  ngOnInit(): void {
    this.refrescar();
    this.timer = setInterval(() => this.refrescar(), 3000);
  }

  ngOnDestroy(): void { clearInterval(this.timer); }

  borrable(name: string): boolean { return !name.startsWith('q.cmd.'); }

  refrescar(): void {
    this.api.mqQueues().subscribe({
      next: d => { this.colas.set(d); this.error.set(''); },
      error: e => this.fallo('No se pudo consultar RabbitMQ', e)
    });
    this.api.mqEvents().subscribe({ next: d => this.eventos.set(d), error: () => { /* el aviso ya lo da mqQueues */ } });
    if (this.seleccion()) this.cargarMensajes();
  }

  probar(modo: MqScenario): void {
    this.api.mqTest(this.destino, modo).subscribe({
      next: () => { this.info.set(`Enviado: ${modo} → ${this.destino}`); setTimeout(() => this.refrescar(), 1200); },
      error: e => this.fallo('No se pudo enviar el mensaje de prueba', e)
    });
  }

  ver(name: string): void { this.seleccion.set(name); this.cargarMensajes(); }

  private cargarMensajes(): void {
    this.api.mqPeek(this.seleccion()).subscribe({
      next: d => this.mensajes.set(d),
      error: e => this.fallo('No se pudieron leer los mensajes', e)
    });
  }

  crear(): void {
    const name = this.nueva.trim();
    this.api.mqCreateQueue(name).subscribe({
      next: () => { this.info.set(`Cola creada: ${name}`); this.nueva = ''; this.refrescar(); },
      error: e => this.fallo('No se pudo crear la cola', e)
    });
  }

  borrar(name: string): void {
    if (!confirm(`¿Eliminar la cola ${name}?`)) return;
    this.api.mqDeleteQueue(name).subscribe({
      next: () => { this.info.set(`Cola eliminada: ${name}`); if (this.seleccion() === name) this.seleccion.set(''); this.refrescar(); },
      error: e => this.fallo('No se pudo eliminar la cola', e)
    });
  }

  private fallo(msg: string, e: HttpErrorResponse): void {
    this.info.set('');
    this.error.set(`${msg}${e.error?.detail ? ': ' + e.error.detail : e.status ? ` (HTTP ${e.status})` : ''}`);
  }
}
