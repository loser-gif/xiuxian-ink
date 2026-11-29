const icons = {
  pin:'<path d="M18 10c0 5-6 10-6 10S6 15 6 10a6 6 0 1 1 12 0Z"/><circle cx="12" cy="10" r="2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1m0-14.2L17 7M7 17l-2.1 2.1"/>',
  moon:'<path d="M18.9 16.8a8.5 8.5 0 0 1-10.6-12 8.7 8.7 0 1 0 10.6 12Z"/>',
  lotus:'<path d="M12 19c-4-4-5-7 0-15 5 8 4 11 0 15Zm0 0C5 18 3 13 3 8c6 1 8 4 9 11Zm0 0c7-1 9-6 9-11-6 1-8 4-9 11Z"/>',
  knot:'<path d="m12 2 8 10-8 10-8-10Z"/><path d="m12 7 4 5-4 5-4-5z"/>',
  compass:'<path d="m12 1 3 8 7 3-7 3-3 8-3-8-7-3 7-3z"/><path d="m12 4 0 8 5 0m-5 0-1.8 5.6" fill="currentColor"/><circle cx="12" cy="12" r="8.5" stroke-width=".55"/>',
  person:'<path d="M8.4 7c0-5.5 7.3-5.5 7.3 0 0 2.7-1.7 4.4-3.7 4.4S8.4 9.4 8.4 7Zm-.8 6.2L3.5 16 2 21h20l-1.5-5-4-2.8-4.5 4.5z"/><path d="m7.7 13 7.2 8"/>',
  book:'<path d="M3.5 4.5c3-1 5.8-.6 8.5 1.4 2.7-2 5.5-2.4 8.5-1.4v14c-3-.8-5.8-.4-8.5 1.5-2.7-2-5.5-2.3-8.5-1.5zM12 6v14M6 8l3 .5M15 9l3-.7"/>',
  bag:'<path d="m8 3 4 1 4-1-2 5h-4zM9.3 9C6 11 3 15.3 4.5 18.7c1.6 3.5 13.4 3.5 15 0C21 15 17.7 11 14.7 9Z"/><path d="M8 8h8m-4 5v4m-2-2h4"/>',
  map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15.5 8.5c2 2 2 5 0 7m3-10c4 3.5 4 9.5 0 13"/>',
  adjust:'<path d="M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
};
export function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||'')+'</svg>';
}
export function paintIcons(root=document) {root.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});}
