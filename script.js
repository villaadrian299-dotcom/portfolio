"use strict";

document.getElementById("year").textContent = new Date().getFullYear();

function trackHeaderHeight() {
    if (!("ResizeObserver" in window)) return;

    const header = document.querySelector(".header");
    const observer = new ResizeObserver(([entry]) => {
        const height = entry.target.getBoundingClientRect().height;
        document.documentElement.style.setProperty("--header-height", Math.ceil(height) + "px");
    });
    observer.observe(header);
}

function revealOnScroll() {
    if (!("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return;
            target.classList.add("scroll-reveal");
            observer.unobserve(target);
        });
    }, { rootMargin: "0px 0px -24px" });

    document.querySelectorAll(".section h2, .experience-item, .project-card")
        .forEach(element => observer.observe(element));
}

trackHeaderHeight();
revealOnScroll();
