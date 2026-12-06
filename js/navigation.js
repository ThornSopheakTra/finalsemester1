// navigation.js — mobile menu, smooth scrolling, active-link tracking.

const MOBILE_BREAKPOINT = 900;

export function initNavigation() {
    const header = document.getElementById("site-header");
    const navToggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("site-nav");

    if (!header || !navToggle || !nav) {
        return;
    }

    const navLinks = Array.from(nav.querySelectorAll(".nav-link"));

    // Mobile navigation toggle.
    navToggle.addEventListener("click", () => {
        setMobileMenuOpen(navToggle.getAttribute("aria-expanded") !== "true");
    });

    // Close the mobile menu when a link is chosen.
    nav.addEventListener("click", (event) => {
        if (event.target.closest(".nav-link")) {
            setMobileMenuOpen(false);
        }
    });

    // Close the mobile menu with the Escape key.
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
            setMobileMenuOpen(false);
            navToggle.focus();
        }
    });

    // Reset mobile state when the viewport grows.
    window.addEventListener("resize", () => {
        if (window.innerWidth > MOBILE_BREAKPOINT) {
            setMobileMenuOpen(false);
        }
    });

    function setMobileMenuOpen(isOpen) {
        navToggle.setAttribute("aria-expanded", String(isOpen));
        navToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
        nav.classList.toggle("is-open", isOpen);
    }

    // Smooth scrolling for in-page links.
    document.addEventListener("click", (event) => {
        const link = event.target.closest("a[href^='#']");
        if (!link) {
            return;
        }

        const targetId = link.getAttribute("href").slice(1);
        if (!targetId) {
            return;
        }

        const target = document.getElementById(targetId);
        if (!target) {
            return;
        }

        event.preventDefault();
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });

        // Keep the URL in sync without a hard jump.
        history.pushState(null, "", `#${targetId}`);
    });

    // Active navigation link based on the section in view.
    const sections = Array.from(document.querySelectorAll("main section[id]"));

    if ("IntersectionObserver" in window && sections.length > 0) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) {
                        return;
                    }
                    const id = entry.target.id;
                    navLinks.forEach((link) => {
                        const isMatch = link.getAttribute("href") === `#${id}`;
                        link.classList.toggle("is-active", isMatch);
                        if (isMatch) {
                            link.setAttribute("aria-current", "true");
                        } else {
                            link.removeAttribute("aria-current");
                        }
                    });
                });
            },
            { rootMargin: "-96px 0px -55% 0px", threshold: 0 }
        );

        sections.forEach((section) => observer.observe(section));
    }
}
