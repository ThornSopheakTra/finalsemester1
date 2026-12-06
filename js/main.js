// main.js — application entry point. Wires up navigation, menu, cart and search.

import { initNavigation } from "./navigation.js";
import { initMenu, escapeHtml, PLACEHOLDER_IMAGE } from "./menu.js";
import { initCart } from "./cart.js";
import { initSearch } from "./search.js";
import { loadPartials } from "./partials.js";
import { initAuth, updateAccountUI } from "./auth.js";
import { loadCatalog, getDeals } from "./store.js";

// ---------- Promotions ----------

function renderDeals() {
    const grid = document.getElementById("deals-grid");
    if (!grid) {
        return;
    }

    grid.innerHTML = getDeals().map((deal) => `
        <article class="deal-card">
            <div class="deal-content">
                <p class="deal-label">${escapeHtml(deal.label)}</p>
                <h3 class="deal-title">${escapeHtml(deal.title)}</h3>
                <p class="deal-description">${escapeHtml(deal.description)}</p>
                <a class="btn btn-primary" href="${escapeHtml(deal.link || "#menu")}">Order Now</a>
            </div>
            <div class="deal-media">
                <img src="${escapeHtml(deal.image || PLACEHOLDER_IMAGE)}"
                     alt="${escapeHtml(deal.title)}"
                     loading="lazy" width="600" height="450">
            </div>
        </article>
    `).join("");
}

// ---------- Missing image fallback ----------

function initImageFallback() {
    // If any local image fails to load, swap in the local placeholder.
    document.addEventListener("error", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLImageElement)) {
            return;
        }
        if (target.dataset.fallbackApplied === "true") {
            return;
        }
        target.dataset.fallbackApplied = "true";
        target.src = PLACEHOLDER_IMAGE;
    }, true);
}

// ---------- Bootstrap ----------

async function init() {
    // Insert local HTML partials before querying for elements or binding events.
    await loadPartials();

    // Restore demo session (localStorage; insecure demo, no real backend).
    await initAuth();

    // Load the bundled static catalog.
    try {
        await loadCatalog();
    } catch (error) {
        // Partial data is rendered; surface the issue without killing the page.
        console.error(error);
    }

    initNavigation();
    initMenu();
    renderDeals();
    await initCart();
    initSearch();
    initImageFallback();
    updateAccountUI();
}

function start() {
    init().catch((error) => {
        // Surface partial-loading failures instead of silently rendering an empty page.
        console.error(error);
        const main = document.getElementById("main");
        if (main) {
            main.innerHTML = `<p class="container noscript-message">${escapeHtml(error.message)}</p>`;
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
} else {
    start();
}
