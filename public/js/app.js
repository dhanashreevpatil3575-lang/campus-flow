/* =====================================================
   CAMPUSFLOW FULL-STACK CLIENT APPLICATION
===================================================== */

let currentUser = null;
let currentPage = "dashboard";
let selectedRequestId = null;
let requests = [];
let notifications = [];
let pendingUsersList = [];
let allUsersList = [];

/* =====================================================
   INITIALIZATION
===================================================== */
document.addEventListener("DOMContentLoaded", function () {
    checkSession();
});

/* =====================================================
   SESSION CHECKING
===================================================== */
async function checkSession() {
    try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
            const data = await res.json();
            currentUser = data.user;
            if (currentUser.status === "active") {
                showApplication();
            } else {
                showPendingScreen(currentUser.status, `Your account status is ${currentUser.status}.`);
            }
        } else {
            showLoginScreen();
        }
    } catch (err) {
        showLoginScreen();
    }
}

function showLoginScreen() {
    document.getElementById("app").classList.add("hidden");
    document.getElementById("pendingScreen").classList.add("hidden");
    document.getElementById("chatbotLauncher").classList.add("hidden");
    document.getElementById("chatbotPanel").classList.add("hidden");
    document.getElementById("loginScreen").classList.remove("hidden");
    refreshIcons();
}

function showPendingScreen(status, customMsg) {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("app").classList.add("hidden");
    document.getElementById("chatbotLauncher").classList.add("hidden");
    document.getElementById("chatbotPanel").classList.add("hidden");

    const pendingScreen = document.getElementById("pendingScreen");
    const iconContainer = document.getElementById("pendingIcon");
    const statusIcon = document.getElementById("pendingStatusIcon");
    const title = document.getElementById("pendingTitle");
    const message = document.getElementById("pendingMessage");

    iconContainer.className = "pending-icon " + (status || "pending");

    if (status === "rejected") {
        title.textContent = "Registration Rejected";
        message.textContent = customMsg || "Your account application was reviewed and rejected by the administrator.";
        statusIcon.setAttribute("data-lucide", "x-circle");
    } else if (status === "suspended") {
        title.textContent = "Account Suspended";
        message.textContent = customMsg || "Your account has been suspended by the administrator.";
        statusIcon.setAttribute("data-lucide", "alert-triangle");
    } else {
        title.textContent = "Registration Pending Approval";
        message.textContent = customMsg || "Your registration application has been submitted and is currently awaiting Admin review and approval. An administrator will assign your role (Student or Teacher) upon approval.";
        statusIcon.setAttribute("data-lucide", "clock");
    }

    pendingScreen.classList.remove("hidden");
    refreshIcons();
}

/* =====================================================
   AUTH TAB SWITCHING
===================================================== */
function switchAuthTab(tab) {
    const tabLogin = document.getElementById("tabLogin");
    const tabRegister = document.getElementById("tabRegister");
    const loginContainer = document.getElementById("loginFormContainer");
    const regContainer = document.getElementById("registerFormContainer");

    if (tab === "register") {
        tabLogin.classList.remove("active");
        tabRegister.classList.add("active");
        loginContainer.classList.add("hidden");
        regContainer.classList.remove("hidden");
    } else {
        tabRegister.classList.remove("active");
        tabLogin.classList.add("active");
        regContainer.classList.add("hidden");
        loginContainer.classList.remove("hidden");
    }
}

/* =====================================================
   LOGIN & REGISTER
===================================================== */
async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errorBox = document.getElementById("loginError");

    errorBox.classList.add("hidden");

    try {
        const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (!res.ok) {
            if (data.status === "pending" || data.status === "rejected" || data.status === "suspended") {
                showPendingScreen(data.status, data.error);
                return;
            }
            errorBox.textContent = data.error || "Invalid email or password";
            errorBox.classList.remove("hidden");
            return;
        }

        currentUser = data.user;
        showApplication();
    } catch (err) {
        errorBox.textContent = "Network error while logging in.";
        errorBox.classList.remove("hidden");
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const errorBox = document.getElementById("regError");
    const successBox = document.getElementById("regSuccess");

    errorBox.classList.add("hidden");
    successBox.classList.add("hidden");

    try {
        const res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password })
        });

        const data = await res.json();

        if (!res.ok) {
            errorBox.textContent = data.error || "Registration failed.";
            errorBox.classList.remove("hidden");
            return;
        }

        document.getElementById("registerForm").reset();
        showPendingScreen("pending", data.message);
    } catch (err) {
        errorBox.textContent = "Network error during registration.";
        errorBox.classList.remove("hidden");
    }
}

