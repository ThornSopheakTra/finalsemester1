// cart.js — shopping cart persisted in LocalStorage with a cart drawer.

import { escapeHtml, formatPrice, PLACEHOLDER_IMAGE } from "./menu.js";
import { isAuthenticated, redirectToAuth, consumePendingOrder } from "./auth.js";
import { findProduct } from "./store.js";

const STORAGE_KEY = "crave-and-co-cart";

// Ordering happens on a separate checkout page.

let cart = [];
let lastFocusedElement = null;

// ---------- Persistence ----------
// In-memory mirror drives sync UI.
// The cart is stored locally in the browser for this demonstration.

function readStoredLocal() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return [];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed
            .filter((entry) =>
                entry &&
                Number.isInteger(entry.id) &&
                Number.isInteger(entry.quantity) &&
                entry.quantity > 0
            )
            .map((entry) => ({ id: entry.id, quantity: entry.quantity }))
            .filter((entry) => findProduct(entry.id) !== undefined);
    } catch {
        return [];
    }
}

async function loadCartFromServer() { return readStoredLocal(); }

function saveCart() {
    // Always keep a local copy so the cart survives reloads / login redirects.
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
        // localStorage may be unavailable; in-memory cart still works.
    }
    return Promise.resolve();
}

// ---------- Helpers ----------

function findCartItem(id) {
    return cart.find((item) => item.id === id);
}

export function getCartCount() {
    return cart.reduce((total, item) => total + item.quantity, 0);
}

export function getSubtotal() {
    const raw = cart.reduce((total, item) => {
        const product = findProduct(item.id);
        return total + (product ? product.price * item.quantity : 0);
    }, 0);
    // Round to whole cents (avoid floating-point drift on USD amounts).
    return Math.round(raw * 100) / 100;
}

// ---------- Cart operations ----------

export function addToCart(productOrId, quantity = 1) {
    const product = typeof productOrId === "object"
        ? productOrId
        : findProduct(productOrId);

    if (!product) {
        announce("Could not find that product.");
        return false;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
        return false;
    }

    // NOTE: "Add to Cart" in the UI is gated on login in the click handler;
    // this function itself just adds. Ordering also requires login.

    const existing = findCartItem(product.id);
    if (existing) {
        existing.quantity += quantity;
    } else {
        cart.push({ id: product.id, quantity });
    }

    saveCart();
    renderCart();
    announce(`${product.name} added to cart.`);
    showCartToast(product.name);   // right-side horizontal confirmation
    return true;
}

export function removeFromCart(id) {
    const item = findCartItem(id);
    const product = findProduct(id);
    cart = cart.filter((entry) => entry.id !== id);
    saveCart();
    renderCart();
    if (item && product) {
        announce(`${product.name} removed from cart.`);
    }
}

export function increaseQuantity(id) {
    const item = findCartItem(id);
    if (!item) {
        return;
    }
    item.quantity += 1;
    saveCart();
    renderCart();
}

export function decreaseQuantity(id) {
    const item = findCartItem(id);
    if (!item) {
        return;
    }
    item.quantity -= 1;
    if (item.quantity <= 0) {
        removeFromCart(id);
        return;
    }
    saveCart();
    renderCart();
}

// ---------- Rendering ----------

function renderCart() {
    const itemsContainer = document.getElementById("cart-items");
    const emptyState = document.getElementById("cart-empty");
    const footer = document.getElementById("cart-footer");
    const subtotalEl = document.getElementById("cart-subtotal");
    const countEl = document.getElementById("cart-count");

    if (countEl) {
        const count = getCartCount();
        countEl.textContent = String(count);
        countEl.setAttribute("aria-label", `${count} item${count === 1 ? "" : "s"} in cart`);
    }

    if (!itemsContainer) {
        return;
    }

    const isEmpty = cart.length === 0;

    itemsContainer.hidden = isEmpty;
    if (emptyState) {
        emptyState.hidden = !isEmpty;
    }
    if (footer) {
        footer.hidden = isEmpty;
    }

    itemsContainer.innerHTML = cart.map((item) => {
        const product = findProduct(item.id);
        if (!product) {
            return "";
        }

        const name = escapeHtml(product.name);
        const image = escapeHtml(product.image || PLACEHOLDER_IMAGE);
        const lineTotal = product.price * item.quantity;

        return `
            <div class="cart-item" data-cart-id="${item.id}">
                <img src="${image}" alt="${name}" width="72" height="72">
                <div class="cart-item-info">
                    <p class="cart-item-name">${name}</p>
                    <p class="cart-item-price">${formatPrice(product.price)} each</p>
                    <div class="cart-item-controls">
                        <button class="qty-button" type="button" data-action="decrease"
                                aria-label="Decrease quantity of ${name}">−</button>
                        <span class="cart-qty" aria-label="Quantity">${item.quantity}</span>
                        <button class="qty-button" type="button" data-action="increase"
                                aria-label="Increase quantity of ${name}">+</button>
                        <button class="cart-remove" type="button" data-action="remove"
                                aria-label="Remove ${name} from cart">Remove</button>
                    </div>
                    <p class="cart-item-total">${formatPrice(lineTotal)}</p>
                </div>
            </div>
        `;
    }).join("");

    if (subtotalEl) {
        subtotalEl.textContent = formatPrice(getSubtotal());
    }
}

function announce(message) {
    const status = document.getElementById("cart-status");
    if (status) {
        status.textContent = message;
    }
}

// ---------- Add-to-cart confirmation toast ----------
// Right-hand, horizontal notification verifying a product was added to cart.
// Non-blocking (no backdrop); auto-dismisses + manual close; a11y live region.

const CART_TOAST_DURATION_MS = 3200;
let cartToastTimer = null;

