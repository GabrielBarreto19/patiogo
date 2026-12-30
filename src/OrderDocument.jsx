import { dateLabel, money } from './data'
import DeveloperCredit from './DeveloperCredit'

export default function OrderDocument({ order, company, customer, vehicle, onClose }) {
  const original = order.originalPriceCents ?? order.priceCents
  const details = [
    ['Cliente', customer?.name],
    ['Veículo', vehicle?.model],
    ['Placa', vehicle?.plate],
    ['Data', dateLabel(order.date) + ' às ' + order.time],
  ]
  return <div className="document-view">
    <header className="document-toolbar">
      <button onClick={onClose}>Voltar</button>
      <button className="primary" onClick={() => window.print()}>Imprimir / salvar PDF</button>
    </header>
    <article className="os-document" style={{ '--document-accent': company.printColor || '#246b55' }}>
      <header className="os-company">
        <span className="os-mark" aria-hidden="true">{company.name.slice(0, 2).toUpperCase()}</span>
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
