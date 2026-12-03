
const $ = id => document.getElementById(id);

const STORAGE = {
    customers: "arayaCustomers",
    bookings: "arayaBookings",
    packages: "arayaPackages",
    session: "arayaCurrentUser"
};

const prices = {
    water: 1500,
    band: 5000,
    hotel: {
        none: 0,
        morning: 2500,
        overnight: 3500,
        oneday: 5000
    }
};

const hotelNames = {
    none: "No Hotel",
    morning: "Morning Stay",
    overnight: "Overnight Stay",
    oneday: "One-Day Stay"
};

const defaultPackages = [
    {
        name: "Day Swimming",
        price: 1599,
        schedule: "8:00 AM - 5:00 PM",
        image: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80"
    },
    {
        name: "Night Swimming",
        price: 1699,
        schedule: "6:00 PM - 11:00 PM",
        image: "https://images.unsplash.com/photo-1572331165267-854da2b10ccc?auto=format&fit=crop&w=800&q=80"
    },
    {
        name: "Overnight Stay",
        price: 2199,
        schedule: "6:00 PM - 8:00 AM (Next Day)",
        image: "https://images.unsplash.com/photo-1575429198097-0414ec08e8cd?auto=format&fit=crop&w=800&q=80"
    }
];

let customers = readData(STORAGE.customers);
let bookings = readData(STORAGE.bookings);
let packages = readData(STORAGE.packages);

let currentUser = readUser();
let isRegistering = false;


/* ================= STORAGE ================= */

function readData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch {
        alert("Unable to save data. Your browser storage may be full.");
        return false;
    }
}

function readUser() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE.session)) || null;
    } catch {
        return null;
    }
}

function refreshData() {
    customers = readData(STORAGE.customers);
    bookings = readData(STORAGE.bookings);
    packages = readData(STORAGE.packages);
}

function money(amount) {
    return "₱" + Number(amount || 0).toLocaleString("en-PH");
}

function today() {
    const d = new Date();

    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function referenceNumber() {
    return "AH-" + today().replaceAll("-", "") +
        "-" + Math.floor(1000 + Math.random() * 9000);
}


/* ================= INITIALIZE ================= */

function initialize() {
    if (!packages.length) {
        packages = defaultPackages;
        saveData(STORAGE.packages, packages);
    }

    if ($("date")) {
        $("date").min = today();
    }

    renderPackages();
    updatePrice();
    updateAccountButton();

    // CUSTOMER RESERVATION
    $("bookingForm")?.addEventListener("submit", submitBooking);
    $("poolPackage")?.addEventListener("change", updatePrice);

    ["waterChange", "bandRental", "hotelType"].forEach(id => {
        $(id)?.addEventListener("change", updatePrice);
    });

    $("myBookingForm")?.addEventListener("submit", findMyBooking);

    // CUSTOMER LOGIN AND REGISTRATION
    $("authForm")?.addEventListener("submit", authenticate);
    $("accountButton")?.addEventListener("click", showAccount);

    $("closeAccount")?.addEventListener("click", () => {
        closeModal("accountModal");
    });

    $("switchAuth")?.addEventListener("click", toggleAuth);
    $("logoutCustomer")?.addEventListener("click", logoutCustomer);

    // PACKAGE MANAGEMENT
    $("productForm")?.addEventListener("submit", addPackage);

    // ADMIN DASHBOARD
    $("logoutAdmin")?.addEventListener("click", logoutAdmin);
    $("adminSearch")?.addEventListener("input", renderOrders);
    $("printReport")?.addEventListener("click", () => window.print());

    // OTHER CONTROLS
    $("mapButton")?.addEventListener("click", openCustomerMap);
    $("clearEditButton")?.addEventListener("click", resetForm);
    $("menuButton")?.addEventListener("click", toggleMenu);

    document.querySelectorAll(".side-link").forEach(button => {
        button.addEventListener("click", () => {
            adminTab(button.dataset.tab, button);
        });
    });

    // CLOSE MODALS
    document.querySelectorAll(".modal").forEach(modal => {
        modal.addEventListener("click", event => {
            if (event.target === modal) {
                modal.classList.remove("show");
            }
        });
    });

    $("accountModal")?.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeModal("accountModal");
        }
    });

    // MOBILE NAVIGATION
    document.querySelectorAll("nav a").forEach(link => {
        link.addEventListener("click", () => {
            $("navbar")?.classList.remove("open");
        });
    });

    updateAccountButton();
}

initialize();


/* ================= CUSTOMER ACCOUNT ================= */

