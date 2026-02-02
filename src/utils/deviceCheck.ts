/**
 * Checks if the current device is likely a mobile device based on user agent.
 * This is a common but not foolproof method.
 * @returns {boolean} True if likely a mobile device, false otherwise.
 */
export const isMobileDevice = (): boolean => {
  if (typeof window === 'undefined' || !window.navigator) {
    return false; // Cannot determine without window/navigator
  }
  // Simplify check to primarily use userAgent
  const userAgent = window.navigator.userAgent;
  // Basic checks for common mobile patterns
  return /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
}; 