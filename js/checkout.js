// checkout.js — separate checkout page reached from cart "Order Now".
//
// DEMO ONLY / NOT SECURE. Requires a logged-in (localStorage) account.
// Collects delivery details, picks payment method (Cash on Delivery or Online
// Payment via QR), then saves the order on this device (localStorage
// "crave-and-co-orders") and clears the cart. Nothing is sent anywhere; no
// backend; no real payment is processed.
// See js/auth.js for the LocalStorage demo authentication warning.
//
// Order summary (Subtotal / Delivery Fee / Final Total) is always computed from
// the actual shopping cart; no products or totals are hardcoded. All product
// info + prices come from findProduct() over the localStorage cart.

import { escapeHtml, formatPrice } from "./menu.js";
import { initAuth, isAuthenticated, redirectToAuth, getCurrentUser } from "./auth.js";
import { loadCatalog, findProduct } from "./store.js";

const CART_KEY = "crave-and-co-cart";     // guest cart (matches js/cart.js)
const ORDERS_KEY = "crave-and-co-orders"; // saved orders on this device

const CHECKOUT_PAGE = "checkout.html";

// Fixed delivery fee for this frontend-only demo (no backend to quote one).
// NOT a product or a cart total - subtotal + total are always computed from the
// cart. Keep in one place; set to 0 for free delivery. Prices match js/menu.js.
const DELIVERY_FEE = 50;

// Required delivery fields (Additional Delivery Instructions is optional).
const REQUIRED_FIELDS = [
    { id: "checkout-name",     label: "Full Name",        type: "text"  },
    { id: "checkout-phone",    label: "Phone Number",     type: "tel"   },
    { id: "checkout-email",    label: "Email Address",    type: "email" },
    { id: "checkout-location", label: "Delivery Address", type: "text"  },
    { id: "checkout-city",     label: "City / Area",      type: "text"  }
];

const OPTIONAL_FIELD_IDS = ["checkout-instructions"];

// ---------- Cart (read the guest cart saved by js/cart.js) ----------

function readStoredCart() {
    try {
        const raw = localStorage.getItem(CART_KEY);
        if (!raw) {
            return [];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed
            .filter((entry) => entry && Number.isInteger(entry.id) && Number.isInteger(entry.quantity) && entry.quantity > 0)
            .filter((entry) => findProduct(entry.id) !== undefined);
    } catch {
        return [];
    }
}

function cartItems(cartEntries) {
    return cartEntries.map((entry) => {
        const product = findProduct(entry.id);
        return {
            id: entry.id,
            name: product ? product.name : null,
            price: product ? product.price : null,
            quantity: entry.quantity
        };
    });
}

// Round to whole cents (avoid floating-point drift on USD amounts).
function roundMoney(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
}

function subtotal(items) {
    return roundMoney(items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0));
}

// Subtotal + delivery fee = final total. Empty cart -> no delivery fee.
function orderTotals(items) {
    const orderSubtotal = subtotal(items);
    const deliveryFee = items.length === 0 ? 0 : DELIVERY_FEE;
    return { subtotal: orderSubtotal, deliveryFee, total: roundMoney(orderSubtotal + deliveryFee) };
}

// ---------- Rendering ----------

function renderSummary(items) {
    const list = document.getElementById("checkout-items");
    const total = document.getElementById("checkout-total");
    const subtotalEl = document.getElementById("checkout-subtotal");
    const deliveryFeeEl = document.getElementById("checkout-delivery-fee");
    const submit = document.getElementById("checkout-submit");

    if (list) {
        list.innerHTML = items.length === 0
            ? `<li class="checkout-empty">Your cart is empty.</li>`
            : items.map((item) => `
                <li class="order-item">
                    <span class="order-item-info">
                        <span class="order-item-name">${escapeHtml(item.name || "Item")}</span>
                        <span class="order-item-qty">Qty: ${item.quantity}</span>
                    </span>
                    <span class="order-item-total">${formatPrice((item.price || 0) * item.quantity)}</span>
                </li>
            `).join("");
    }

    const totals = orderTotals(items);

    if (subtotalEl) {
        subtotalEl.textContent = formatPrice(totals.subtotal);
    }
    if (deliveryFeeEl) {
        deliveryFeeEl.textContent = formatPrice(totals.deliveryFee);
    }
    if (total) {
        total.textContent = formatPrice(totals.total);
    }
    if (submit && items.length === 0) {
        submit.disabled = true;
    }
}

function showMessage(text) {
    const message = document.getElementById("checkout-message");
    if (message) {
        message.textContent = text;
    }
}

