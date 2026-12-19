import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { STATUSES, REASONS, COLORS, fmtDate, daysPhrase, todayIso } from './constants'
import type { Concert } from './constants'

const logo = import.meta.env.BASE_URL + 'logo.png'

function Brand() {
  return (
    <div className="brand">
      <img src={logo} alt="" className="brand-logo" />
      <div>
        <div className="brand-name">Фотопит</div>
        <div className="brand-sub">Календарь съёмок и аккредитаций</div>
      </div>
    </div>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setError(error ? 'Неверный email или пароль' : '')
  }

  return (
    <div className="page">
      <Brand />
      <form className="card form" onSubmit={submit}>
        <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label>Пароль<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
        {error && <div className="error">{error}</div>}
        <button className="primary" type="submit">Войти</button>
      </form>
    </div>
  )
}

function AddForm({ onAdded }: { onAdded: () => void }) {
  const [artist, setArtist] = useState('')
  const [date, setDate] = useState(todayIso())
  const [venue, setVenue] = useState('')
  const [contacts, setContacts] = useState('')
  const [comment, setComment] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(''); setErr('')
    if (!artist.trim()) { setErr('Укажите артиста — без этого запись не создать.'); return }
    const now = new Date().toISOString()
    const { error } = await supabase.from('concerts').insert({
      artist: artist.trim(), shoot_date: date, venue: venue.trim(), contacts: contacts.trim(),
      comment: comment.trim(), status: STATUSES[0], created_at: now, updated_at: now,
    })
    if (error) { setErr(error.message); return }
    setMsg(`«${artist.trim()}» добавлен со статусом «${STATUSES[0]}».`)
    setArtist(''); setVenue(''); setContacts(''); setComment(''); setDate(todayIso())
    onAdded()
  }

  return (
    <form className="form" onSubmit={submit}>
      <p className="caption">Достаточно артиста и даты — остальное можно дописать позже.</p>
      <label>Артист<input value={artist} onChange={e => setArtist(e.target.value)} placeholder="Например, Epica" /></label>
      <label>Дата съёмки<input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label>
      <label>Площадка / клуб<input value={venue} onChange={e => setVenue(e.target.value)} /></label>
      <label>Контакты организаторов (Email / Телеграм)
        <input value={contacts} onChange={e => setContacts(e.target.value)} placeholder="press@example.com, @organizer" />
      </label>
      <label>Комментарий<textarea rows={3} value={comment} onChange={e => setComment(e.target.value)} /></label>
      {err && <div className="error">{err}</div>}
      {msg && <div className="success">{msg}</div>}
      <button className="primary" type="submit">Добавить в базу</button>
    </form>
  )
}

function Card({ c, onChanged }: { c: Concert; onChanged: () => void }) {
  const color = COLORS[c.status] ?? '#8C95A6'
  const failed = c.status === 'Не выполнено'
  const saved = c.reject_reason ?? ''
  const preset = REASONS.includes(saved) ? saved : saved ? 'Другое' : ''
  const [comment, setComment] = useState(c.comment ?? '')
  const [reason, setReason] = useState(preset)
  const [custom, setCustom] = useState(REASONS.includes(saved) ? '' : saved)
  const [note, setNote] = useState('')

  const setStatus = async (status: string) => {
    if (status === c.status) return
    await supabase.from('concerts').update({ status, updated_at: new Date().toISOString() }).eq('id', c.id)
    onChanged()
  }

  const save = async () => {
    const payload: Record<string, unknown> = { comment: comment.trim(), updated_at: new Date().toISOString() }
    if (failed) {
      const r = reason === 'Другое' ? custom.trim() || 'Другое' : reason
      payload.reject_reason = r || null
    }
    await supabase.from('concerts').update(payload).eq('id', c.id)
    setNote('Сохранено')
    onChanged()
  }

  const remove = async () => {
    if (!confirm('Удалить без возможности восстановления?')) return
    await supabase.from('concerts').delete().eq('id', c.id)
    onChanged()
  }

  return (
    <div className="card">
      <div className="concert" style={{ borderLeftColor: color }}>
        <div className="concert-head">
          <div className="concert-artist">{c.artist}</div>
          <span className="chip"><span className="dot" style={{ background: color }} />{c.status}</span>
        </div>
        <div className="concert-when">{fmtDate(c.shoot_date)}</div>
        {c.venue && <div className="meta">{c.venue}</div>}
        {c.contacts && <div className="meta">Контакты: {c.contacts}</div>}
        {c.comment && <div className="note">{c.comment}</div>}
        {failed && <div className="reason">Причина: {c.reject_reason || 'причина не указана'}</div>}
      </div>

      <div className="pills">
        {STATUSES.map(s => (
          <button key={s} type="button" className={'pill' + (s === c.status ? ' active' : '')}
            style={s === c.status ? { background: COLORS[s], borderColor: COLORS[s] } : undefined}
            onClick={() => setStatus(s)}>{s}</button>
        ))}
      </div>

      <details open={failed && !c.reject_reason}>
        <summary>Заметки и причина отказа</summary>
        <div className="form">
          <label>Комментарий<textarea rows={3} value={comment} onChange={e => setComment(e.target.value)} /></label>
          {failed && (
            <>
              <label>Причина отказа
                <select value={reason} onChange={e => setReason(e.target.value)}>
                  <option value="">Выберите причину</option>
                  {REASONS.map(r => <option key={r}>{r}</option>)}
                </select>
              </label>
              {reason === 'Другое' && (
                <label>Уточните причину<input value={custom} onChange={e => setCustom(e.target.value)} /></label>
              )}
            </>
          )}
          <button className="primary" type="button" onClick={save}>Сохранить</button>
          {note && <div className="success">{note}</div>}
          <button className="danger" type="button" onClick={remove}>Удалить концерт</button>
        </div>
      </details>
    </div>
  )
}