async function logout() {
    try {
        await fetch("/api/auth/logout", { method: "POST" });
    } catch (e) {}

    currentUser = null;
    currentPage = "dashboard";

    document.getElementById("loginForm")?.reset();
    document.getElementById("loginError")?.classList.add("hidden");
    showLoginScreen();
}

/* =====================================================
   SHOW APPLICATION
===================================================== */
async function showApplication() {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("pendingScreen").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    document.getElementById("chatbotLauncher").classList.remove("hidden");

    updateUserProfile();
    buildSidebar();
    await loadInitialData();
    navigateTo("dashboard");
    refreshIcons();
}

function updateUserProfile() {
    document.getElementById("userName").textContent = currentUser.name;
    document.getElementById("userRole").textContent = formatRole(currentUser.role);
    document.getElementById("userAvatar").textContent = currentUser.initials || "CF";
}

/* =====================================================
   DATA FETCHING
===================================================== */
async function loadInitialData() {
    await Promise.all([fetchRequests(), fetchNotifications()]);
}

async function fetchRequests() {
    try {
        const res = await fetch("/api/requests");
        if (res.ok) {
            const data = await res.json();
            requests = data.requests || [];
        }
    } catch (e) {
        console.error("Failed fetching requests", e);
    }
}

async function fetchNotifications() {
    try {
        const res = await fetch("/api/notifications");
        if (res.ok) {
            const data = await res.json();
            notifications = data.notifications || [];
            updateNotificationCount();
        }
    } catch (e) {
        console.error("Failed fetching notifications", e);
    }
}

/* =====================================================
   SIDEBAR & NAVIGATION
===================================================== */
function buildSidebar() {
    const navigation = document.getElementById("sidebarNavigation");
    let links = [];

    if (currentUser.role === "student") {
        links = [
            { id: "dashboard", label: "Dashboard", icon: "layout-dashboard" },
            { id: "requests", label: "My Requests", icon: "file-text" },
            { id: "notifications", label: "Notifications", icon: "bell" }
        ];
    } else if (currentUser.role === "teacher") {
        links = [
            { id: "dashboard", label: "Dashboard", icon: "layout-dashboard" },
            { id: "requests", label: "Pending Requests", icon: "file-check" },
            { id: "all-requests", label: "All Requests", icon: "files" },
            { id: "notifications", label: "Notifications", icon: "bell" }
        ];
    } else if (currentUser.role === "admin") {
        links = [
            { id: "dashboard", label: "Dashboard", icon: "layout-dashboard" },
            { id: "pending-approvals", label: "Pending Approvals", icon: "user-check" },
            { id: "user-management", label: "User Management", icon: "users" },
            { id: "all-requests", label: "All Requests", icon: "files" },
            { id: "analytics", label: "Analytics", icon: "bar-chart-3" },
            { id: "notifications", label: "Notifications", icon: "bell" }
        ];
    }

    navigation.innerHTML = links.map(link => `
        <button class="sidebar-link ${currentPage === link.id ? "active" : ""}" onclick="navigateTo('${link.id}')">
            <i data-lucide="${link.icon}"></i>
            <span>${link.label}</span>
        </button>
    `).join("");

    refreshIcons();
}

async function navigateTo(page) {
    currentPage = page;
    buildSidebar();
    await loadInitialData();

    if (page === "dashboard") {
        if (currentUser.role === "student") renderStudentDashboard();
        else if (currentUser.role === "teacher") renderTeacherDashboard();
        else renderAdminDashboard();
    } else if (page === "requests") {
        if (currentUser.role === "student") renderStudentRequests();
        else renderTeacherRequests();
    } else if (page === "all-requests") {
        renderAllRequests();
    } else if (page === "pending-approvals") {
        renderPendingApprovals();
    } else if (page === "user-management") {
        renderUserManagement();
    } else if (page === "notifications") {
        renderNotifications();
    } else if (page === "analytics") {
        renderAnalytics();
    } else if (page === "settings") {
        renderSettings();
    }

    refreshIcons();
}

