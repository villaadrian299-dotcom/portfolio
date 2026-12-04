"use strict";

function demoElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

function demoRow(title, detail) {
    const row = demoElement("li", "", "demo-row");
    row.append(demoElement("strong", title), demoElement("span", detail));
    return row;
}

function resetChecklist(project) {
    project.querySelectorAll('input[type="checkbox"]').forEach(input => {
        input.checked = false;
    });
}

function initExecutiveDemo(project) {
    const day = project.querySelector('[name="day"]');
    const slot = project.querySelector('[name="slot"]');
    const calendar = project.querySelector("[data-calendar]");
    const status = project.querySelector("[data-conflicts]");
    let reviewStart = 630;

    function time(minutes) {
        const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
        return hours + ":" + String(minutes % 60).padStart(2, "0");
    }

    function render() {
        const appointments = day.value === "monday" ? [
            ["Operations briefing", 600, 660],
            ["Client review", reviewStart, reviewStart + 45],
            ["Travel handoff", 720, 750]
        ] : [
            ["Flight to Cebu", 480, 570],
            ["Hotel bag drop", 630, 660],
            ["Partner meeting", 840, 900]
        ];
        appointments.sort((first, second) => first[1] - second[1]);
        const conflicts = [];
        appointments.forEach(([title, , end], index) => {
            appointments.slice(index + 1).forEach(([nextTitle, nextStart]) => {
                if (nextStart < end) conflicts.push(title + " overlaps " + nextTitle);
            });
        });

        calendar.replaceChildren(...appointments.map(([title, start, end]) =>
            demoRow(title, time(start) + "–" + time(end) + " PHT")));
        status.dataset.tone = conflicts.length ? "warning" : "success";
        status.textContent = conflicts.length ? conflicts.join(". ") + "." : "No overlapping appointments.";
    }

    day.addEventListener("change", render);
    project.querySelector("[data-reschedule]").addEventListener("click", () => {
        reviewStart = Number(slot.value);
        day.value = "monday";
        render();
    });
    project.querySelector("[data-reset]").addEventListener("click", () => {
        day.selectedIndex = 0;
        slot.selectedIndex = 0;
        reviewStart = 630;
        resetChecklist(project);
        render();
    });
    render();
}

function initEmailDemo(project) {
    const messages = [
        ["Payroll desk", "Urgent approval needed before noon", "Please review the corrected payroll register today."],
        ["Northline Studio", "Client proposal feedback", "Please include the revised handoff dates in the scope."],
        ["Fern Office Supply", "Invoice 1042 is ready", "The balance is due next Friday."],
        ["Harbor Logistics", "Shipment delivery update", "The printer cartridges arrive on Thursday."],
        ["Community team", "Webinar speaker briefing", "The rehearsal starts at 15:00 on Wednesday."],
        ["Office coordinator", "Meeting room signage", "Updated room signs are available at reception."],
        ["Finance desk", "Overdue supplier payment", "Could you confirm the approval before end of day?"],
        ["Project coordinator", "Client onboarding packet", "The updated checklist is ready for review."]
    ];
    const rules = [
        [/\b(urgent|overdue)\b/i, "Urgent"],
        [/\b(client|proposal)\b/i, "Clients"],
        [/\b(invoice|payment)\b/i, "Payments"],
        [/\b(supplier|shipment)\b/i, "Suppliers"],
        [/\b(event|webinar)\b/i, "Events"]
    ];
    const category = project.querySelector('[name="category"]');
    const inbox = project.querySelector("[data-inbox]");
    const stats = project.querySelector("[data-inbox-stats]");
    let organized = false;

    function render() {
        const counts = new Map();
        const rows = [];
        messages.forEach(([sender, subject, preview]) => {
            const rule = rules.find(([pattern]) => pattern.test(subject + " " + preview));
            const label = organized ? (rule?.[1] ?? "General correspondence") : "Uncategorized";
            counts.set(label, (counts.get(label) ?? 0) + 1);
            if (!category.value || category.value === label) {
                rows.push(demoRow(subject, sender + " · " + label + " · " + preview));
            }
        });
        inbox.replaceChildren(...rows);
        stats.textContent = "Showing " + rows.length + " of " + messages.length + " messages. " +
            Array.from(counts, ([label, count]) => label + " " + count).join(" · ");
    }

    category.addEventListener("change", render);
    project.querySelector("[data-categorize]").addEventListener("click", () => {
        organized = true;
        category.value = "";
        render();
    });
    project.querySelector("[data-reset]").addEventListener("click", () => {
        organized = false;
        category.value = "";
        render();
    });
    render();
}

function parsePesos(value) {
    const parts = /^(-?)(\d{1,10})(?:\.(\d{1,2}))?$/.exec(value.trim());
    if (!parts) return null;
    const cents = Number(parts[2]) * 100 + Number((parts[3] ?? "").padEnd(2, "0"));
    return parts[1] ? -cents : cents;
}

