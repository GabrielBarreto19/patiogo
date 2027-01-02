import { sizes, servicePrice, originalPrice, serviceSummary } from './pricing'
import { useEffect, useMemo, useState } from 'react'
import { daysBefore, dateLabel, money, statuses, today } from './data'
import Administration, { Brand } from './Administration'
import OrderDocument from './OrderDocument'
import { emptyRecords, mergeLegacyRecords, readLegacyRecords } from './records'
import { watchRecords, saveRecords, saveCloudSettings } from './firebase'
import './App.css'
import DeveloperCredit from './DeveloperCredit'

const nav = [
  ['inicio', 'Dashboard', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  ['agenda', 'Agenda', 'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18'],
  ['patio', 'Pátio', 'M3 21V9l9-6 9 6v12 M2 21h20 M7 21V11h10v10 M7 15h10 M7 18h10'],
  ['ordens', 'Ordens de serviço', 'M8 4H5v17h14V4h-3 M8 2h8v5H8z M8 12h8 M8 16h6'],
  ['clientes', 'Clientes', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2'],
  ['veiculos', 'Veículos', 'M5 11l2-6h10l2 6 M3 12l2-1h14l2 1v6H3z M5 18v2 M19 18v2 M7 15h1 M16 15h1'],
  ['servicos', 'Serviços', 'M14 5a5 5 0 0 0-6 6L3 16a3 3 0 0 0 5 5l5-5a5 5 0 0 0 6-6l-3 3-4-4z'],
  ['financeiro', 'Financeiro', 'M3 5h18v14H3z M16 10h5v4h-5a2 2 0 0 1 0-4z'],
  ['orcamentos', 'Orçamentos', 'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h5'],
  // ['solicitacoes', 'Solicitações', 'M3 13l3-8h12l3 8v6H3z M3 13h5l2 3h4l2-3h5'],
  ['equipe', 'Equipe', 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2 M17 5a3 3 0 0 1 0 6 M19 15a4 4 0 0 1 3 4v2'],
  // ['comissoes', 'Comissões', 'M5 19L19 5 M8 7a2 2 0 1 0-4 0 2 2 0 0 0 4 0z M20 17a2 2 0 1 0-4 0 2 2 0 0 0 4 0z'],
  ['relatorios', 'Relatórios', 'M3 3v18h18 M8 17v-5 M13 17V8 M18 17V5'],
  // ['pos-venda', 'Pós-venda', 'M4 11a8 8 0 1 1 2 7 M4 5v6h6'],
  ['configuracoes', 'Configurações', 'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6'],
]
const dashboardPeriods = [['today', 'Hoje'], ['yesterday', 'Ontem'], ['week', 'Últimos 7 dias']]

const mobilePages = ['inicio', 'patio', 'agenda']
const addIcon = 'M12 5v14M5 12h14'
const moreIcon = 'M5 12h.01M12 12h.01M19 12h.01'

function NavIcon({ path }) {
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
}

function NavLink({ item, page, onClick, label }) {
  const [id, title, icon] = item
  return <a href={'#' + id} aria-current={page === id ? 'page' : undefined} onClick={onClick}><NavIcon path={icon} /><span>{label ?? title}</span></a>
}

const pageInfo = {
  inicio: ['Dashboard', 'Acompanhe a operação da sua estética automotiva.'],
  agenda: ['Agenda', 'Consulte os horários e organize os atendimentos.'],
  patio: ['Pátio', 'Acompanhe os veículos da chegada até a entrega.'],
  ordens: ['Ordens de serviço', 'Consulte os atendimentos e atualize a execução.'],
  clientes: ['Clientes', 'Gerencie os contatos da sua estética.'],
  veiculos: ['Veículos', 'Consulte veículos e seus proprietários.'],
  servicos: ['Serviços', 'Gerencie o catálogo, os preços e a duração dos serviços.'],
  financeiro: ['Financeiro', 'Acompanhe recebimentos e saldos das ordens de serviço.'],
  orcamentos: ['Orçamentos', 'Registre propostas e converta as aprovadas em ordens de serviço.'],
  solicitacoes: ['Solicitações', 'Confirme os agendamentos solicitados pela vitrine.'],
  vitrine: ['Agendamento online', 'Escolha um serviço e envie sua solicitação.'],
  equipe: ['Equipe', 'Cadastre os responsáveis pelos serviços e seus perfis.'],
  comissoes: ['Comissões', 'Consulte as comissões das ordens entregues.'],
  relatorios: ['Relatórios', 'Acompanhe os serviços entregues e o resultado financeiro.'],
  'pos-venda': ['Pós-venda', 'Encontre clientes que podem estar na hora de voltar.'],
  configuracoes: ['Configurações', 'Edite os dados do seu estabelecimento.'],
}
const fields = {
  customers: [['name', 'Nome'], ['phone', 'Telefone', 'tel']],
  vehicles: [['customerId', 'Proprietário', 'customers'], ['model', 'Marca e modelo'], ['plate', 'Placa'], ['vehicleType', 'Tipo de veículo', 'vehicleTypes'], ['size', 'Porte', 'sizes'], ['color', 'Cor']],
  services: [['name', 'Nome do serviço'], ['vehicleType', 'Aplicação', 'serviceTypes'], ['pricing', 'Tipo de preço', 'pricing'], ['minutes', 'Duração (min)', 'number'], ['commission', 'Comissão (%)', 'percent']],
  orders: [['vehicleId', 'Veículo', 'vehicles'], ['serviceId', 'Serviço', 'services'], ['finalPrice', 'Valor final negociado (R$)', 'currency'], ['date', 'Data', 'date'], ['time', 'Horário', 'time'], ['status', 'Status', 'statuses'], ['staffId', 'Responsável', 'staff'], ['condition', 'Checklist de entrada', 'checks'], ['damage', 'Avarias identificadas', 'textarea'], ['notes', 'Observações', 'textarea'], ['photos', 'Fotos da entrada', 'photos']],
  payments: [['orderId', 'Ordem de serviço', 'payable'], ['amountCents', 'Valor (R$)', 'currency'], ['date', 'Data', 'date'], ['method', 'Forma de pagamento', 'methods']],
  staff: [['name', 'Nome'], ['role', 'Perfil previsto', 'roles']],
  expenses: [['name', 'Descrição'], ['amountCents', 'Valor (R$)', 'currency'], ['date', 'Data', 'date']],
  quotes: [['vehicleId', 'Veículo', 'vehicles'], ['serviceId', 'Serviço', 'services'], ['priceCents', 'Valor proposto (R$)', 'currency'], ['date', 'Data sugerida', 'date'], ['time', 'Horário sugerido', 'time']],
  requests: [['name', 'Nome'], ['phone', 'Telefone', 'tel'], ['model', 'Veículo'], ['plate', 'Placa'], ['vehicleType', 'Tipo de veículo', 'vehicleTypes'], ['size', 'Porte', 'sizes'], ['serviceId', 'Serviço', 'services'], ['date', 'Data desejada', 'date'], ['time', 'Horário desejado', 'time']],
  settings: [['name', 'Nome do estabelecimento'], ['phone', 'Telefone', 'tel'], ['address', 'Endereço'], ['document', 'CNPJ'], ['email', 'E-mail', 'email'], ['printColor', 'Cor do documento', 'color'], ['dailyGoal', 'Meta diária (R$)', 'currency'], ['monthlyGoal', 'Meta mensal (R$)', 'currency'], ['returnMessage', 'Mensagem de pós-venda', 'textarea']],
}
const appointmentFields = fields.orders.filter(([name]) => ['vehicleId', 'serviceId', 'date', 'time', 'notes'].includes(name))
const labels = { customers: 'cliente', vehicles: 'veículo', services: 'serviço', orders: 'ordem de serviço', payments: 'recebimento', staff: 'funcionário', expenses: 'despesa', quotes: 'orçamento', requests: 'solicitação' }
const catalog = { clientes: 'customers', veiculos: 'vehicles', servicos: 'services', equipe: 'staff' }
const inspection = ['Lataria conferida', 'Vidros conferidos', 'Interior conferido', 'Pertences conferidos']
const config = {
  staff: [['Nome', 'Perfil'], row => [row.name, row.role]],
  customers: [['Nome', 'Telefone'], row => [row.name, row.phone]],
  vehicles: [['Veículo', 'Placa', 'Porte', 'Cor', 'Proprietário'], (row, db) => [row.model, row.plate, row.size || 'A definir', row.color, db.customers.find(customer => customer.id === row.customerId)?.name]],
  services: [['Serviço', 'Preço', 'Duração'], row => [row.name + (row.vehicleType === 'moto' ? ' · Moto' : row.vehicleType === 'car' ? ' · Carro' : ''), serviceSummary(row, money), row.minutes + ' min']],
}

async function preparePhoto(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d', { alpha: false })
  try {
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', .75)
  } finally {
    bitmap.close()
  }
}

function getPage() {
  const hash = location.hash.slice(1)
  return Object.hasOwn(pageInfo, hash) ? hash : 'inicio'
}

function Status({ value }) {
  return <span className="status" data-status={value}>{value}</span>
}

function Table({ columns, rows, action, empty = 'Nenhum registro encontrado.' }) {
  return rows.length ? <div className="table-wrap"><table><thead><tr>{columns.map(column => <th key={column}>{column}</th>)}{action && <th>Ações</th>}</tr></thead>
    <tbody>{rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={index} data-label={columns[index]}>{cell ?? '—'}</td>)}{action && <td data-label="Ações">{action(id)}</td>}</tr>)}</tbody>
  </table></div> : <div className="empty">{empty}</div>
}

