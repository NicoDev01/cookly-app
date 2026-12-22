import React, { Suspense, useEffect, useCallback, useRef, useState } from 'react';
import { SendIntent } from '@supernotes/capacitor-send-intent';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { Keyboard } from '@capacitor/keyboard';
import { LottieSplashScreen } from 'capacitor-lottie-splash-screen';
import { App as CapacitorApp } from '@capacitor/app';
import { LocalNotifications, LocalNotificationActionPerformed } from '@capacitor/local-notifications';
import { useNavigate, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useConvexAuth, useQuery, useMutation } from 'convex/react';
import { useAuthActions, useAuthToken } from '@convex-dev/auth/react';
import { api } from './convex/_generated/api';
import { initDeepLinkHandler, removeDeepLinkHandler } from './services/deepLinkHandler';
import { useBackButton } from './hooks/useBackButton';
import { useHistoryTracking } from './hooks/useBackNavigation';
import { clearOfflineCache, getCachedUser, hasStoredAuthToken, rememberUser } from './services/offlineCache';
import { clearShareToken, ensureShareToken } from './services/shareAuth';
import { useOutboxSync } from './hooks/useOfflineWrites';
import { useCurrentWeekCache } from './hooks/useCurrentWeekCache';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ModalProvider, useModal } from './contexts/ModalContext';
import { QueryCacheProvider } from './contexts/QueryCacheContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { createNotificationChannel } from './utils/notifications';
import { logger } from './utils/logger';
import { waitForFonts } from './utils/fontsReady';
import { revealFocusedInput } from './utils/revealFocusedInput';
import { rootRedirectTarget } from './utils/rootRedirect';
import { AUTH_CONFIRM_TIMEOUT_MS, authGate, consumeIntentionalSignOut, safeReturnPath } from './utils/authGate';
import { getLastAuthInfo, recordLastAuthMethod, syncUserAuthMethods } from './utils/lastAuthMethod';
import { capture } from './services/analytics';

/** Dauer der iOS-Tastatur-Animation; gleicher Wert wie --keyboard-transition in index.css. */
const KEYBOARD_ANIMATION_MS = 250;
import { PageLoader } from './components/PageLoader';
import { AnalyticsLifecycle } from './components/AnalyticsLifecycle';
import { PushLifecycle } from './components/PushLifecycle';
import { InAppCampaign } from './components/InAppCampaign';
import XmasGift from './components/xmas/XmasGift';
import { AdSlot } from './components/AdSlot';
import { RequiredUpdateGate } from './components/RequiredUpdateGate';
import { clearAnswers, loggedOutHome, markAccountOnDevice } from './components/onboarding/onboardingData';

const CategoryRecipesPage = React.lazy(() => import('./pages/CategoryRecipesPage'));
const RecipePage = React.lazy(() => import('./pages/RecipePage'));
const ShareTargetPage = React.lazy(() => import('./pages/ShareTargetPage'));

// Jeder neue Share (neue Navigation) startet die Seite frisch – sonst bleibt sie nach
// dem ersten Ergebnis im Status success/error und ignoriert weitere geteilte Links.
const ShareTargetRoute = () => <ShareTargetPage key={useLocation().key} />;
const SignInPage = React.lazy(() => import('./pages/SignInPage'));
const SignUpPage = React.lazy(() => import('./pages/SignUpPage'));
const ForgotPasswordPage = React.lazy(() => import('./pages/ForgotPasswordPage'));
const WelcomePage = React.lazy(() => import('./pages/WelcomePage'));
const WelcomeScreen = React.lazy(() => import('./components/onboarding/WelcomeScreen'));
const TabsLayout = React.lazy(() => import('./components/TabsLayout'));
// Labor für Screen-Varianten: nur im Dev-Server, fehlt im Produktions-Build.
const LabRoutes = import.meta.env.DEV ? React.lazy(() => import('./lab/LabRoutes')) : null;