/* =====================================================
   DASHBOARDS
===================================================== */
function renderStudentDashboard() {
    const studentRequests = requests;
    const unreadCount = notifications.filter(n => n.unread).length;
    const content = document.getElementById("pageContent");

    content.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">STUDENT PORTAL</span>
                <h1>Welcome, ${currentUser.name}</h1>
                <p>Submit documents and track your requests from one place.</p>
            </div>
            <button class="primary-button" onclick="openNewRequestModal()">
                <i data-lucide="plus"></i> Submit Document Request
            </button>
        </div>

        <div class="stats-grid">
            ${statCard("Total Requests", studentRequests.length)}
            ${statCard("Pending", countStatus(studentRequests, "Pending"))}
            ${statCard("Approved", countStatus(studentRequests, "Approved"))}
            ${statCard("Notifications", unreadCount)}
        </div>

        <section class="panel">
            <div class="panel-header">
                <div>
                    <h2>Recent Requests</h2>
                    <p>Track your latest document requests.</p>
                </div>
                <button class="secondary-button" onclick="navigateTo('requests')">View All</button>
            </div>
            <div class="request-list">
                ${studentRequests.length === 0 ? emptyState("You have not submitted any document requests yet.") : studentRequests.slice(0, 3).map(requestCard).join("")}
            </div>
        </section>

        <section class="panel">
            <div class="panel-header">
                <div>
                    <h2>Recent Notifications</h2>
                    <p>Stay updated about your requests.</p>
                </div>
            </div>
            <div class="notifications">
                ${renderNotificationItems(notifications.slice(0, 3))}
            </div>
        </section>
    `;
}

function renderStudentRequests() {
    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">MY DOCUMENT REQUESTS</span>
                <h1>My Requests</h1>
                <p>View and track all documents you have requested.</p>
            </div>
            <button class="primary-button" onclick="openNewRequestModal()">
                <i data-lucide="plus"></i> New Request
            </button>
        </div>

        <section class="panel">
            <div class="panel-header">
                <div>
                    <h2>All My Requests</h2>
                    <p>Click View Details to see complete request information.</p>
                </div>
            </div>
            <div class="request-list">
                ${requests.length === 0 ? emptyState("You have not submitted any requests yet.") : requests.map(requestCard).join("")}
            </div>
        </section>
    `;
}

function renderTeacherDashboard() {
    const pending = countStatus(requests, "Pending");
    const approved = countStatus(requests, "Approved");
    const changes = countStatus(requests, "Changes Requested");

    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">TEACHER / OFFICER PORTAL</span>
                <h1>Request Approvals</h1>
                <p>Review and process student document requests.</p>
            </div>
        </div>

        <div class="stats-grid">
            ${statCard("Total Requests", requests.length)}
            ${statCard("Pending", pending)}
            ${statCard("Approved", approved)}
            ${statCard("Changes Requested", changes)}
        </div>

        <section class="panel">
            <div class="panel-header">
                <div>
                    <h2>Requests Awaiting Review</h2>
                    <p>Review student submissions and update their status.</p>
                </div>
            </div>
            <div class="request-list">
                ${requests.filter(r => r.status === "Pending").map(teacherRequestCard).join("") || emptyState("There are no pending requests.")}
            </div>
        </section>
    `;
}

function renderTeacherRequests() {
    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">REQUEST MANAGEMENT</span>
                <h1>All Document Requests</h1>
                <p>Review all student requests and their current status.</p>
            </div>
        </div>

        <section class="panel">
            <div class="request-list">
                ${requests.map(teacherRequestCard).join("")}
            </div>
        </section>
    `;
}

