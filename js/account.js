import { initAuth, isAuthenticated, getCurrentUser, logout } from "./auth.js";
import { escapeHtml, formatPrice } from "./menu.js";

await initAuth();
const user = getCurrentUser();
if (!isAuthenticated() || !user) {
    window.location.replace("login.html");
} else {
    document.getElementById("account-details").textContent = `${user.name} · ${user.email}`;
    let orders = [];
    try {
        const parsed = JSON.parse(localStorage.getItem("crave-and-co-orders") || "[]");
        if (Array.isArray(parsed)) orders = parsed.filter((order) => order && order.userId === user.id);
    } catch { orders = []; }
    orders.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const history = document.getElementById("order-history");
    history.innerHTML = orders.length ? orders.map((order) => {
        const paymentLabel = order.paymentMethodLabel ||
            (order.paymentMethod === "ONLINE" ? "Online Payment" : "Cash on Delivery");
        return `
        <article class="form-field" style="text-align:left;border-top:1px solid var(--color-border);padding-top:1rem">
            <strong>${escapeHtml(order.id)}</strong>
            <span>${escapeHtml(new Date(order.createdAt).toLocaleString())}</span>
            <span>${escapeHtml((order.items || []).map((item) => `${item.name} × ${item.quantity}`).join(", "))}</span>
            <span>${formatPrice(order.total)} · ${escapeHtml(paymentLabel)}</span>
            <span>${escapeHtml(order.location)}</span>
        </article>`;
    }).join("") : "<p>No orders yet.</p>";
}
document.getElementById("logout-button").addEventListener("click", async () => {
    await logout();
    window.location.replace("index.html");
});