// Verarbeitet den OAuth-Code nach Google Login (Android Deep Link)
const AuthCallbackPage: React.FC = () => {
  const { isAuthenticated } = useConvexAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuthActions();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const params = new URLSearchParams(location.search);
    const code = params.get('code');

    if (!code) {
      navigate(loggedOutHome(), { replace: true });
      return;
    }

    // Convex Auth: code gegen Session tauschen; Weiterleitung übernimmt der isAuthenticated-Effect
    // sobald der Server den Token bestätigt hat (vermeidet Rücksprung auf /sign-in).
    signIn('google', { code })
      .then((result) => {
        if (!result?.signingIn) {
          navigate('/sign-in', { replace: true });
          return;
        }
        recordLastAuthMethod('google');
      })
      .catch((err) => {
        logger.error('Auth', 'OAuth code exchange failed', err);
        navigate('/sign-in', { replace: true });
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Wenn bereits eingeloggt (race condition), direkt weiterleiten
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/tabs/categories', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  return null;
};

const RootRedirect: React.FC = () => {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const hasToken = useAuthToken() !== null;
  const [hasCachedSession] = useState(() => hasStoredAuthToken() && !!getCachedUser());
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (isAuthenticated || !hasToken || isLoading || hasCachedSession) {
      setTimedOut(false);
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const timer = window.setTimeout(() => setTimedOut(true), AUTH_CONFIRM_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [isLoading, isAuthenticated, hasToken, hasCachedSession]);

  const target = rootRedirectTarget({ isLoading, isAuthenticated, hasCachedSession, hasToken: hasToken && !timedOut });
  if (target === 'wait') return null;
  if (target === 'tabs') return <Navigate to="/tabs/categories" replace />;
  return <Navigate to={loggedOutHome()} replace />;
};

const ProtectedLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const hasToken = useAuthToken() !== null;
  const currentUser = useQuery(api.users.getCurrentUser);
  const createUser = useMutation(api.users.createOrSyncUser);
  const [hasTriedSync, setHasTriedSync] = useState(false);
  const [authTimedOut, setAuthTimedOut] = useState(false);
  // Kaltstart/offline: mit dem zuletzt bekannten Nutzer sofort rendern, solange Convex den Login noch prüft.
  const [cachedUser] = useState(() => (hasStoredAuthToken() ? getCachedUser<NonNullable<typeof currentUser>>() : undefined));
  const hadSessionRef = useRef(Boolean(cachedUser));
  if (isAuthenticated) hadSessionRef.current = true;

  // Sicherheitsnetz: Liegt ein frischer Token vor, bestätigt ihn der Server online aber nicht,
  // nach AUTH_CONFIRM_TIMEOUT_MS sauber abmelden statt ewig zu warten.
  useEffect(() => {
    if (isAuthenticated || !hasToken) {
      setAuthTimedOut(false);
      return;
    }
    if (isLoading) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const timer = window.setTimeout(() => {
      setAuthTimedOut(true);
      void signOut();
    }, AUTH_CONFIRM_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [isLoading, isAuthenticated, hasToken, signOut]);

  const gate = authGate({ isLoading, isAuthenticated, hasToken, timedOut: authTimedOut });

  useEffect(() => {
    if (gate !== 'out') return;
    const intentional = consumeIntentionalSignOut();
    if (hadSessionRef.current && !intentional) {
      capture('session_ended', { result: authTimedOut ? 'confirm_timeout' : 'server_rejected' });
    }
    hadSessionRef.current = false;
    clearOfflineCache();
    void clearShareToken();
    const target = loggedOutHome();
    const from = safeReturnPath(`${location.pathname}${location.search}`, '');
    navigate(target, {
      replace: true,
      ...(target === '/sign-in' && from && from !== '/tabs/categories' ? { state: { from } } : {}),
    });
  }, [gate, authTimedOut, location.pathname, location.search, navigate]);

  // Einmaliger Backfill des Login-Anbieters pro Konto fürs Gerät (danach "skip", 0 Dauer-Abo).
  const [syncedAuthUserId, setSyncedAuthUserId] = useState<string | null>(() => getLastAuthInfo()?.userId ?? null);
  const currentUserId = currentUser?._id;
  const needsAuthBackfill = isAuthenticated && !!currentUserId && syncedAuthUserId !== currentUserId;
  const myAuthProviders = useQuery(api.users.getMyAuthProviders, needsAuthBackfill ? {} : 'skip');
  useEffect(() => {
    if (!currentUserId || myAuthProviders === undefined) return;
    if (myAuthProviders.length) {
      syncUserAuthMethods(currentUserId, myAuthProviders, currentUser?.email);
    }
    setSyncedAuthUserId(currentUserId);
  }, [currentUserId, currentUser?.email, myAuthProviders]);

  useEffect(() => {
    if (currentUser) rememberUser(currentUser);
  }, [currentUser]);
  // Import-Zugang für das Teilen-Overlay (nur iOS): pro Konto und Gerät, erneuert nach 30 Tagen.
  const issueShareToken = useMutation(api.shareTokens.issue);
  useEffect(() => {
    if (currentUserId) void ensureShareToken(currentUserId, issueShareToken);
  }, [currentUserId, issueShareToken]);
  // Offline Gemerktes nachreichen, erst wenn der Server diesen Nutzer bestätigt hat (rememberUser lief davor).
  useOutboxSync(currentUser?._id);
  // Wochenplan offline verfügbar halten, ohne dass der Tab offen sein muss.
  useCurrentWeekCache(isAuthenticated && !!currentUser);

  // Bestehendes Konto mit abgeschlossenem Onboarding: liegengebliebene Gast-Antworten verwerfen.
  const onboardingCompleted = currentUser?.onboardingCompleted;
  useEffect(() => {
    if (onboardingCompleted) clearAnswers();
  }, [onboardingCompleted]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && currentUser === null && !hasTriedSync) {
      setHasTriedSync(true);
      createUser().catch((err) => logger.error('Auth', 'createOrSyncUser failed', err));
    }
  }, [isLoading, isAuthenticated, currentUser, hasTriedSync, createUser]);

  // Der Server gewinnt: Sobald er antwortet (auch "abgemeldet" oder "kein Nutzer"), zählt nur noch seine Antwort.
  const user = currentUser === undefined && gate !== 'out' ? cachedUser : currentUser;
  if (gate === 'out' || !user) {
    return null;
  }

  if (!user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <>
      <Outlet />
      {/* Nur mit Server-Antwort: Die Gutschrift braucht Netz, der gemerkte Nutzer vom Gerät reicht nicht. */}
      {currentUser && <XmasGift user={currentUser} />}
    </>
  );
};

const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useConvexAuth();

  useEffect(() => {
    if (isAuthenticated) markAccountOnDevice();
  }, [isAuthenticated]);
  const intentCheckCountRef = useRef(0);

  // Native Back Button Handler (Android)
  const { isAnyModalOpen, closeAllModals } = useModal();
  useBackButton({ isAnyModalOpen, closeModals: closeAllModals });
  useHistoryTracking();

  // Ref für navigate — wird in Listener-Callbacks gelesen
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  // Listener EINMALIG registrieren (mount-only)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // Cookly hat nur ein helles Theme: dunkle Statusleisten-Schrift, unabhängig vom System-Dark-Mode.
    void StatusBar.setStyle({ style: Style.Light });

    // Deep Link Handler registrieren
    initDeepLinkHandler((path: string) => navigateRef.current(path));

    // Notification Channel für Android 8+ erstellen
    createNotificationChannel();

    // Listener-Handles für Cleanup sammeln
    const cleanupFns: Array<() => void> = [];

    // iOS-Tastatur (resize: none, siehe capacitor.config.ts): keine Formular-Leiste „‹ › Fertig“.
    // Schon bei „will show/hide“ die Tastaturhöhe setzen: .kb-shell-Flächen schrumpfen per CSS-Transition
    // zeitgleich mit der Tastatur-Animation. Danach das fokussierte Feld sichtbar machen, denn das
    // Plugin hat das Nachscrollen der WKWebView abgeschaltet. Tab-Leiste ist solange ausgeblendet.
    if (Capacitor.getPlatform() === 'ios') {
      void Keyboard.setAccessoryBarVisible({ isVisible: false }).catch(() => {});
      const root = document.documentElement;
      let revealTimer: number | undefined;
      Keyboard.addListener('keyboardWillShow', ({ keyboardHeight }) => {
        root.classList.add('keyboard-open');
        root.style.setProperty('--keyboard-height', `${keyboardHeight}px`);
        window.clearTimeout(revealTimer);
        revealTimer = window.setTimeout(revealFocusedInput, KEYBOARD_ANIMATION_MS + 30);
      }).then((handle) => cleanupFns.push(() => handle.remove()));
      Keyboard.addListener('keyboardWillHide', () => {
        window.clearTimeout(revealTimer);
        root.classList.remove('keyboard-open');
        root.style.setProperty('--keyboard-height', '0px');
      }).then((handle) => cleanupFns.push(() => handle.remove()));
      cleanupFns.push(() => window.clearTimeout(revealTimer));
    }

    // Notification Action Listener
    LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (notification: LocalNotificationActionPerformed) => {
        logger.debug('Notifications', 'Notification action performed', notification);
        const extra = notification.notification.extra;
        // recipe-import: fertiger Import; cook-timer: abgelaufener Koch-Timer.
        if (extra?.recipeId && (extra?.type === 'recipe-import' || extra?.type === 'cook-timer')) {
          logger.debug('Notifications', 'Navigating to recipe', { recipeId: extra.recipeId });
          navigateRef.current(`/recipe/${extra.recipeId}`);
        }
      }
    ).then((handle) => {
      cleanupFns.push(() => handle.remove());
    });

    // SendIntent Check Helper
    const checkIntent = async (source: 'cold-start' | 'resume') => {
      try {
        intentCheckCountRef.current += 1;
        const checkId = intentCheckCountRef.current;
        logger.debug('SendIntent', `checkIntent #${checkId} (${source})`);

        const result = await SendIntent.checkSendIntentReceived();
        logger.debug('SendIntent', `checkIntent #${checkId} result`, result);
        if (result && (result.title || result.description || result.url)) {
          logger.debug('SendIntent', 'received', result);
          const { title, description, url } = result;

          const params = new URLSearchParams();
          if (title) params.append('title', title);
          if (description) params.append('text', description);
          if (url) params.append('url', url);

          navigateRef.current(`/share-target?${params.toString()}`);
        }
      } catch (err) {
        // "No processing needed" ist kein echter Fehler — ignorieren
        if (err instanceof Error && err.message.includes('No processing needed')) {
          return;
        }
        logger.error('SendIntent', 'Error checking send intent', err);
      }
    };

    // Initial check (Cold Start)
    checkIntent('cold-start');

    // Listen for App Resume (Warm Start)
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        logger.debug('App', 'App resumed, checking for intent');
        checkIntent('resume');
      }
    }).then((handle) => {
      cleanupFns.push(() => handle.remove());
    });

    // Listen for SendIntent plugin event (insb. auf iOS bei triggerSendIntent)
    const onSendIntentReceived = () => {
      logger.debug('App', 'sendIntentReceived window event, checking intent');
      checkIntent('resume');
    };
    window.addEventListener('sendIntentReceived', onSendIntentReceived);
    cleanupFns.push(() => window.removeEventListener('sendIntentReceived', onSendIntentReceived));

    // Cleanup NUR bei Unmount
    return () => {
      removeDeepLinkHandler();
      cleanupFns.forEach((fn) => fn());
    };
  }, []);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route index element={<RootRedirect />} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/sign-up" element={<SignUpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/onboarding" element={<WelcomeScreen />} />
        <Route path="/auth-callback" element={<AuthCallbackPage />} />
        {LabRoutes && <Route path="/lab/*" element={<LabRoutes />} />}

        <Route element={<ProtectedLayout />}>
          <Route element={<TabsLayout />}>
            <Route path="category/:category" element={<CategoryRecipesPage />} />
            <Route path="recipe/:id" element={<RecipePage />} />
            <Route path="share-target" element={<ShareTargetRoute />} />

            <Route path="favorites" element={<Navigate to="/tabs/favorites" replace />} />
            <Route path="weekly" element={<Navigate to="/tabs/weekly" replace />} />
            <Route path="shopping" element={<Navigate to="/tabs/shopping" replace />} />
            <Route path="profile" element={<Navigate to="/tabs/profile" replace />} />
            <Route path="subscribe" element={<Navigate to="/tabs/subscribe" replace />} />

            <Route path="tabs/*" element={<Outlet />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
};



