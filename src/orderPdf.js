import { jsPDF } from 'jspdf'
import { money } from './data.js'

export function orderPdf({ company, order, details }) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const accent = company.printColor || '#246b55'
  let y = 18

  function reserve(height) {
    if (y + height <= 280) return
    pdf.addPage()
    y = 18
  }

  function text(value, x = 16, width = 178, size = 11, bold = false) {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    const lines = pdf.splitTextToSize(String(value), width)
    for (const line of lines) {
      reserve(size * .45)
      pdf.text(line, x, y)
      y += size * .45
    }
  }

  function image(data, x, top, width, height) {
    const properties = pdf.getImageProperties(data)
    const scale = Math.min(width / properties.width, height / properties.height)
    pdf.addImage(data, properties.fileType, x, top, properties.width * scale, properties.height * scale)
  }

  if (company.logo) image(company.logo, 16, 12, 32, 26)
  const left = company.logo ? 53 : 16
  text(company.name, left, 194 - left, 17, true)
  text('CNPJ ' + (company.document || 'a configurar'), left, 194 - left)
  for (const contact of [company.phone, company.email, company.address]) {
    if (contact) text(contact, left, 194 - left)
  }
  y = Math.max(44, y + 5)
  pdf.setDrawColor(accent)
  pdf.line(16, y, 194, y)
  y += 10
  text('Ordem de serviço', 16, 178, 19, true)
  text('OS #' + order.id)
  y += 5
  for (const [label, value] of details) text(label + '  ·  ' + (value || '—'))
  y += 5
  text(order.serviceName, 16, 178, 14, true)
  text('Valor original  ·  ' + money(order.originalPriceCents ?? order.priceCents))
  text('Valor final  ·  ' + money(order.priceCents))
  y += 3
  reserve(16)
  pdf.setFillColor('#e5f5ef')
  pdf.rect(16, y - 5, 178, 12, 'F')
  text('Valor total  ·  ' + money(order.priceCents), 20, 170, 14, true)
  y += 8
  if (order.condition?.length || order.damage || order.notes || order.photos?.length) {
    reserve(15)
    text('Condições do veículo', 16, 178, 14, true)
    if (order.condition?.length) text(order.condition.join(' · '))
    if (order.damage) text('Avarias  ·  ' + order.damage)
    if (order.notes) text('Observações  ·  ' + order.notes)
    y += 4
    for (const [index, photo] of (order.photos ?? []).entries()) {
      if (index % 2 === 0) reserve(60)
      image(photo, index % 2 ? 107 : 16, y, 87, 54)
      if (index % 2 || index === order.photos.length - 1) y += 60
    }
  }
  text('PatioGo · Gestão para estética automotiva', 16, 178, 9)
  return pdf.output('blob')
}