function showAccount() {
    if (currentUser) {
        $("authTitle").textContent = "My Account";
        $("authDescription").textContent =
            "Welcome, " + currentUser.name + "!";

        $("authForm").hidden = true;
        $("switchText").hidden = true;
        $("switchAuth").hidden = true;
        $("logoutCustomer").hidden = false;
    } else {
        $("authTitle").textContent = "Customer Login";
        $("authDescription").textContent =
            "Log in to manage your reservations.";

        $("authForm").hidden = false;
        $("switchText").hidden = false;
        $("switchAuth").hidden = false;
        $("logoutCustomer").hidden = true;

        isRegistering = false;
        $("registerFields").hidden = true;
        $("registerName").required = false;
        $("authSubmit").textContent = "Login";
        $("switchText").textContent = "Don't have an account?";
        $("switchAuth").textContent = "Register";
    }

    $("accountModal").classList.add("show");
}

function toggleAuth() {
    isRegistering = !isRegistering;

    $("registerFields").hidden = !isRegistering;
    $("registerName").required = isRegistering;

    $("authTitle").textContent =
        isRegistering ? "Create Your Account" : "Customer Login";

    $("authDescription").textContent =
        isRegistering
            ? "Register to enjoy and manage your reservations."
            : "Log in to manage your reservations.";

    $("authSubmit").textContent =
        isRegistering ? "Register Account" : "Login";

    $("switchText").textContent =
        isRegistering
            ? "Already have an account?"
            : "Don't have an account?";

    $("switchAuth").textContent =
        isRegistering ? "Login" : "Register";
}

function authenticate(event) {
    event.preventDefault();
    refreshData();

    const email = $("authEmail").value.trim().toLowerCase();
    const password = $("authPassword").value;

    if (isRegistering) {
        const name = $("registerName").value.trim();

        if (name.length < 2) {
            alert("Please enter your complete name.");
            return;
        }

        if (customers.some(c => c.email === email)) {
            alert("This email is already registered.");
            return;
        }

        customers.push({
            name,
            email,
            password,
            registered: new Date().toLocaleDateString()
        });

        if (!saveData(STORAGE.customers, customers)) return;

        alert("Registration successful! Please log in.");

        $("authForm").reset();
        toggleAuth();
        return;
    }

    const account = customers.find(c =>
        c.email === email && c.password === password
    );

    if (!account) {
        alert("Incorrect email or password.");
        return;
    }

    currentUser = {
        name: account.name,
        email: account.email
    };

    localStorage.setItem(
        STORAGE.session,
        JSON.stringify(currentUser)
    );

    $("authForm").reset();
    closeModal("accountModal");
    updateAccountButton();

    alert("Welcome to Araya Haven, " + currentUser.name + "!");
}

function updateAccountButton() {
    if (!$("accountButton")) return;

    $("accountButton").textContent =
        currentUser ? currentUser.name.split(" ")[0] : "Login";
}

function logoutCustomer() {
    if (!confirm("Do you want to log out?")) return;

    localStorage.removeItem(STORAGE.session);
    currentUser = null;

    closeModal("accountModal");
    updateAccountButton();

    alert("You have logged out successfully.");
}


/* ================= MODALS ================= */

function closeModal(id) {
    $(id)?.classList.remove("show");
}


/* ================= PACKAGES ================= */

function renderPackages() {
    if (!$("packageContainer") || !$("poolPackage")) return;

    $("packageContainer").innerHTML = packages.map((p, i) => `
        <div class="card">
            <img src="${escapeHTML(p.image || defaultPackages[0].image)}"
                 alt="${escapeHTML(p.name)}"
                 loading="lazy">
            <div class="card-content">
                <h3>${escapeHTML(p.name)}</h3>
                <p>Enjoy a relaxing private swimming experience.</p>
                <p class="schedule">${escapeHTML(p.schedule || "By reservation")}</p>
                <h4>${money(p.price)}</h4>
                <button class="button choose" data-index="${i}">
                    Choose Package
                </button>
            </div>
        </div>
    `).join("");

    $("poolPackage").innerHTML =
        '<option value="">Select a package</option>' +
        packages.map((p, i) => `
            <option value="${i}">${escapeHTML(p.name)} - ${money(p.price)}</option>
        `).join("");

    document.querySelectorAll(".choose").forEach(button => {
        button.addEventListener("click", () => {
            $("poolPackage").value = button.dataset.index;
            updatePrice();
            $("reservation")?.scrollIntoView({ behavior: "smooth" });
        });
    });
}


