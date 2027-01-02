import { useEffect, useMemo, useState } from 'react'
import { dateLabel, money } from './data'
import DeveloperCredit from './DeveloperCredit'

function PdfActions({ company, order, details, vehicle }) {
  const [pdf, setPdf] = useState(null)
  const [error, setError] = useState('')
  const filename = 'OS-' + (vehicle?.plate || order.id).replace(/[^a-zA-Z0-9-]/g, '') + '-' + order.date + '.pdf'

  useEffect(() => {
    let active = true
    let url
    import('./orderPdf').then(({ orderPdf }) => {
      if (!active) return
      const blob = orderPdf({ company, order, details })
      url = URL.createObjectURL(blob)
      const file = new File([blob], filename, { type: 'application/pdf' })
      setPdf({ url, file })
    }).catch(() => {
      if (active) setError('Não foi possível gerar o PDF. Tente imprimir a OS.')
    })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [company, order, details, filename])

  async function share() {
    setError('')
    try {
      await navigator.share({ files: [pdf.file] })
    } catch (failure) {
      if (failure.name !== 'AbortError') setError('Salve o PDF e anexe o arquivo pelo WhatsApp.')
    }
  }

  return <>
    {pdf ? <a className="button primary" href={pdf.url} download={filename}>Salvar PDF</a>
      : !error && <span role="status">Preparando PDF…</span>}
    {pdf && navigator.share && navigator.canShare?.({ files: [pdf.file] }) && <button onClick={share}>Compartilhar</button>}
    <button onClick={() => window.print()}>Imprimir</button>
    {error && <p role="alert" className="error">{error}</p>}
  </>
}

export default function OrderDocument({ order, company, customer, vehicle, onClose }) {
  const original = order.originalPriceCents ?? order.priceCents
  const details = useMemo(() => [
    ['Cliente', customer?.name],
    ['Veículo', vehicle?.model],
    ...(order.vehicleSize ? [['Porte', order.vehicleSize]] : []),
    ['Placa', vehicle?.plate],
    ['Data', dateLabel(order.date) + ' às ' + order.time],
  ], [customer, vehicle, order])
  return <div className="document-view">
    <header className="document-toolbar">
      <button onClick={onClose}>Voltar</button>
      <PdfActions company={company} order={order} details={details} vehicle={vehicle} />
    </header>
    <article className="os-document" style={{ '--document-accent': company.printColor || '#246b55' }}>
      <header className="os-company">
        {company.logo ? <img className="os-logo" src={company.logo} alt="Logo da empresa" /> : <span className="os-mark" aria-hidden="true">{company.name.slice(0, 2).toUpperCase()}</span>}
        <div>
          <strong>{company.name}</strong>
          <p>CNPJ {company.document || 'a configurar'}</p>
          {company.phone && <p>Telefone {company.phone}</p>}
          {company.email && <p>{company.email}</p>}
          {company.address && <p>{company.address}</p>}
        </div>
      </header>
      <div className="os-title"><h1>Ordem de serviço</h1><p>OS #{order.id}</p></div>
      <table className="os-table os-details">
        <thead><tr><th scope="col">Campo</th><th scope="col">Informação</th></tr></thead>
        <tbody>{details.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value || '—'}</td></tr>)}</tbody>
      </table>
      <table className="os-table os-values">
        <thead><tr><th scope="col">Serviço</th><th scope="col">Original</th><th scope="col">Final</th></tr></thead>
        <tbody><tr><td>{order.serviceName}</td><td>{money(original)}</td><td>{money(order.priceCents)}</td></tr></tbody>
        <tfoot>
          <tr><th scope="row">Subtotal</th><td>{money(original)}</td><td>{money(order.priceCents)}</td></tr>
          <tr className="os-total"><th scope="row" colSpan="2">Valor total</th><td>{money(order.priceCents)}</td></tr>
        </tfoot>
      </table>
      {(!!order.condition?.length || order.damage || order.notes || !!order.photos?.length) && <div className="os-inspection">
        <h2>Condições do veículo</h2>
        {!!order.condition?.length && <p>{order.condition.join(' · ')}</p>}
        {order.damage && <p><strong>Avarias</strong> {order.damage}</p>}
        {order.notes && <p><strong>Observações</strong> {order.notes}</p>}
        {order.photos?.map((photo, index) => <img key={index} src={photo} alt={'Foto ' + (index + 1) + ' da entrada'} />)}
      </div>}
      <footer>PatioGo · Gestão para estética automotiva</footer>
    </article>
    <DeveloperCredit />
  </div>
}
