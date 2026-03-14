// ==UserScript==
// @name         TradingView Toggle Indicator PANEL (ALT+2)
// @namespace    tv-toggle-indicators
// @version      1.1
// @description  Toggle all TradingView indicators on/off with ALT+2
// @match        https://www.tradingview.com/chart/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    function findIndicatorToggle() {
        // This finds the "Indicators" eye icon in the top toolbar
        const buttons = document.querySelectorAll('button');

        for (const btn of buttons) {
            const aria = btn.getAttribute('aria-label') || '';
            if (
                aria.includes('Hide indicators') ||
                aria.includes('Show indicators')
            ) {
                return btn;
            }
        }
        return null;
    }

    document.addEventListener('keydown', e => {
        if (e.altKey && e.code === 'Digit2') {
            e.preventDefault();

            const toggleBtn = findIndicatorToggle();
            if (!toggleBtn) {
                console.warn('TradingView indicator toggle not found');
                return;
            }

            toggleBtn.click();
        }
    });
})();
