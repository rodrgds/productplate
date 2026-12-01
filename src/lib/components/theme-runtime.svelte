<script lang="ts" module>
	import {
		encodeThemePreset,
		getThemeRuntimeCss,
		parseThemePreset,
		themePresetStorageKey,
		themeRuntimeStyleElementId
	} from '#lib/theme-builder.js';

	// The default look lives in src/app.css. A preset only applies while a visitor opts in from the theme builder.
	export const siteThemePreview = $state<{ code: string | null }>({ code: null });

	function readStoredPreset() {
		try {
			return localStorage.getItem(themePresetStorageKey);
		} catch {
			return null;
		}
	}

	function applyPreset(code: string | null) {
		const preset = parseThemePreset(code);
		const root = document.documentElement;
		const existingStyle = document.getElementById(themeRuntimeStyleElementId);

		if (!preset) {
			existingStyle?.remove();
			delete root.dataset.productPlatePreset;
			siteThemePreview.code = null;
			return;
		}

		const styleElement = existingStyle ?? document.createElement('style');
		styleElement.id = themeRuntimeStyleElementId;
		styleElement.textContent = getThemeRuntimeCss(preset);
		if (!existingStyle) document.head.appendChild(styleElement);

		const presetCode = encodeThemePreset(preset);
		root.dataset.productPlatePreset = presetCode;
		siteThemePreview.code = presetCode;
	}

	export function setSiteThemePreview(code: string) {
		try {
			localStorage.setItem(themePresetStorageKey, code);
		} catch {
			// Storage can be blocked; the preview still applies to this page view.
		}
		applyPreset(code);
	}

	export function clearSiteThemePreview() {
		try {
			localStorage.removeItem(themePresetStorageKey);
		} catch {
			// Nothing was stored if storage is blocked.
		}
		applyPreset(null);
	}
</script>

<script lang="ts">
	$effect(() => {
		applyPreset(readStoredPreset());

		const handleStorage = (event: StorageEvent) => {
			if (event.key === null || event.key === themePresetStorageKey) {
				applyPreset(readStoredPreset());
			}
		};

		window.addEventListener('storage', handleStorage);
		return () => window.removeEventListener('storage', handleStorage);
	});
</script>
