export const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bahia' }).format(new Date())
export const statuses = ['Agendado', 'Em execução', 'Pronto', 'Entregue', 'Cancelado']
export const money = cents => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
export const dateLabel = date => date ? date.split('-').reverse().join('/') : '—'
export function daysBefore(date, days) {
  const result = new Date(date + 'T00:00:00Z')
  result.setUTCDate(result.getUTCDate() - days)
  return result.toISOString().slice(0, 10)
}

export const initial = {
  expenses: [],
  staff: [],
  quotes: [],
  requests: [],
  settings: { name: 'PatioGo', phone: '', address: '' },
  customers: [
    { id: 'c1', name: 'Mariana Costa', phone: '(71) 99912-3480' },
    { id: 'c2', name: 'Rafael Almeida', phone: '(71) 98876-1040' },
    { id: 'c3', name: 'Bruno Santos', phone: '(71) 99776-0402' },
  ],
  vehicles: [
    { id: 'v1', customerId: 'c1', model: 'Jeep Compass', plate: 'BRA2E19', color: 'Cinza' },
    { id: 'v2', customerId: 'c2', model: 'Honda Civic', plate: 'RFA4B32', color: 'Preto' },
    { id: 'v3', customerId: 'c3', model: 'Toyota Corolla', plate: 'BSA9J52', color: 'Branco' },
  ],
  services: [
    { id: 's1', name: 'Lavagem detalhada', priceCents: 15000, minutes: 90 },
    { id: 's2', name: 'Polimento técnico', priceCents: 45000, minutes: 240 },
    { id: 's3', name: 'Higienização interna', priceCents: 28000, minutes: 180 },
  ],
  orders: [
    { id: 'o1', vehicleId: 'v1', serviceId: 's2', serviceName: 'Polimento técnico', date: today, time: '08:30', status: 'Em execução', priceCents: 45000 },
    { id: 'o2', vehicleId: 'v2', serviceId: 's1', serviceName: 'Lavagem detalhada', date: today, time: '10:00', status: 'Pronto', priceCents: 15000 },
    { id: 'o3', vehicleId: 'v3', serviceId: 's3', serviceName: 'Higienização interna', date: today, time: '14:00', status: 'Agendado', priceCents: 28000 },
  ],
  payments: [{ id: 'p1', orderId: 'o2', amountCents: 15000, date: today, method: 'Pix' }],
}