function Crm({ concerts, onChanged }: { concerts: Concert[]; onChanged: () => void }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string[]>([...STATUSES])
  const today = todayIso()

  const ordered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const visible = concerts.filter(c =>
      selected.includes(c.status) && (!q || `${c.artist} ${c.venue ?? ''}`.toLowerCase().includes(q)))
    const up = visible.filter(c => c.shoot_date >= today).sort((a, b) => a.shoot_date.localeCompare(b.shoot_date))
    const past = visible.filter(c => c.shoot_date < today).sort((a, b) => b.shoot_date.localeCompare(a.shoot_date))
    return [...up, ...past]
  }, [concerts, query, selected, today])

  if (!concerts.length) return <div className="info">Пока нет ни одного концерта. Добавьте первый на вкладке «Добавить».</div>

  const next = concerts.find(c => c.shoot_date >= today)

  return (
    <>
      {next && (
        <div className="next">
          <small>Ближайшая съёмка</small>
          <b>{next.artist}</b>, {fmtDate(next.shoot_date)} — {daysPhrase(next.shoot_date)}
        </div>
      )}
      <details>
        <summary>Поиск и фильтры</summary>
        <div className="form">
          <label>Артист или площадка<input value={query} onChange={e => setQuery(e.target.value)} /></label>
          <div className="pills">
            {STATUSES.map(s => {
              const on = selected.includes(s)
              return (
                <button key={s} type="button" className={'pill' + (on ? ' active' : '')}
                  style={on ? { background: COLORS[s], borderColor: COLORS[s] } : undefined}
                  onClick={() => setSelected(on ? selected.filter(x => x !== s) : [...selected, s])}>{s}</button>
              )
            })}
          </div>
        </div>
      </details>
      {!ordered.length
        ? <div className="info">По выбранным фильтрам ничего не найдено.</div>
        : <>
            <p className="caption">Показано: {ordered.length} из {concerts.length}. Сначала ближайшие, затем прошедшие.</p>
            {ordered.map(c => <Card key={c.id} c={c} onChanged={onChanged} />)}
          </>}
    </>
  )
}

function Stats({ concerts }: { concerts: Concert[] }) {
  if (!concerts.length) return <div className="info">Статистика появится, когда в базе будут концерты.</div>
  const count = (s: string) => concerts.filter(c => c.status === s).length
  const total = concerts.length

  let acc = 0
  const stops = STATUSES.filter(s => count(s) > 0).map(s => {
    const from = (acc / total) * 100
    acc += count(s)
    return `${COLORS[s]} ${from}% ${(acc / total) * 100}%`
  })

  const failed = concerts.filter(c => c.status === 'Не выполнено')
  const byReason = new Map<string, number>()
  failed.forEach(c => {
    const r = !c.reject_reason ? 'Причина не указана' : REASONS.includes(c.reject_reason) ? c.reject_reason : 'Другое'
    byReason.set(r, (byReason.get(r) ?? 0) + 1)
  })
  const rows = [...byReason.entries()].sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...rows.map(r => r[1]))

  return (
    <>
      <div className="metrics">
        <div className="metric"><span>Всего концертов</span><b>{total}</b></div>
        <div className="metric"><span>Аккредитация согласована</span><b>{count('Согласована аккредитация')}</b></div>
        <div className="metric"><span>Выполнено</span><b>{count('Выполнено')}</b></div>
        <div className="metric"><span>Не выполнено</span><b>{count('Не выполнено')}</b></div>
      </div>
      <h3>Концерты по статусам</h3>
      <div className="donut-wrap">
        <div className="donut" style={{ background: `conic-gradient(${stops.join(',')})` }}><div className="donut-hole">{total}</div></div>
        <ul className="legend">
          {STATUSES.filter(s => count(s) > 0).map(s => (
            <li key={s}><span className="dot" style={{ background: COLORS[s] }} />{s}: <b>{count(s)}</b></li>
          ))}
        </ul>
      </div>
      <h3>Причины отказов</h3>
      {!rows.length
        ? <div className="info">Отказов пока нет.</div>
        : rows.map(([r, n]) => (
            <div className="bar-row" key={r}>
              <div className="bar-label">{r}</div>
              <div className="bar-track"><div className="bar" style={{ width: `${(n / max) * 100}%` }}>{n}</div></div>
            </div>
          ))}
    </>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<'add' | 'crm' | 'stats'>('crm')
  const [concerts, setConcerts] = useState<Concert[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('concerts').select('*').order('shoot_date').order('id')
    if (error) setError('Не удалось загрузить данные: ' + error.message)
    else { setError(''); setConcerts(data as Concert[]) }
  }, [])

  useEffect(() => { if (session) load() }, [session, load])

  if (!ready) return null
  if (!session) return <Login />

  return (
    <div className="page">
      <Brand />
      <div className="tabs">
        <button className={tab === 'add' ? 'on' : ''} onClick={() => setTab('add')}>Добавить</button>
        <button className={tab === 'crm' ? 'on' : ''} onClick={() => setTab('crm')}>CRM</button>
        <button className={tab === 'stats' ? 'on' : ''} onClick={() => setTab('stats')}>Статистика</button>
      </div>
      {error && <div className="error">{error} <button onClick={load}>Повторить</button></div>}
      {tab === 'add' && <AddForm onAdded={load} />}
      {tab === 'crm' && <Crm concerts={concerts} onChanged={load} />}
      {tab === 'stats' && <Stats concerts={concerts} />}
      <button className="link" onClick={() => supabase.auth.signOut()}>Выйти</button>
    </div>
  )
}