/* ================= PRICE CALCULATION ================= */

function getPrices() {
    const selected = packages[Number($("poolPackage").value)];

    const pool = selected ? Number(selected.price) : 0;
    const water = $("waterChange").checked ? prices.water : 0;
    const band = $("bandRental").checked ? prices.band : 0;
    const hotel = prices.hotel[$("hotelType").value] || 0;

    return {
        pool,
        water,
        band,
        hotel,
        total: pool + water + band + hotel
    };
}

function updatePrice() {
    if (!$("poolPackage")) return;

    const p = getPrices();

    $("poolPrice").textContent = money(p.pool);
    $("waterPrice").textContent = money(p.water);
    $("bandPrice").textContent = money(p.band);
    $("hotelPrice").textContent = money(p.hotel);
    $("price").textContent = money(p.total);
}


/* ================= GOOGLE MAPS ================= */

function openCustomerMap() {
    const location = $("customerLocation").value.trim();

    if (!location) {
        alert("Please enter your address or location first.");
        $("customerLocation").focus();
        return;
    }

    const url = "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(location);

    window.open(url, "_blank", "noopener");
}


/* ================= RESERVATION ================= */

function submitBooking(event) {
    event.preventDefault();
    refreshData();

    if (!currentUser) {
        alert("Please create an account or log in first.");
        $("accountModal").classList.add("show");
        showAccount();
        return;
    }

    const name = $("name").value.trim();
    const contact = $("contact").value.trim();
    const email = $("email").value.trim().toLowerCase();
    const date = $("date").value;
    const guests = Number($("guests").value);
    const packageIndex = Number($("poolPackage").value);
    const selected = packages[packageIndex];

    if (!selected) return alert("Please choose a valid pool package.");

    if (email !== currentUser.email) {
        return alert("Please use the email address connected to your account.");
    }

    if (name.length < 2 || !/^[0-9]{11}$/.test(contact)) {
        return alert("Please check your name and 11-digit contact number.");
    }

    if (date < today()) {
        return alert("Please select a valid reservation date.");
    }

    if (!Number.isInteger(guests) || guests < 1 || guests > 100) {
        return alert("Guest count must be between 1 and 100.");
    }

    const editingId = $("editingId").value;
    const oldBooking = bookings.find(b => b.id === editingId);

    if (editingId && (!oldBooking || oldBooking.status !== "Pending")) {
        return alert("Only pending reservations can be edited.");
    }

    const duplicate = bookings.some(b =>
        b.id !== editingId &&
        b.date === date &&
        b.package === selected.name &&
        b.status !== "Cancelled"
    );

    if (duplicate) {
        return alert("This package is already reserved on that date. Please choose another date.");
    }

    const p = getPrices();

    const booking = {
        id: editingId || "booking-" + Date.now(),
        reference: oldBooking ? oldBooking.reference : referenceNumber(),
        name,
        contact,
        email,
        package: selected.name,
        date,
        guests,
        water: p.water,
        band: p.band,
        hotel: p.hotel,
        hotelType: $("hotelType").value,
        location: $("customerLocation").value.trim(),
        requests: $("requests").value.trim(),
        poolPrice: p.pool,
        total: p.total,
        status: "Pending",
        createdAt: oldBooking ? oldBooking.createdAt : new Date().toISOString()
    };

    const updated = editingId
        ? bookings.map(b => b.id === editingId ? booking : b)
        : [booking, ...bookings];

    if (!saveData(STORAGE.bookings, updated)) return;

    bookings = updated;
    showConfirmation(booking);
    resetForm();
}

