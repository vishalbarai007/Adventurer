/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useId } from 'react';

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: any;
      };
    };
  }
}

const SCRIPT_ID = 'adventurer-google-translate-script';
const STYLE_ID = 'adventurer-google-translate-style';

const ensureTranslateStyles = () => {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .goog-te-banner-frame,
    .goog-logo-link,
    .goog-te-balloon-frame,
    .goog-te-gadget-icon,
    .goog-te-gadget > span > a {
      display: none !important;
      visibility: hidden !important;
    }
    body {
      top: 0 !important;
    }
    .goog-te-gadget {
      font-family: inherit !important;
      color: transparent !important;
      background-color: transparent !important;
      font-size: 0px !important;
      display: flex !important;
      align-items: center !important;
      border: none !important;
    }
    .goog-te-combo {
      background-color: transparent !important;
      color: inherit !important;
      font-family: inherit !important;
      font-weight: 500 !important;
      font-size: 0.875rem !important;
      text-transform: uppercase !important;
      border: none !important;
      outline: none !important;
      cursor: pointer;
      padding: 0 !important;
      margin: 0 !important;
      width: auto !important;
    }
    .goog-te-combo option {
      background-color: #012c18 !important;
      color: white !important;
      text-transform: none !important;
      padding: 8px !important;
    }
  `;
  document.head.appendChild(style);
};

const GoogleTranslate = () => {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const containerId = `google-translate-element-${reactId}`;

  useEffect(() => {
    ensureTranslateStyles();

    const initWidget = () => {
      try {
        const TranslateElement = window.google?.translate?.TranslateElement;
        const container = document.getElementById(containerId);
        if (!TranslateElement || !container || container.childElementCount > 0) return;

        new TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: 'en,hi,ta,te,ml,bn,kn,mr,gu,fr,it,ru',
            layout: TranslateElement.InlineLayout?.SIMPLE,
            autoDisplay: false,
          },
          containerId
        );
      } catch {
        // Ignore third-party Google Translate initialization errors in restricted environments
      }
    };

    if (window.google?.translate?.TranslateElement) {
      initWidget();
      return;
    }

    const prevInit = window.googleTranslateElementInit;
    window.googleTranslateElementInit = () => {
      if (typeof prevInit === 'function') {
        try {
          prevInit();
        } catch {
          // ignore
        }
      }
      initWidget();
    };

    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      script.onerror = () => {
        // Silently degrade if Google Translate script is blocked or offline
      };
      document.body.appendChild(script);
    }
  }, [containerId]);

  return (
    <div className="translate-container">
      <div id={containerId} className="translate-selector" />
    </div>
  );
};

export default GoogleTranslate;
