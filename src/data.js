export const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bahia' }).format(new Date())
export const statuses = ['Agendado', 'Em execução', 'Pronto', 'Entregue', 'Cancelado']
export const money = cents => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
export const dateLabel = date => date ? date.split('-').reverse().join('/') : '—'
export function daysBefore(date, days) {
  const result = new Date(date + 'T00:00:00Z')
  result.setUTCDate(result.getUTCDate() - days)
  return result.toISOString().slice(0, 10)
}