// ---------- Form field helpers + validation ----------

function getFieldValue(id) {
    const field = document.getElementById(id);
    return field ? field.value.trim() : "";
}

function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function setFieldError(id, message) {
    const field = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    if (field) {
        field.setAttribute("aria-invalid", message ? "true" : "false");
        const wrapper = field.closest(".form-field");
        if (wrapper) {
            wrapper.classList.toggle("is-invalid", Boolean(message));
        }
    }
    if (error) {
        error.textContent = message || "";
    }
}

function clearFieldErrors() {
    for (const { id } of REQUIRED_FIELDS) {
        setFieldError(id, "");
    }
}

// Returns true when every required field is present + well-formed.
function validateForm() {
    clearFieldErrors();
    let firstInvalid = null;
    let valid = true;

    for (const { id, label, type } of REQUIRED_FIELDS) {
        const value = getFieldValue(id);
        let message = "";

        if (value === "") {
            message = `${label} is required.`;
        } else if (type === "email" && !isValidEmail(value)) {
            message = "Enter a valid email address.";
        }

        if (message) {
            valid = false;
            setFieldError(id, message);
            if (!firstInvalid) {
                firstInvalid = document.getElementById(id);
            }
        }
    }

    if (firstInvalid && typeof firstInvalid.focus === "function") {
        firstInvalid.focus();
    }
    return valid;
}

// ---------- Ordering ----------

// Selected payment method ("COD" Cash on Delivery | "ONLINE" Online Payment).
function getPaymentMethod() {
    const checked = document.querySelector('input[name="payment-method"]:checked');
    return checked && checked.value === "ONLINE" ? "ONLINE" : "COD";
}

function getPaymentMethodLabel() {
    return getPaymentMethod() === "ONLINE" ? "Online Payment" : "Cash on Delivery";
}