function renderAdminDashboard() {
    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">ADMINISTRATOR PORTAL</span>
                <h1>Administrative Overview</h1>
                <p>Monitor all campus document requests, pending user approvals, and workflows.</p>
            </div>
        </div>

        <div class="stats-grid">
            ${statCard("Total Requests", requests.length)}
            ${statCard("Pending Requests", countStatus(requests, "Pending"))}
            ${statCard("Approved Requests", countStatus(requests, "Approved"))}
            ${statCard("Rejected Requests", countStatus(requests, "Rejected"))}
        </div>

        <section class="panel">
            <div class="panel-header">
                <div>
                    <h2>Recent Requests Overview</h2>
                    <p>Latest document requests across the campus.</p>
                </div>
                <button class="secondary-button" onclick="navigateTo('all-requests')">View All</button>
            </div>
            <div class="table-wrapper">
                ${requestTable(requests.slice(0, 10))}
            </div>
        </section>
    `;
}

/* =====================================================
   ADMIN APPROVAL SYSTEM & USER MANAGEMENT
===================================================== */
async function renderPendingApprovals() {
    const content = document.getElementById("pageContent");
    content.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">ADMINISTRATOR APPROVAL WORKFLOW</span>
                <h1>Pending Registrations</h1>
                <p>Review new user registrations, assign Student or Teacher roles, and approve access.</p>
            </div>
        </div>

        <section class="panel">
            <div class="panel-header">
                <div>
                    <h2>Registrations Awaiting Approval</h2>
                    <p>Users must be assigned a role and approved before gaining system access.</p>
                </div>
            </div>
            <div id="pendingUsersContainer" class="request-list">
                <div class="empty-state"><p>Loading pending registrations...</p></div>
            </div>
        </section>
    `;

    try {
        const res = await fetch("/api/admin/pending-users");
        if (res.ok) {
            const data = await res.json();
            pendingUsersList = data.users || [];
            renderPendingUsersList();
        }
    } catch (e) {
        console.error("Failed fetching pending users", e);
    }
}

function renderPendingUsersList() {
    const container = document.getElementById("pendingUsersContainer");
    if (!container) return;

    if (pendingUsersList.length === 0) {
        container.innerHTML = emptyState("There are no pending registrations requiring review.");
        return;
    }

    container.innerHTML = pendingUsersList.map(u => `
        <div class="request-card">
            <div class="request-card-top">
                <div>
                    <span class="request-id">${u.id}</span>
                    <h3>${u.name}</h3>
                </div>
                <span class="status-badge pending">Pending Approval</span>
            </div>

            <div class="request-details">
                <div>
                    <small>Email</small>
                    <strong>${u.email}</strong>
                </div>
                <div>
                    <small>Applied On</small>
                    <strong>${new Date(u.created_at).toLocaleDateString()}</strong>
                </div>
                <div>
                    <small>Role Assignment</small>
                    <select id="role-select-${u.id}" class="form-group select" style="padding: 6px; font-size: 13px;">
                        <option value="student">Student</option>
                        <option value="teacher">Teacher / Officer</option>
                    </select>
                </div>
            </div>

            <div class="action-buttons">
                <button class="approve-button" onclick="approveUser('${u.id}')">
                    Approve Registration
                </button>
                <button class="reject-button" onclick="rejectUser('${u.id}')">
                    Reject
                </button>
            </div>
        </div>
    `).join("");
}

async function approveUser(id) {
    const select = document.getElementById(`role-select-${id}`);
    const selectedRole = select ? select.value : "student";

    try {
        const res = await fetch(`/api/admin/users/${id}/approve`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: selectedRole })
        });

        if (res.ok) {
            await renderPendingApprovals();
        } else {
            const data = await res.json();
            alert(data.error || "Failed to approve user.");
        }
    } catch (e) {
        alert("Error connecting to server.");
    }
}

async function rejectUser(id) {
    try {
        const res = await fetch(`/api/admin/users/${id}/reject`, { method: "POST" });
        if (res.ok) {
            await renderPendingApprovals();
        } else {
            const data = await res.json();
            alert(data.error || "Failed to reject user.");
        }
    } catch (e) {
        alert("Error connecting to server.");
    }
}

