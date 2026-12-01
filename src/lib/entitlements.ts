const ENTITLEMENT_LABELS = new Map([
	['members', 'Team members'],
	['api_keys', 'API keys'],
	['ai_messages', 'AI messages'],
	['advanced_admin', 'Advanced admin tools'],
	['webhooks', 'Webhooks']
]);

function sentenceCase(key: string) {
	const words = key.replaceAll('_', ' ').trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

export function getEntitlementLabel(key: string): string {
	return ENTITLEMENT_LABELS.get(key) ?? sentenceCase(key);
}
