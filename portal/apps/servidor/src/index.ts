import { crearApp } from './app.ts'
import { ORIGEN_PORTAL } from './config.ts'

crearApp().listen(5300, 'localhost', (error) => {
  if (error) throw error
  console.log(`Portal en ${ORIGEN_PORTAL}`)
})