async function renderUserManagement() {
    const content = document.getElementById("pageContent");
    content.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">USER MANAGEMENT</span>
                <h1>System Users</h1>
                <p>Manage existing user accounts, change roles, suspend or reactivate access.</p>
            </div>
        </div>

        <section class="panel">
            <div class="table-wrapper">
                <div id="allUsersContainer"><p class="empty-state">Loading users...</p></div>
            </div>
        </section>
    `;

    try {
        const res = await fetch("/api/admin/users");
        if (res.ok) {
            const data = await res.json();
            allUsersList = data.users || [];
            renderAllUsersTable();
        }
    } catch (e) {
        console.error("Failed fetching users", e);
    }
}

function renderAllUsersTable() {
    const container = document.getElementById("allUsersContainer");
    if (!container) return;

    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Current Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${allUsersList.map(u => `
                    <tr>
                        <td><strong>${u.name}</strong></td>
                        <td>${u.email}</td>
                        <td>
                            <select onchange="updateUserRole('${u.id}', this.value)" style="padding: 4px; font-size: 12px;">
                                <option value="student" ${u.role === "student" ? "selected" : ""}>Student</option>
                                <option value="teacher" ${u.role === "teacher" ? "selected" : ""}>Teacher</option>
                                <option value="admin" ${u.role === "admin" ? "selected" : ""}>Admin</option>
                            </select>
                        </td>
                        <td>${statusBadge(u.status)}</td>
                        <td>
                            ${u.status === "suspended" ? `
                                <button class="approve-button" style="padding: 5px 10px; font-size: 11px;" onclick="reactivateUser('${u.id}')">Reactivate</button>
                            ` : `
                                <button class="suspend-button" style="padding: 5px 10px; font-size: 11px;" onclick="suspendUser('${u.id}')">Suspend</button>
                            `}
                        </td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
    `;
}

async function updateUserRole(id, newRole) {
    try {
        const res = await fetch(`/api/admin/users/${id}/role`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: newRole })
        });
        if (!res.ok) {
            const data = await res.json();
            alert(data.error || "Failed to update role");
        }
    } catch (e) {
        alert("Server error.");
    }
}

async function suspendUser(id) {
    try {
        const res = await fetch(`/api/admin/users/${id}/suspend`, { method: "POST" });
        if (res.ok) renderUserManagement();
        else {
            const data = await res.json();
            alert(data.error || "Failed to suspend user.");
        }
    } catch (e) {
        alert("Server error.");
    }
}

async function reactivateUser(id) {
    try {
        const res = await fetch(`/api/admin/users/${id}/reactivate`, { method: "POST" });
        if (res.ok) renderUserManagement();
    } catch (e) {}
}

/* =====================================================
   OTHER VIEWS
===================================================== */
function renderAllRequests() {
    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">REQUEST MANAGEMENT</span>
                <h1>All Requests</h1>
                <p>Complete overview of all document requests.</p>
            </div>
        </div>

        <section class="panel">
            <div class="table-wrapper">
                ${requestTable(requests)}
            </div>
        </section>
    `;
}

function requestTable(list) {
    if (list.length === 0) return emptyState("No requests found.");

    return `
        <table>
            <thead>
                <tr>
                    <th>Request ID</th>
                    <th>Applicant</th>
                    <th>Document</th>
                    <th>Purpose</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${list.map(req => `
                    <tr>
                        <td><strong>${req.id}</strong></td>
                        <td>${req.applicant}</td>
                        <td>${req.type}</td>
                        <td>${req.purpose}</td>
                        <td>${req.submitted}</td>
                        <td>${statusBadge(req.status)}</td>
                        <td>
                            <button class="secondary-button" onclick="openRequestModal('${req.id}')">View</button>
                        </td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
    `;
}

function renderNotifications() {
    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">NOTIFICATIONS</span>
                <h1>Notifications</h1>
                <p>Stay updated about request submissions and decisions.</p>
            </div>
            <button class="secondary-button" onclick="markAllNotificationsRead()">Mark all as read</button>
        </div>

        <section class="panel">
            <div class="notifications">
                ${renderNotificationItems(notifications)}
            </div>
        </section>
    `;
}