function getCartToastContainer() {
    let container = document.getElementById("cart-toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "cart-toast-container";
        container.className = "cart-toast-container";
        container.setAttribute("aria-live", "polite");
        container.setAttribute("aria-atomic", "true");
        document.body.appendChild(container);
    }
    return container;
}

function hideCartToast() {
    const toast = document.getElementById("cart-toast");
    if (toast) {
        toast.classList.remove("is-visible");
    }
    if (cartToastTimer) {
        clearTimeout(cartToastTimer);
        cartToastTimer = null;
    }
}

function showCartToast(productName) {
    const container = getCartToastContainer();

    let toast = document.getElementById("cart-toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "cart-toast";
        toast.className = "cart-toast";
        toast.setAttribute("role", "status");
        container.appendChild(toast);
    }

    const safeName = escapeHtml(productName || "Product");
    toast.innerHTML = `
        <span class="cart-toast-icon" aria-hidden="true">&#10003;</span>
        <span class="cart-toast-body">
            <span class="cart-toast-title">Added to cart</span>
            <span class="cart-toast-text">${safeName}</span>
        </span>
        <button class="cart-toast-close" type="button" aria-label="Dismiss notification">&#215;</button>
    `;

    // (Re)start the show transition.
    toast.classList.remove("is-visible");
    // force reflow so the transition re-runs on rapid repeats
    void toast.offsetWidth;
    toast.classList.add("is-visible");

    const closeButton = toast.querySelector(".cart-toast-close");
    if (closeButton) {
        closeButton.addEventListener("click", hideCartToast);
    }

    if (cartToastTimer) {
        clearTimeout(cartToastTimer);
    }
    cartToastTimer = setTimeout(hideCartToast, CART_TOAST_DURATION_MS);
}

// ---------- Drawer ----------

function openCart() {
    const drawer = document.getElementById("cart-drawer");
    const overlay = document.getElementById("cart-overlay");
    if (!drawer || !overlay) {
        return;
    }

    lastFocusedElement = document.activeElement;
    drawer.hidden = false;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";

    const closeButton = document.getElementById("cart-close");
    if (closeButton) {
        closeButton.focus();
    }
}

function closeCart() {
    const drawer = document.getElementById("cart-drawer");
    const overlay = document.getElementById("cart-overlay");
    if (!drawer || !overlay) {
        return;
    }

    drawer.hidden = true;
    overlay.hidden = true;
    document.body.style.overflow = "";

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
    }
}

// ---------- Wiring ----------

export async function initCart() {
    cart = await loadCartFromServer();
    renderCart();

    const openButton = document.getElementById("cart-open");
    const closeButton = document.getElementById("cart-close");
    const overlay = document.getElementById("cart-overlay");
    const drawer = document.getElementById("cart-drawer");
    const itemsContainer = document.getElementById("cart-items");
    const checkoutButton = document.getElementById("cart-checkout");
    const browseButton = document.getElementById("cart-empty-browse");

    if (openButton) {
        openButton.addEventListener("click", openCart);
    }
    if (closeButton) {
        closeButton.addEventListener("click", closeCart);
    }
    if (overlay) {
        overlay.addEventListener("click", closeCart);
    }
    if (browseButton) {
        browseButton.addEventListener("click", closeCart);
    }

    // "Order Now" button under the subtotal. Requires an account/login first
    // (demo localStorage auth), then goes to a SEPARATE checkout page to
    // fill delivery location + pick a payment method.
    if (checkoutButton) {
        checkoutButton.addEventListener("click", openCheckout);
    }

    // If the visitor was sent to login/register by ordering, finish that order now.
    const pendingProductId = consumePendingOrder();
    if (pendingProductId && isAuthenticated()) {
        addToCart(Number(pendingProductId), 1);
    }

    // Add-to-cart buttons anywhere on the page (event delegation).
    // Requires an account/login first; remembers which product to add back.
    document.addEventListener("click", (event) => {
        const button = event.target.closest("[data-add-to-cart]");
        if (!button) {
            return;
        }
        event.preventDefault();
        const id = Number(button.dataset.productId);
        if (!isAuthenticated()) {
            redirectToAuth(Number.isInteger(id) ? id : undefined);   // -> create account or login first
            return;
        }
        if (Number.isInteger(id)) {
            addToCart(id, 1);
        }
    });

    // Quantity and removal controls inside the drawer.
    if (itemsContainer) {
        itemsContainer.addEventListener("click", (event) => {
            const control = event.target.closest("[data-action]");
            if (!control) {
                return;
            }
            const itemEl = control.closest("[data-cart-id]");
            if (!itemEl) {
                return;
            }
            const id = Number(itemEl.dataset.cartId);
            const action = control.dataset.action;

            if (action === "increase") {
                increaseQuantity(id);
            } else if (action === "decrease") {
                decreaseQuantity(id);
            } else if (action === "remove") {
                removeFromCart(id);
            }
        });
    }

    // Keep keyboard users inside the open drawer and allow Escape to close.
    if (drawer) {
        drawer.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                closeCart();
                return;
            }
            if (event.key !== "Tab") {
                return;
            }

            const focusable = drawer.querySelectorAll(
                "a[href], button:not([disabled]), input, [tabindex]:not([tabindex='-1'])"
            );
            if (focusable.length === 0) {
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
    }

}

// ---------- Ordering ----------

// "Order Now": require a logged-in account first (demo localStorage auth),
// close the drawer, then go to a SEPARATE checkout page (checkout.html) where
// the user enters a delivery location and confirms Cash on Delivery.
const CHECKOUT_PAGE = "checkout.html";

function openCheckout() {
    if (!isAuthenticated()) {
        redirectToAuth();   // -> login.html (or register.html to create account); remember return
        return;
    }
    closeCart();
    window.location.href = CHECKOUT_PAGE;
}