function CompanyLogoField({ logo }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [remove, setRemove] = useState(false)

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  return <div className="wide logo-field">
    <label>Logo da empresa para a OS
      <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" onChange={event => {
        const selected = event.target.files[0] ?? null
        setPreview(selected ? URL.createObjectURL(selected) : '')
        setFile(selected)
        setRemove(false)
      }} />
    </label>
    <small>PNG, JPG ou WebP de até 5 MB. Salve as alterações para aplicar.</small>
    {!remove && (preview || logo) && <img src={preview || logo} alt="Prévia da logo da empresa" />}
    {logo && !file && <label className="check"><input type="checkbox" name="removeLogo" checked={remove} onChange={event => setRemove(event.target.checked)} />Remover logo</label>}
  </div>
}

async function prepareLogo(file) {
  if (file.size > 5000000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Selecione uma imagem PNG, JPG ou WebP de até 5 MB.')
  }
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const logo = canvas.toDataURL('image/webp', .92)
    if (logo.length > 600000) throw new Error('A imagem é muito complexa. Use uma versão menor da logo.')
    return logo
  } finally {
    bitmap.close()
  }
}

function RecordForm({ type, record, options, onSubmit, busy = false, cloudSettings = false, appointment = false, text = 'Salvar' }) {
  const [pricing, setPricing] = useState(record.prices ? 'sized' : 'fixed')
  const [vehicleId, setVehicleId] = useState(record.vehicleId)
  const [vehicleType, setVehicleType] = useState(record.vehicleType || 'car')
  const [serviceId, setServiceId] = useState(record.serviceId)
  const [size, setSize] = useState('')
  const vehicle = options.catalogVehicles.find(item => item.id === vehicleId)
  const category = type === 'requests' ? vehicleType : vehicle?.vehicleType || 'car'
  const availableServices = options.catalogServices.filter(item => !item.vehicleType || item.vehicleType === category || item.id === record.serviceId && vehicleId === record.vehicleId)
  const service = availableServices.find(item => item.id === serviceId)
  const existing = record.id && record.vehicleId === vehicleId && record.serviceId === serviceId
  const selectedSize = existing ? record.vehicleSize : vehicle?.size || size
  const price = originalPrice(record, vehicle, service, selectedSize)
  const needsSize = !existing && service?.prices && !vehicle?.size && type !== 'requests'
  return <form onSubmit={onSubmit} className="form">
    {type === 'settings' && <CompanyLogoField logo={record.logo} />}
    {(appointment ? appointmentFields : fields[type]).map(([name, label, kind = 'text']) => {
      if (name === 'vehicleType') return <label key={name}>{label}
        <select name={name} defaultValue={record.vehicleType || (type === 'services' ? 'all' : 'car')} onChange={event => {
          setVehicleType(event.target.value)
          setServiceId('')
        }}>
          {options[kind].map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
      if (name === 'pricing') return <div className="wide pricing-fields" key={name}>
        <label>{label}<select name="pricing" value={pricing} onChange={event => setPricing(event.target.value)}>
          {options.pricing.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        {(pricing === 'sized' ? sizes : ['Preço']).map(item => <label key={item}>{item} (R$)
          <input name={item} type="number" min="0.01" step="0.01" required defaultValue={(pricing === 'sized' ? record.prices?.[item] : record.priceCents) / 100 || ''} />
        </label>)}
      </div>
      if (name === 'serviceId') return <div key={name} className="pricing-fields">
        <label>{label}<select name={name} value={serviceId ?? ''} onChange={event => setServiceId(event.target.value)} required>
          <option value="">Selecione</option>{availableServices.map(item => <option key={item.id} value={item.id}>{item.name} · {item.prices ? 'Por porte' : money(item.priceCents)}</option>)}
        </select></label>
        {needsSize && <label>Porte do veículo<select name="vehicleSize" value={size} onChange={event => setSize(event.target.value)} required>
          <option value="">Selecione</option>{sizes.map(item => <option key={item}>{item}</option>)}
        </select></label>}
        {price != null && <small>Preço original{selectedSize && ' · ' + selectedSize} · {money(price)}</small>}
      </div>
      if (type === 'quotes' && name === 'priceCents') return <label key={name}>{label}
        <input key={vehicleId + ':' + serviceId + ':' + selectedSize} name={name} type="number" min="0.01" step="0.01" required defaultValue={(existing ? record.priceCents : price) / 100 || ''} />
      </label>
      const value = name === 'finalPrice' ? record.negotiatedPriceCents ?? '' : record[name] ?? ''
      const optional = ['notes', 'color', 'address', 'staffId', 'condition', 'damage', 'photos', 'commission', 'document', 'dailyGoal', 'monthlyGoal', 'returnMessage', 'email', 'finalPrice'].includes(name) || (type === 'settings' && name === 'phone')
      if (kind === 'checks') return <fieldset key={name} className="wide"><legend>{label}</legend>{inspection.map(item => <label className="check" key={item}><input type="checkbox" name={name} value={item} defaultChecked={record.condition?.includes(item)} />{item}</label>)}</fieldset>
      if (kind === 'photos') return <div key={name} className="wide"><label>{label}<input type="file" name={name} multiple accept="image/jpeg,image/png,image/webp" /></label><label>Tirar foto<input type="file" name="camera" accept="image/*" capture="environment" /></label>{record.photos?.map((photo, index) => <label className="check" key={index}><img className="thumb" src={photo} alt={'Foto ' + (index + 1) + ' da entrada'} /><input type="checkbox" name="removePhoto" value={index} />Remover</label>)}</div>
      return <label key={name} className={kind === 'textarea' ? 'wide' : ''}>{label}
        {options[kind] ? <select name={name} onChange={name === 'vehicleId' ? event => { setVehicleId(event.target.value); setServiceId(''); setSize('') } : undefined} defaultValue={value} required={!optional}><option value="">Selecione</option>{options[kind].map(([id, caption]) => <option value={id} key={id}>{caption}</option>)}</select>
          : kind === 'textarea' ? <textarea name={name} defaultValue={value} rows="3" />
            : <input name={name} readOnly={cloudSettings && name === 'document'} type={['currency', 'percent'].includes(kind) ? 'number' : kind} max={kind === 'percent' ? '100' : undefined} min={kind === 'currency' ? '0.01' : kind === 'percent' ? '0' : kind === 'number' ? '1' : undefined} step={kind === 'currency' ? '0.01' : kind === 'percent' ? '0' : undefined} defaultValue={kind === 'currency' && value !== '' ? value / 100 : kind === 'color' && !value ? '#246b55' : value} required={!optional} />}
      </label>
    })}
    <div className="wide form-actions"><button className="primary" type="submit" disabled={busy}>{busy ? 'Salvando…' : text}</button></div>
  </form>
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('patiogo:theme') === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('patiogo:theme', theme)
    } catch {
      // The theme still applies for the current session.
    }
  }, [theme])

  const themeAction = theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'
  const themeToggle = <button className="theme-toggle" type="button" aria-label={themeAction} title={themeAction} onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}>
    <NavIcon path={theme === 'light' ? 'M20 15a8 8 0 0 1-11-11A8 8 0 1 0 20 15z' : 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5'} />
  </button>

  return <Administration themeToggle={themeToggle}>{({ key, ...props }) => <Business key={key} themeToggle={themeToggle} {...props} />}</Administration>
}

