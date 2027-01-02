export const sizes = ['Pequeno', 'Médio', 'Grande']

export function servicePrice(service, size) {
  return service?.prices ? service.prices[size] : service?.priceCents
}

export function originalPrice(record, vehicle, service, size) {
  if (record.vehicleId === vehicle?.id && record.serviceId === service?.id) {
    return record.originalPriceCents ?? record.priceCents
  }
  return servicePrice(service, size)
}

export function serviceSummary(service, money) {
  return service.prices ? sizes.map(size => size + ' ' + money(service.prices[size])).join(' · ') : money(service.priceCents)
}
