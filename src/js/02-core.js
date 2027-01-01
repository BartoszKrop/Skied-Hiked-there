/* === rdzeń: ikony IC, drobne funkcje wspólne (norm, esc, $ i inne) === */
const IC = {
  fuel: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M6 8h6"/><path d="M14 11h2a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V9l-3-3"/></svg>',
  bed: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11.5" r="1.8"/></svg>',
  park: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M10 16.5v-9h2.7a2.7 2.7 0 0 1 0 5.4H10"/></svg>',
  mtns: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/><path d="M4.1 15.1c2.6-1.6 5.3-1.4 7.9.4 2.7 1.9 5.5 2 8.2.2"/></svg>',
  board:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(38 12 12)"><rect x="8.2" y="1" width="7.6" height="22" rx="3.8"/><path d="M8.2 8.5h7.6M8.2 15.5h7.6"/></g></svg>',
  skis: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 22V7c0-2.3-.8-4-2.7-5"/><path d="M13.5 22V7c0-2.3-.8-4-2.7-5"/><path d="M5.7 14h3.6M11.7 14h3.6"/><path d="M19.5 5v17"/><path d="M17.5 19h4M18.3 5h2.4"/></svg>',
  tree: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7z"/><path d="M12 22v-3"/></svg>',
  peak: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20.5c3.8-2.7 5.7-9.5 7.3-15.5h5.4c1.6 6 3.5 12.8 7.3 15.5z"/><path d="m7.6 11 2.2 1.7L12 11l2.2 1.7 2.2-1.7"/></svg>',
  tent: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/></svg>',
  dawn: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m2 20 7-10 4 5.7 2.5-3L22 20z"/><path d="M13.2 9.7a3.3 3.3 0 1 1 5.6 2.4"/><path d="M16.3 2.5V4M21.7 4.3l-1.1 1.1M22.5 9.8H21M10.9 4.3 12 5.4"/></svg>',
  climb:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 2l-3 6 2 5-3 9"/><circle cx="8.5" cy="4.5" r="2"/><path d="m9.5 9-2.5 6 4.5 1.5 4-1.5"/><path d="m9.5 9 4 .8L16.8 5"/><path d="M7 15 5.5 21.5"/></svg>',
  soup: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9z"/><path d="M7 21h10"/><path d="M8 8.5c-1.2-1.3 1.2-2.5 0-4M12 8.5c-1.2-1.3 1.2-2.5 0-4M16 8.5c-1.2-1.3 1.2-2.5 0-4"/></svg>',
  sled: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 18.5h15.5a3.5 3.5 0 0 0 3.5-3.5v-1.5"/><path d="M3 12h14"/><path d="M6.5 12v6.5M13.5 12v6.5"/></svg>',
  up: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v11"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/></svg>',
  down: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 14V3"/><path d="M9 18.1 10 14H4.2a2 2 0 0 1-1.9-2.6l2.3-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.8a2 2 0 0 0-1.8 1.1L12 22a3.1 3.1 0 0 1-3-3.9z"/></svg>',
  chat: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/></svg>',
  users:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.2 5 2.6 5 5.8"/></svg>',
  user: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>',
  set: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  ref: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  cal: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  map: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4z"/><path d="M9 4v13M15 7v13"/></svg>',
  trash: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  plan: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
  edit: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19l-4 1z"/></svg>',
  bag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  plane: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l18-7-7 18-2.5-7.5L3 11z"/></svg>',
  check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  chev: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  ext: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  sos: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="m5.6 5.6 4 4M14.4 14.4l4 4M18.4 5.6l-4 4M9.6 14.4l-4 4"/></svg>',
  plus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  warn: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  clock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  tag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg>',
  img: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
  dl: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
  phone: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>',
  list: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>',
  filt: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/></svg>',
  more: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>',
  note: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>',
  share:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>',
  compare:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="7" height="16" rx="2"/><rect x="13.5" y="4" width="7" height="16" rx="2"/></svg>',
  compass: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/></svg>',
  wallet:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
  cart: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 2h2l2.7 12.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L22 6H5.1"/></svg>',
  pack: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M8 10h8"/><path d="M8 18h8"/><path d="M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>',
  eye: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/></svg>',
  lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  snow: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h20"/><path d="M12 2v20"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>',
  sun: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/></svg>',
  mtn: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
  foot: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0"/><path d="M20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0"/><path d="M16 17h4"/><path d="M4 13h4"/></svg>',
  tool: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/></svg>',
  undo: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  rec: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/></svg>',
  vol: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6.500 9H3v6h3.500L11 19z"/><path d="M15 9a4.200 4.200 0 0 1 0 6M17.800 6.200a8.200 8.200 0 0 1 0 11.600"/></svg>',
  flag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/></svg>',
  arch: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
  pin: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
  srch: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  link: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  cloud: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/></svg>',
  ski: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="15.5" cy="4" r="2"/><path d="M13.5 8.5 8.5 11l4 3-2 4.5"/><path d="m13.5 8.5 2 3.5h3.5"/><path d="m3 16 15.3 5.4a2.6 2.6 0 0 0 2.7-.6"/></svg>',
  route:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/></svg>',
  boot: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h7v7l6 2.6a4 4 0 0 1 2.5 3.7V17H4V9z"/><path d="M4 17v4h16.5v-4"/><path d="M9 6.5h3M9 10h3"/></svg>',
  lift: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 5.5 21.5 2.5"/><path d="M12 4v5"/><rect x="4.5" y="9" width="15" height="11.5" rx="3"/><path d="M4.5 14.5h15M12 9v5.5"/></svg>',
  pie: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 13 18 5.5a9.5 9.5 0 0 1 3.5 7.5z"/><path d="M2.5 13v6h19v-6"/><path d="M2.5 16h19"/></svg>',
  cam: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.2"/></svg>',
  pal: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 1.6-2.2-.5-1.6.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><path d="M7.5 12h.01M9.5 8h.01M14.5 7.5h.01M17 11h.01"/></svg>',
  globe:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/></svg>',
  cup: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3M12 13v4M9 20h6M10 17h4"/></svg>',
  drop: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6.5 6.8 6.5 11.3a6.5 6.5 0 0 1-13 0C5.5 9.8 12 3 12 3z"/></svg>',
  bolt: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2.5 4.5 14H12l-1 7.5L19.5 10H12z"/></svg>',
  ban: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/></svg>',
  heart: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.3 12.9a5 5 0 0 1 7.1-7.1l.6.6.6-.6a5 5 0 0 1 7.1 7.1z"/></svg>',
  heartf:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20.5 4.3 12.9a5 5 0 0 1 7.1-7.1l.6.6.6-.6a5 5 0 0 1 7.1 7.1z"/></svg>',
  ne: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/></svg>',
  psun: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3v1.5M3.8 5.8l1 1M2 11.5h1.5M15.2 5.8l-1 1"/><path d="M5.6 13a4 4 0 1 1 7.3-3.2"/><path d="M17.5 20.5H10a4 4 0 1 1 3.8-5.2h1.4a2.7 2.7 0 1 1 2.3 5.2z"/></svg>',
  fog: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 15H9a5.5 5.5 0 1 1 5.3-7h1.6a3.5 3.5 0 0 1 1.6 7z"/><path d="M5 18.5h14M8 21.5h8"/></svg>',
  rain: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 15H9a5.5 5.5 0 1 1 5.3-7h1.6a3.5 3.5 0 0 1 1.6 7z"/><path d="m8.5 18-1 3M13 18l-1 3M17.5 18l-1 3"/></svg>',
  csnow:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 15H9a5.5 5.5 0 1 1 5.3-7h1.6a3.5 3.5 0 0 1 1.6 7z"/><path d="M8 18.5h.01M12 18.5h.01M16 18.5h.01M10 21.5h.01M14 21.5h.01"/></svg>',
  storm:
    '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 15H9a5.5 5.5 0 1 1 5.3-7h1.6a3.5 3.5 0 0 1 1.6 7z"/><path d="m13 12.5-3 4.5h4l-3 4.5"/></svg>'
};
const CN = {
  AE: "Zjednoczone Emiraty Arabskie",
  TN: "Tunezja",
  DM: "Dominika",
  VC: "Saint Vincent i Grenadyny",
  NO: "Norwegia",
  CO: "Kolumbia",
  BR: "Brazylia",
  KZ: "Kazachstan",
  KG: "Kirgistan",
  AM: "Armenia",
  AZ: "Azerbejdżan",
  TJ: "Tadżykistan",
  UZ: "Uzbekistan",
  MN: "Mongolia",
  NP: "Nepal",
  PK: "Pakistan",
  IN: "Indie",
  PE: "Peru",
  BO: "Boliwia",
  AR: "Argentyna",
  CL: "Chile",
  EC: "Ekwador",
  NZ: "Nowa Zelandia",
  CA: "Kanada",
  US: "USA",
  GL: "Grenlandia",
  MA: "Maroko",
  TR: "Turcja",
  JP: "Japonia",
  TZ: "Tanzania",
  ID: "Indonezja",
  VN: "Wietnam",
  ZA: "RPA",
  AL: "Albania",
  BA: "Bośnia i Hercegowina",
  GR: "Grecja",
  MK: "Macedonia Północna",
  RS: "Serbia",
  XK: "Kosowo",
  SE: "Szwecja",
  FI: "Finlandia",
  IE: "Irlandia",
  GB: "Wielka Brytania",
  PT: "Portugalia",
  HR: "Chorwacja",
  ME: "Czarnogóra",
  BG: "Bułgaria",
  RO: "Rumunia",
  GE: "Gruzja",
  AT: "Austria",
  CH: "Szwajcaria",
  DE: "Niemcy",
  FR: "Francja",
  IT: "Włochy",
  ES: "Hiszpania",
  PL: "Polska",
  SK: "Słowacja",
  CZ: "Czechy",
  SI: "Słowenia",
  LI: "Liechtenstein",
  AD: "Andora",
  IS: "Islandia",
  AU: "Australia",
  CN: "Chiny",
  ZW: "Zimbabwe",
  VE: "Wenezuela",
  JO: "Jordania",
  KR: "Korea Południowa",
  NA: "Namibia",
  MY: "Malezja",
  KE: "Kenia"
};
const flag = cc => (cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map(ch => 127397 + ch.charCodeAt(0))) : "");
const HUBRATE = false; /* true = pokaż oceny miejsc-hubów (tryb letni); szlaki mają własne oceny */
const rateOn = () => MODE === "w" || HUBRATE;
const cname = cc => CN[cc] || cc;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const matchT = (t, q) =>
  !q ||
  String(q)
    .split(/\s+/)
    .every(w => t.includes(w));