const demoCustomers = [
  { id: 'demo-c4', name: 'Camila Ribeiro', phone: '(00) 90000-0104' },
  { id: 'demo-c5', name: 'Lucas Andrade', phone: '(00) 90000-0105' },
  { id: 'demo-c6', name: 'Fernanda Oliveira', phone: '(00) 90000-0106' },
  { id: 'demo-c7', name: 'Diego Mendes', phone: '(00) 90000-0107' },
  { id: 'demo-c8', name: 'Beatriz Nascimento', phone: '(00) 90000-0108' },
  { id: 'demo-c9', name: 'André Carvalho', phone: '(00) 90000-0109' },
]
const demoVehicles = [
  ['Fiat Pulse', 'DEU4A14', 'Branco'],
  ['Volkswagen Nivus', 'DEU4A15', 'Vermelho'],
  ['Hyundai HB20', 'DEU4A16', 'Prata'],
  ['Ford Ranger', 'DEU4A17', 'Preto'],
  ['Nissan Kicks', 'DEU4A18', 'Azul'],
  ['Chevrolet Tracker', 'DEU4A19', 'Cinza'],
].map(([model, plate, color], index) => ({ id: 'demo-v' + (index + 4), customerId: demoCustomers[index].id, model, plate, color }))
const demoServices = [
  { id: 'demo-s4', name: 'Vitrificação de pintura', priceCents: 89000, minutes: 360, commission: 10 },
  { id: 'demo-s5', name: 'Restauração de faróis', priceCents: 19000, minutes: 75, commission: 8 },
  { id: 'demo-s6', name: 'Descontaminação de pintura', priceCents: 23000, minutes: 120, commission: 8 },
]
const demoOrders = [
  ['demo-o4', 4, 4, 0, '08:00', 'Em execução', 30000],
  ['demo-o5', 5, 5, 0, '10:45', 'Pronto', 19000],
  ['demo-o6', 6, 6, 0, '13:30', 'Agendado', 0],
  ['demo-o7', 7, 3, 0, '15:00', 'Entregue', 28000],
  ['demo-o8', 8, 1, 1, '08:30', 'Entregue', 15000],
  ['demo-o9', 9, 2, 1, '10:00', 'Entregue', 45000],
  ['demo-o10', 4, 5, 1, '13:00', 'Pronto', 10000],
  ['demo-o11', 5, 3, 1, '16:15', 'Cancelado', 0],
  ['demo-o12', 6, 4, 2, '08:00', 'Entregue', 89000],
  ['demo-o13', 7, 6, 3, '11:00', 'Entregue', 23000],
  ['demo-o14', 8, 2, 4, '09:15', 'Entregue', 45000],
  ['demo-o15', 9, 5, 5, '14:00', 'Entregue', 19000],
  ['demo-o16', 6, 1, 6, '08:45', 'Entregue', 15000],
].map(([id, vehicle, service, daysAgo, time, status, amountCents]) => {
  const catalogItem = [...initial.services, ...demoServices][service - 1]
  const date = daysBefore(today, daysAgo)
  return {
    order: { id, vehicleId: 'demo-v' + vehicle, serviceId: catalogItem.id, serviceName: catalogItem.name, date, time, status, priceCents: catalogItem.priceCents, ...(status === 'Entregue' ? { deliveredDate: date } : {}) },
    payment: amountCents ? { id: id + '-payment', orderId: id, date, amountCents, method: vehicle % 2 ? 'Pix' : 'Cartão de débito' } : null,
  }
})
const demoExamples = {
  customers: demoCustomers,
  vehicles: demoVehicles,
  services: demoServices,
  orders: demoOrders.map(entry => entry.order),
  payments: demoOrders.flatMap(entry => entry.payment ? [entry.payment] : []),
  expenses: [
    { id: 'demo-e1', name: 'Reposição de produtos', date: today, amountCents: 18500 },
    { id: 'demo-e2', name: 'Lavagem de microfibras', date: daysBefore(today, 1), amountCents: 6500 },
    { id: 'demo-e3', name: 'Material de polimento', date: daysBefore(today, 4), amountCents: 9700 },
  ],
  quotes: [
    { id: 'demo-q1', vehicleId: 'demo-v8', serviceId: 'demo-s4', priceCents: 85000, date: today, time: '16:00' },
    { id: 'demo-q2', vehicleId: 'demo-v9', serviceId: 'demo-s6', priceCents: 21000, date: today, time: '16:30' },
  ],
}

function withDemoExamples(data) {
  if (data.demoExamplesAdded) return data
  const next = { ...data, demoExamplesAdded: true }
  for (const [collection, examples] of Object.entries(demoExamples)) {
    const records = data[collection]
    const existing = new Set(records.map(row => row.id))
    next[collection] = [...records, ...examples.filter(row => !existing.has(row.id))]
  }
  return next
}

const prefix = 'patiogo:v1:businesses:'
const directoryKey = 'patiogo:v1:businessDirectory'

export function loadDirectory() {
  try {
    return JSON.parse(localStorage.getItem(directoryKey)) ?? ['demo']
  } catch {
    return ['demo']
  }
}

export function registerBusiness(id, settings, directory) {
  saveBusiness(id, { ...emptyBusiness(), settings })
  localStorage.setItem(directoryKey, JSON.stringify([...directory, id]))
}

function emptyBusiness() {
  return { ...Object.fromEntries(Object.keys(initial).map(key => [key, []])), settings: { name: '', phone: '', address: '' } }
}

export function loadBusiness(id) {
  const base = id === 'demo' ? initial : emptyBusiness()
  let data = base
  try {
    const saved = localStorage.getItem(prefix + id)
    if (saved) data = { ...base, ...JSON.parse(saved) }
  } catch {
    // Use sample or empty data when storage is unavailable.
  }
  return id === 'demo' ? withDemoExamples(data) : data
}

export function saveBusiness(id, data) {
  localStorage.setItem(prefix + id, JSON.stringify(data))
}