function Business({ companyId, publicView, cloudSettings, switchCompany, logout, themeToggle }) {
  const [snapshot, setSnapshot] = useState(null)
  const [syncError, setSyncError] = useState(false)
  const [legacy] = useState(() => {
    try {
      return readLegacyRecords(companyId)
    } catch {
      return null
    }
  })
  const db = { ...(snapshot?.data ?? emptyRecords()), settings: cloudSettings }
  const migration = useMemo(() => legacy && snapshot && mergeLegacyRecords(snapshot.data, legacy), [legacy, snapshot])

  useEffect(() => watchRecords(companyId, setSnapshot, () => setSyncError(true)), [companyId])
  const [page, setPage] = useState(getPage)
  const [navigationPanel, setNavigationPanel] = useState(null)
  const [returnDays, setReturnDays] = useState(30)
  const [financialTab, setFinancialTab] = useState('geral')
  const [printOrder, setPrintOrder] = useState(null)
  const [saving, setSaving] = useState(false)
  const [period, setPeriod] = useState('today')
  const [reportStart, setReportStart] = useState(today)
  const [reportEnd, setReportEnd] = useState(today)
  const [agendaStart, setAgendaStart] = useState(today)
  const [agendaEnd, setAgendaEnd] = useState(() => daysBefore(today, -6))
  const [filter, setFilter] = useState('')
  const [dialog, setDialog] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    function navigate() {
      setPage(getPage())
      setNavigationPanel(null)
      setPrintOrder(null)
      setFilter('')
      setFeedback('')
      setError('')
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  const vehicleFor = order => db.vehicles.find(vehicle => vehicle.id === order.vehicleId)
  const customerFor = vehicle => db.customers.find(customer => customer.id === vehicle?.customerId)
  const paid = id => db.payments.filter(payment => payment.orderId === id).reduce((sum, payment) => sum + payment.amountCents, 0)
  const balance = order => Math.max(0, order.priceCents - paid(order.id))
  const validAgendaRange = Boolean(agendaStart && agendaEnd && agendaStart <= agendaEnd)
  const agendaDays = new Map()
  const agendaOrders = db.orders.filter(order => validAgendaRange && order.status !== 'Cancelado' && order.date >= agendaStart && order.date <= agendaEnd)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  for (const order of agendaOrders) {
    if (!agendaDays.has(order.date)) agendaDays.set(order.date, [])
    agendaDays.get(order.date).push(order)
  }
  const activeOrders = db.orders.filter(order => statuses.slice(0, 3).includes(order.status))
  const received = db.payments.reduce((sum, row) => sum + row.amountCents, 0)
  const spent = db.expenses.reduce((sum, row) => sum + row.amountCents, 0)
  const delivered = db.orders.filter(order => order.status === 'Entregue')
  const validReport = Boolean(reportStart && reportEnd && reportStart <= reportEnd)
  const inReport = date => date >= reportStart && date <= reportEnd
  const reportOrders = delivered.filter(order => inReport(order.deliveredDate ?? order.date))
  const reportReceived = db.payments.filter(row => inReport(row.date)).reduce((sum, row) => sum + row.amountCents, 0)
  const reportSpent = db.expenses.filter(row => inReport(row.date)).reduce((sum, row) => sum + row.amountCents, 0)
  const options = {
    catalogServices: db.services,
    catalogVehicles: db.vehicles,
    sizes: sizes.map(size => [size, size]),
    pricing: [['fixed', 'Preço único'], ['sized', 'Preço por porte']],
    staff: db.staff.map(row => [row.id, row.name]),
    roles: ['Administrador', 'Atendimento', 'Operacional', 'Financeiro'].map(role => [role, role]),
    customers: db.customers.map(row => [row.id, row.name]),
    vehicles: db.vehicles.map(row => [row.id, row.model + ' · ' + row.plate]),
    vehicleTypes: [['car', 'Carro'], ['moto', 'Moto']],
    serviceTypes: [['all', 'Carros e motos'], ['car', 'Carros'], ['moto', 'Motos']],
    statuses: statuses.map(value => [value, value]),
    methods: ['Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito', 'Transferência'].map(value => [value, value]),
    payable: db.orders.filter(order => order.status !== 'Cancelado' && balance(order) > 0)
      .map(order => [order.id, (vehicleFor(order)?.plate ?? '') + ' · ' + order.serviceName + ' · ' + money(balance(order))]),
  }

  function open(type, id, appointment = false) {
    setError('')
    setFeedback('')
    const existing = db[type].find(row => row.id === id)
    setDialog({ revision: snapshot.revision, type, appointment, record: existing ?? { date: page === 'agenda' && validAgendaRange && (today < agendaStart || today > agendaEnd) ? agendaStart : today, status: statuses[0] } })
  }

  function settleDelivery(order, orders, vehicles = db.vehicles) {
    const amountCents = balance(order)
    const payments = amountCents ? [...db.payments, {
      id: crypto.randomUUID(),
      orderId: order.id,
      date: order.deliveredDate ?? order.date,
      amountCents,
      method: 'Na entrega',
    }] : db.payments
    return commit({ ...db, orders, vehicles, payments })
  }

  async function commit(next, importing = false) {
    if (saving || !snapshot) return
    setSaving(true)
    setError('')
    try {
      await saveRecords(companyId, snapshot.data, next, snapshot.revision)
      setDialog(null)
      setFeedback(importing ? 'Cadastros importados.' : 'Registro salvo.')
    } catch (failure) {
      setError(failure.code ? 'Não foi possível salvar. Confira sua conexão e tente novamente.' : failure.message)
    } finally {
      setSaving(false)
    }
  }

  async function submit(event, type, previous, appointment = false) {
    event.preventDefault()
    setError('')
    if (saving) return
    if (dialog?.revision != null && dialog.revision !== snapshot.revision) {
      setError('Os dados mudaram desde a abertura do formulário. Feche e abra novamente para conferir as alterações.')
      return
    }
    const record = { ...previous }
    const formData = new FormData(event.currentTarget)
    for (const [name, , kind] of (appointment ? appointmentFields : fields[type])) {
      if (kind === 'photos') continue
      if (kind === 'checks') {
        record[name] = formData.getAll(name)
        continue
      }
      const value = String(formData.get(name) ?? '').trim()
      if (!value && ['name', 'model', 'plate', 'date', 'time'].includes(name)) {
        setError('Preencha os campos obrigatórios.')
        return
      }
      if (name === 'finalPrice') {
        record.negotiatedPriceCents = value === '' ? null : Math.round(Number(value) * 100)
        continue
      }
      record[name] = kind === 'currency' ? Math.round(Number(value) * 100) : ['number', 'percent'].includes(kind) ? Number(value) : value
    }
    if (type === 'settings') {
      const file = formData.get('logo')
      if (formData.has('removeLogo')) delete record.logo
      if (file?.size || file?.name) {
        setSaving(true)
        try {
          record.logo = await prepareLogo(file)
        } catch (error) {
          setError(error.name === 'Error' ? error.message : 'Não foi possível abrir a imagem da logo.')
          return
        } finally {
          setSaving(false)
        }
      }
      if (cloudSettings) {
        setSaving(true)
        try {
          await saveCloudSettings(companyId, record)
          setFeedback('Alterações salvas.')
        } catch {
          setError('Não foi possível salvar os dados da empresa.')
        } finally {
          setSaving(false)
        }
        return
      }
      return
    }
    record.id ??= crypto.randomUUID()
    if (type === 'vehicles' || type === 'requests') {
      record.plate = record.plate.toUpperCase().replace(/[-\s]/g, '')
      if (!record.plate || (type === 'vehicles' && db.vehicles.some(row => row.id !== record.id && row.plate === record.plate))) {
        setError('Informe uma placa válida e ainda não cadastrada.')
        return
      }
    }
    if (type === 'services') {
      delete record.pricing
      if (record.vehicleType === 'all') delete record.vehicleType
      if (formData.get('pricing') === 'sized') {
        record.prices = Object.fromEntries(sizes.map(size => [size, Math.round(Number(formData.get(size)) * 100)]))
        delete record.priceCents
      } else {
        delete record.prices
        record.priceCents = Math.round(Number(formData.get('Preço')) * 100)
      }
    }
    let vehicles = db.vehicles
    if (type === 'orders' || type === 'quotes') {
      const vehicle = vehicleFor(record)
      const service = db.services.find(item => item.id === record.serviceId)
      if (!vehicle || !service) {
        setError('Selecione o veículo e o serviço.')
        return
      }
      if (previous.vehicleId !== vehicle.id || previous.serviceId !== service.id) {
        if (service.vehicleType && service.vehicleType !== (vehicle.vehicleType || 'car')) {
          setError('Selecione um serviço compatível com o veículo.')
          return
        }
        record.vehicleSize = vehicle.size || formData.get('vehicleSize')
        if (service.prices && !sizes.includes(record.vehicleSize)) {
          setError('Informe o porte do veículo.')
          return
        }
        if (!vehicle.size && record.vehicleSize) {
          vehicles = db.vehicles.map(item => item.id === vehicle.id ? { ...item, size: record.vehicleSize } : item)
        }
        record.serviceName = service.name
      }
      record.originalPriceCents = originalPrice(previous, vehicle, service, record.vehicleSize)
    }
    if (type === 'orders') {
      if (previous.vehicleId && previous.vehicleId !== record.vehicleId && paid(record.id) > 0) {
        setError('O veículo de uma ordem com recebimentos precisa ser mantido.')
        return
      }
      if (record.status !== 'Cancelado' && db.quotes.some(quote => quote.orderId === record.id && quote.cancelled)) {
        setError('O orçamento foi cancelado. Crie um novo atendimento para reservar outro horário.')
        return
      }
      record.priceCents = record.negotiatedPriceCents ?? record.originalPriceCents
      if (record.priceCents < paid(record.id) || (record.status === 'Cancelado' && paid(record.id) > 0)) {
        setError('Esta alteração é incompatível com os recebimentos já registrados.')
        return
      }
    }
    if (type === 'orders') {
      if (record.status === 'Entregue') record.deliveredDate ??= today
      else delete record.deliveredDate
      const service = db.services.find(row => row.id === record.serviceId)
      if (previous.serviceId !== record.serviceId || previous.staffId !== record.staffId) record.commission = service.commission ?? 0
      const kept = (record.photos ?? []).filter((_, index) => !formData.getAll('removePhoto').includes(String(index)))
      const files = [...formData.getAll('photos'), ...formData.getAll('camera')].filter(file => file.size)
      if (kept.length + files.length > 4 || files.some(file => file.size > 25_000_000 || !file.type.startsWith('image/'))) {
        setError('Use até quatro fotos de no máximo 25 MB cada.')
        return
      }
      if (files.length) {
        setSaving(true)
        try {
          const images = []
          for (const file of files) images.push(await preparePhoto(file))
          record.photos = [...kept, ...images]
        } catch {
          setError('Não foi possível abrir uma das fotos. Tente um arquivo JPG, PNG ou WebP.')
          return
        } finally {
          setSaving(false)
        }
      } else record.photos = kept
    }
    if (type === 'payments') {
      const order = db.orders.find(row => row.id === record.orderId)
      if (!order || order.status === 'Cancelado' || record.amountCents <= 0 || record.amountCents > balance(order)) {
        setError('Informe um valor entre R$ 0,01 e o saldo disponível da ordem.')
        return
      }
    }
    const rows = previous.id ? db[type].map(row => row.id === previous.id ? record : row) : [...db[type], record]
    if (type === 'orders' && record.status === 'Entregue') {
      return settleDelivery(record, rows, vehicles)
    }
    commit({ ...db, vehicles, [type]: rows })
  }

  function cancelQuote(quote) {
    const order = db.orders.find(item => item.id === quote.orderId)
    if (saving || quote.cancelled || (quote.orderId && (!order || order.status !== 'Agendado' || paid(order.id)))) return
    const message = order ? 'Cancelar o orçamento e retirar o agendamento da agenda?' : 'Cancelar este orçamento?'
    if (!window.confirm(message)) return
    const quotes = db.quotes.map(item => item.id === quote.id ? { ...item, cancelled: true } : item)
    const orders = db.orders.map(item => item.id === order?.id ? { ...item, status: 'Cancelado' } : item)
    commit({ ...db, quotes, orders })
  }

  function confirm(source, row) {
    if (saving || row.orderId || row.cancelled) return
    const service = db.services.find(item => item.id === row.serviceId)
    const existingVehicle = db.vehicles.find(item => source === 'quotes' ? item.id === row.vehicleId : item.plate === row.plate)
    const existingCustomer = customerFor(existingVehicle) ?? db.customers.find(item => item.phone.replace(/\D/g, '') === row.phone?.replace(/\D/g, ''))
    const customer = existingCustomer ?? { id: crypto.randomUUID(), name: row.name, phone: row.phone }
    const vehicle = existingVehicle ?? { id: crypto.randomUUID(), customerId: customer.id, plate: row.plate, model: row.model, vehicleType: row.vehicleType, size: row.size }
    const vehicleSize = row.vehicleSize ?? (source === 'requests' ? vehicle.size || row.size : null)
    const original = row.originalPriceCents ?? row.priceCents ?? servicePrice(service, vehicleSize)
    if (original == null) {
      setError('Informe o porte do veículo antes de gerar a OS.')
      return
    }
    const order = { id: crypto.randomUUID(), vehicleId: vehicle.id, vehicleSize, serviceId: service.id, serviceName: row.serviceName ?? service.name, originalPriceCents: original, negotiatedPriceCents: row.priceCents ?? null, priceCents: row.priceCents ?? original, date: row.date, time: row.time, status: 'Agendado' }
    commit({ ...db, customers: existingCustomer ? db.customers : [...db.customers, customer], vehicles: existingVehicle ? db.vehicles : [...db.vehicles, vehicle], orders: [...db.orders, order], [source]: db[source].map(item => item.id === row.id ? { ...item, orderId: order.id } : item) })
  }

  function completeService(order) {
    if (saving || !['Agendado', 'Em execução', 'Pronto'].includes(order.status)) return
    const deliveredOrder = { ...order, status: 'Entregue', deliveredDate: today }
    const orders = db.orders.map(item => item.id === order.id ? deliveredOrder : item)
    settleDelivery(deliveredOrder, orders)
  }

  function appointmentList(orders, showDate = false) {
    if (!orders.length) return <p className="empty">Nenhum agendamento neste período.</p>

    return <ul className="appointment-list">{orders.map(order => {
      const vehicle = vehicleFor(order)
      const detailed = page === 'agenda'
      return <li key={order.id} className={detailed ? 'agenda-card' : undefined}>
        <button className="appointment-row" onClick={() => setDialog({ type: 'orders', record: order, details: true })}>
        <span className="appointment-time"><strong>{order.time}</strong>{showDate && <small>{dateLabel(order.date).slice(0, 5)}</small>}</span>
        <span className="appointment-summary">
          <strong>{customerFor(vehicle)?.name || 'Cliente sem cadastro'}</strong>
          <small>{[vehicle?.model, vehicle?.plate].filter(Boolean).join(' · ')}</small>
        </span>
        <NavIcon path="M9 5l7 7-7 7" />
        {detailed && <span className="agenda-service">
          <span>{order.serviceName}</span>
          <strong>{money(order.priceCents)}</strong>
        </span>}
        </button>
        {detailed && <div className="agenda-actions">
          <Status value={order.status} />
          {order.status === 'Entregue' && (balance(order) > 0
            ? <button disabled={saving} onClick={() => {
              if (window.confirm('Registrar ' + money(balance(order)) + ' como recebido em ' + dateLabel(order.deliveredDate ?? order.date) + '?')) {
                settleDelivery(order, db.orders)
              }
            }}>Quitar {money(balance(order))}</button>
            : <strong>Pago</strong>)}
          {['Agendado', 'Em execução', 'Pronto'].includes(order.status) && <button
            className="primary"
            disabled={saving}
            onClick={() => completeService(order)}
            aria-label={'Entregar e quitar · ' + (vehicle?.plate || order.serviceName)}
          ><NavIcon path="M5 12l4 4L19 6" />{balance(order) ? 'Entregar e quitar' : 'Marcar como entregue'}</button>}
        </div>}
      </li>
    })}</ul>
  }

  const orderTable = orders => <Table columns={['Horário', 'Veículo / cliente', 'Serviço', 'Status', 'Valor']} rows={orders.map(order => {
    const vehicle = vehicleFor(order)
    return { id: order.id, cells: [<div key="time"><strong>{order.time}</strong><small>{dateLabel(order.date)}</small></div>, <div key="vehicle"><strong>{vehicle?.model}</strong><small>{vehicle?.plate} · {customerFor(vehicle)?.name}</small></div>, order.serviceName, <Status key="status" value={order.status} />, money(order.priceCents)] }
  })} action={id => <div className="actions"><button onClick={() => open('orders', id)}>Abrir OS</button><button onClick={() => setPrintOrder(db.orders.find(row => row.id === id))}>Ver OS</button></div>} />
  const matches = values => values.join(' ').toLocaleLowerCase('pt-BR').includes(filter.toLocaleLowerCase('pt-BR').trim())
  const collection = catalog[page]
  const createType = collection ?? (page === 'orcamentos' ? 'quotes' : page === 'financeiro' ? (financialTab === 'despesas' ? 'expenses' : 'payments') : ['agenda', 'patio', 'ordens'].includes(page) ? 'orders' : null)
  const start = period === 'week' ? daysBefore(today, 6) : period === 'yesterday' ? daysBefore(today, 1) : today
  const end = period === 'yesterday' ? start : today
  const inPeriod = row => row.date >= start && row.date <= end
  const periodOrders = db.orders.filter(order => inPeriod(order) && order.status !== 'Cancelado').sort((a, b) => b.date.localeCompare(a.date) || a.time.localeCompare(b.time))
  const metrics = [
    ['▦', 'Agendamentos', periodOrders.length],
    ['▤', 'Em execução', periodOrders.filter(row => row.status === 'Em execução').length],
    ['✓', 'Prontos para entrega', periodOrders.filter(row => row.status === 'Pronto').length],
    ['◈', 'Recebimentos', money(db.payments.filter(inPeriod).reduce((sum, row) => sum + row.amountCents, 0))],
  ]
  const unavailable = ['orders', 'quotes'].includes(dialog?.type) && (!db.vehicles.length || !db.services.length)
  const noOrders = dialog?.type === 'payments' && !options.payable.length
  const noCustomers = dialog?.type === 'vehicles' && !db.customers.length

  if (syncError || !snapshot) return <main className="admin-screen">
    <p role="status">{syncError ? 'Não foi possível carregar os cadastros da empresa.' : 'Carregando cadastros…'}</p>
    {syncError && <button onClick={() => location.reload()}>Tentar novamente</button>}
    {switchCompany && <button onClick={switchCompany}>Trocar empresa</button>}
    <button onClick={logout}>Sair</button>
  </main>

  if (publicView) return <main className="booking"><div className="theme-header"><Brand />{themeToggle}</div><section><div className="section-head"><div><h1>{db.settings.name}</h1><p>{pageInfo.vitrine[1]}</p></div></div>{feedback && <p className="notice" role="status">Solicitação registrada. Aguarde a confirmação da estética.</p>}{error && <p className="error" role="alert">{error}</p>}<RecordForm key={db.requests.length} type="requests" busy={saving} record={{ date: today }} options={options} onSubmit={event => submit(event, 'requests', {})} text="Solicitar agendamento" /></section><DeveloperCredit /></main>

  if (printOrder) return <OrderDocument order={printOrder} company={db.settings} customer={customerFor(vehicleFor(printOrder))} vehicle={vehicleFor(printOrder)} onClose={() => setPrintOrder(null)} />

  return <div className="shell">
    <aside className="desktop-sidebar"><Brand />
      <nav aria-label="Menu principal">{nav.map(item => <NavLink key={item[0]} item={item} page={page} />)}</nav>
      <div className="workspace"><button onClick={() => setNavigationPanel('company')}>Gerenciar empresa</button></div>
    </aside>
    <main>
      <header className="top"><span className="breadcrumb">Operação <b>/</b> {pageInfo[page][0]}</span><div className="mobile-brand"><Brand /></div><div className="top-actions">{themeToggle}</div></header>
      <div className="content">
        <div className="page-head"><div><h1>{pageInfo[page][0]}</h1><p>{pageInfo[page][1]}</p></div>{createType && <button className="primary" onClick={() => open(createType, undefined, page === 'agenda')}>＋ {page === 'agenda' ? 'Novo agendamento' : createType === 'orders' ? 'Nova ordem de serviço' : createType === 'payments' ? 'Registrar recebimento' : 'Novo ' + labels[createType]}</button>}</div>
        {migration?.count > 0 && <section className="migration">
          <h2>Cadastros deste navegador</h2>
          <p>Há {migration.count} registros de {db.settings.name} para importar. Os registros já sincronizados têm prioridade.</p>
          <button className="primary" disabled={saving} onClick={() => commit(migration.merged, true)}>{saving ? 'Salvando…' : 'Importar cadastros'}</button>
        </section>}
        {!legacy && <p className="error" role="alert">Não foi possível ler os cadastros antigos deste navegador.</p>}
        {error && !dialog && page !== 'configuracoes' && <p className="error" role="alert">{error}</p>}
        {feedback && <p className="notice" role="status">{feedback}</p>}
        {page === 'inicio' && <>
          <div className="dashboard-periods" role="group" aria-label="Período do Dashboard">
            {dashboardPeriods.map(([id, label]) => <button key={id} aria-pressed={period === id} onClick={() => setPeriod(id)}>{label}</button>)}
          </div>
          <div className="metrics">{metrics.map(([icon, label, value]) => <article key={label}><span className="metric-icon" aria-hidden="true">{icon}</span><div>{label}</div><strong>{value}</strong></article>)}</div>
          <div className="dashboard-actions" aria-label="Atalhos de criação">
            <button onClick={() => open('orders')}><NavIcon path={nav[3][2]} />Nova OS</button>
            <button onClick={() => open('orders', undefined, true)}><NavIcon path={nav[1][2]} />Novo agendamento</button>
            <button onClick={() => open('quotes')}><NavIcon path={nav.find(item => item[0] === 'orcamentos')[2]} />Novo orçamento</button>
          </div>
          <section><div className="section-head"><div><h2>Agendamentos do período</h2><p>{start === end ? dateLabel(start) : dateLabel(start) + ' a ' + dateLabel(end)}</p></div><a className="button" href="#agenda">Ver agenda</a></div>{appointmentList(periodOrders, start !== end)}</section>
        </>}
        {page === 'agenda' && <section>
          <div className="section-head"><h2>Atendimentos</h2></div>
          <div className="agenda-range">
            <label>Data inicial<input type="date" value={agendaStart} onChange={event => setAgendaStart(event.target.value)} /></label>
            <label>Data final<input type="date" value={agendaEnd} onChange={event => setAgendaEnd(event.target.value)} /></label>
          </div>
          {!validAgendaRange ? <p className="error" role="status">Informe as duas datas. A data final deve ser igual ou posterior à inicial.</p>
            : agendaDays.size ? [...agendaDays].map(([date, orders]) => <div key={date} className="agenda-day"><h3>{dateLabel(date)}</h3>{appointmentList(orders)}</div>)
              : <p className="empty">Nenhum agendamento neste período.</p>}
        </section>}
        {page === 'ordens' && <section><div className="section-head"><h2>Todas as ordens</h2><input aria-label="Buscar ordens" placeholder="Buscar placa, cliente ou serviço" value={filter} onChange={event => setFilter(event.target.value)} /></div>{orderTable(db.orders.filter(order => matches([vehicleFor(order)?.plate, customerFor(vehicleFor(order))?.name, order.serviceName, order.status])))}</section>}
        {page === 'patio' && <div className="board">{statuses.slice(0, 3).map(status => {
          const items = activeOrders.filter(order => order.status === status)
          return <section key={status}><div className="section-head"><h2>{status}</h2><span>{items.length}</span></div>{items.length ? items.map(order => <article className="job" key={order.id}><strong>{vehicleFor(order)?.model}</strong><small>{vehicleFor(order)?.plate} · {dateLabel(order.date)} às {order.time}</small><p>{order.serviceName}</p><button onClick={() => open('orders', order.id)}>Abrir OS</button></article>) : <div className="empty">Sem veículos nesta etapa.</div>}</section>
        })}</div>}
        {collection && <section><div className="section-head"><h2>Cadastro de {pageInfo[page][0].toLowerCase()}</h2><input aria-label="Buscar cadastro" placeholder="Buscar cadastro" value={filter} onChange={event => setFilter(event.target.value)} /></div><Table columns={config[collection][0]} rows={db[collection].map(row => ({ id: row.id, cells: config[collection][1](row, db) })).filter(({ cells }) => matches(cells))} action={id => <button onClick={() => open(collection, id)}>Editar</button>} /></section>}
        {(page === 'orcamentos' || page === 'solicitacoes') && (() => {
          const source = page === 'orcamentos' ? 'quotes' : 'requests'
          return <section><div className="section-head"><h2>{pageInfo[page][0]}</h2>{source === 'requests' && <a className="button" href={'#vitrine/' + companyId}>Abrir vitrine</a>}</div>{error && <p className="error" role="alert">{error}</p>}<Table columns={['Veículo', 'Serviço', source === 'quotes' ? 'Valor proposto' : 'Telefone', 'Data', 'Situação']} rows={db[source].map(row => ({ id: row.id, cells: [source === 'quotes' ? vehicleFor(row)?.model : row.model + ' · ' + row.name, db.services.find(service => service.id === row.serviceId)?.name, source === 'quotes' ? money(row.priceCents) : row.phone, dateLabel(row.date) + ' · ' + row.time, row.cancelled || db.orders.some(order => order.id === row.orderId && order.status === 'Cancelado') ? 'Cancelado' : row.orderId ? 'Confirmado' : 'Pendente'] }))} action={id => {
            const row = db[source].find(item => item.id === id)
            const order = db.orders.find(item => item.id === row.orderId)
            if (row.cancelled || order?.status === 'Cancelado') return null
            const canCancel = source === 'quotes' && (!row.orderId || (order?.status === 'Agendado' && !paid(order.id)))
            return <div className="actions">
              {row.orderId ? <button onClick={() => open('orders', row.orderId)}>Abrir OS</button> : <>
                {source === 'quotes' && <button onClick={() => open(source, id)}>Editar</button>}
                <button disabled={saving} onClick={() => confirm(source, row)}>Gerar OS</button>
              </>}
              {canCancel && <button disabled={saving} onClick={() => cancelQuote(row)}>Cancelar orçamento</button>}
            </div>
          }} /></section>
        })()}
        {page === 'comissoes' && <section><div className="section-head"><h2>Comissões por funcionário</h2></div><Table columns={['Funcionário', 'Serviços entregues', 'Comissão acumulada']} rows={db.staff.map(person => {
          const orders = delivered.filter(order => order.staffId === person.id)
          return { id: person.id, cells: [person.name, orders.length, money(orders.reduce((sum, order) => sum + Math.round(order.priceCents * (order.commission ?? 0) / 100), 0))] }
        })} /></section>}
        {page === 'relatorios' && <>
          <div className="agenda-range">
            <label>Data inicial<input type="date" value={reportStart} onChange={event => setReportStart(event.target.value)} /></label>
            <label>Data final<input type="date" value={reportEnd} onChange={event => setReportEnd(event.target.value)} /></label>
          </div>
          {!validReport ? <p role="alert" className="error">Informe as duas datas. A data final deve ser igual ou posterior à inicial.</p> : <>
          <div className="metrics"><article>Recebimentos<strong>{money(reportReceived)}</strong></article><article>Despesas<strong>{money(reportSpent)}</strong></article><article>Resultado de caixa<strong>{money(reportReceived - reportSpent)}</strong></article><article>Ordens entregues<strong>{reportOrders.length}</strong></article></div>
          <section><div className="section-head"><h2>Metas de recebimento</h2></div><Table columns={['Período', 'Recebido', 'Meta']} rows={[['Hoje', today, db.settings.dailyGoal], ['Este mês', today.slice(0, 7), db.settings.monthlyGoal]].map(([label, prefix, goal]) => ({ id: label, cells: [label, money(db.payments.filter(payment => payment.date.startsWith(prefix)).reduce((sum, payment) => sum + payment.amountCents, 0)), goal ? money(goal) : 'A definir'] }))} /></section>
          <section><div className="section-head"><h2>Serviços entregues</h2></div><Table columns={['Serviço', 'Quantidade', 'Valor das ordens']} rows={db.services.map(service => {
            const orders = reportOrders.filter(row => row.serviceId === service.id)
            return { id: service.id, orders, total: orders.reduce((sum, order) => sum + order.priceCents, 0), count: orders.length, name: service.name }
          }).sort((a, b) => b.total - a.total).flatMap(row => {
            const totals = [{ id: row.id, cells: [row.name, row.count, money(row.total)] }]
            for (const size of [...sizes, 'Sem porte']) {
              const group = row.orders.filter(order => (order.vehicleSize || 'Sem porte') === size)
              if (group.length) totals.push({ id: row.id + size, cells: [row.name + ' · ' + size, group.length, money(group.reduce((sum, order) => sum + order.priceCents, 0))] })
            }
            return totals
          })} /></section>
          </>}
        </>}
        {page === 'pos-venda' && <section><div className="section-head"><h2>Clientes para retorno</h2><label className="day">Última entrega há <select value={returnDays} onChange={event => setReturnDays(Number(event.target.value))}>{[30, 60, 90].map(days => <option key={days} value={days}>{days} dias ou mais</option>)}</select></label></div><Table columns={['Cliente', 'Último atendimento', 'Contato']} rows={db.customers.flatMap(person => {
          const last = delivered.filter(order => customerFor(vehicleFor(order))?.id === person.id).map(order => order.deliveredDate ?? order.date).sort().at(-1)
          if (!last || (Date.parse(today) - Date.parse(last)) / 86400000 < returnDays) return []
          const digits = person.phone.replace(/\D/g, '')
          const phone = digits.length <= 11 ? '55' + digits : digits
          const message = db.settings.returnMessage || 'Olá! Gostaria de agendar um novo cuidado para seu veículo?'
          return [{ id: person.id, cells: [person.name, dateLabel(last), <a key="contact" className="button" target="_blank" rel="noreferrer" href={'https://wa.me/' + phone + '?text=' + encodeURIComponent(message)}>Abrir WhatsApp</a>] }]
        })} /></section>}
        {page === 'financeiro' && <>
          <div className="tabs" aria-label="Visões financeiras">{[['geral', 'Geral'], ['recebimentos', 'Recebimentos'], ['despesas', 'Despesas']].map(([id, label]) => <button key={id} aria-pressed={financialTab === id} onClick={() => setFinancialTab(id)}>{label}</button>)}</div>
          {financialTab === 'geral' && <div className="metrics"><article>Recebimentos registrados<strong>{money(db.payments.reduce((sum, row) => sum + row.amountCents, 0))}</strong></article><article>Saldo a receber<strong>{money(db.orders.filter(row => row.status !== 'Cancelado').reduce((sum, row) => sum + balance(row), 0))}</strong></article><article>Despesas<strong>{money(spent)}</strong></article><article>Resultado de caixa<strong>{money(received - spent)}</strong></article></div>}
          {financialTab === 'despesas' ? <section><div className="section-head"><h2>Despesas registradas</h2></div><Table columns={['Descrição', 'Data', 'Valor']} rows={db.expenses.map(row => ({ id: row.id, cells: [row.name, dateLabel(row.date), money(row.amountCents)] }))} action={id => <button onClick={() => open('expenses', id)}>Editar</button>} /></section> : <section><div className="section-head"><h2>Histórico de recebimentos</h2></div><Table columns={['Data', 'Ordem', 'Pagamento', 'Valor']} rows={db.payments.map(payment => {
            const order = db.orders.find(row => row.id === payment.orderId)
            return { id: payment.id, cells: [dateLabel(payment.date), order?.serviceName + ' · ' + vehicleFor(order)?.plate, payment.method, money(payment.amountCents)] }
          })} /></section>}
        </>}
        {page === 'configuracoes' && <section className="settings"><div className="section-head"><h2>Dados do estabelecimento</h2></div>{error && <p className="error" role="alert">{error}</p>}<RecordForm key={JSON.stringify(db.settings)} type="settings" cloudSettings={Boolean(cloudSettings)} busy={saving} record={db.settings} options={options} onSubmit={event => submit(event, 'settings', db.settings)} text="Salvar alterações" /></section>}
        <DeveloperCredit about={page === 'configuracoes'} />
      </div>
    </main>
    <nav className="mobile-nav" aria-label="Atalhos principais">
      <NavLink item={nav[0]} page={page} />
      <NavLink item={nav[2]} page={page} />
      <button className="mobile-create" aria-label="Criar registro" aria-haspopup="dialog" onClick={() => setNavigationPanel('create')}><NavIcon path={addIcon} /></button>
      <NavLink item={nav[1]} page={page} />
      <button className="mobile-more" data-active={!mobilePages.includes(page)} aria-haspopup="dialog" onClick={() => setNavigationPanel('more')}><NavIcon path={moreIcon} /><span>Mais</span></button>
    </nav>
    {navigationPanel && <dialog className="navigation-sheet" aria-labelledby="navigation-title" ref={element => { if (element && !element.open) element.showModal() }} onCancel={() => setNavigationPanel(null)}>
      <div className="section-head"><h2 id="navigation-title">{navigationPanel === 'create' ? 'Criar registro' : navigationPanel === 'company' ? 'Gerenciar empresa' : 'Mais opções'}</h2><button aria-label="Fechar menu" onClick={() => setNavigationPanel(null)}>✕</button></div>
      {navigationPanel === 'create' ? <div className="sheet-create">
        <button onClick={() => { setNavigationPanel(null); open('orders') }}><NavIcon path={nav[3][2]} />Nova ordem de serviço</button>
        <button onClick={() => { setNavigationPanel(null); open('quotes') }}><NavIcon path={nav.find(item => item[0] === 'orcamentos')[2]} />Novo orçamento</button>
        <button onClick={() => { setNavigationPanel(null); open('customers') }}><NavIcon path={nav[4][2]} />Novo cliente</button>
      </div> : <>
        <div className="sheet-company">
          <div><strong>{db.settings.name}</strong><small>CNPJ {db.settings.document || 'a configurar'}</small></div>
          <div className="actions">{switchCompany && <button onClick={switchCompany}>Trocar empresa</button>}<button onClick={logout}>Sair</button></div>
        </div>
        {navigationPanel === 'more' && <nav className="sheet-links" aria-label="Outras telas">{nav.filter(([id]) => !mobilePages.includes(id)).map(item => <NavLink key={item[0]} item={item} page={page} onClick={() => setNavigationPanel(null)} />)}</nav>}
      </>}
    </dialog>}
    {dialog && <dialog ref={element => { if (element && !element.open) element.showModal() }} onCancel={event => { if (saving) event.preventDefault(); else { setDialog(null); setError('') } }}>
      <div className="section-head"><h2>{dialog.details ? 'Detalhes do agendamento' : dialog.appointment ? 'Novo agendamento' : (dialog.record.id ? 'Editar ' : 'Cadastrar ') + labels[dialog.type]}</h2><button aria-label="Fechar" disabled={saving} onClick={() => { setDialog(null); setError('') }}>✕</button></div>
      {error && <p className="error" role="alert">{error}</p>}
      {dialog.details ? <div className="appointment-details">
        <dl>
          <dt>Data e horário</dt><dd>{dateLabel(dialog.record.date)} às {dialog.record.time}</dd>
          <dt>Cliente</dt><dd>{customerFor(vehicleFor(dialog.record))?.name || '—'}</dd>
          <dt>Veículo</dt><dd>{[vehicleFor(dialog.record)?.model, vehicleFor(dialog.record)?.plate].filter(Boolean).join(' · ') || '—'}</dd>
          <dt>Serviço</dt><dd>{dialog.record.serviceName}</dd>
          {dialog.record.vehicleSize && <><dt>Porte</dt><dd>{dialog.record.vehicleSize}</dd></>}
          <dt>Status</dt><dd><Status value={dialog.record.status} /></dd>
          <dt>Valor</dt><dd>{money(dialog.record.priceCents)}</dd>
          {dialog.record.notes && <><dt>Observações</dt><dd>{dialog.record.notes}</dd></>}
        </dl>
        <div className="actions">
          <button onClick={() => open('orders', dialog.record.id)}>Editar agendamento</button>
          <button className="primary" onClick={() => { setPrintOrder(dialog.record); setDialog(null) }}>Ver OS</button>
        </div>
      </div> : unavailable || noOrders || noCustomers ? <p className="empty">{unavailable ? 'Cadastre um veículo e um serviço para abrir uma ordem.' : noOrders ? 'Nenhuma ordem tem saldo disponível para receber.' : 'Cadastre um cliente para vincular o veículo.'}</p> : <RecordForm key={dialog.record.id ?? dialog.type} type={dialog.type} record={dialog.record} busy={saving} options={options} appointment={dialog.appointment} onSubmit={event => submit(event, dialog.type, dialog.record, dialog.appointment)} />}
    </dialog>}
  </div>
}