function renderAnalytics() {
    const departmentData = [
        { name: "Teacher / Officer Review", percentage: 42, averageTime: "2.8 days" },
        { name: "Administration", percentage: 27, averageTime: "1.8 days" },
        { name: "Accounts", percentage: 18, averageTime: "1.4 days" },
        { name: "Academic Office", percentage: 13, averageTime: "1.2 days" }
    ];

    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">ADMINISTRATIVE INTELLIGENCE</span>
                <h1>Analytics</h1>
                <p>Monitor departmental workflow performance and bottlenecks.</p>
            </div>
        </div>

        <div class="stats-grid">
            ${statCard("Total Requests", requests.length)}
            ${statCard("Pending", countStatus(requests, "Pending"))}
            ${statCard("Approved", countStatus(requests, "Approved"))}
            ${statCard("Rejected", countStatus(requests, "Rejected"))}
        </div>

        <section class="panel">
            <div class="panel-header">
                <div>
                    <h2>Department Workflow</h2>
                    <p>Request distribution and average processing time.</p>
                </div>
            </div>
            <div class="analytics-list">
                ${departmentData.map(d => `
                    <div class="analytics-item">
                        <div class="analytics-top">
                            <strong>${d.name}</strong>
                            <span>${d.percentage}% &middot; ${d.averageTime}</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${d.percentage}%;"></div>
                        </div>
                    </div>
                `).join("")}
            </div>
        </section>
    `;
}

function renderSettings() {
    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">ACCOUNT SETTINGS</span>
                <h1>Settings</h1>
                <p>Manage your CampusFlow preferences.</p>
            </div>
        </div>

        <section class="panel">
            <div class="settings-content">
                <div class="settings-option">
                    <div>
                        <h3>Account</h3>
                        <p>Logged in as ${currentUser.name} (${currentUser.email})</p>
                    </div>
                </div>

                <div class="settings-option">
                    <div>
                        <h3>Assigned Role</h3>
                        <p>${formatRole(currentUser.role)}</p>
                    </div>
                </div>
            </div>
        </section>
    `;
}

/* =====================================================
   REQUEST SUBMISSION & MODALS
===================================================== */
function openNewRequestModal() {
    document.getElementById("newRequestModal").classList.remove("hidden");
}

function closeNewRequestModal() {
    document.getElementById("newRequestModal").classList.add("hidden");
    document.getElementById("newRequestForm").reset();
}

async function submitNewRequest(event) {
    event.preventDefault();
    const type = document.getElementById("requestType").value;
    const purpose = document.getElementById("requestPurpose").value;
    const organization = document.getElementById("requestOrganization").value;
    const description = document.getElementById("requestDescription").value;

    try {
        const res = await fetch("/api/requests", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type, purpose, organization, description })
        });

        if (res.ok) {
            closeNewRequestModal();
            await fetchRequests();
            navigateTo("requests");
        } else {
            const data = await res.json();
            alert(data.error || "Failed to submit request.");
        }
    } catch (e) {
        alert("Network error.");
    }
}

function openRequestModal(requestId) {
    const request = requests.find(item => item.id === requestId);
    if (!request) return;

    document.getElementById("modalRequestTitle").textContent = request.type;
    document.getElementById("modalRequestContent").innerHTML = `
        <div class="detail-grid">
            <div class="detail-item">
                <small>Request ID</small>
                <strong>${request.id}</strong>
            </div>
            <div class="detail-item">
                <small>Status</small>
                ${statusBadge(request.status)}
            </div>
            <div class="detail-item">
                <small>Applicant</small>
                <strong>${request.applicant}</strong>
            </div>
            <div class="detail-item">
                <small>Document Type</small>
                <strong>${request.type}</strong>
            </div>
            <div class="detail-item">
                <small>Purpose</small>
                <strong>${request.purpose}</strong>
            </div>
            <div class="detail-item">
                <small>Organization</small>
                <strong>${request.organization}</strong>
            </div>
            <div class="detail-item">
                <small>Submitted</small>
                <strong>${request.submitted}</strong>
            </div>
            <div class="detail-item">
                <small>Assigned Officer</small>
                <strong>${request.assignedOfficer}</strong>
            </div>
        </div>

        <div>
            <strong>Request Description</strong>
            <div class="detail-description">${request.reason}</div>
        </div>

        ${request.officerComment ? `
            <div>
                <strong>Officer Comment</strong>
                <div class="detail-description">${request.officerComment}</div>
            </div>
        ` : ""}
    `;

    document.getElementById("requestModal").classList.remove("hidden");
    refreshIcons();
}

function closeModal() {
    document.getElementById("requestModal").classList.add("hidden");
}

function openActionModal(requestId) {
    selectedRequestId = requestId;
    const request = requests.find(item => item.id === requestId);
    if (!request) return;

    document.getElementById("actionRequestInfo").innerHTML = `
        <strong>${request.type}</strong><br>
        Student: ${request.applicant}<br>
        Purpose: ${request.purpose}<br>
        Organization: ${request.organization}
    `;

    document.getElementById("actionType").value = "Approved";
    document.getElementById("actionComment").value = request.officerComment || "";
    document.getElementById("actionModal").classList.remove("hidden");
}

