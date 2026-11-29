"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const themeButton = document.querySelector("[data-theme-toggle]");
    const storageKey = "cashpoor-theme";

    const systemDarkMode = window.matchMedia(
        "(prefers-color-scheme: dark)"
    );

    function getPreferredTheme() {
        try {
            const savedTheme = localStorage.getItem(storageKey);

            if (savedTheme === "dark" || savedTheme === "light") {
                return savedTheme;
            }
        } catch (error) {
            // If local storage unavailable.
        }

        return systemDarkMode.matches ? "dark" : "light";
    }

    function applyTheme(theme) {
        document.documentElement.dataset.theme = theme;

        if (themeButton) {
            const darkMode = theme === "dark";

            themeButton.textContent = darkMode ? "☀ Light Mode" : "☾ Dark Mode";
            themeButton.setAttribute("aria-pressed", String(darkMode));
            themeButton.setAttribute(
                "aria-label",
                darkMode ? "Zum Lightmode wechseln" : "Zum Darkmode wechseln"
            );
        }
    }

    applyTheme(getPreferredTheme());

    if (themeButton) {
        themeButton.addEventListener("click", () => {
            const currentTheme = document.documentElement.dataset.theme;
            const nextTheme = currentTheme === "dark" ? "light" : "dark";

            try {
                localStorage.setItem(storageKey, nextTheme);
            } catch (error) {
                // For theme function without saving.
            }

            applyTheme(nextTheme);
        });
    }

    systemDarkMode.addEventListener("change", (event) => {
        let savedTheme = null;

        try {
            savedTheme = localStorage.getItem(storageKey);
        } catch (error) {
            // No saving available.
        }

        if (!savedTheme) {
            applyTheme(event.matches ? "dark" : "light");
        }
    });


    document.querySelectorAll(".btn").forEach((button) => {

        button.addEventListener("click", (event) => {

            if (button.disabled) return;

            button.classList.remove("is-clicked");

            void button.offsetWidth;

            button.classList.add("is-clicked");

            window.setTimeout(() => {
                button.classList.remove("is-clicked");
            }, 180);

            const rect = button.getBoundingClientRect();

            const ripple = document.createElement("span");

            ripple.className = "button-ripple";

            ripple.style.left = `${event.clientX - rect.left}px`;
            ripple.style.top = `${event.clientY - rect.top}px`;

            button.appendChild(ripple);

            window.setTimeout(() => {
                ripple.remove();
            }, 650);

        });

    });


function initializeCashpoorNavbar() {

    const toggler = document.querySelector(".cp-navbar-toggler");
    const menu = document.querySelector("#cp-navbar-menu");

    if (!toggler || !menu) return;

    toggler.addEventListener("click", function () {

        const isOpen = menu.classList.toggle("is-open");

        toggler.setAttribute("aria-expanded", String(isOpen));

        toggler.setAttribute(
            "aria-label",
            isOpen ? "Navigation schließen" : "Navigation öffnen"
        );

    });

    menu.querySelectorAll("a").forEach(function (link) {

        link.addEventListener("click", function () {
            menu.classList.remove("is-open");
            toggler.setAttribute("aria-expanded", "false");
            toggler.setAttribute("aria-label", "Navigation öffnen");
        });

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            menu.classList.remove("is-open");
            toggler.setAttribute("aria-expanded", "false");
            toggler.setAttribute("aria-label", "Navigation öffnen");
        }

    });

    window.addEventListener("resize", function () {

        if (window.innerWidth >= 992) {
            menu.classList.remove("is-open");
            toggler.setAttribute("aria-expanded", "false");
            toggler.setAttribute("aria-label", "Navigation öffnen");
        }

    });
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeCashpoorNavbar
    );
} else {
    initializeCashpoorNavbar();
}


const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";

document.querySelectorAll(".nav-link").forEach((link) => {

    const linkPath = new URL(
        link.href,
        window.location.origin
    ).pathname.replace(/\/+$/, "") || "/";

    if (linkPath === currentPath) {

        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");

    }

});


