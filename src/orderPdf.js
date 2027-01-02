import { jsPDF } from 'jspdf'
import { money } from './data.js'

export function orderPdf({ company, order, details }) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const accent = company.printColor || '#246b55'
  const ink = '#152420'
  const muted = '#51635e'
  const mint = '#dff5ec'
  const left = 14
  const width = 182
  const right = left + width
  let y = 14

  function newPage() {
    pdf.addPage()
    y = 14
  }

  function reserve(height) {
    if (y + height > 283) newPage()
  }

  function font(size, bold, color = ink) {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    pdf.setTextColor(color)
  }

  function text(value, x = left, maxWidth = width, size = 11, bold = false, color = ink, align = 'left') {
    font(size, bold, color)
    const lines = pdf.splitTextToSize(String(value), maxWidth)
    for (const line of lines) {
      reserve(size * .45)
      pdf.text(line, x, y, { align, baseline: 'top' })
      y += size * .45
    }
  }

  function image(data, x, top, maxWidth, maxHeight) {
    const properties = pdf.getImageProperties(data)
    const scale = Math.min(maxWidth / properties.width, maxHeight / properties.height)
    const w = properties.width * scale
    const h = properties.height * scale
    pdf.addImage(data, properties.fileType, x + (maxWidth - w) / 2, top + (maxHeight - h) / 2, w, h)
  }

  function line(color, thickness = .25) {
    pdf.setDrawColor(color)
    pdf.setLineWidth(thickness)
    pdf.line(left, y, right, y)
  }

  function row(values, fractions, { fill = '#ffffff', color = ink, bold = false, firstBold = false, numeric = false } = {}) {
    let x = left
    const cells = values.map((value, index) => {
      const cellWidth = width * fractions[index]
      const isBold = bold || (firstBold && index === 0)
      const align = numeric && index > 0 ? 'right' : 'left'
      font(11, isBold, color)
      const lines = pdf.splitTextToSize(String(value || '—'), cellWidth - 7)
      const cell = { lines, isBold, align, x: align === 'right' ? x + cellWidth - 3.5 : x + 3.5 }
      x += cellWidth
      return cell
    })
    const height = 6 + Math.max(...cells.map(cell => cell.lines.length)) * 5
    reserve(height)
    pdf.setFillColor(fill)
    pdf.rect(left, y, width, height, 'F')
    for (const cell of cells) {
      font(11, cell.isBold, color)
      const top = y + (height - cell.lines.length * 5) / 2
      cell.lines.forEach((value, index) => pdf.text(value, cell.x, top + index * 5, { align: cell.align, baseline: 'top' }))
    }
    y += height
    line('#d5e3dd')
  }

  if (company.logo) {
    image(company.logo, left, y, 30, 24)
  } else {
    pdf.setFillColor(mint)
    pdf.roundedRect(left, y + 4, 16, 16, 3, 3, 'F')
    font(12, true)
    pdf.text(company.name.slice(0, 2).toUpperCase(), left + 8, y + 13.5, { align: 'center' })
  }
  const companyX = left + (company.logo ? 35 : 21)
  text(company.name, companyX, right - companyX, 17, true)
  for (const contact of ['CNPJ ' + (company.document || 'a configurar'), company.phone, company.email, company.address]) {
    if (contact) text(contact, companyX, right - companyX, 10.5, false, muted)
  }
  y = Math.max(38, y) + 4
  line(accent, .6)
  y += 7
  text('Ordem de serviço', 105, width, 22, true, ink, 'center')
  text('OS #' + order.id, 105, width, 10, false, muted, 'center')
  y += 6
  const fields = [.33, .67]
  row(['Campo', 'Informação'], fields, { fill: '#18342a', color: '#ffffff', bold: true })
  details.forEach((detail, index) => row(detail, fields, { firstBold: true, fill: index % 2 ? '#ffffff' : '#f0f5f2' }))
  y += 7
  const columns = [.42, .29, .29]
  const original = money(order.originalPriceCents ?? order.priceCents)
  const final = money(order.priceCents)
  reserve(46)
  line(accent, .6)
  row(['Serviço', 'Original', 'Final'], columns, { fill: mint, bold: true, numeric: true })
  row([order.serviceName, original, final], columns, { fill: '#f0f5f2', numeric: true })
  row(['Subtotal', original, final], columns, { bold: true, numeric: true })
  row(['Valor total', final], [.71, .29], { fill: mint, bold: true, numeric: true })

  if (order.condition?.length || order.damage || order.notes || order.photos?.length) {
    y += 7
    reserve(15)
    text('Condições do veículo', left, width, 14, true)
    if (order.condition?.length) text(order.condition.join(' · '))
    if (order.damage) text('Avarias  ·  ' + order.damage)
    if (order.notes) text('Observações  ·  ' + order.notes)
    y += 4
    for (const [index, photo] of (order.photos ?? []).entries()) {
      if (index % 2 === 0) reserve(48)
      image(photo, index % 2 ? 108 : left, y, 88, 42)
      if (index % 2 || index === order.photos.length - 1) y += 48
    }
  }
  reserve(12)
  y += 5
  line('#d5e3dd')
  y += 3
  text('PatioGo · Gestão para estética automotiva', 105, width, 9, false, muted, 'center')
  return pdf.output('blob')
}
