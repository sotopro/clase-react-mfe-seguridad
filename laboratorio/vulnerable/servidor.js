// APP VULNERABLE A PROPÓSITO. Solo para clase: escucha en localhost y no debe publicarse.
import express from 'express'

const usuarios = {
  ana: { clave: 'demo', rol: 'cliente', token: 'token-de-ana-123' },
  admin: { clave: 'demo', rol: 'admin', token: 'token-de-admin-999' },
}
const perfil = { alias: 'Cuenta sueldo', web: 'https://mibodega.pe' }
const clientes = ['C-1', 'C-2', 'C-3']
let saldo = 1000

const app = express()
app.use(express.json())

app.post('/api/login', (req, res) => {
  const u = usuarios[req.body.usuario]
  if (!u || u.clave !== req.body.clave) return res.status(401).json({ error: 'Datos incorrectos' })
  res.json({ token: u.token, rol: u.rol })
})

app.use('/api', (req, res, next) => {
  const token = req.get('authorization')?.replace('Bearer ', '') ?? req.query.token
  req.usuario = Object.values(usuarios).find((u) => u.token === token)
  if (!req.usuario) return res.status(401).json({ error: 'Sin sesión' })
  next()
})

app.get('/api/perfil', (req, res) => res.json({ ...perfil, saldo, clientes, rol: req.usuario.rol }))
app.put('/api/perfil', (req, res) => res.json(Object.assign(perfil, req.body)))
app.post('/api/transferencias', (req, res) => {
  saldo -= req.body.monto
  res.json({ saldo })
})
app.delete('/api/clientes/:id', (req, res) => {
  clientes.splice(clientes.indexOf(req.params.id), 1)
  res.json({ clientes })
})

app.use(express.static('dist'))
app.listen(5400, 'localhost', () => console.log('App VULNERABLE en http://localhost:5400'))
