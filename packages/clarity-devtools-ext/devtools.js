/**
 * Clarity.js Browser DevTools Extension — devtools.js
 *
 * Creates the "Clarity" panel in Chrome/Firefox DevTools.
 * Communicates with the page via the postMessage bridge in src/devtools.js.
 *
 * Protocol:
 *   Page  → Extension:  window.postMessage({ source: 'clarity-devtools', ... })
 *   Extension → Page:   scripting.executeScript or tabMessage
 */

// Create the DevTools panel
chrome.devtools.panels.create(
  'Clarity',
  'icons/icon16.png',
  'panel.html',
  function(panel) {
    let _port = null;

    panel.onShown.addListener(function(win) {
      // Connect to the inspected page via a long-lived port
      _port = chrome.runtime.connect({ name: 'clarity-devtools-panel' });

      // Request initial snapshot from the page
      chrome.devtools.inspectedWindow.eval(
        `window.postMessage({ source: 'clarity-devtools-ext', type: 'get:snapshot' }, '*')`,
        function(result, error) {
          if (error) console.warn('[Clarity DevTools] Could not contact page:', error);
        }
      );
    });

    panel.onHidden.addListener(function() {
      _port?.disconnect();
      _port = null;
    });
  }
);
