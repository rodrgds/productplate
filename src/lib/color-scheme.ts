/**
 * Applies the saved light or dark mode before first paint so dark-mode visitors never see a light
 * flash. It mirrors mode-watcher's storage key and runs before hydration. vite.config.ts allows it
 * in the Content Security Policy by hash, so keep it a static string.
 */
export const colorSchemeScript =
	"(()=>{try{const m=localStorage.getItem('mode-watcher-mode')??'system';" +
	"const d=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);" +
	"const r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light'}catch{}})()";