function closeActionModal() {
    selectedRequestId = null;
    document.getElementById("actionModal").classList.add("hidden");
}

async function processRequest() {
    if (!selectedRequestId) return;

    const status = document.getElementById("actionType").value;
    const comment = document.getElementById("actionComment").value;

    try {
        const res = await fetch(`/api/requests/${selectedRequestId}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status, comment })
        });

        if (res.ok) {
            closeActionModal();
            await fetchRequests();
            navigateTo(currentPage);
        } else {
            const data = await res.json();
            alert(data.error || "Failed to process request.");
        }
    } catch (e) {
        alert("Server error.");
    }
}

/* =====================================================
   SEARCH & NOTIFICATIONS
===================================================== */
function handleSearch(value) {
    const query = value.trim().toLowerCase();
    if (!query) {
        navigateTo(currentPage);
        return;
    }

    const filtered = requests.filter(r =>
        r.id.toLowerCase().includes(query) ||
        r.applicant.toLowerCase().includes(query) ||
        r.type.toLowerCase().includes(query) ||
        r.purpose.toLowerCase().includes(query) ||
        r.status.toLowerCase().includes(query)
    );

    document.getElementById("pageContent").innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">SEARCH RESULTS</span>
                <h1>Search Results</h1>
                <p>Results matching: "${value}"</p>
            </div>
        </div>

        <section class="panel">
            <div class="request-list">
                ${filtered.length ? filtered.map(requestCard).join("") : emptyState("No requests matched your search.")}
            </div>
        </section>
    `;

    refreshIcons();
}

async function markAllNotificationsRead() {
    try {
        await fetch("/api/notifications/read-all", { method: "POST" });
        await fetchNotifications();
        renderNotifications();
    } catch (e) {}
}

function updateNotificationCount() {
    const count = notifications.filter(n => n.unread).length;
    const badge = document.getElementById("notificationCount");
    if (badge) badge.textContent = count;
}

/* =====================================================
   AI CHATBOT WIDGET
===================================================== */
let isChatbotLoaded = false;

function toggleChatbot() {
    const panel = document.getElementById("chatbotPanel");
    if (panel.classList.contains("hidden")) {
        panel.classList.remove("hidden");
        if (!isChatbotLoaded) {
            loadChatHistory();
            isChatbotLoaded = true;
        }
    } else {
        panel.classList.add("hidden");
    }
}

async function loadChatHistory() {
    try {
        const res = await fetch("/api/chat/history");
        if (res.ok) {
            const data = await res.json();
            if (data.messages && data.messages.length > 0) {
                const body = document.getElementById("chatbotBody");
                body.innerHTML = data.messages.map(m => `
                    <div class="chat-msg ${m.sender === 'user' ? 'user' : 'bot'}">
                        <div class="chat-bubble">${escapeHtml(m.content)}</div>
                        <span class="chat-time">${new Date(m.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                `).join("");
                body.scrollTop = body.scrollHeight;
            }
        }
    } catch (e) {}
}

async function handleSendChatMessage(event) {
    event.preventDefault();
    const input = document.getElementById("chatbotInput");
    const message = input.value.trim();
    if (!message) return;

    input.value = "";
    const body = document.getElementById("chatbotBody");

    // Append User Message
    body.innerHTML += `
        <div class="chat-msg user">
            <div class="chat-bubble">${escapeHtml(message)}</div>
            <span class="chat-time">Just now</span>
        </div>
    `;

    // Append Typing Indicator
    const typingId = "typing-" + Date.now();
    body.innerHTML += `
        <div id="${typingId}" class="chat-msg bot">
            <div class="chat-bubble typing-dots">
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
            </div>
        </div>
    `;
    body.scrollTop = body.scrollHeight;

    try {
        const res = await fetch("/api/chat/message", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message })
        });

        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.remove();

        if (res.ok) {
            const data = await res.json();
            body.innerHTML += `
                <div class="chat-msg bot">
                    <div class="chat-bubble">${escapeHtml(data.botMessage)}</div>
                    <span class="chat-time">Just now</span>
                </div>
            `;
        } else {
            body.innerHTML += `
                <div class="chat-msg bot">
                    <div class="chat-bubble">Sorry, I encountered an issue processing your request. Please try again.</div>
                    <span class="chat-time">Just now</span>
                </div>
            `;
        }
    } catch (e) {
        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.remove();
        body.innerHTML += `
            <div class="chat-msg bot">
                <div class="chat-bubble">Network error. Please check your connection.</div>
                <span class="chat-time">Just now</span>
            </div>
        `;
    }

    body.scrollTop = body.scrollHeight;
}

