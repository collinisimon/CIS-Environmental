export function Leaf({ className = "" }: { className?: string }) {
  return <svg className={className} width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M23 4C10 3 3 9 7 18c8 5 17-1 16-14Z" stroke="currentColor" strokeWidth="1.7"/><path d="M5 24 18 11M11 18v-6m0 6h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>;
}

export function Botanical() {
  return <svg className="botanical" viewBox="0 0 340 260" fill="none" aria-hidden="true">
    <circle cx="195" cy="120" r="99" fill="#dce5c9"/>
    <circle cx="268" cy="51" r="24" fill="#eacb89"/>
    <path d="M20 242c64-28 186-24 304 0" stroke="#b4c29e"/>
    <path d="M173 239c-10-66 0-125 45-191M155 232c-7-53-37-94-74-122M199 233c1-39 24-69 58-89" stroke="#315c42" strokeWidth="3" strokeLinecap="round"/>
    <path d="M185 153c-48 0-65-33-61-58 38 0 63 20 61 58Z" fill="#759568"/>
    <path d="M184 153c49 4 76-24 79-52-40-7-71 17-79 52Z" fill="#315c42"/>
    <path d="M199 109c-29-9-40-36-30-58 30 7 38 27 30 58Z" fill="#567b52"/>
    <path d="M212 77c35 3 56-15 62-38-31-7-55 10-62 38Z" fill="#91a77c"/>
    <path d="M162 195c-33 2-54-19-56-43 32-2 51 16 56 43Z" fill="#91a77c"/>
    <path d="M130 169c3-35-16-61-45-65-3 29 15 56 45 65Z" fill="#315c42"/>
    <path d="M213 188c-7-27 0-47 22-58 11 25 3 45-22 58Z" fill="#759568"/>
    <path d="M228 166c28 8 50-5 62-24-26-14-50-2-62 24Z" fill="#567b52"/>
    <path d="m155 235 46 0-9 20h-28Z" fill="#c18a63"/>
  </svg>;
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-intro"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>;
}

export function HabitNote() {
  return <aside className="habit-note"><span className="eyebrow">A little inspiration</span><h2>Make room for a slower journey.</h2><p>Walk a familiar route, share a ride, or combine a few errands. Start with a change that fits your life.</p><div className="note-footer"><Leaf /> Small steps. Lasting habits.</div></aside>;
}