const App: React.FC = () => {
  const handleError = useCallback((error: Error, errorInfo: React.ErrorInfo) => {
    logger.error('App', 'Application error boundary', { error, errorInfo });
  }, []);

  const { isLoading: convexAuthLoading, isAuthenticated } = useConvexAuth();
  const currentUser = useQuery(api.users.getCurrentUser);

  const shouldFetchCategories = isAuthenticated && !!currentUser;
  useQuery(api.categories.getCategoriesWithStats, shouldFetchCategories ? {} : "skip");

  const splashHiddenRef = useRef(false);
  // Angemeldet und Daten vom letzten Start auf dem Gerät: Splash nicht aufs Netz warten lassen (Audit M6).
  const [startFromCache] = useState(() => hasStoredAuthToken() && !!getCachedUser());

  const isAppReady = React.useMemo(() => {
    if (startFromCache) return true;
    if (convexAuthLoading) return false;
    if (!isAuthenticated) return true;
    if (currentUser === undefined) return false;
    return true;
  }, [startFromCache, convexAuthLoading, isAuthenticated, currentUser]);

  useEffect(() => {
    if (isAppReady && !splashHiddenRef.current) {
      splashHiddenRef.current = true;

      const hideSplash = async () => {
        // Erst ausblenden, wenn die Fonts anliegen - sonst ist der erste
        // sichtbare Frame der mit Fallback-Schrift und Icons als Ligatur-Text.
        await waitForFonts();
        try {
          await SplashScreen.hide();
        } catch (e) {
          logger.warn('Splash', 'SplashScreen.hide() failed', e);
        }
        try {
          await LottieSplashScreen.hide();
        } catch (e) {
          logger.warn('Splash', 'LottieSplashScreen.hide() failed', e);
        }
        splashDone = true;
        logger.debug('Splash', 'Splash hidden - app visible');
      };

      let splashDone = false;
      // Nach dem ersten gezeichneten Frame der App ausblenden statt nach festen 300 ms (Audit S8).
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => void hideSplash());
      });

      // Nur falls das Ausblenden hängt (z. B. Fonts); lief bisher bei jedem Start und meldete eine Warnung an Sentry.
      const safetyTimeout = setTimeout(async () => {
        if (splashDone) return;
        logger.warn('Splash', 'Safety timeout triggered - forcing splash hide');
        try { await SplashScreen.hide(); } catch { /* ignore */ }
        try { await LottieSplashScreen.hide(); } catch { /* ignore */ }
      }, 15000);

      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(safetyTimeout);
      };
    }
  }, [isAppReady]);

  return (
    <ErrorBoundary onError={handleError}>
      <QueryCacheProvider>
        <ModalProvider>
          <NotificationProvider>
            <AnalyticsLifecycle />
            <PushLifecycle />
            <div className="antialiased text-gray-900 dark:text-gray-100 min-h-screen bg-background-light dark:bg-background-dark relative">
              <InAppCampaign />
              <AdSlot placement="home_feed" />
              <AppContent />
            </div>
            <RequiredUpdateGate />
          </NotificationProvider>
        </ModalProvider>
      </QueryCacheProvider>
    </ErrorBoundary>
  );
};

export default App;
