// partials.js — load local HTML partials into index.html.
// No external service is contacted; partials are static files served from the same origin.

const PARTIALS = [
    { url: "partials/navbar.html", targetId: "navbar-root" },
    { url: "partials/body.html", targetId: "body-root" },
    { url: "partials/footer.html", targetId: "footer-root" }
];

async function loadPartial(url, targetId) {
    const target = document.getElementById(targetId);
    if (!target) {
        throw new Error(`Partial target "${targetId}" not found.`);
    }

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not load partial "${url}" (status ${response.status}).`);
    }

    const html = await response.text();
    target.innerHTML = html;
}

export async function loadPartials() {
    // Partials are independent; load them together.
    await Promise.all(PARTIALS.map((partial) => loadPartial(partial.url, partial.targetId)));
}
