// auth.js — DEMO ONLY. "Static" accounts + session in browser localStorage.
//
// ============================ INSECURE DEMO ============================
// This is NOT real authentication. With no backend (static server), accounts
// and passwords are stored in PLAINTEXT in localStorage, there is no server
// session, and anyone can read / edit / forge anything in their own browser.
// Use only for a frontend demo.
// See data/accounts.js for public sample credentials.
// =====================================================================

// Example/demo accounts (public sample credentials) from data/accounts.js.
// Seeded into the localStorage accounts list on startup; INSECURE demo only.
import { testAccounts } from "../data/accounts.js";

// Transient per-tab flow state (not account data)
const PENDING_ORDER_KEY = "crave-and-co-pending-order";
const RETURN_URL_KEY = "crave-and-co-auth-return";

// localStorage demo keys (INSECURE)
const ACCOUNTS_KEY = "crave-and-co-accounts";   // accounts incl. PLAINTEXT password
const SESSION_KEY = "crave-and-co-session";     // local session marker (not a real server session)

const LOGIN_PAGE = "login.html";
const REGISTER_PAGE = "register.html";
const HOME_PAGE = "index.html";

let currentUser = null;

// ---------- localStorage helpers (all wrapped; storage may be unavailable) ----------

function readJson(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) {
            return fallback;
        }
        const parsed = JSON.parse(raw);
        return parsed == null ? fallback : parsed;
    } catch {
        return fallback;
    }
}

function writeJson(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Storage unavailable; demo auth simply won't persist.
    }
}

function readAccounts() {
    const accounts = readJson(ACCOUNTS_KEY, []);
    return Array.isArray(accounts) ? accounts : [];
}

function writeAccounts(accounts) {
    writeJson(ACCOUNTS_KEY, accounts);
}

function readSessionEmail() {
    const session = readJson(SESSION_KEY, null);
    return session && typeof session.email === "string" ? session.email : null;
}

function writeSession(email) {
    writeJson(SESSION_KEY, { email });
}

function clearSession() {
    try {
        localStorage.removeItem(SESSION_KEY);
    } catch {
        // Ignore.
    }
}

function publicUser(account) {
    return account
        ? { id: account.id, name: account.name, email: account.email }
        : null;
}

// ---------- Session ----------

export async function initAuth() {
    seedTestAccounts();
    const email = readSessionEmail();
    const account = email
        ? readAccounts().find((a) => normalizeEmail(a.email) === normalizeEmail(email))
        : null;
    currentUser = publicUser(account);
    updateAccountUI();
    return currentUser;
}

// Seed the public example accounts (data/accounts.js) into localStorage once,
// without overwriting any accounts the user created. INSECURE demo only.
function seedTestAccounts() {
    const accounts = readAccounts();
    let changed = false;
    for (const sample of testAccounts) {
        const email = normalizeEmail(sample.email);
        if (!email || accounts.some((a) => normalizeEmail(a.email) === email)) {
            continue;
        }
        accounts.push({
            id: sample.id || `u-${Date.now()}`,
            name: sample.name,
            email,
            password: String(sample.password || ""),   // PLAINTEXT demo
            createdAt: null,
            isTestAccount: true
        });
        changed = true;
    }
    if (changed) {
        writeAccounts(accounts);
    }
}

export function isAuthenticated() {
    return currentUser !== null;
}

export function getCurrentUser() {
    return currentUser ? { ...currentUser } : null;
}

// ---------- Register / login / logout (localStorage demo; NOT secure) ----------