function initFinanceDemo(project) {
    const openingBalance = 5000000;
    const sampleTransactions = [
        { description: "Service invoice received", type: "Income", cents: 2500000 },
        { description: "Office supplies and software", type: "Expense", cents: 1245000 }
    ];
    const transactionForm = project.querySelector("[data-transaction]");
    const reconcileForm = project.querySelector("[data-reconcile]");
    const amount = transactionForm.elements.amount;
    const description = transactionForm.elements.description;
    const statement = reconcileForm.elements.statement;
    const filter = project.querySelector('[name="filter"]');
    const ledger = project.querySelector("[data-ledger]");
    const balances = project.querySelector("[data-balances]");
    const difference = project.querySelector("[data-difference]");
    const numberFormat = new Intl.NumberFormat("en-PH", {
        style: "currency", currency: "PHP", currencyDisplay: "code", minimumFractionDigits: 2
    });
    const pesos = cents => numberFormat.format(cents / 100);
    let transactions = [...sampleTransactions];
    let available;

    function render() {
        let income = 0;
        let expenses = 0;
        transactions.forEach(({ type, cents }) => {
            if (type === "Income") income += cents;
            else expenses += cents;
        });
        available = openingBalance + income - expenses;
        balances.textContent = [
            "Opening " + pesos(openingBalance), "Income " + pesos(income),
            "Expenses " + pesos(expenses), "Available " + pesos(available)
        ].join(" · ");

        const rows = transactions.filter(({ type }) => !filter.value || type === filter.value)
            .map(({ description, type, cents }) => demoRow(description, type + " · " + pesos(cents)));
        ledger.replaceChildren(...rows);
    }

    [description, amount, statement].forEach(input => {
        input.addEventListener("input", () => input.setCustomValidity(""));
    });
    statement.addEventListener("input", () => { difference.textContent = ""; });

    transactionForm.addEventListener("submit", event => {
        event.preventDefault();
        const title = description.value.trim();
        const cents = parsePesos(amount.value);
        if (!title) {
            description.setCustomValidity("Enter a transaction description.");
            description.reportValidity();
            return;
        }
        if (cents === null || cents <= 0) {
            amount.setCustomValidity("Enter a positive amount with up to two decimal places.");
            amount.reportValidity();
            return;
        }
        transactions.push({ description: title, type: transactionForm.elements.type.value, cents });
        transactionForm.reset();
        filter.value = "";
        difference.textContent = "";
        render();
    });

    reconcileForm.addEventListener("submit", event => {
        event.preventDefault();
        const statementBalance = parsePesos(statement.value);
        if (statementBalance === null) {
            statement.setCustomValidity("Enter a balance with up to two decimal places, using a minus sign if needed.");
            statement.reportValidity();
            return;
        }
        const variance = available - statementBalance;
        difference.dataset.tone = variance === 0 ? "success" : "error";
        difference.textContent = variance === 0 ? "Reconciled. The ledger matches the statement." :
            "Ledger minus statement: " + pesos(variance) + ". Review the difference.";
    });

    filter.addEventListener("change", render);
    project.querySelector("[data-reset]").addEventListener("click", () => {
        transactions = [...sampleTransactions];
        transactionForm.reset();
        reconcileForm.reset();
        [description, amount, statement].forEach(input => input.setCustomValidity(""));
        filter.value = "";
        difference.textContent = "";
        render();
    });
    render();
    transactionForm.querySelector('button[type="submit"]').disabled = false;
    reconcileForm.querySelector('button[type="submit"]').disabled = false;
}

function initFilesDemo(project) {
    const files = [
        ["Finance", "2027-06-01_Client-Invoice-1042.pdf"],
        ["Finance", "2027-06-04_Expense-Register.xlsx"],
        ["Clients", "2027-06-02_Client-Onboarding-Checklist.docx"],
        ["Clients", "2027-06-03_Service-Proposal.pdf"],
        ["Operations", "2027-06-02_Shift-Handoff-Notes.docx"],
        ["Operations", "2027-06-05_Supplier-Directory.xlsx"],
        ["Travel", "2027-06-06_Cebu-Travel-Itinerary.pdf"],
        ["Travel", "2027-06-07_Hotel-Confirmation.pdf"]
    ];
    const search = project.querySelector('[name="search"]');
    const folder = project.querySelector('[name="folder"]');
    const results = project.querySelector("[data-files]");
    const count = project.querySelector("[data-file-count]");

    function render() {
        const terms = search.value.trim().toLowerCase().split(/\s+/);
        const matches = files.filter(([category, filename]) => {
            const path = (category + " " + filename).toLowerCase();
            return (!folder.value || folder.value === category) && terms.every(term => path.includes(term));
        });
        results.replaceChildren(...matches.map(([category, filename]) => demoRow(filename, category + " folder")));
        count.textContent = "Showing " + matches.length + " of " + files.length + " documents.";
    }

    search.addEventListener("input", render);
    folder.addEventListener("change", render);
    project.querySelector("[data-reset]").addEventListener("click", () => {
        search.value = "";
        folder.value = "";
        render();
    });
    render();
}

