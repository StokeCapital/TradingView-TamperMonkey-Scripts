// ==UserScript==
// @name         TradingView Quick Text Box (Shift+T)
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Press Shift+T to enable the Text tool and auto-left-click at your mouse position.
// @author       You
// @match        *://*.tradingview.com/chart/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // 1. Constantly track the live mouse cursor position
    let cursorX = 0;
    let cursorY = 0;

    window.addEventListener('mousemove', (e) => {
        cursorX = e.clientX;
        cursorY = e.clientY;
    }, true);

    // 2. Helper to send a highly realistic Left-Click (required for TradingView's canvas)
    function simulateClick(element, x, y) {
        const props = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };

        // TradingView relies heavily on PointerEvents rather than just MouseEvents
        element.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, props, { buttons: 1 })));
        element.dispatchEvent(new MouseEvent('mousedown', Object.assign({}, props, { buttons: 1 })));

        element.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, props, { buttons: 0 })));
        element.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, props, { buttons: 0 })));

        element.dispatchEvent(new MouseEvent('click', Object.assign({}, props, { buttons: 0 })));
    }

    // 3. Listen for the Shift + T keyboard shortcut
    window.addEventListener('keydown', (e) => {
        if (e.shiftKey && e.code === 'KeyT' && !e.ctrlKey && !e.altKey && !e.metaKey) {

            // Do nothing if you are typing inside a search bar or existing text box
            const active = document.activeElement;
            if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            // Find all possible "Text" tool buttons on the page
            const possibleButtons = document.querySelectorAll('[data-name="text"], [data-tooltip="Text"],[aria-label="Text"]');
            let textBtn = null;
            let btnX = 0;
            let btnY = 0;

            // Loop through them to find the one that is actually VISIBLE on the sidebar
            for (let btn of possibleButtons) {
                const rect = btn.getBoundingClientRect();
                // If width and height are greater than 0, the button is genuinely visible on screen
                if (rect.width > 0 && rect.height > 0) {
                    textBtn = btn;
                    btnX = rect.left + (rect.width / 2);
                    btnY = rect.top + (rect.height / 2);
                    break;
                }
            }

            if (textBtn) {
                // Step 1: Click the Text tool button in the sidebar
                simulateClick(textBtn, btnX, btnY);

                // Step 2: Wait 250ms for TradingView to activate the tool, then click the canvas
                setTimeout(() => {
                    const canvasTarget = document.elementFromPoint(cursorX, cursorY);
                    if (canvasTarget) {
                        simulateClick(canvasTarget, cursorX, cursorY);
                    }
                }, 250); // 250ms gives the UI plenty of time to process the tool change
            } else {
                console.warn("Could not find a visible Text tool button in the sidebar.");
            }
        }
    }, true);
})();