import { createInitialState, evaluateLocally } from './model.js';
import { createEventBus, EVENTS } from './events.js';
import { renderApp } from './view.js';

/**
 * Startar applikationen, kopplar routing och synkar modell, vy och backend.
 */
export function initApp() {
  const state = createInitialState();
  const bus = createEventBus();

  const syncRouteFromUrl = () => {
    const route = parseRoute(window.location.pathname);
    state.route = route;
    renderApp(state, bus);
  };

  window.addEventListener('popstate', syncRouteFromUrl);

  bus.on(EVENTS.NAVIGATE, ({ path }) => {
    if (path !== window.location.pathname) {
      window.history.pushState({ path }, '', path);
    }
    state.route = parseRoute(path);
    renderApp(state, bus);
  });

  bus.on(EVENTS.SUBMIT_ASSESSMENT, async ({ answers }) => {
    // Optimistiskt UI + laddningsindikator innan nätverkssvar
    state.isSubmitting = true;
    state.error = null;
    renderApp(state, bus);

    try {
      const result = await submitAssessment(answers);
      state.result = result;
      state.route = 'result';
      window.history.pushState({ path: '/resultat' }, '', '/resultat');
    } catch {
      // Reservberäkning så frontend fungerar fristående utan PHP-server
      state.result = evaluateLocally(answers);
      state.route = 'result';
      window.history.pushState({ path: '/resultat' }, '', '/resultat');
    } finally {
      state.isSubmitting = false;
      renderApp(state, bus);
    }
  });

  syncRouteFromUrl();
}

/**
 * @param {string} pathname
 * @returns {'start' | 'assessment' | 'result'}
 */
function parseRoute(pathname) {
  if (pathname.endsWith('/test')) return 'assessment';
  if (pathname.endsWith('/resultat')) return 'result';
  return 'start';
}

/**
 * Skickar anonyma svar som JSON via POST till PHP-backendet.
 * @param {Record<string, string>} answers
 * @returns {Promise<{score: number, riskLevel: string, recommendations: string[]}>}
 */
async function submitAssessment(answers) {
  const response = await fetch('api/score.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

initApp();