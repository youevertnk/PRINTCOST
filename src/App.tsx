import { useEffect, useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'
import { FaWhatsapp, FaYoutube } from 'react-icons/fa6'
import extruderLogo from './assets/extruder-logo.png'
import {
  Bolt, Box, Calculator, ChevronDown, CircleHelp, Download, FileText, Gauge,
  History, Info, Menu, PaintBucket, PartyPopper, Phone, Plus, Printer, Settings,
  Sparkles, Trash2, TrendingUp, Wallet, X, Zap,
} from 'lucide-react'

type PrinterProfile = { id: string; name: string; tech: 'FDM' | 'Resina'; watts: number; price: number; life: number }
type Material = { id: string; name: string; type: 'FDM' | 'Resina' | 'Extra'; price: number; unit: 'g' | 'ml' | 'unid.' }
type QuoteRecord = { id: string; client: string; date: string; total: number; material: string; status: string }

const starterPrinters: PrinterProfile[] = [
  { id: 'a1-mini', name: 'Bambu Lab A1 Mini', tech: 'FDM', watts: 120, price: 899, life: 4000 },
  { id: 'a1', name: 'Bambu Lab A1', tech: 'FDM', watts: 150, price: 1399, life: 5000 },
  { id: 'p1s', name: 'Bambu Lab P1S', tech: 'FDM', watts: 200, price: 2499, life: 5000 },
  { id: 'ender3', name: 'Creality Ender 3 V3', tech: 'FDM', watts: 120, price: 999, life: 3500 },
  { id: 'mars', name: 'Elegoo Mars 4', tech: 'Resina', watts: 60, price: 850, life: 2500 },
]

const starterMaterials: Material[] = [
  { id: 'pla', name: 'PLA', type: 'FDM', price: 75, unit: 'g' },
  { id: 'petg', name: 'PETG', type: 'FDM', price: 92, unit: 'g' },
  { id: 'abs', name: 'ABS', type: 'FDM', price: 88, unit: 'g' },
  { id: 'resina', name: 'Resina estándar', type: 'Resina', price: 0.16, unit: 'ml' },
]

const starterExtras: Material[] = [
  { id: 'pegamento', name: 'Pegamento', type: 'Extra', price: 0.5, unit: 'unid.' },
  { id: 'cutter', name: 'Cúter', type: 'Extra', price: 0.3, unit: 'unid.' },
  { id: 'guantes', name: 'Guantes', type: 'Extra', price: 0.25, unit: 'unid.' },
]

const TERMS = 'La cotización tiene una vigencia de 15 días. El plazo de entrega se confirma al aprobar el pedido. Los colores pueden variar ligeramente según la pantalla y el lote de material. Los cambios solicitados después de la aprobación pueden generar un costo adicional. El trabajo inicia luego de confirmar los datos y condiciones del pedido.'

const money = (value: number) => `S/ ${value.toFixed(2)}`

function App() {
  const [active, setActive] = useState('calculator')
  const [professional, setProfessional] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [printers, setPrinters] = useState(starterPrinters)
  const [materials, setMaterials] = useState([...starterMaterials, ...starterExtras])
  const [printerId, setPrinterId] = useState('a1-mini')
  const [materialId, setMaterialId] = useState('pla')
  const [quantity, setQuantity] = useState(1)
  const [hours, setHours] = useState(4)
  const [grams, setGrams] = useState(120)
  const [margin, setMargin] = useState(40)
  const [tariff, setTariff] = useState(0.78)
  const [labor, setLabor] = useState(8)
  const [extra, setExtra] = useState(0)
  const [failure, setFailure] = useState(5)
  const [deliveryEnabled, setDeliveryEnabled] = useState(false)
  const [deliveryCost, setDeliveryCost] = useState(0)
  const [showAddPrinter, setShowAddPrinter] = useState(false)
  const [showAddMaterial, setShowAddMaterial] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)
  const [showQuote, setShowQuote] = useState(false)
  const [celebration, setCelebration] = useState(false)
  const [quoteHistory, setQuoteHistory] = useState<QuoteRecord[]>(() => { try { return JSON.parse(localStorage.getItem('printcost.quoteHistory') || '[]') as QuoteRecord[] } catch { return [] } })
  const [quoteView, setQuoteView] = useState<'owner' | 'client'>('owner')
  const [quoteData, setQuoteData] = useState({
    business: 'PRINTCOST', businessRuc: '', businessPhone: '51990064581', businessAddress: '',
    client: '', clientPhone: '', clientAddress: '', notes: 'Cotización válida por 15 días.', filamentColor: 'Azul',
  })

  const selectedPrinter = printers.find((item) => item.id === printerId) ?? printers[0]
  const selectedMaterial = materials.find((item) => item.id === materialId) ?? materials[0]

  useEffect(() => { localStorage.setItem('printcost.quoteHistory', JSON.stringify(quoteHistory)) }, [quoteHistory])

  const result = useMemo(() => {
    const materialCost = grams * selectedMaterial.price / 1000
    const electricity = selectedPrinter.watts / 1000 * hours * tariff
    const machine = selectedPrinter.price / selectedPrinter.life * hours
    const maintenance = machine * 0.15
    const laborCost = labor * 0.25
    const delivery = deliveryEnabled ? deliveryCost : 0
    const base = materialCost + electricity + machine + maintenance + laborCost + extra + delivery
    const failureCost = base * failure / 100
    const cost = base + failureCost
    const price = cost / (1 - margin / 100)
    return { materialCost, electricity, machine, maintenance, laborCost, delivery, failureCost, cost, price, profit: price - cost }
  }, [grams, selectedMaterial, selectedPrinter, hours, tariff, labor, extra, deliveryEnabled, deliveryCost, failure, margin])

  const nav = [
    { id: 'calculator', label: 'Calculadora', icon: Calculator },
    { id: 'printers', label: 'Mis impresoras', icon: Printer },
    { id: 'materials', label: 'Mis materiales', icon: Box },
    { id: 'quotes', label: 'Mis cotizaciones', icon: FileText },
  ]

  const reset = () => { setQuantity(1); setHours(4); setGrams(120); setMargin(40); setExtra(0) }
  const updateQuote = (key: string, value: string) => setQuoteData((current) => ({ ...current, [key]: value }))
  const downloadQuote = () => {
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    pdf.setFillColor(9, 35, 82); pdf.rect(0, 0, 210, 35, 'F')
    pdf.setTextColor(255, 255, 255); pdf.setFontSize(20); pdf.text(quoteData.business || 'PRINTCOST', 16, 16)
    pdf.setFontSize(10); pdf.text('COTIZACIÓN DE IMPRESIÓN 3D', 16, 24); pdf.text(new Date().toLocaleDateString('es-PE'), 153, 24)
    pdf.setTextColor(15, 23, 42); pdf.setFontSize(11); pdf.text('Datos del cliente', 16, 50)
    pdf.setFontSize(9); pdf.text(`Nombre: ${quoteData.client || 'Cliente no especificado'}`, 16, 58); pdf.text(`Celular: ${quoteData.clientPhone || '—'}`, 16, 65); pdf.text(`Dirección: ${quoteData.clientAddress || '—'}`, 16, 72)
    pdf.setTextColor(37, 99, 235); pdf.setFontSize(12); pdf.text('Detalle del servicio', 16, 89)
    pdf.setTextColor(15, 23, 42); pdf.setFontSize(9); pdf.text(`Impresora: ${selectedPrinter.name}`, 16, 98); pdf.text(`Material / filamento: ${selectedMaterial.name}`, 16, 105); pdf.text(`Color del filamento: ${quoteData.filamentColor || 'No especificado'}`, 16, 112); pdf.text(`Cantidad: ${quantity} unidad(es)`, 16, 119); pdf.text(`Tiempo estimado: ${hours} horas`, 16, 126); pdf.text(`Delivery: ${result.delivery > 0 ? money(result.delivery) : 'No cobrado'}`, 16, 133)
    pdf.setDrawColor(214, 225, 241); pdf.line(16, 128, 194, 128); pdf.setFontSize(11); pdf.text('Precio recomendado', 16, 140); pdf.setFontSize(18); pdf.setTextColor(37, 99, 235); pdf.text(money(result.price * quantity), 150, 140)
    pdf.setFontSize(9); pdf.setTextColor(91, 105, 126); pdf.text(`Observaciones: ${quoteData.notes || '—'}`, 16, 154); pdf.text(quoteData.businessAddress || 'Dirección de la empresa no especificada', 16, 174); pdf.text(`RUC: ${quoteData.businessRuc || '—'}   Celular: ${quoteData.businessPhone || '—'}`, 16, 181); pdf.text(`Términos: ${TERMS.slice(0, 125)}`, 16, 188)
    pdf.setFillColor(237, 244, 255); pdf.rect(16, 195, 178, 24, 'F'); pdf.setTextColor(9, 35, 82); pdf.setFontSize(9); pdf.text('Este documento es una cotización o comprobante comercial.', 23, 207); pdf.text('No constituye una boleta electrónica SUNAT.', 23, 214)
    const safeClient = (quoteData.client || 'cliente').trim().replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ ]/g, '').replace(/\s+/g, '-')
    pdf.save(`${safeClient}-impresion-3D.pdf`)
    setQuoteHistory((current) => [{ id: crypto.randomUUID(), client: quoteData.client || 'Cliente no especificado', date: new Date().toLocaleDateString('es-PE'), total: result.price * quantity, material: `${selectedMaterial.name} · ${quoteData.filamentColor || 'color no especificado'}`, status: 'Generada' }, ...current])
    setCelebration(true); window.setTimeout(() => setCelebration(false), 1800)
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><img src={extruderLogo} alt="Extrusora de impresora 3D" /></div><div><strong>PRINT<span>COST</span></strong><small>Costos de impresión 3D</small></div></div>
      <div className="workspace-label">ESPACIO DE TRABAJO</div>
      <nav>{nav.map(({ id, label, icon: Icon }) => <button key={id} className={active === id ? 'active' : ''} onClick={() => { setActive(id); setMobileOpen(false) }}><Icon size={18} />{label}{id === 'quotes' && quoteHistory.length > 0 && <em>{quoteHistory.length}</em>}</button>)}</nav>
      <div className="sidebar-bottom"><button onClick={() => setActive('settings')}><Settings size={18} />Configuración</button><div className="creator-links"><a href="https://www.youtube.com/@EberCristobal" target="_blank" rel="noreferrer"><FaYoutube size={16} /> YouTube: Eber Cristobal</a><a href="https://wa.me/51990064581" target="_blank" rel="noreferrer"><FaWhatsapp size={16} /> WhatsApp</a></div><div className="profile"><div className="avatar">EM</div><div><b>Eber Cristobal Mena</b><small>Plan gratuito</small></div><ChevronDown size={15} /></div></div>
    </aside>
    {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}
    <main className={`main-content ${active === 'calculator' ? 'calculator-page' : ''}`}>
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={22} /></button><div className="breadcrumbs"><span>Espacio de trabajo</span><b>/</b><strong>{nav.find((item) => item.id === active)?.label ?? 'Configuración'}</strong></div><div className="top-actions"><span className="reference"><span className="status-dot" /> Valores de referencia</span><button className="icon-button"><CircleHelp size={19} /></button></div></header>
      <div className="mobile-workspace-nav" aria-label="Espacio de trabajo móvil">{nav.map(({ id, label, icon: Icon }) => <button key={id} className={active === id ? 'active' : ''} onClick={() => setActive(id)}><Icon size={18} /><span>{id === 'calculator' ? 'Calcular' : id === 'printers' ? 'Impresoras' : id === 'materials' ? 'Materiales' : 'Cotizaciones'}</span></button>)}</div>
      <div className="page-wrap">
        {active === 'calculator' ? <>
          <section className="hero"><div><div className="eyebrow"><Sparkles size={15} /> CALCULADORA INTELIGENTE</div><h1>¿Cuánto deberías cobrar<br /><span>por tu impresión 3D?</span></h1><p>Calcula el costo real de fabricar tu pieza y define un precio rentable en segundos.</p></div><div className="hero-art"><div className="orbit orbit-a" /><div className="orbit orbit-b" /><div className="cube"><Box size={48} /></div><span className="floating f1"><Bolt size={15} /> Energía</span><span className="floating f2"><TrendingUp size={15} /> Ganancia</span></div></section>
          <div className="mode-row"><div className="mode-copy"><h2>Calculadora rápida <span>●</span></h2><p>Completa los datos principales para obtener una cotización.</p></div><label className="switch-label"><span>Modo profesional</span><button className={`switch ${professional ? 'on' : ''}`} onClick={() => setProfessional(!professional)}><i /></button></label></div>
          <section className="calculator-grid"><div className="card form-card"><div className="card-heading"><div><h3>Datos de tu impresión</h3><p>Los campos con <b>*</b> son obligatorios.</p></div><button className="reset" onClick={reset}>Restablecer</button></div><div className="form-grid">
            <Field label="Tipo de impresión"><select value={selectedPrinter.tech} onChange={() => {}}><option>FDM</option><option>Resina</option></select></Field>
            <Field label="Impresora"><select value={printerId} onChange={(event) => setPrinterId(event.target.value)}>{printers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
            <Field label="Material"><select value={materialId} onChange={(event) => setMaterialId(event.target.value)}>{materials.filter((item) => item.type === selectedPrinter.tech).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
            <Field label="Cantidad"><NumberInput value={quantity} setValue={setQuantity} suffix="unid." /></Field>
            <Field label="Tiempo de impresión" hint="¿Cuánto tardará?" ><NumberInput value={hours} setValue={setHours} suffix="horas" step={0.5} /></Field>
            <Field label={selectedMaterial.unit === 'g' ? 'Material utilizado' : 'Resina utilizada'} hint="Según tu slicer"><NumberInput value={grams} setValue={setGrams} suffix={selectedMaterial.unit} /></Field>
            <Field label="Tarifa eléctrica" hint="Perú · editable"><NumberInput value={tariff} setValue={setTariff} prefix="S/" step={0.01} /></Field>
            <Field label="Margen de ganancia"><NumberInput value={margin} setValue={setMargin} suffix="%" /></Field>
            <Field label="¿Cobrar delivery?"><select value={deliveryEnabled ? 'si' : 'no'} onChange={(event) => setDeliveryEnabled(event.target.value === 'si')}><option value="no">No cobrar</option><option value="si">Sí, cobrar</option></select></Field>
            <Field label="Costo del delivery" hint="Se suma al total"><NumberInput value={deliveryCost} setValue={setDeliveryCost} prefix="S/" step={0.5} /></Field>
          </div>{professional && <div className="professional-panel"><div className="professional-title"><Gauge size={17} /> Parámetros profesionales</div><div className="form-grid"><Field label="Mano de obra (minutos)"><NumberInput value={labor} setValue={setLabor} suffix="min" /></Field><Field label="Costos adicionales"><NumberInput value={extra} setValue={setExtra} prefix="S/" step={0.5} /></Field><Field label="Riesgo de fallos"><NumberInput value={failure} setValue={setFailure} suffix="%" /></Field></div></div>}<button className="calculate-button" onClick={() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth' })}><Calculator size={19} /> Calcular precio</button></div>
            <ResultCard result={result} quantity={quantity} onQuote={() => setShowQuote(true)} />
          </section>
          <section className="insights"><Insight icon={<Wallet />} title="Costo real" text="Incluye material, energía, máquina y riesgo de fallo." /><Insight icon={<TrendingUp />} title="Precio recomendado" text={`Con un margen de ${margin}% para que tu negocio sea rentable.`} /><Insight icon={<Info />} title="Valores editables" text="Personaliza cada dato desde Configuración." /></section>
        </> : <ManagementView active={active} printers={printers} materials={materials} quotes={quoteHistory} setShowAddPrinter={setShowAddPrinter} setShowAddMaterial={setShowAddMaterial} setEditingMaterial={setEditingMaterial} />}
        <footer className="mobile-footer"><span>PRINTCOST · Eber Cristobal Mena</span><div><a href="https://www.youtube.com/@EberCristobal" target="_blank" rel="noreferrer"><FaYoutube size={18} /> YouTube</a><a href="https://wa.me/51990064581" target="_blank" rel="noreferrer"><FaWhatsapp size={18} /> WhatsApp</a></div></footer>
      </div>
    </main>
    {showAddPrinter && <AddPrinter onClose={() => setShowAddPrinter(false)} onAdd={(printer) => { setPrinters([...printers, printer]); setPrinterId(printer.id); setShowAddPrinter(false) }} />}
    {showAddMaterial && <AddMaterial onClose={() => setShowAddMaterial(false)} onAdd={(material) => { setMaterials([...materials, material]); setShowAddMaterial(false) }} />}
    {editingMaterial && <EditMaterial material={editingMaterial} onClose={() => setEditingMaterial(null)} onSave={(updated) => { setMaterials(materials.map((item) => item.id === updated.id ? updated : item)); setEditingMaterial(null) }} />}
    {showQuote && <QuoteModal view={quoteView} setView={setQuoteView} data={quoteData} updateData={updateQuote} result={result} quantity={quantity} printer={selectedPrinter.name} material={selectedMaterial.name} hours={hours} onClose={() => setShowQuote(false)} onDownload={downloadQuote} />}
    {celebration && <Confetti />}
  </div>
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) { return <label className="field"><span>{label} <b>*</b>{hint && <small>{hint}</small>}</span>{children}</label> }
function NumberInput({ value, setValue, suffix, prefix, step = 1 }: { value: number; setValue: (v: number) => void; suffix?: string; prefix?: string; step?: number }) { return <div className="input-wrap">{prefix && <i>{prefix}</i>}<input type="number" min="0" step={step} value={value} onChange={(e) => setValue(Number(e.target.value))} />{suffix && <i>{suffix}</i>}</div> }
function ResultCard({ result, quantity, onQuote }: { result: { materialCost: number; electricity: number; machine: number; maintenance: number; laborCost: number; delivery: number; failureCost: number; cost: number; price: number; profit: number }; quantity: number; onQuote: () => void }) { return <div className="card result-card" id="result"><div className="result-top"><div><p className="result-kicker">RESULTADO ESTIMADO</p><h3>Tu precio recomendado</h3></div><div className="result-icon"><TrendingUp size={20} /></div></div><div className="price">{money(result.price * quantity)} <small>total</small></div><div className="per-unit">{money(result.price)} por unidad <span>· {quantity} {quantity === 1 ? 'unidad' : 'unidades'}</span></div><div className="result-stats"><Stat label="Costo real" value={money(result.cost * quantity)} /><Stat label="Ganancia" value={money(result.profit * quantity)} positive /></div><div className="breakdown"><div className="breakdown-title">Desglose del costo <button><Info size={14} /></button></div><Line label="Material" value={result.materialCost} /><Line label="Electricidad" value={result.electricity} /><Line label="Uso de máquina" value={result.machine} /><Line label="Mantenimiento" value={result.maintenance} /><Line label="Mano de obra" value={result.laborCost} />{result.delivery > 0 && <Line label="Delivery" value={result.delivery} />}<Line label="Reserva por fallos" value={result.failureCost} /><div className="total-line"><span>Costo total</span><b>{money(result.cost)}</b></div></div><button className="quote-button" onClick={onQuote}><FileText size={17} /> Generar cotización</button></div> }
function Stat({ label, value, positive }: { label: string; value: string; positive?: boolean }) { return <div><span>{label}</span><b className={positive ? 'positive' : ''}>{value}</b></div> }
function Line({ label, value }: { label: string; value: number }) { return <div className="cost-line"><span>{label}</span><b>{money(value)}</b></div> }
function Insight({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) { return <div className="insight"><div className="insight-icon">{icon}</div><div><b>{title}</b><p>{text}</p></div></div> }
function ManagementView({ active, printers, materials, quotes, setShowAddPrinter, setShowAddMaterial, setEditingMaterial }: { active: string; printers: PrinterProfile[]; materials: Material[]; quotes: QuoteRecord[]; setShowAddPrinter: (v: boolean) => void; setShowAddMaterial: (v: boolean) => void; setEditingMaterial: (material: Material) => void }) { const title = active === 'printers' ? 'Mis impresoras' : active === 'materials' ? 'Mis materiales' : active === 'quotes' ? 'Mis cotizaciones' : 'Configuración'; return <><div className="section-title"><div><div className="eyebrow">ESPACIO DE TRABAJO</div><h1>{title}</h1><p>Administra tus datos para obtener cálculos más precisos.</p></div>{active === 'printers' && <button className="primary-small" onClick={() => setShowAddPrinter(true)}><Plus size={17} /> Agregar impresora</button>}{active === 'materials' && <button className="primary-small" onClick={() => setShowAddMaterial(true)}><Plus size={17} /> Agregar material</button>}</div><div className="card management-card">{active === 'printers' ? <>{printers.map((printer) => <div className="list-row" key={printer.id}><div className="list-icon"><Printer size={18} /></div><div><b>{printer.name}</b><small>{printer.tech} · {printer.watts} W · {money(printer.price)}</small></div><button className="ghost"><Settings size={16} /></button><button className="ghost"><Trash2 size={16} /></button></div>)}</> : active === 'materials' ? <>{materials.map((material) => <div className="list-row" key={material.id}><div className="list-icon"><PaintBucket size={18} /></div><div><b>{material.name}</b><small>{material.type} · {money(material.price)} / {material.unit}</small></div><button className="ghost" aria-label={`Editar ${material.name}`} onClick={() => setEditingMaterial(material)}><Settings size={16} /></button></div>)}</> : active === 'quotes' ? quotes.length > 0 ? <>{quotes.map((quote) => <div className="list-row" key={quote.id}><div className="list-icon"><History size={18} /></div><div><b>{quote.client}</b><small>{quote.date} · {quote.material} · {quote.status}</small></div><strong className="history-total">{money(quote.total)}</strong><button className="ghost"><Download size={16} /></button></div>)}</> : <div className="empty-state"><div className="empty-icon"><History /></div><h3>Aún no tienes cotizaciones</h3><p>Cuando descargues una cotización, aparecerá aquí el historial.</p></div> : <div className="empty-state"><div className="empty-icon"><Settings /></div><h3>Configuración de tu negocio</h3><p>Tu nombre de autor es Eber Cristobal Mena. YouTube y WhatsApp ya están configurados en tu espacio de trabajo.</p></div>}</div></> }
function AddPrinter({ onClose, onAdd }: { onClose: () => void; onAdd: (printer: PrinterProfile) => void }) { const [name, setName] = useState(''); const [watts, setWatts] = useState(150); const [price, setPrice] = useState(1200); return <div className="modal-backdrop"><div className="modal"><button className="modal-close" onClick={onClose}><X /></button><div className="eyebrow">NUEVA IMPRESORA</div><h2>Agregar impresora</h2><p>Los datos se podrán editar después.</p><Field label="Nombre"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Bambu Lab A1" /></Field><div className="modal-grid"><Field label="Potencia"><NumberInput value={watts} setValue={setWatts} suffix="W" /></Field><Field label="Precio de compra"><NumberInput value={price} setValue={setPrice} prefix="S/" /></Field></div><button className="calculate-button" disabled={!name.trim()} onClick={() => onAdd({ id: name.toLowerCase().replace(/\s+/g, '-'), name, tech: 'FDM', watts, price, life: 4000 })}>Guardar impresora</button></div></div> }
function AddMaterial({ onClose, onAdd }: { onClose: () => void; onAdd: (material: Material) => void }) { const [name, setName] = useState(''); const [price, setPrice] = useState(1); const [unit, setUnit] = useState<'g' | 'ml' | 'unid.'>('unid.'); return <div className="modal-backdrop"><div className="modal"><button className="modal-close" onClick={onClose}><X /></button><div className="eyebrow">NUEVO MATERIAL O CONSUMIBLE</div><h2>Agregar material</h2><p>Ejemplos: pegamento, cúter, alcohol, guantes, pintura, tornillos o cualquier otro insumo.</p><Field label="Nombre"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Alcohol isopropílico" /></Field><div className="modal-grid"><Field label="Costo por unidad"><NumberInput value={price} setValue={setPrice} prefix="S/" step={0.01} /></Field><Field label="Unidad"><select value={unit} onChange={(e) => setUnit(e.target.value as 'g' | 'ml' | 'unid.')}><option value="unid.">Unidad</option><option value="g">Gramo</option><option value="ml">Mililitro</option></select></Field></div><button className="calculate-button" disabled={!name.trim()} onClick={() => onAdd({ id: name.toLowerCase().replace(/\s+/g, '-'), name, type: 'Extra', price, unit })}>Guardar material</button></div></div> }
function EditMaterial({ material, onClose, onSave }: { material: Material; onClose: () => void; onSave: (material: Material) => void }) { const [name, setName] = useState(material.name); const [price, setPrice] = useState(material.price); const [type, setType] = useState<Material['type']>(material.type); const [unit, setUnit] = useState<Material['unit']>(material.unit); return <div className="modal-backdrop"><div className="modal"><button className="modal-close" onClick={onClose}><X /></button><div className="eyebrow">EDITAR MATERIAL</div><h2>{material.name}</h2><p>Modifica el costo y el tipo de material cuando lo necesites.</p><Field label="Nombre"><input value={name} onChange={(e) => setName(e.target.value)} /></Field><div className="modal-grid"><Field label="Costo"><NumberInput value={price} setValue={setPrice} prefix="S/" step={0.01} /></Field><Field label="Tipo de material"><select value={type} onChange={(e) => setType(e.target.value as Material['type'])}><option value="FDM">FDM / Filamento</option><option value="Resina">Resina</option><option value="Extra">Extra / Consumible</option></select></Field></div><div className="modal-grid"><Field label="Unidad"><select value={unit} onChange={(e) => setUnit(e.target.value as Material['unit'])}><option value="g">Gramo</option><option value="ml">Mililitro</option><option value="unid.">Unidad</option></select></Field><div /></div><button className="calculate-button" disabled={!name.trim()} onClick={() => onSave({ ...material, name, price, type, unit })}><Settings size={17} /> Guardar cambios</button></div></div> }

function QuoteModal({ view, setView, data, updateData, result, quantity, printer, material, hours, onClose, onDownload }: { view: 'owner' | 'client'; setView: (view: 'owner' | 'client') => void; data: Record<string, string>; updateData: (key: string, value: string) => void; result: { price: number; cost: number; profit: number; delivery: number }; quantity: number; printer: string; material: string; hours: number; onClose: () => void; onDownload: () => void }) {
  return <div className="modal-backdrop"><div className="quote-modal"><div className="quote-modal-head"><div><div className="eyebrow">COTIZACIÓN / COMPROBANTE COMERCIAL</div><h2>Vista previa de cotización</h2></div><button className="modal-close" onClick={onClose}><X /></button></div><div className="quote-tabs"><button className={view === 'owner' ? 'selected' : ''} onClick={() => setView('owner')}><Wallet size={16} /> Vista del dueño</button><button className={view === 'client' ? 'selected' : ''} onClick={() => setView('client')}><FileText size={16} /> Vista del cliente</button></div>{view === 'owner' ? <div className="owner-form"><p className="modal-help">Completa los datos que aparecerán en la cotización descargable.</p><div className="quote-form-grid"><Field label="Nombre de la empresa"><input value={data.business} onChange={(e) => updateData('business', e.target.value)} placeholder="Nombre comercial" /></Field><Field label="RUC"><input value={data.businessRuc} onChange={(e) => updateData('businessRuc', e.target.value)} placeholder="Opcional" /></Field><Field label="Celular de la empresa"><input value={data.businessPhone} onChange={(e) => updateData('businessPhone', e.target.value)} placeholder="999 999 999" /></Field><Field label="Dirección de la empresa"><input value={data.businessAddress} onChange={(e) => updateData('businessAddress', e.target.value)} placeholder="Dirección" /></Field><Field label="Nombre del cliente"><input value={data.client} onChange={(e) => updateData('client', e.target.value)} placeholder="Cliente o empresa" /></Field><Field label="Celular del cliente"><input value={data.clientPhone} onChange={(e) => updateData('clientPhone', e.target.value)} placeholder="999 999 999" /></Field><Field label="Dirección del cliente"><input value={data.clientAddress} onChange={(e) => updateData('clientAddress', e.target.value)} placeholder="Dirección de entrega" /></Field><Field label="Color del filamento/material"><input value={data.filamentColor} onChange={(e) => updateData('filamentColor', e.target.value)} placeholder="Ej. Azul" /></Field><Field label="Observaciones"><input value={data.notes} onChange={(e) => updateData('notes', e.target.value)} placeholder="Condiciones" /></Field></div><div className="terms-box"><strong>Términos y condiciones incluidos</strong><p>{TERMS}</p></div></div> : <ClientQuotePreview data={data} result={result} quantity={quantity} printer={printer} material={material} hours={hours} />}<div className="quote-modal-actions"><button className="cancel-button" onClick={onClose}><X size={15} /> Cerrar</button><button className="download-button" onClick={onDownload}><Download size={17} /> Descargar PDF</button></div></div></div>
}

function ClientQuotePreview({ data, result, quantity, printer, material, hours }: { data: Record<string, string>; result: { price: number; cost: number; profit: number; delivery: number }; quantity: number; printer: string; material: string; hours: number }) { return <div className="client-preview"><div className="client-preview-top"><div><strong>{data.business || 'Nombre de tu empresa'}</strong><small>{data.businessAddress || 'Dirección de la empresa'} · {data.businessPhone || 'Celular'}</small></div><span>COTIZACIÓN</span></div><div className="client-preview-customer"><span>PARA</span><b>{data.client || 'Cliente no especificado'}</b><small>{data.clientAddress || 'Dirección del cliente'} · {data.clientPhone || 'Celular'}</small></div><div className="client-preview-lines"><div><span>Servicio de impresión 3D</span><b>{quantity} unidad(es)</b></div><div><span>Impresora</span><b>{printer}</b></div><div><span>Material / filamento</span><b>{material}</b></div><div><span>Color del filamento</span><b>{data.filamentColor || 'No especificado'}</b></div><div><span>Tiempo estimado</span><b>{hours} h</b></div><div><span>Delivery</span><b>{result.delivery > 0 ? money(result.delivery) : 'No cobrado'}</b></div></div><div className="client-total"><span>Total</span><strong>{money(result.price * quantity)}</strong></div><p>{data.notes || 'Gracias por tu preferencia.'}</p><small className="commercial-note">{TERMS}</small><small className="commercial-note">Autor: Eber Cristobal Mena · YouTube: youtube.com/@EberCristobal · WhatsApp: wa/51990064581</small><small className="commercial-note">Cotización / comprobante comercial · No es una boleta electrónica SUNAT.</small></div> }

function Confetti() { return <div className="confetti" aria-live="polite" aria-label="Cotización generada correctamente"><PartyPopper size={34} /><span className="confetti-piece p1" /><span className="confetti-piece p2" /><span className="confetti-piece p3" /><span className="confetti-piece p4" /><span className="confetti-piece p5" /><b>¡Cotización generada!</b></div> }

export default App
