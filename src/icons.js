let icons={
 openDoor:'<path d="M10 3H4v18h6M14 3h6v18h-6M8 12h8M10 9l-3 3 3 3m4-6 3 3-3 3"/>',
 closeDoor:'<path d="M10 3H4v18h6M14 3h6v18h-6M7 9l3 3-3 3m10-6-3 3 3 3"/>',
 settings:'<path d="M3 6h3m4 0h11M3 12h10m4 0h4M3 18h5m4 0h9"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
 map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
 link:'<path d="M2 12h20m-7-7 7 7-7 7"/>',
 play:'<path fill="currentColor" d="M5 4a1 1 0 0 1 2-1l14 8a1.1 1.1 0 0 1 0 2L7 21a1.1 1.1 0 0 1-2-1Z"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 book:'<path d="M12 6C9 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-3-1-7-1-10 1v14"/>',
 expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
 shrink:'<path d="M8 4v4H4m12-4v4h4M4 16h4v4m12-4h-4v4"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 stamp:'<path d="M3 21h18M4 17v-3a2 2 0 0 1 2-2h4v-2C10 8 8 7 8 6a4 4 0 0 1 8 0c0 1-2 2-2 4v2h4a2 2 0 0 1 2 2v3z"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 cam:'<path d="M3 6.5h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
 users:'<circle cx="9" cy="7" r="4"/><path d="M2 20v-2q0-4 7-4t7 4v2M16 4q6 3 0 6m2 4q4 1 4 6"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
 horn:'<path d="M18 10v-1a6 6 0 0 0-12 0v1c0 4-2 5-2 7h16c0-2-2-3-2-7zM10 20a2.5 2.5 0 0 0 4 0"/>',
 doors:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M7 8v4M17 8v4"/>'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
