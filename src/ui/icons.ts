const icons:Record<string,string>={
  wrench:'<path d="M14 3a6 6 0 0 0-5 8L2 18l4 4 7-7a6 6 0 0 0 8-7l-4 4-4-4 4-4Z"/>',
  hammer:'<path d="M14 4 20 10 18 12 16 10 6 21 3 18 14 8 11 5 6 6 10 3Z"/>',
  star:'<path d="m12 2 3 6.5 7 .9-5.1 5 1.3 7.1-6.2-3.4-6.2 3.4 1.3-7.1-5.1-5 7-.9Z"/>',
  airliner:'<path d="M10 9V4a2 2 0 0 1 4 0v5l8 5v2l-8-2v4l3 2v2l-5-1-5 1v-2l3-2v-4l-8 2v-2Z"/>',
  upgrade:'<path d="m4 11 8-8 8 8M4 20l8-8 8 8"/>',
  trophy:'<path d="M7 3h10v6a5 5 0 1 1-10 0ZM7 5H2q0 7 6 7m9-7h5q0 7-6 7m-4 2v6m-5 1h10"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  plane:'<path d="m21 3-6 18-3-7-8-3 17-8Z"/><path d="m12 14 9-11"/>',
  wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m5 6 12-3v3m4 6h-5v4h5"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5"/>',
  landing:'<path d="M2 19h20M4 5l3 5 3 1-1-7 3 1 4 8 4 1q2 1 0 3L4 12Z"/>',
  gear:'<path d="M10 2h4l.6 2.5 1.6.7 2.2-1.3 2.8 2.8-1.3 2.2.7 1.6L23 11v3l-2.4.5-.7 1.6 1.3 2.2-2.8 2.8-2.2-1.3-1.6.7L14 23h-4l-.6-2.5-1.6-.7-2.2 1.3-2.8-2.8 1.3-2.2-.7-1.6L1 14v-3l2.4-.5.7-1.6-1.3-2.2 2.8-2.8 2.2 1.3 1.6-.7Z"/><circle cx="12" cy="12.5" r="3.6"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',play:'<path d="m8 4 11 8-11 8Z"/>',
  plus:'<path d="M5 12h14m-7-7v14"/>',minus:'<path d="M5 12h14"/>',
  rotate:'<path d="M20 9a8 8 0 1 0 0 7m0-12v6h-6"/>',
  focus:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="2"/>',
  terminal:'<path d="M3 21V8h11v13M1 21h22M6 12h2m2 0h1m-5 4h2m2 0h1m5 5V4h5v17m-6-17h7"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'
}
export function icon(name:string){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+icons[name]+'</svg>'}