document.querySelectorAll("table.table").forEach((table) => {

    const tbody = table.tBodies[0];

    if (!tbody || tbody.rows.length === 0) return;

    const searchContainer = document.createElement("div");

    searchContainer.className = "table-tools";

    const searchInput = document.createElement("input");

    searchInput.type = "search";
    searchInput.className = "table-search";
    searchInput.placeholder = "Search Table...";
    searchInput.setAttribute("aria-label", "Search Table");

    searchContainer.appendChild(searchInput);

    table.parentNode.insertBefore(searchInput, table);

    const lineBreak = document.createElement("br");
    table.parentNode.insertBefore(lineBreak, table);

    searchInput.addEventListener("input", () => {

        const searchTerm = searchInput.value
            .trim()
            .toLocaleLowerCase("de");

        Array.from(tbody.rows).forEach((row) => {

            const content = row.textContent.toLocaleLowerCase("de");

            row.hidden = !content.includes(searchTerm);

        });

    });

});


function parseNumber(value) {

    const normalized = value
        .trim()
        .replace(/[^\d,.-]/g, "")
        .replace(/\./g, "")
        .replace(",", ".");

    if (!normalized || !/\d/.test(normalized)) {
        return null;
    }

    const number = Number(normalized);

    return Number.isFinite(number) ? number : null;
}

document.querySelectorAll("table.table").forEach((table) => {

    const header = table.tHead?.rows[0];
    const tbody = table.tBodies[0];

    if (!header || !tbody) return;

    Array.from(header.cells).forEach((cell, index) => {

        const label = cell.textContent.trim();

        if (!label) return;

        const sortButton = document.createElement("button");

        sortButton.type = "button";
        sortButton.className = "table-sort-button";
        sortButton.textContent = label;
        sortButton.setAttribute(
            "aria-label",
            `${label} sortieren`
        );

        cell.textContent = "";
        cell.appendChild(sortButton);

        let ascending = true;

        sortButton.addEventListener("click", () => {

            const rows = Array.from(tbody.rows);

            rows.sort((a, b) => {

                const aValue = a.cells[index]?.textContent.trim() || "";
                const bValue = b.cells[index]?.textContent.trim() || "";

                const aNumber = parseNumber(aValue);
                const bNumber = parseNumber(bValue);

                let result;

                if (aNumber !== null && bNumber !== null) {

                    result = aNumber - bNumber;

                } else {

                    result = aValue.localeCompare(
                        bValue,
                        "de",
                        { numeric: true, sensitivity: "base" }
                    );

                }

                return ascending ? result : -result;

            });

            rows.forEach((row) => tbody.appendChild(row));

            ascending = !ascending;

            sortButton.setAttribute(
                "aria-sort",
                ascending ? "ascending" : "descending"
            );

        });

    });

});


document.querySelectorAll('input[name="symbol"]').forEach((input) => {

    input.addEventListener("input", () => {

        const start = input.selectionStart;
        const end = input.selectionEnd;

        input.value = input.value.toUpperCase();

        if (start !== null && end !== null) {
            input.setSelectionRange(start, end);
        }

    });

    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");

});


document.querySelectorAll('input[name="number"]').forEach((input) => {

    input.setAttribute("inputmode", "numeric");
    input.setAttribute("pattern", "[0-9]+");
    input.setAttribute("min", "1");
    input.setAttribute("step", "1");

    input.addEventListener("input", () => {

        const valid = /^[0-9]+$/.test(input.value) &&
            Number(input.value) > 0;

        input.setCustomValidity(
            input.value === "" || valid
                ? ""
                : "Bitte eine ganze Stückzahl größer als 0 eingeben."
        );

    });

});


document.querySelectorAll(
    ".flash-message, .alert"
).forEach((message) => {

    window.setTimeout(() => {

        message.classList.add("is-fading");

        window.setTimeout(() => {
            message.remove();
        }, 350);

    }, 6000);

});


document.querySelectorAll("form").forEach((form) => {

    const autofocusFields = form.querySelectorAll("[autofocus]");

    autofocusFields.forEach((field, index) => {

        if (index > 0) {
            field.removeAttribute("autofocus");
        }

    });

});


document.querySelectorAll('input[type="number"]').forEach((input) => {
        input.setAttribute("inputmode", "decimal");
    });

});