function placeOrder(items) {
    // Delivery address (existing ID + localStorage key preserved).
    const locationInput = document.getElementById("checkout-location");
    const location = locationInput ? locationInput.value.trim() : "";
    if (location === "") {
        showMessage("Enter your delivery address.");
        if (locationInput) {
            locationInput.focus();
        }
        return false;
    }

    const user = getCurrentUser();
    if (!user) { redirectToAuth(); return false; }

    const customerName = getFieldValue("checkout-name");
    const customerPhone = getFieldValue("checkout-phone");
    const customerEmail = getFieldValue("checkout-email");
    const city = getFieldValue("checkout-city");
    const instructions = getFieldValue("checkout-instructions");

    const { subtotal: orderSubtotal, deliveryFee, total } = orderTotals(items);

    const order = {
        id: `order-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`}`,
        userId: user.id,
        userEmail: user.email,
        createdAt: new Date().toISOString(),
        items,
        // Delivery details collected on the checkout form.
        customerName,
        customerPhone,
        customerEmail,
        customer: { name: customerName, phone: customerPhone, email: customerEmail },
        location,        // delivery address the user filled in (existing key)
        address: location,
        city,
        instructions,
        deliveryInstructions: instructions,
        delivery: { address: location, city, instructions },
        paymentMethod: getPaymentMethod(),
        paymentMethodLabel: getPaymentMethodLabel(),
        // Totals computed from the actual cart; never hardcoded.
        subtotal: orderSubtotal,
        deliveryFee,
        total,           // final total (subtotal + delivery fee)
        finalTotal: total
    };

    try {
        const raw = localStorage.getItem(ORDERS_KEY);
        let orders = [];
        try {
            const parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed)) {
                orders = parsed;
            }
        } catch {
            orders = [];
        }
        orders.push(order);
        localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
        // localStorage unavailable; still clear cart + report.
    }

    // Clear the cart.
    try {
        localStorage.setItem(CART_KEY, JSON.stringify([]));
    } catch {
        // Ignore.
    }

    // Orders are saved on this device only; no payment is processed online.
    showMessage(`Order confirmed. Your order ID is ${order.id}. Saved on this device only.`);
    renderSummary([]);
    return true;
}

// ---------- Online Payment QR modal ----------

// QR modal is NOT shown when choosing "Online Payment"; it appears only after
// the user clicks "Place Order" (see the form submit handler).
let paymentModal = null;
let paymentModalClose = null;
let paymentModalLastFocused = null;

function openPaymentModal() {
    if (!paymentModal) return;
    paymentModalLastFocused = document.activeElement;
    paymentModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (paymentModalClose && typeof paymentModalClose.focus === "function") paymentModalClose.focus();
}

function closePaymentModal() {
    if (!paymentModal) return;
    paymentModal.hidden = true;
    document.body.style.overflow = "";
    if (paymentModalLastFocused && typeof paymentModalLastFocused.focus === "function") {
        paymentModalLastFocused.focus();
    }
}

function initPaymentModal() {
    paymentModal = document.getElementById("payment-modal");
    paymentModalClose = document.getElementById("payment-modal-close");
    const paymentModalDone = document.getElementById("payment-modal-done");
    const paymentModalBackdrop = document.getElementById("payment-modal-backdrop");

    if (paymentModalClose) paymentModalClose.addEventListener("click", closePaymentModal);
    if (paymentModalDone) paymentModalDone.addEventListener("click", closePaymentModal);
    if (paymentModalBackdrop) paymentModalBackdrop.addEventListener("click", closePaymentModal);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && paymentModal && !paymentModal.hidden) closePaymentModal();
    });

    initQrImageImport();
}

// ---------- QR image import (frontend-only; local preview, no upload) ----------

const DEFAULT_QR_SRC = "assets/qr.jpg";

function setQrImageSource(src) {
    const qr = document.getElementById("payment-qr");
    if (qr) qr.src = src;
}

function initQrImageImport() {
    const qr = document.getElementById("payment-qr");
    const upload = document.getElementById("payment-qr-upload");
    const reset = document.getElementById("payment-qr-reset");
    let objectUrl = null;

    // remember the shipped default source
    const defaultSrc = (qr && qr.getAttribute("src")) || DEFAULT_QR_SRC;

    if (upload) {
        upload.addEventListener("change", (event) => {
            const file = event.target.files && event.target.files[0];
            if (!file) return;
            if (!file.type || !file.type.startsWith("image/")) {
                return; // only real images
            }
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            objectUrl = URL.createObjectURL(file);   // local blob URL; nothing leaves the device
            setQrImageSource(objectUrl);
        });
    }

    if (reset) {
        reset.addEventListener("click", () => {
            if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
            setQrImageSource(defaultSrc);
            if (upload) upload.value = "";
        });
    }
}

// ---------- Bootstrap ----------

async function init() {
    await initAuth();   // restore demo session + seed example accounts

    // Ordering requires a logged-in account (insecure localStorage demo).
    if (!isAuthenticated()) {
        redirectToAuth();   // -> login.html / register.html; return to checkout
        return;
    }

    await loadCatalog();    // so findProduct can resolve names/prices

    let items = cartItems(readStoredCart());
    renderSummary(items);

    // Prefill known account details (user can still edit).
    const user = getCurrentUser();
    if (user) {
        const nameField = document.getElementById("checkout-name");
        const emailField = document.getElementById("checkout-email");
        if (nameField && nameField.value.trim() === "" && user.name) {
            nameField.value = user.name;
        }
        if (emailField && emailField.value.trim() === "" && user.email) {
            emailField.value = user.email;
        }
    }

    // Clear a field's inline error as soon as the user edits it.
    for (const id of [...REQUIRED_FIELDS.map((f) => f.id), ...OPTIONAL_FIELD_IDS]) {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener("input", () => setFieldError(id, ""));
        }
    }

    // Online Payment -> QR modal.
    initPaymentModal();

    const form = document.getElementById("checkout-form");
    if (form) {
        // Prevent multiple submissions (double-click / Enter repeats).
        let submitting = false;

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            if (submitting) {
                return;
            }

            items = cartItems(readStoredCart());   // re-read in case cart changed
            if (items.length === 0) {
                showMessage("Your cart is empty.");
                return;
            }

            if (!validateForm()) {
                return;
            }

            const submit = document.getElementById("checkout-submit");
            const originalLabel = submit ? submit.textContent : "Place Order";
            // QR for online payment is shown only now (on Place Order), not on selection.
            const isOnlinePayment = getPaymentMethod() === "ONLINE";

            submitting = true;
            if (submit) {
                submit.disabled = true;
                submit.textContent = "Placing Order...";
            }

            let success = false;
            try {
                success = placeOrder(items);
            } finally {
                submitting = false;
                if (submit) {
                    submit.textContent = originalLabel;
                    // On success renderSummary([]) keeps it disabled (empty cart).
                    submit.disabled = success ? true : items.length === 0;
                }
            }

            // Online Payment: reveal the QR code to scan after Place Order.
            if (success && isOnlinePayment) {
                openPaymentModal();
            }
        });
    }
}

init();
