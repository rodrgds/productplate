import { describe, expect, it } from 'vitest';
import {
	PROFILE_NAMES,
	createProfileVerificationSteps,
	parseProfileArguments
} from '../../scripts/verify-profiles';

describe('generated profile verification', () => {
	it('runs every supported profile sequentially by default', () => {
		expect(parseProfileArguments([])).toEqual({
			profiles: PROFILE_NAMES,
			keep: false,
			installBrowser: true,
			skipBrowser: false
		});
	});

	it('accepts a focused profile run and local debugging options', () => {
		expect(parseProfileArguments(['solo-saas', '--keep', '--skip-browser-install'])).toEqual({
			profiles: ['solo-saas'],
			keep: true,
			installBrowser: false,
			skipBrowser: false
		});
	});

	it('skips browser install and smoke on machines without browser libraries', () => {
		expect(parseProfileArguments(['--skip-browser'])).toEqual({
			profiles: PROFILE_NAMES,
			keep: false,
			installBrowser: false,
			skipBrowser: true
		});
		const steps = createProfileVerificationSteps('/tmp/generated-profile', false, true);
		expect(steps.some((step) => step.label === 'Browser smoke')).toBe(false);
		expect(steps.some((step) => step.label.startsWith('Install matching'))).toBe(false);
		expect(steps.some((step) => step.label === 'Lint')).toBe(true);
	});

	it('rejects unknown profiles before creating temporary apps', () => {
		expect(() => parseProfileArguments(['enterprise-saas'])).toThrow(
			'Unknown profile "enterprise-saas"'
		);
	});

	it('uses the release gates without launching competing preview servers', () => {
		const steps = createProfileVerificationSteps('/tmp/generated-profile', true);

		expect(steps.map((step) => step.label)).toEqual([
			'Prove frozen installation',
			'Install matching Playwright Chromium',
			'Lint',
			'Typecheck',
			'Unit tests',
			'Dependency audit',
			'Production build',
			'Browser smoke',
			'Launch doctor'
		]);
		expect(steps.find((step) => step.label === 'Prove frozen installation')?.args).toContain(
			'--ignore-scripts'
		);
		expect(
			steps.find((step) => step.label === 'Install matching Playwright Chromium')
		).toMatchObject({
			command: process.execPath,
			args: ['x', 'playwright', 'install', 'chromium'],
			cwd: '/tmp/generated-profile'
		});
		expect(steps.find((step) => step.label === 'Browser smoke')?.env).toEqual({
			PLAYWRIGHT_PREBUILT: 'true'
		});
		expect(steps.every((step) => step.cwd === '/tmp/generated-profile')).toBe(true);
		expect(
			createProfileVerificationSteps('/tmp/generated-profile', false).some(
				(step) => step.label === 'Install matching Playwright Chromium'
			)
		).toBe(false);
		expect(
			createProfileVerificationSteps('/tmp/generated-profile', false, false).some(
				(step) => step.label === 'Browser smoke'
			)
		).toBe(true);
	});
});