function escapeHtml(str) {
    return str.replace(/[&<>"']/g, function(m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
}

/* =====================================================
   CARDS & BADGES UI HELPERS
===================================================== */
function requestCard(request) {
    return `
        <div class="request-card">
            <div class="request-card-top">
                <div>
                    <span class="request-id">${request.id}</span>
                    <h3>${request.type}</h3>
                </div>
                ${statusBadge(request.status)}
            </div>

            <div class="request-details">
                <div>
                    <small>Purpose</small>
                    <strong>${request.purpose}</strong>
                </div>
                <div>
                    <small>Organization</small>
                    <strong>${request.organization}</strong>
                </div>
                <div>
                    <small>Submitted</small>
                    <strong>${request.submitted}</strong>
                </div>
            </div>

            <p class="description">${request.reason}</p>

            ${request.officerComment ? `
                <div class="teacher-comment">
                    <strong>Teacher / Officer Comment</strong>
                    <p>${request.officerComment}</p>
                </div>
            ` : ""}

            <button class="secondary-button" onclick="openRequestModal('${request.id}')">
                View Details
            </button>
        </div>
    `;
}

function teacherRequestCard(request) {
    return `
        <div class="request-card">
            <div class="request-card-top">
                <div>
                    <span class="request-id">${request.id}</span>
                    <h3>${request.applicant}</h3>
                </div>
                ${statusBadge(request.status)}
            </div>

            <div class="request-details">
                <div>
                    <small>Document</small>
                    <strong>${request.type}</strong>
                </div>
                <div>
                    <small>Purpose</small>
                    <strong>${request.purpose}</strong>
                </div>
                <div>
                    <small>Submitted</small>
                    <strong>${request.submitted}</strong>
                </div>
            </div>

            <p class="description">${request.reason}</p>

            ${request.officerComment ? `
                <div class="teacher-comment">
                    <strong>Previous Comment</strong>
                    <p>${request.officerComment}</p>
                </div>
            ` : ""}

            <div class="action-buttons">
                <button class="secondary-button" onclick="openRequestModal('${request.id}')">
                    View Details
                </button>
                <button class="primary-button" onclick="openActionModal('${request.id}')">
                    <i data-lucide="check-circle"></i> Process Request
                </button>
            </div>
        </div>
    `;
}

function renderNotificationItems(list) {
    if (list.length === 0) return emptyState("No notifications yet.");
    return list.map(n => `
        <div class="notification ${n.unread ? "unread" : "read"}">
            <span class="notification-dot"></span>
            <div>
                <p>${n.message}</p>
                <small>${n.time}</small>
            </div>
        </div>
    `).join("");
}

function statusBadge(status) {
    const className = status.toLowerCase().replaceAll(" ", "-");
    return `<span class="status-badge ${className}">${status}</span>`;
}

function statCard(title, value) {
    return `
        <div class="stat-card">
            <span>${title}</span>
            <strong>${value}</strong>
        </div>
    `;
}

function emptyState(message) {
    return `
        <div class="empty-state">
            <div class="empty-icon">○</div>
            <p>${message}</p>
        </div>
    `;
}

function countStatus(list, status) {
    return list.filter(item => item.status === status).length;
}

function formatRole(role) {
    if (role === "student") return "Student";
    if (role === "teacher") return "Teacher / Officer";
    if (role === "admin") return "Administrator";
    return role;
}

function refreshIcons() {
    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }
}

/* Modal overlay close */
document.addEventListener("click", function (event) {
    if (event.target.id === "requestModal") closeModal();
    if (event.target.id === "newRequestModal") closeNewRequestModal();
    if (event.target.id === "actionModal") closeActionModal();
});
