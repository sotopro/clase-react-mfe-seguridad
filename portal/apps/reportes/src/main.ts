import { createCustomElement } from '@angular/elements'
import { createApplication } from '@angular/platform-browser'
import { ReportesComercio } from './reportes-comercio'

// Angular sigue siendo Angular: createCustomElement lo envuelve en una etiqueta estándar.
// Sin zone.js, así que no modifica las APIs globales del host.
const app = await createApplication()
customElements.define('reportes-comercio', createCustomElement(ReportesComercio, { injector: app.injector }))
