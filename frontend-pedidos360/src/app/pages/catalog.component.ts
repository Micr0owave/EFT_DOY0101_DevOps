import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Product } from '../core/api.service';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head"><div><p class="eyebrow">Catálogo</p><h1>Productos</h1><p class="hint">Administra productos y stock disponible. El stock se descuenta al aceptar un pedido.</p></div></div>
    <div class="alert alert-error" *ngIf="error()">{{ error() }}</div>
    <section class="panel">
      <div class="panel-head"><div><h2>Agregar / actualizar producto</h2><p>Completa los datos del producto.</p></div></div>
      <div class="form">
        <label class="field" style="max-width:140px"><span>Código</span><input [(ngModel)]="nuevo.id" name="id" placeholder="P-005"></label>
        <label class="field"><span>Nombre</span><input [(ngModel)]="nuevo.name" name="name" placeholder="Nombre del producto"></label>
        <label class="field" style="max-width:140px"><span>Precio</span><input type="number" [(ngModel)]="nuevo.price" name="price"></label>
        <label class="field" style="max-width:120px"><span>Stock</span><input type="number" [(ngModel)]="nuevo.stock" name="stock"></label>
        <button type="button" class="btn" (click)="guardar()">Guardar producto</button>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><h2>Inventario</h2><p>{{ products().length }} productos registrados.</p></div></div>
      <p class="empty" *ngIf="products().length === 0">No hay productos registrados.</p>
      <table *ngIf="products().length">
        <thead><tr><th>Código</th><th>Producto</th><th>Precio</th><th>Stock</th></tr></thead>
        <tbody>
          <tr *ngFor="let p of products()">
            <td class="mono">{{ p.id }}</td><td><strong style="color:#0f172a;font-weight:500">{{ p.name }}</strong></td>
            <td class="mono">$ {{ p.price | number }}</td>
            <td><span class="stock" [class.bajo]="p.stock <= 3">{{ p.stock }}</span><span class="tag" *ngIf="p.stock <= 3">Bajo</span></td>
          </tr>
        </tbody>
      </table>
    </section>
  `,
  styles: [`
    .stock { font-family: ui-monospace, monospace; }
    .stock.bajo { color: var(--clay); font-weight: 600; }
  `]
})
export class CatalogComponent implements OnInit {
  private api = inject(ApiService);
  products = signal<Product[]>([]);
  error = signal('');
  nuevo: Product = { id: '', name: '', price: 0, stock: 0 };

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.listProducts().subscribe({
      next: d => this.products.set(d),
      error: e => this.error.set(`No se pudo cargar el catálogo (HTTP ${e.status}).`)
    });
  }

  guardar(): void {
    this.error.set('');
    this.api.saveProduct(this.nuevo).subscribe({
      next: () => { this.nuevo = { id: '', name: '', price: 0, stock: 0 }; this.load(); },
      error: e => this.error.set(`No se pudo guardar (HTTP ${e.status}).`)
    });
  }
}