const norm = s =>
  String(s || "")
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
[...WINTER.R, ...SUMMER.R].forEach(r => {
  r.s = norm([r.full, r.n, r.l, r.r, r.c.split(",").map(cname).join(" ")].join(" "));
});
/* nazwa celu do porównań: bez wysokości w nawiasie, wielkości liter i znaków diakrytycznych */
const hkBare = n =>
  norm(String(n || "").replace(/\s*\([^)]*\)/g, ""))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
/* miejsca dodane z panelu admina (Supabase: extra_places) */
const liveN = r => (r.hikes || []).filter(h => !h.del && !(h.rt && !h.own)).length; /* bez połączeń „A – B” (isLink) */
const MERGED = {}; /* połączone ośrodki (nakładka ovr z `merge`): stare id → {to, n}; dane kont przenosi 10l-merge */
function applyExtra(rows) {
  let n = 0;
  const arr = (rows || []).slice().sort((p, q) => (String(p.id).startsWith("ovr:") ? 1 : 0) - (String(q.id).startsWith("ovr:") ? 1 : 0));
  arr.forEach(x => {
    try {
      const d = x.data || {},
        w = x.mode !== "s",
        map = w ? byIdW : byIdS;
      if (String(x.id).startsWith("ovr:")) {
        if (d.hidden && d.merge) MERGED[String(x.id).slice(4)] = { to: d.merge, n: d.n };
        const r = map[String(x.id).slice(4)];
        if (!r) return;
        if (d.hidden) {
          const T = w ? WINTER : SUMMER,
            ix = T.R.indexOf(r);
          if (ix >= 0) T.R.splice(ix, 1);
          delete map[r.id];
          (T.G || []).forEach(g => {
            if (g.m) g.m = g.m.filter(i => map[i]);
          });
          n++;
          return;
        }
        if (d.n) {
          r.n = d.n;
          r.full = d.n;
        }
        if (isFinite(d.x) && isFinite(d.y) && d.x !== null && d.y !== null) {
          r.x = +d.x;
          r.y = +d.y;
          if (typeof mlData === "function") mlData._sig = "";
        }
        if (w && "pt" in d) r.pt = +d.pt || 0;
        if (w) {
          if (d.k != null && d.k !== "") r.k = +d.k;
          if (d.e != null && d.e !== "") r.e = +d.e;
          if (d.w) r.w = d.w;
          r.auto = false;
        }
        if (!w && Array.isArray(d.addHikes)) {
          r.hikes = r.hikes || [];
          d.addHikes.forEach(h => {
            if (!h || !h.n) return;
            const z =
              r.hikes.find(z => z.n === h.n || z.on === h.n) ||
              r.hikes.find(z => !z.added && !z.del && hkBare(z.n) === hkBare(h.n)); /* ten sam cel jest już w danych */
            if (!z) r.hikes.push(Object.assign({}, h, { added: true }));
            else if (z.del) Object.assign(z, h, { del: false }); /* dodany ponownie po usunięciu */
          });
          r.k = r.hikes.length;
        }
        if (!w && Array.isArray(d.delHikes) && r.hikes) {
          r.hikes.forEach(h => {
            if (d.delHikes.includes(h.on || h.n) || d.delHikes.includes(h.n)) h.del = true;
          });
          r.k = liveN(r);
        }
        if (!w && d.ll && r.hikes) {
          r.hikes.forEach(h => {
            const p = d.ll[h.on || h.n];
            if (p && p.length === 2) h.ll = p;
          });
        }
        /* wybór zdjęć przez admina: ukryte i przypięte pliki Commons */
        if (!w && d.ph && r.hikes) {
          r.hikes.forEach(h => {
            const p = d.ph[h.on || h.n];
            if (p) h.ph = p;
          });
        }
        if (!w && d.editHikes && r.hikes) {
          r.hikes.forEach(h => {
            const e = d.editHikes[h.on || h.n];
            if (!e) return;
            if (!h.on) h.on = h.n;
            ["n", "d", "o"].forEach(k => {
              if (e[k]) h[k] = e[k];
            });
            /* czas i km admin może też wyczyścić */
            if ("t" in e) h.t = e.t;
            if ("km" in e) h.km = e.km;
          });
        }
        r.s = norm([r.full, r.n, r.l, r.r, String(r.c).split(",").map(cname).join(" ")].join(" "));
        n++;
        return;
      }
      if (!x.id || map[x.id] || !d.n) return;
      const c = String(d.c || "").toUpperCase(),
        lat = +d.y,
        lon = +d.x;
      const r = w
        ? { id: x.id, n: d.n, full: d.n, c, r: d.r || "", l: d.l || "", k: +d.k || 0, g: [], x: lon, y: lat, w: d.w || "", e: +d.e || 0, auto: !!d.auto }
        : { id: x.id, n: d.n, full: d.n, c, r: d.r || "", l: "", k: (d.hikes || []).length, g: [], x: lon, y: lat, hikes: d.hikes || [] };
      r.s = norm([r.full, r.n, r.l, r.r, c.split(",").map(cname).join(" ")].join(" "));
      (w ? WINTER : SUMMER).R.push(r);
      map[x.id] = r;
      n++;
    } catch (e) {}
  });
  return n;
}
try {
  applyExtra(JSON.parse(localStorage.getItem("skibeen.extra") || "[]"));
} catch (e) {}
/* przy starcie woła to i initSb, i logowanie: druga prośba w ciągu 15 s dostaje ten sam wynik (`force` po zmianie) */
function loadExtra(force) {
  if (force !== true && loadExtra.p && Date.now() - loadExtra.t < 15000) return loadExtra.p;
  loadExtra.t = Date.now();
  return (loadExtra.p = loadExtraNow());
}
async function loadExtraNow() {
  try {
    const r = await store.sb.from("extra_places").select("id,mode,data");
    if (r.error || !r.data) return;
    try {
      localStorage.setItem("skibeen.extra", JSON.stringify(r.data));
    } catch (e) {}
    if (applyExtra(r.data)) {
      buildCountrySelect();
      buildDots();
      renderAll();
    }
  } catch (e) {}
}
const $ = id => document.getElementById(id);
const useCap = n => (window.claude && claude.use ? claude.use(n) : Promise.resolve(null));
const DIFF = ["łatwa", "średnia", "trudna"];
let hkDir = 1;
try {
  hkDir = localStorage.getItem("sht-hkdir") === "-1" ? -1 : 1;
} catch (e) {}
function toggleHkDir() {
  hkDir = -hkDir;
  try {
    localStorage.setItem("sht-hkdir", String(hkDir));
  } catch (e) {}
  renderSheet();
}
function hikeOrder(r) {
  const ix = r.hikes.map((h, i) => i);
  if (r.id === "h-camino") return ix;
  const dv = h => {
    const k = DIFF.indexOf(h.d);
    return k < 0 ? 1 : k;
  };
  const rt = i => {
    const q = typeof RATEH !== "undefined" && RATEH[r.id] ? RATEH[r.id][i] : null;
    return q && q.n ? q : null;
  };
  return ix.sort(
    (a, b) =>
      (dv(r.hikes[a]) - dv(r.hikes[b])) * hkDir || (rt(b) ? rt(b).a : -1) - (rt(a) ? rt(a).a : -1) || (rt(b) ? rt(b).n : 0) - (rt(a) ? rt(a).n : 0) || a - b
  );
}
const MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
const SHORT = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
const cy = new Date().getFullYear();
const fmtYM = (y, m) => (!y ? (m ? SHORT[+m - 1] : "bez roku") : m ? SHORT[+m - 1] + " " + y : y);
const fmtPd = pd => fmtYM(pd.slice(0, 4), pd.slice(5, 7));
const plur = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? b : c);
function yearOpts(sel, a, b, blank) {
  let h = blank ? `<option value="">rok</option>` : "";
  const st = a <= b ? 1 : -1;
  for (let y = a; st > 0 ? y <= b : y >= b; y += st) h += `<option value="${y}" ${String(y) === String(sel) ? "selected" : ""}>${y}</option>`;
  return h;
}
function monthOpts(sel) {
  return (
    `<option value="">miesiąc</option>` +
    MONTHS.map((m, i) => {
      const v = String(i + 1).padStart(2, "0");
      return `<option value="${v}" ${v === sel ? "selected" : ""}>${m}</option>`;
    }).join("")
  );
}
const TIERS = [
  ["S", "linear-gradient(135deg,#ff7b8a,#ff9f7b)"],
  ["A", "linear-gradient(135deg,#ffb36b,#ffd36b)"],
  ["B", "linear-gradient(135deg,#ffe66b,#e9f27b)"],
  ["C", "linear-gradient(135deg,#a6e36b,#7be3a0)"],
  ["D", "linear-gradient(135deg,#6bd0ff,#7ba6ff)"]
];
