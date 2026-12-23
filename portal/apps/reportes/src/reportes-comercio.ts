import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'

interface Periodo { desde: string; hasta: string }

const VENTAS = [
  { fecha: '2026-12-05', canal: 'QR', total: 1240.5 },
  { fecha: '2026-12-12', canal: 'Tarjeta', total: 3310 },
  { fecha: '2026-12-19', canal: 'QR', total: 2075.9 },
  { fecha: '2026-11-28', canal: 'Tarjeta', total: 980 },
]

@Component({
  selector: 'app-reportes-comercio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Sin `styles`: Angular los inserta como <style> y la CSP del portal no permite estilos en línea.
  template: `
    <div class="tarjeta">
      <small>Remoto Angular · reportes 2.1.0 · Web Component</small>
      <h2>Ventas del comercio {{ comercioId() }}</h2>
      <p>Del {{ periodo().desde }} al {{ periodo().hasta }}</p>
      <div class="tabla">
        <table>
          <thead><tr><th>Fecha</th><th>Canal</th><th class="num">Total</th></tr></thead>
          <tbody>
            @for (v of ventas(); track v.fecha) {
              <tr><td>{{ v.fecha }}</td><td>{{ v.canal }}</td><td class="num">S/ {{ v.total.toFixed(2) }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      <button type="button" (click)="exportar()">Exportar CSV</button>
    </div>
  `,
})
export class ReportesComercio {
  readonly comercioId = input('')
  readonly periodo = input<Periodo>({ desde: '', hasta: '' })
  readonly exportado = output<{ comercioId: string; formato: 'csv'; filas: number }>()

  readonly ventas = computed(() => {
    const { desde, hasta } = this.periodo()
    return VENTAS.filter((v) => v.fecha >= desde && v.fecha <= hasta)
  })

  exportar() {
    this.exportado.emit({ comercioId: this.comercioId(), formato: 'csv', filas: this.ventas().length })
  }
}
