// search.js — navbar search that filters the full menu by product name.

import { setSearchQuery } from "./menu.js";

export function initSearch() {
    const toggle = document.getElementById("search-toggle");
    const panel = document.getElementById("search-panel");
    const form = document.getElementById("search-form");
    const input = document.getElementById("search-input");
    const status = document.getElementById("search-status");

    if (!toggle || !panel || !form || !input) {
        return;
    }

    // Toggle the search panel open and closed.
    toggle.addEventListener("click", () => {
        const willOpen = panel.hidden;
        panel.hidden = !willOpen;
        toggle.setAttribute("aria-expanded", String(willOpen));

        if (willOpen) {
            input.focus();
        } else {
            input.value = "";
            setSearchQuery("");
            setStatus("");
        }
    });

    // Close with Escape from anywhere inside the panel.
    panel.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            panel.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
            toggle.focus();
        }
    });

    // Live filtering as the user types.
    input.addEventListener("input", () => {
        applySearch(input.value);
    });

    // Prevent a real form submission; filtering is handled client-side.
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        applySearch(input.value);

        const menu = document.getElementById("menu");
        if (menu && input.value.trim() !== "") {
            menu.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    });

    function applySearch(query) {
        setSearchQuery(query);

        const trimmed = query.trim();
        if (trimmed === "") {
            setStatus("");
            return;
        }

        const menuStatus = document.getElementById("menu-status");
        // The menu module already reports match counts; mirror a concise note here.
        setStatus(menuStatus ? menuStatus.textContent : "");
    }

    function setStatus(message) {
        if (status) {
            status.textContent = message;
        }
    }
}
