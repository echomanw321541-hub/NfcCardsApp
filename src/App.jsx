import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
const FIELDS = { name: 'Name', title: 'Job title', phone: 'Phone', email: 'Email', website: 'Website (https://…)' }

function Card({ c }) {
  const site = /^https?:\/\//i.test(c.website) ? c.website : null
  return (
    <div className="rounded-2xl p-6 text-white aspect-[1.75] flex flex-col justify-between shadow-xl" style={{ background: c.color }}>
      <div>
        <h2 className="text-3xl font-bold break-words">{c.name || 'Your name'}</h2>
        <p className="opacity-80">{c.title || 'Your title'}</p>
      </div>
      <div className="text-sm break-all">
        {c.phone && <a className="block" href={`tel:${c.phone}`}>{c.phone}</a>}
        {c.email && <a className="block" href={`mailto:${c.email}`}>{c.email}</a>}
        {site && <a className="block underline" href={site} rel="noreferrer">{site}</a>}
      </div>
    </div>
  )
}

function PublicCard({ code }) {
  const [card, setCard] = useState()
  useEffect(() => {
    db.rpc('get_card', { p_code: code }).then(({ data }) => setCard(data?.[0] ?? null))
  }, [code])
  if (card === undefined) return <p>Loading…</p>
  return card ? <Card c={card} /> : <p>This card isn’t set up yet. <a className="underline" href="/">Register it</a></p>
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  async function go(method) {
    const { data, error } = await db.auth[method]({ email, password })
    setMsg(error ? error.message : method === 'signUp' && !data.session ? 'Check your email to confirm your account.' : '')
  }
  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-bold">Set up your card</h1>
      <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
      <div className="flex gap-3 items-center">
        <button className="btn" onClick={() => go('signInWithPassword')}>Sign in</button>
        <button className="underline" onClick={() => go('signUp')}>Create account</button>
      </div>
      <p role="status">{msg}</p>
    </div>
  )
}

function Editor({ card }) {
  const [c, setC] = useState(card)
  const [msg, setMsg] = useState('')
  async function save() {
    const { code, owner, ...changes } = c
    const { error } = await db.from('cards').update(changes).eq('code', code)
    setMsg(error ? error.message : 'Saved')
  }
  return (
    <section className="space-y-3">
      <Card c={c} />
      {Object.entries(FIELDS).map(([k, label]) => (
        <label key={k} className="block">{label}
          <input value={c[k]} onChange={e => { setC({ ...c, [k]: e.target.value }); setMsg('') }} />
        </label>
      ))}
      <label className="flex gap-3 items-center">Card color
        <input type="color" className="!w-16 h-11" value={c.color} onChange={e => setC({ ...c, color: e.target.value })} />
      </label>
      <div className="flex gap-4 items-center">
        <button className="btn" onClick={save}>Save</button>
        <a className="underline" href={`/c/${c.code}`}>View public page</a>
        <span role="status">{msg}</span>
      </div>
    </section>
  )
}

function Dashboard({ userId }) {
  const [cards, setCards] = useState([])
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const load = () => db.from('cards').select().eq('owner', userId).order('code')
    .then(({ data, error }) => error ? setMsg(error.message) : setCards(data))
  useEffect(() => { load() }, [userId])
  async function claim() {
    const { data, error } = await db.rpc('claim_card', { p_code: code.trim() })
    setMsg(error ? error.message : data ? 'Card registered' : 'That code is wrong or already registered.')
    if (data) { setCode(''); load() }
  }
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Your cards</h1>
        <button className="underline" onClick={() => db.auth.signOut()}>Sign out</button>
      </div>
      <div className="flex gap-2">
        <input placeholder="Card code" value={code} onChange={e => setCode(e.target.value)} />
        <button className="btn" onClick={claim}>Register</button>
      </div>
      <p role="status">{msg}</p>
      {cards.map(c => <Editor key={c.code} card={c} />)}
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState()
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  const code = location.pathname.match(/^\/c\/([^/]+)/)?.[1]
  return (
    <main className="max-w-md mx-auto p-5 pt-10">
      {code ? <PublicCard code={code} /> : session === undefined ? <p>Loading…</p>
        : session ? <Dashboard userId={session.user.id} /> : <Login />}
    </main>
  )
}
