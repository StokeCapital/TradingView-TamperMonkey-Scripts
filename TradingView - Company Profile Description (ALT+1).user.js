// ==UserScript==
// @name         TradingView: Profile (Formatted Lines)
// @namespace    http://tampermonkey.net/
// @version      12.2
// @description  Profile info. Formats "Website" and "Employees" on single lines. Hidden default (Alt+1).
// @author       You
// @match        https://www.tradingview.com/chart/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=tradingview.com
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // --- CONFIGURATION ---
    const CONFIG = {
        boxWidth: '350px',
        maxHeight: '500px',
        fontSize: '14px',
        refreshRate: 1500, // Check every 1.5s
    };

    // --- UI CREATION ---
    const panel = document.createElement('div');
    panel.id = 'tv-profile-v12';
    Object.assign(panel.style, {
        position: 'fixed',
        // POSITION: 0.4cm lower, 0.2cm to the right
        bottom: '317px',
        left: '117px',

        width: CONFIG.boxWidth,
        maxHeight: CONFIG.maxHeight,

        // FULL TRANSPARENCY
        backgroundColor: 'transparent',

        // Text Settings
        color: '#000000', // Black Text
        textShadow: '0px 0px 4px rgba(255,255,255, 1), 0px 0px 2px #fff',

        padding: '10px',
        zIndex: '9999',
        overflowY: 'auto',
        fontFamily: '-apple-system, BlinkMacSystemFont, Roboto, sans-serif',
        fontSize: CONFIG.fontSize,
        display: 'none', // HIDDEN BY DEFAULT
        pointerEvents: 'none'
    });

    // Header (Draggable)
    const header = document.createElement('div');
    header.style.cssText = 'pointer-events: auto; display:flex; justify-content:space-between; margin-bottom:8px; font-weight:bold; color:#000; font-size:11px; text-transform:uppercase; cursor:move; padding: 4px; background: rgba(255,255,255,0.3); border-radius: 4px; width: fit-content;';
    header.innerText = 'PROFILE (ALT+1)';

    const closeBtn = document.createElement('span');
    closeBtn.innerText = '✕';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.paddingLeft = '10px';
    closeBtn.onclick = () => {
        panel.style.display = 'none';
    };
    header.appendChild(closeBtn);

    // Content
    const content = document.createElement('div');
    content.style.lineHeight = '1.4';
    content.style.whiteSpace = 'pre-wrap';
    content.style.fontWeight = '400'; // Unbolded
    content.style.pointerEvents = 'auto';
    content.innerText = "Waiting for data...";

    panel.appendChild(header);
    panel.appendChild(content);
    document.body.appendChild(panel);

    // --- HOTKEY (Alt+1) ---
    window.addEventListener('keydown', (e) => {
        if (e.altKey && e.key === '1') {
            e.preventDefault();
            e.stopPropagation();

            if (panel.style.display === 'none') {
                panel.style.display = 'block';
            } else {
                panel.style.display = 'none';
            }
        }
    });

    // --- DRAGGABLE LOGIC ---
    let isDragging = false, startX, startY, initialLeft, initialTop;
    header.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        const rect = panel.getBoundingClientRect();
        initialLeft = rect.left;
        initialTop = rect.top;
        panel.style.bottom = 'auto';
        panel.style.left = initialLeft + 'px';
        panel.style.top = initialTop + 'px';
        e.preventDefault();
    });
    document.addEventListener('mouseup', () => isDragging = false);
    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        panel.style.left = `${initialLeft + dx}px`;
        panel.style.top = `${initialTop + dy}px`;
    });

    // --- DATA PROCESSING LOGIC ---
    function getCleanProfileData() {
        const sidebar = document.querySelector('.layout__area--right') || document.body;

        // Find Container
        const allElements = sidebar.querySelectorAll('*');
        let targetContainer = null;

        for (const el of allElements) {
            if (el.innerText === 'Website') {
                let parent = el.parentElement;
                for(let i=0; i<5; i++) {
                    if (!parent) break;
                    if (parent.innerText.length > 100) {
                        targetContainer = parent;
                        break;
                    }
                    parent = parent.parentElement;
                }
                if (targetContainer) break;
            }
        }

        if (!targetContainer) return null;

        let rawText = targetContainer.innerText;
        const lines = rawText.split('\n');

        // Step 1: Filter unwanted lines (ISIN, CUSIP, Headers)
        const filteredLines = [];
        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();
            if(!line) continue;

            if (line === 'Profile' || line.includes('ISIN') || line.includes('CUSIP') || line.includes('FIGI')) {
                continue;
            }

            // Remove Values (The Codes)
            const isCode = /^[A-Z0-9]{8,12}$/.test(line) && /[0-9]/.test(line) && /[A-Z]/.test(line);
            if (isCode || line.startsWith('BBG')) {
                 if(line !== 'EMPLOYEES' && line !== 'SECTOR' && line !== 'INDUSTRY') {
                     continue;
                 }
            }
            filteredLines.push(line);
        }

        // Step 2: Format Pairs (Website & Employees)
        const finalLines = [];
        for (let i = 0; i < filteredLines.length; i++) {
            let current = filteredLines[i];
            let next = filteredLines[i+1]; // Look ahead

            // Check for Website
            if (current === 'Website' && next) {
                finalLines.push(`Website: ${next}`);
                i++; // Skip the next line since we just used it
            }
            // Check for Employees (matches "Employees", "Employees (FY)", etc.)
            else if (current.startsWith('Employees') && next) {
                // Ensure the next line is actually a number (to avoid merging description text)
                // A simple check is usually sufficient, or just blind merge.
                // We'll blind merge for consistency as employee counts vary.
                finalLines.push(`${current}: ${next}`);
                i++; // Skip next line
                // ADD BLANK LINE AFTER EMPLOYEES
                finalLines.push('');
            }
            else {
                finalLines.push(current);
            }
        }

        return finalLines.join('\n');
    }

    function update() {
        try {
            const text = getCleanProfileData();

            if (text && text.length > 30) {
                if (content.innerText !== text) {
                    content.innerText = text;
                }
            }
        } catch (err) {
            console.log("TV Profile Script Error:", err);
        }
    }

    setInterval(update, CONFIG.refreshRate);

})();