function showConfirmation(booking) {
    const details = [
        "Reference Number: " + booking.reference,
        "Package: " + booking.package,
        "Date: " + booking.date,
        "Guests: " + booking.guests,
        "Pool: " + money(booking.poolPrice),
        "Water Change: " + money(booking.water),
        "Live Band: " + money(booking.band),
        "Hotel: " + money(booking.hotel),
        "Total: " + money(booking.total),
        "Status: Pending"
    ];

    $("result").replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Reservation Submitted!";
    $("result").appendChild(heading);

    details.forEach(item => {
        const p = document.createElement("p");
        p.textContent = item;
        $("result").appendChild(p);
    });

    const note = document.createElement("p");
    note.textContent =
        "Please save your booking reference. Your reservation is waiting for admin confirmation.";
    $("result").appendChild(note);

    $("result").hidden = false;
    $("result").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function resetForm() {
    $("bookingForm").reset();
    $("editingId").value = "";
    $("date").min = today();

    $("formHeading")?.replaceChildren();

    $("submitButton").textContent = "Confirm Reservation";
    $("clearEditButton").hidden = true;

    updatePrice();
}


/* ================= CUSTOMER BOOKING LOOKUP ================= */

function findMyBooking(event) {
    if (event) event.preventDefault();

    refreshData();

    const reference = $("myReference").value.trim().toLowerCase();
    const email = $("myEmail").value.trim().toLowerCase();

    const booking = bookings.find(b =>
        String(b.reference || "").toLowerCase() === reference &&
        String(b.email || "").toLowerCase() === email
    );

    $("myBookingResult").replaceChildren();

    if (!booking) {
        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent = "No booking found. Please check your details.";
        $("myBookingResult").appendChild(message);
        return;
    }

    const card = document.createElement("div");
    card.className = "booking-card";

    const title = document.createElement("h3");
    title.textContent = booking.reference;
    card.appendChild(title);

    const status = document.createElement("span");
    status.className = "status " + booking.status.toLowerCase();
    status.textContent = booking.status;
    card.appendChild(status);

    const details = [
        "Customer: " + booking.name,
        "Package: " + booking.package,
        "Date: " + booking.date,
        "Guests: " + booking.guests,
        "Water Change: " + money(booking.water),
        "Live Band: " + money(booking.band),
        "Hotel: " + (hotelNames[booking.hotelType] || "None"),
        "Hotel Price: " + money(booking.hotel),
        "Location: " + (booking.location || "Not provided"),
        "Special Requests: " + (booking.requests || "None"),
        "Total: " + money(booking.total)
    ];

    details.forEach(item => {
        const p = document.createElement("p");
        p.className = "booking-meta";
        p.textContent = item;
        card.appendChild(p);
    });

    if (booking.status === "Pending") {
        const cancel = document.createElement("button");
        cancel.className = "small-button danger";
        cancel.textContent = "Cancel Booking";

        cancel.addEventListener("click", () => {
            if (!confirm("Cancel this reservation?")) return;

            const updated = bookings.map(b =>
                b.id === booking.id
                    ? { ...b, status: "Cancelled" }
                    : b
            );

            if (saveData(STORAGE.bookings, updated)) {
                bookings = updated;
                findMyBooking();
                alert("Reservation cancelled.");
            }
        });

        card.appendChild(cancel);
    }

    $("myBookingResult").appendChild(card);
}


/* ================= ADMIN DASHBOARD ================= */

function logoutAdmin() {
    if ($("adminPage")) {
        $("adminPage").hidden = true;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}


/* ================= ADMIN NAVIGATION ================= */

function adminTab(tab, button) {
    document.querySelectorAll(".admin-tab").forEach(section => {
        section.hidden = section.id !== tab;
    });

    document.querySelectorAll(".side-link").forEach(link => {
        link.classList.remove("active");
    });

    button.classList.add("active");

    const titles = {
        overview: "Dashboard Overview",
        orders: "Manage Reservations",
        products: "Manage Pool Packages",
        customers: "Customer Management",
        reports: "Sales Reports"
    };

    $("adminHeading").textContent = titles[tab];
    refreshDashboard();
}


/* ================= ADMIN DASHBOARD DATA ================= */

function refreshDashboard() {
    refreshData();

    const confirmed = bookings.filter(b => b.status === "Confirmed");
    const pending = bookings.filter(b => b.status === "Pending");

    const revenue = confirmed.reduce((sum, b) => sum + Number(b.total), 0);

    $("totalOrders").textContent = bookings.length;
    $("totalCustomers").textContent = customers.length;
    $("pendingOrders").textContent = pending.length;
    $("totalRevenue").textContent = money(revenue);

    $("recentOrders").innerHTML = bookings.slice(0, 5).map(b => `
        <tr>
            <td>${escapeHTML(b.reference)}</td>
            <td>${escapeHTML(b.name)}</td>
            <td>${escapeHTML(b.date)}</td>
            <td>${money(b.total)}</td>
            <td><span class="status ${escapeHTML(b.status.toLowerCase())}">${escapeHTML(b.status)}</span></td>
        </tr>
    `).join("") || '<tr><td colspan="5">No reservations yet.</td></tr>';

    renderOrders();
    renderCustomers();
    renderAdminPackages();

    $("reportOrders").textContent = confirmed.length;
    $("reportPending").textContent = pending.length;

    $("poolSales").textContent = money(
        confirmed.reduce((sum, b) => sum + Number(b.poolPrice), 0)
    );

    $("serviceSales").textContent = money(
        confirmed.reduce((sum, b) => sum + Number(b.water) + Number(b.band), 0)
    );

    $("hotelSales").textContent = money(
        confirmed.reduce((sum, b) => sum + Number(b.hotel), 0)
    );

    $("finalSales").textContent = money(revenue);
}


/* ================= RESERVATION MANAGEMENT ================= */

function renderOrders() {
    if (!$("adminSearch") || !$("orderTable")) return;

    const search = $("adminSearch").value.trim().toLowerCase();

    const filtered = bookings.filter(b =>
        String(b.name || "").toLowerCase().includes(search) ||
        String(b.reference || "").toLowerCase().includes(search) ||
        String(b.email || "").toLowerCase().includes(search)
    );

    $("orderTable").innerHTML = filtered.map(b => `
        <tr>
            <td>${escapeHTML(b.reference)}</td>
            <td>${escapeHTML(b.name)}</td>
            <td>${escapeHTML(b.package)}</td>
            <td>${escapeHTML(b.date)}</td>
            <td>
                ${b.water ? "Water Change " : ""}
                ${b.band ? "Band " : ""}
                ${b.hotel ? "Hotel" : ""}
            </td>
            <td>${money(b.total)}</td>
            <td><span class="status ${escapeHTML(b.status.toLowerCase())}">${escapeHTML(b.status)}</span></td>
            <td>
                ${b.status === "Pending" ? `
                    <button class="small-button" data-action="Confirmed" data-id="${escapeHTML(b.id)}">Confirm</button>
                    <button class="small-button danger" data-action="Cancelled" data-id="${escapeHTML(b.id)}">Cancel</button>
                ` : ""}
            </td>
        </tr>
    `).join("") || '<tr><td colspan="8">No reservations found.</td></tr>';

    $("orderTable").querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", () => {
            updateOrder(button.dataset.id, button.dataset.action);
        });
    });
}

