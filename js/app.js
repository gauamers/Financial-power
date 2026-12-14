

/* ==========================================================================
   PORQUINHO V16.3
   APPLICATION INITIALISER

   PURPOSE
   Coordinates the loading of all application files.

   ARCHITECTURE
   - finance.js: Core financial engine and persistent data.
   - modules.js: Extended financial modules and services.
   - settings.js: Retention, automation and input behaviour.
   - charts.js: Financial intelligence visualisation.

   STYLESHEETS
   - style.css and responsive.css are loaded by index.html.
   - components.css and fig.css are loaded here.

   IMPORTANT
   These scripts use shared global declarations.
   Keep them as classic scripts, not ES modules.
   Preserve the loading order.
   ========================================================================== */

(function initialisePorquinho() {
  'use strict';

  // Prevent accidental duplicate initialisation.
  if (window.__PORQUINHO_BOOT_STARTED__) return;
  window.__PORQUINHO_BOOT_STARTED__ = true;

  const STYLESHEETS = [
    './css/components.css',
    './css/fig.css'
  ];

  const SCRIPTS = [
    './js/finance.js',
    './js/modules.js',
    './js/settings.js',
    './js/charts.js'
  ];

  // Load a stylesheet and wait until the browser processes it.
  function loadStylesheet(path) {
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');

      link.rel = 'stylesheet';
      link.href = path;

      link.onload = () => resolve(path);

      link.onerror = () => {
        reject(new Error(`Stylesheet could not be loaded: ${path}`));
      };

      document.head.appendChild(link);
    });
  }

  // Load a classic JavaScript file.
  // Each file must finish loading before the next one begins.
  function loadScript(path) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');

      script.src = path;
      script.async = false;

      script.onload = () => resolve(path);

      script.onerror = () => {
        reject(new Error(`JavaScript file could not be loaded: ${path}`));
      };

      document.body.appendChild(script);
    });
  }

  // Display a readable error if a required file is missing.
  function showLoadingError(error) {
    console.error('[Porquinho] Initialisation failed:', error);

    const message = document.createElement('div');

    message.setAttribute('role', 'alert');
    message.setAttribute('aria-live', 'assertive');

    message.style.cssText = `
      position: fixed;
      z-index: 99999;
      inset: 16px 16px auto;
      padding: 16px;
      border: 1px solid #ff858c;
      border-radius: 12px;
      background: #25151a;
      color: #ffffff;
      font: 14px/1.5 system-ui, sans-serif;
      box-shadow: 0 12px 40px rgba(0,0,0,.35);
    `;

    const title = document.createElement('strong');
    title.textContent = 'Porquinho could not start.';

    const description = document.createElement('p');
    description.style.margin = '8px 0 0';
    description.textContent =
      'One or more application files could not be loaded. Check the GitHub folder structure, filenames and file paths.';

    const details = document.createElement('small');
    details.style.display = 'block';
    details.style.marginTop = '8px';
    details.style.opacity = '0.75';
    details.textContent = error.message;

    message.append(title, description, details);
    document.body.appendChild(message);

    document.documentElement.dataset.porquinhoReady = 'false';
  }

  // Load all dependencies in their required order.
  async function startApplication() {
    try {
      // Additional interface styles.
      for (const path of STYLESHEETS) {
        await loadStylesheet(path);
      }

      // Core engine first, dependent modules afterwards.
      for (const path of SCRIPTS) {
        await loadScript(path);
      }

      // Mark the application as fully initialised.
      document.documentElement.dataset.porquinhoReady = 'true';

      console.info('[Porquinho] All components loaded successfully.');

    } catch (error) {
      showLoadingError(error);
    }
  }

  // Wait until the document is ready before inserting dependencies.
  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      startApplication,
      { once: true }
    );
  } else {
    startApplication();
  }

})();
