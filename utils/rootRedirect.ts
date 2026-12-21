/**
 * Ziel der Startroute „/“. Mit gemerktem Login geht es sofort zu den Tabs, statt nach dem Splash
 * leer auf Convex zu warten (offline käme die Antwort nie). ProtectedLayout zeigt dort den gemerkten
 * Nutzer und meldet ab, falls der Server den Login danach ablehnt.
 */
export const rootRedirectTarget = ({
  isLoading,
  isAuthenticated,
  hasCachedSession,
  hasToken = false,
}: {
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCachedSession: boolean;
  hasToken?: boolean;
}): 'tabs' | 'wait' | 'loggedOut' => {
  if (isAuthenticated) return 'tabs';
  if (isLoading || hasToken) return hasCachedSession ? 'tabs' : 'wait';
  return 'loggedOut';
};
