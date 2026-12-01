import { describe, expect, it } from 'vitest';
import {
	defaultThemePreset,
	encodeThemePreset,
	parseThemePreset,
	type ThemePreset
} from './theme-builder.js';

describe('theme preset codes', () => {
	const preset: ThemePreset = {
		style: 'compact',
		baseColor: 'mauve',
		accentColor: 'emerald',
		chartColor: 'violet',
		radius: 'large',
		font: 'manrope',
		headingFont: 'archivo',
		menuAccent: 'bold',
		menuColor: 'inverted'
	};

	it('round-trips every field, with or without the CLI flag prefix', () => {
		const code = encodeThemePreset(preset);
		expect(parseThemePreset(code)).toEqual(preset);
		expect(parseThemePreset(`--preset ${code}`)).toEqual(preset);
		expect(parseThemePreset(encodeThemePreset(defaultThemePreset))).toEqual(defaultThemePreset);
	});

	it('rejects codes it cannot decode', () => {
		expect(parseThemePreset('')).toBeNull();
		expect(parseThemePreset('not-a-preset')).toBeNull();
	});
});
