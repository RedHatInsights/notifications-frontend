import { useChrome } from '@redhat-cloud-services/frontend-components/useChrome';

/**
 * The console language, resolved by Chrome's language detection flow
 * (RHCLOUD-52203) and exposed on the chrome API. Consumers never implement
 * fallback logic themselves: while the property is undefined we render
 * English (defaultMessage) with the locale left to the provider's default.
 *
 * The API was renamed `language` -> `locale` in RHCLOUD-53835 without an
 * alias; read the new property while the frontend-components upgrade is
 * handled separately.
 */
export function useChromeLocale(): string {
  const chrome = useChrome() as { locale?: string } | undefined;
  return chrome?.locale ?? 'en';
}