function initWorkforceDemo(project) {
    const intervals = ["12:00", "12:15", "12:30", "12:45", "13:00", "13:15"];
    const requirements = [20, 21, 23, 25, 25, 24];
    const scheduled = 25;
    const scenario = project.querySelector('[name="scenario"]');
    const table = project.querySelector("[data-staffing]");
    const summary = project.querySelector("[data-coverage]");

    function render() {
        let remainingOffline = 5;
        let deficits = 0;
        const rows = requirements.map((required, index) => {
            let unavailable = 0;
            if (scenario.value === "vto") unavailable = 5;
            if (scenario.value === "offline") {
                unavailable = Math.min(remainingOffline, 2, Math.max(0, scheduled - required));
                remainingOffline -= unavailable;
            }
            const available = scheduled - unavailable;
            const difference = available - required;
            const status = difference < 0 ? "Deficit" : difference > 0 ? "Surplus" : "Met";
            if (difference < 0) deficits += 1;

            const row = demoElement("tr", "");
            const interval = demoElement("th", intervals[index]);
            interval.scope = "row";
            const statusCell = demoElement("td", status);
            statusCell.dataset.tone = difference < 0 ? "error" : "success";
            row.append(interval, ...[required, available, difference > 0 ? "+" + difference : difference]
                .map(value => demoElement("td", value)), statusCell);
            return row;
        });
        table.replaceChildren(...rows);
        summary.dataset.tone = deficits ? "warning" : "success";
        summary.textContent = (intervals.length - deficits) + " of " + intervals.length + " intervals meet staffing requirements." +
            (scenario.value === "offline" ? " " + (5 - remainingOffline) + " offline blocks scheduled." : "");
    }

    scenario.addEventListener("change", render);
    project.querySelector("[data-reset]").addEventListener("click", () => {
        scenario.value = "baseline";
        render();
    });
    render();
}

function initContentDemo(project) {
    const stages = ["Planning", "Script", "Editing", "Review", "Scheduled", "Published"];
    const sampleVideos = [
        { title: "Welcome to the workspace", date: "2027-06-07", stage: "Published" },
        { title: "Weekly reporting walkthrough", date: "2027-06-10", stage: "Scheduled" },
        { title: "Organizing a shared inbox", date: "2027-06-14", stage: "Review" },
        { title: "Setting up a project tracker", date: "2027-06-17", stage: "Editing" },
        { title: "Month-end admin checklist", date: "2027-06-21", stage: "Script" }
    ];
    const pipeline = project.querySelector("[data-pipeline]");
    const form = project.querySelector("[data-add-video]");
    const title = form.elements.title;
    const status = project.querySelector("[data-content-status]");
    const dateFormat = new Intl.DateTimeFormat("en", {
        day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
    });
    let videos = sampleVideos.map(video => ({ ...video }));

    function render() {
        const rows = [...videos].sort((first, second) => first.date.localeCompare(second.date))
            .map(video => {
                const label = demoElement("label", "Stage");
                const select = demoElement("select", "");
                select.setAttribute("aria-label", "Workflow stage for " + video.title);
                select.append(...stages.map(stage => demoElement("option", stage)));
                select.value = video.stage;
                select.addEventListener("change", () => {
                    video.stage = select.value;
                    status.textContent = video.title + " moved to " + video.stage + ".";
                });
                label.append(select);
                const row = demoRow(video.title, dateFormat.format(new Date(video.date)));
                row.append(label);
                return row;
            });
        pipeline.replaceChildren(...rows);
    }

    title.addEventListener("input", () => title.setCustomValidity(""));
    form.addEventListener("submit", event => {
        event.preventDefault();
        const name = title.value.trim();
        if (!name) {
            title.setCustomValidity("Enter a video title.");
            title.reportValidity();
            return;
        }
        videos.push({ title: name, date: form.elements.publish.value, stage: "Planning" });
        form.reset();
        render();
        status.textContent = name + " added to the publishing schedule.";
    });

    project.querySelector("[data-reset]").addEventListener("click", () => {
        videos = sampleVideos.map(video => ({ ...video }));
        form.reset();
        title.setCustomValidity("");
        resetChecklist(project);
        render();
        status.textContent = "Restored the five sample videos and cleared the checklist.";
    });
    render();
    form.querySelector('button[type="submit"]').disabled = false;
}

initExecutiveDemo(document.getElementById("project-executive"));
initEmailDemo(document.getElementById("project-email"));
initFinanceDemo(document.getElementById("project-finance"));
initFilesDemo(document.getElementById("project-files"));
initWorkforceDemo(document.getElementById("project-workforce"));
initContentDemo(document.getElementById("project-content"));
