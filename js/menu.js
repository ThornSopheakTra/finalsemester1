// menu.js — render static products and categories, handle filtering.

import { getProducts, getCategories } from "./store.js";

const PLACEHOLDER_IMAGE = "assets/images/placeholder.svg";
const CURRENCY_PREFIX = "$";
const ALL_CATEGORY = "All";

const state = {
    category: ALL_CATEGORY,
    query: ""
};

// ---------- Helpers ----------

export function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function formatPrice(price) {
    const amount = Number(price);
    const formatted = Number.isFinite(amount)
        ? new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)
        : "0.00";
    return `${CURRENCY_PREFIX} ${formatted}`;
}

function productCardTemplate(product) {
    const name = escapeHtml(product.name);
    const description = escapeHtml(product.description);
    const category = escapeHtml(product.category);
    const image = escapeHtml(product.image || PLACEHOLDER_IMAGE);

    return `
        <article class="product-card" data-product-id="${product.id}">
            <div class="product-media">
                <img src="${image}" alt="${name}" loading="lazy" width="600" height="450">
            </div>
            <div class="product-body">
                <p class="product-category">${category}</p>
                <h3 class="product-name">${name}</h3>
                <p class="product-description">${description}</p>
                <div class="product-footer">
                    <span class="product-price">${formatPrice(product.price)}</span>
                    <button class="add-to-cart" type="button"
                            data-add-to-cart
                            data-product-id="${product.id}"
                            aria-label="Add ${name} to cart">
                        Add to Cart
                    </button>
                </div>
            </div>
        </article>
    `;
}

// ---------- Filtering ----------

export function getVisibleProducts() {
    const query = state.query.trim().toLowerCase();

    return getProducts().filter((product) => {
        const matchesCategory =
            state.category === ALL_CATEGORY || product.category === state.category;
        const matchesQuery = query === "" || product.name.toLowerCase().includes(query);
        return matchesCategory && matchesQuery;
    });
}

export function setCategory(categoryName) {
    state.category = categoryName;
    renderFilters();
    renderMenu();
}

export function setSearchQuery(query) {
    state.query = typeof query === "string" ? query : "";
    renderMenu();
}

export function getState() {
    return { ...state };
}

// ---------- Rendering ----------

export function renderCategories() {
    const grid = document.getElementById("category-grid");
    if (!grid) {
        return;
    }

    grid.innerHTML = getCategories().map((category) => `
        <a class="category-card"
           href="#menu"
           data-category="${escapeHtml(category.name)}"
           aria-label="Show ${escapeHtml(category.name)} in the menu">
            <img src="${escapeHtml(category.image || PLACEHOLDER_IMAGE)}"
                 alt="${escapeHtml(category.name)}"
                 loading="lazy" width="400" height="300">
            <span class="category-name">${escapeHtml(category.name)}</span>
        </a>
    `).join("");
}

export function renderFilters() {
    const bar = document.getElementById("filter-bar");
    if (!bar) {
        return;
    }

    const names = [ALL_CATEGORY, ...getCategories().map((category) => category.name)];

    bar.innerHTML = names.map((name) => `
        <button class="filter-button${name === state.category ? " is-active" : ""}"
                type="button"
                data-filter="${escapeHtml(name)}"
                aria-pressed="${name === state.category}">
            ${escapeHtml(name)}
        </button>
    `).join("");
}

export function renderBestSellers() {
    const grid = document.getElementById("best-sellers-grid");
    if (!grid) {
        return;
    }

    const bestSellers = getProducts().filter((product) => product.isBestSeller);
    grid.innerHTML = bestSellers.map(productCardTemplate).join("");
}

export function renderMenu() {
    const grid = document.getElementById("menu-grid");
    const status = document.getElementById("menu-status");
    if (!grid) {
        return;
    }

    const visible = getVisibleProducts();

    if (visible.length === 0) {
        grid.innerHTML = `
            <p class="menu-empty" role="alert">
                No products match your search. Try a different name or category.
            </p>
        `;
    } else {
        grid.innerHTML = visible.map(productCardTemplate).join("");
    }

    if (status) {
        const query = state.query.trim();
        if (query !== "" && visible.length === 0) {
            status.textContent = `No products match "${query}".`;
        } else if (query !== "") {
            status.textContent = `${visible.length} product${visible.length === 1 ? "" : "s"} match "${query}".`;
        } else if (state.category !== ALL_CATEGORY) {
            status.textContent = `Showing ${visible.length} product${visible.length === 1 ? "" : "s"} in ${state.category}.`;
        } else {
            status.textContent = `Showing all ${getProducts().length} products.`;
        }
    }
}

// ---------- Wiring ----------

export function initMenu() {
    renderCategories();
    renderFilters();
    renderBestSellers();
    renderMenu();

    // Category cards in the hero area filter the full menu.
    const categoryGrid = document.getElementById("category-grid");
    if (categoryGrid) {
        categoryGrid.addEventListener("click", (event) => {
            const card = event.target.closest("[data-category]");
            if (!card) {
                return;
            }
            // Navigation to #menu is handled by the smooth-scroll handler.
            setCategory(card.dataset.category);
        });
    }

    // Category filter buttons.
    const filterBar = document.getElementById("filter-bar");
    if (filterBar) {
        filterBar.addEventListener("click", (event) => {
            const button = event.target.closest("[data-filter]");
            if (!button) {
                return;
            }
            setCategory(button.dataset.filter);
        });
    }
}

export { ALL_CATEGORY, PLACEHOLDER_IMAGE };
