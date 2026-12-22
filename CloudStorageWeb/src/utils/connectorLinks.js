export const WINDOWS_STORE_URL =
  'https://apps.microsoft.com/store/detail/9NPLKSMV3M6V?cid=DevShareMCLPCS';

/**
 * Detect the visitor's client OS ('android' | 'linux' | 'windows').
 */
export function detectClientOs() {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  if (/android/i.test(ua)) return 'android';
  if (/linux/i.test(ua) || /linux/i.test(platform)) return 'linux';
  return 'windows';
}

/**
 * Open the Microsoft Store listing for MyStor Connector in a new tab.
 */
export function openMicrosoftStore() {
  if (typeof window !== 'undefined') {
    window.open(WINDOWS_STORE_URL, '_blank', 'noopener,noreferrer');
  }
}
