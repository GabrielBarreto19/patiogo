export const collections = ['customers', 'vehicles', 'services', 'staff', 'quotes', 'orders', 'payments', 'expenses', 'requests']

export function emptyRecords() {
  return Object.fromEntries(collections.map(type => [type, []]))
}

export function readLegacyRecords(companyId) {
  const saved = localStorage.getItem('patiogo:v1:businesses:' + companyId)
  if (!saved) return emptyRecords()
  const data = JSON.parse(saved)
  const records = emptyRecords()
  for (const type of collections) {
    if (data[type] === undefined) continue
    if (!Array.isArray(data[type]) || data[type].some(row => !/^[a-zA-Z0-9_-]{1,128}$/.test(row?.id))) {
      throw new Error('Cadastro antigo inválido.')
    }
    records[type] = data[type]
  }
  return records
}

export function serializeRecords(data) {
  const documents = new Map()
  for (const type of collections) {
    for (const row of data[type]) {
      const key = type + '_' + row.id
      const record = { ...row }
      if (type === 'orders' && row.photos) {
        delete record.photos
        record.photoParts = row.photos.map((photo, index) => {
          const parts = []
          for (let offset = 0; offset < photo.length; offset += 700000) {
            const part = key + '_photo_' + index + '_' + parts.length
            documents.set(part, { type: 'photo', content: photo.slice(offset, offset + 700000) })
            parts.push(part)
          }
          return parts
        })
      }
      documents.set(key, { type, record: JSON.parse(JSON.stringify(record)) })
    }
  }
  return documents
}

export function restoreRecords(documents) {
  const data = emptyRecords()
  for (const { type, record } of documents.values()) {
    if (!collections.includes(type)) continue
    const row = { ...record }
    if (type === 'orders' && row.photoParts) {
      row.photos = row.photoParts.map(parts => parts.map(part => {
        const photo = documents.get(part)
        if (!photo?.content) throw new Error('Foto incompleta.')
        return photo.content
      }).join(''))
      delete row.photoParts
    }
    data[type].push(row)
  }
  return data
}

export function mergeLegacyRecords(current, legacy) {
  const merged = { ...current }
  const normalize = name => name.trim().toLowerCase().replace(/\s+/g, ' ')
  const serviceIds = new Map()
  for (const service of legacy.services) {
    const match = current.services.find(item => normalize(item.name) === normalize(service.name))
    if (match) serviceIds.set(service.id, match.id)
  }
  let count = 0
  for (const type of collections) {
    const ids = new Set(current[type].map(row => row.id))
    const pending = legacy[type]
      .filter(row => !ids.has(row.id) && !(type === 'services' && serviceIds.has(row.id)))
      .map(row => serviceIds.has(row.serviceId) ? { ...row, serviceId: serviceIds.get(row.serviceId) } : row)
    count += pending.length
    merged[type] = [...current[type], ...pending]
  }
  return { merged, count }
}