export async function registerAccount({ name, email, password }) {
    const trimmedName = String(name || "").trim();
    const normalizedEmail = normalizeEmail(email);
    const passwordValue = String(password || "");

    // Client-side checks (there is no server to re-validate).
    if (trimmedName === "") {
        throw new Error("Enter your name.");
    }
    if (!isValidEmail(normalizedEmail)) {
        throw new Error("Enter a valid email address.");
    }
    if (passwordValue.length < 8) {
        throw new Error("Use a password of at least 8 characters.");
    }

    const accounts = readAccounts();
    if (accounts.some((a) => normalizeEmail(a.email) === normalizedEmail)) {
        throw new Error("An account with that email already exists.");
    }

    // PLAINTEXT password in localStorage — insecure demo only.
    const account = {
        id: `u-${Date.now()}`,
        name: trimmedName,
        email: normalizedEmail,
        password: passwordValue,
        createdAt: new Date().toISOString()
    };
    accounts.push(account);
    writeAccounts(accounts);

    writeSession(normalizedEmail);
    currentUser = publicUser(account);
    updateAccountUI();
    return currentUser;
}

export async function login({ email, password }) {
    const normalizedEmail = normalizeEmail(email);
    const account = readAccounts().find((a) => normalizeEmail(a.email) === normalizedEmail);

    // Plaintext comparison against localStorage — insecure demo only.
    if (!account || account.password !== String(password || "")) {
        throw new Error("Incorrect email or password.");
    }

    writeSession(normalizedEmail);
    currentUser = publicUser(account);
    updateAccountUI();
    return currentUser;
}

export async function logout() {
    clearSession();
    currentUser = null;
    updateAccountUI();
}

// ---------- Order gating (transient per-tab flow state; not app data) ----------

export function rememberPendingOrder(productId) {
    try {
        if (productId !== undefined && productId !== null) {
            sessionStorage.setItem(PENDING_ORDER_KEY, String(productId));
        }
        sessionStorage.setItem(RETURN_URL_KEY, currentLocalUrl());
    } catch {
        // Session storage may be unavailable; auth still works.
    }
}

export function consumePendingOrder() {
    try {
        const productId = sessionStorage.getItem(PENDING_ORDER_KEY);
        sessionStorage.removeItem(PENDING_ORDER_KEY);
        return productId;
    } catch {
        return null;
    }
}

export function clearAuthReturn() {
    try {
        sessionStorage.removeItem(RETURN_URL_KEY);
    } catch {
        // Ignore.
    }
}

export function redirectToAuth(productId) {
    rememberPendingOrder(productId);
    window.location.href = `${LOGIN_PAGE}?product=${encodeURIComponent(String(productId ?? ""))}`;
}

export function redirectToRegister(productId) {
    rememberPendingOrder(productId);
    window.location.href = `${REGISTER_PAGE}?product=${encodeURIComponent(String(productId ?? ""))}`;
}

export function completeAuthRedirect() {
    let returnUrl = HOME_PAGE;
    try {
        const stored = sessionStorage.getItem(RETURN_URL_KEY);
        if (stored) {
            returnUrl = stored;
        }
        sessionStorage.removeItem(RETURN_URL_KEY);
    } catch {
        // Ignore.
    }

    window.location.href = safeLocalUrl(returnUrl);
}

// ---------- Navbar UI ----------

export function updateAccountUI() {
    const accountLink = document.getElementById("account-link");
    if (!accountLink) {
        return;
    }

    if (currentUser) {
        accountLink.setAttribute("aria-label", `Account: ${currentUser.name}`);
        accountLink.setAttribute("href", "account.html");
        accountLink.dataset.authenticated = "true";
    } else {
        accountLink.setAttribute("aria-label", "Login or register account");
        accountLink.setAttribute("href", LOGIN_PAGE);
        accountLink.dataset.authenticated = "false";
    }
}

// ---------- Validation helpers ----------

function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function currentLocalUrl() {
    return `${window.location.pathname}${window.location.search}${window.location.hash || "#menu"}`;
}

function safeLocalUrl(url) {
    try {
        const target = new URL(url, window.location.origin);
        if (target.origin !== window.location.origin) {
            return HOME_PAGE;
        }
        // Keep path + query + hash; drop origin to avoid leaking it.
        return `${target.pathname}${target.search}${target.hash}` || HOME_PAGE;
    } catch {
        return HOME_PAGE;
    }
}

export { LOGIN_PAGE, REGISTER_PAGE, HOME_PAGE };
