// auth-page.js — wires login and register forms on standalone auth pages.
// Account registration and login are simulated with browser LocalStorage.

import {
    login,
    registerAccount,
    completeAuthRedirect,
    updateAccountUI,
    isAuthenticated,
    getCurrentUser,
    logout,
    initAuth
} from "./auth.js";

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const message = document.getElementById("login-message");
        clearMessage(message);

        const formData = new FormData(loginForm);
        setBusy(loginForm, true);

        try {
            await login({
                email: formData.get("email"),
                password: formData.get("password")
            });
            completeAuthRedirect();
        } catch (error) {
            showError(message, error.message);
        } finally {
            setBusy(loginForm, false);
        }
    });
}

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const message = document.getElementById("register-message");
        clearMessage(message);

        const formData = new FormData(registerForm);
        setBusy(registerForm, true);

        try {
            await registerAccount({
                name: formData.get("name"),
                email: formData.get("email"),
                password: formData.get("password")
            });
            completeAuthRedirect();
        } catch (error) {
            showError(message, error.message);
        } finally {
            setBusy(registerForm, false);
        }
    });
}

// Small logout hook for pages that render a #logout-button.
const logoutButton = document.getElementById("logout-button");
if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        await logout();
        window.location.href = "index.html";
    });
}

async function init() {
    await initAuth();
    updateAccountUI();

    // Optional display of current session on auth pages.
    const sessionNote = document.getElementById("session-note");
    if (sessionNote && isAuthenticated()) {
        const user = getCurrentUser();
        sessionNote.textContent = user ? `Signed in as ${user.email}` : "";
    }
}

init();

function clearMessage(element) {
    if (element) {
        element.textContent = "";
        element.classList.remove("is-error", "is-success");
    }
}

function showError(element, message) {
    if (element) {
        element.textContent = message;
        element.classList.add("is-error");
    }
}

function setBusy(form, isBusy) {
    const button = form.querySelector("button[type='submit']");
    if (button) {
        button.disabled = isBusy;
    }
}