function updateOrder(id, status) {
    refreshData();

    const booking = bookings.find(b => b.id === id);
    if (!booking || booking.status !== "Pending") return;

    if (!confirm("Change reservation status to " + status + "?")) return;

    bookings = bookings.map(b =>
        b.id === id ? { ...b, status } : b
    );

    if (saveData(STORAGE.bookings, bookings)) {
        refreshDashboard();
        alert("Reservation updated successfully.");
    }
}


/* ================= CUSTOMER MANAGEMENT ================= */

function renderCustomers() {
    $("customerTable").innerHTML = customers.map(c => {
        const count = bookings.filter(b => b.email === c.email).length;

        return `
            <tr>
                <td>${escapeHTML(c.name)}</td>
                <td>${escapeHTML(c.email)}</td>
                <td>${escapeHTML(c.registered)}</td>
                <td>${count}</td>
            </tr>
        `;
    }).join("") || '<tr><td colspan="4">No customers registered.</td></tr>';
}


/* ================= PACKAGE MANAGEMENT ================= */

function addPackage(event) {
    event.preventDefault();

    const name = $("productName").value.trim();
    const price = Number($("productPrice").value);

    if (!name || !Number.isFinite(price) || price <= 0) {
        return alert("Enter a valid package name and price.");
    }

    refreshData();

    if (packages.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        return alert("This package already exists.");
    }

    packages.push({
        name,
        price,
        schedule: "By reservation",
        image: defaultPackages[0].image
    });

    if (saveData(STORAGE.packages, packages)) {
        $("productForm").reset();
        refreshDashboard();
        renderPackages();
        alert("New package added successfully.");
    }
}

function renderAdminPackages() {
    $("adminProducts").innerHTML = packages.map((p, i) => `
        <div class="admin-product">
            <strong>${escapeHTML(p.name)} - ${money(p.price)}</strong>
            <button class="small-button danger" data-delete="${i}">
                Delete
            </button>
        </div>
    `).join("") || "<p>No packages available.</p>";

    $("adminProducts").querySelectorAll("[data-delete]").forEach(button => {
        button.addEventListener("click", () => {
            deletePackage(Number(button.dataset.delete));
        });
    });
}

function deletePackage(index) {
    if (!confirm("Delete this pool package?")) return;

    refreshData();
    packages.splice(index, 1);

    if (saveData(STORAGE.packages, packages)) {
        renderPackages();
        refreshDashboard();
        alert("Package deleted successfully.");
    }
}


/* ================= MOBILE MENU ================= */

function toggleMenu() {
    $("navbar")?.classList.toggle("open");
}
