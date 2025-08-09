document.addEventListener("DOMContentLoaded", function () {
    // --- Task Storage Helpers ---
    function getTasks() {
        return JSON.parse(localStorage.getItem("tasks") || "[]");
    }
    function saveTasks(tasks) {
        localStorage.setItem("tasks", JSON.stringify(tasks));
    }

    // --- State for editing ---
    let editIndex = null;

    // --- Update Status Counts ---
    function updateStatusCounts() {
        const tasks = getTasks();
        const allCount = tasks.length;
        const doneCount = tasks.filter((t) => t.status === "done").length;
        const pendingCount = tasks.filter((t) => t.status !== "done").length;
        const progress =
            allCount === 0 ? 0 : Math.round((doneCount / allCount) * 100);

        document.querySelector(".all .count").textContent = allCount;
        document.querySelector(".done .count").textContent = doneCount;
        document.querySelector(".pending .count").textContent = pendingCount;
        document.querySelector(".progress .count").textContent = progress + "%";
    }

    // --- Render Tasks ---
    function renderTasks(filter = "all", search = "") {
        const tasks = getTasks();
        const tbody = document.querySelector(".to-do-items tbody");
        if (!tbody) return;

        let filtered = tasks;
        if (filter !== "all") {
            filtered = filtered.filter((task) => task.status === filter);
        }
        if (search) {
            filtered = filtered.filter((task) =>
                task.task.toLowerCase().includes(search.toLowerCase())
            );
        }

        tbody.innerHTML = "";
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="no-data"><span>No tasks found</span></td></tr>`;
            return;
        }
        filtered.forEach((task, idx) => {
            // Find the real index in the original tasks array
            const realIdx = tasks.findIndex(
                (t) =>
                    t.task === task.task &&
                    t.date === task.date &&
                    t.status === task.status
            );
            tbody.innerHTML += `
                <tr>
                    <td>${task.task}</td>
                    <td>${task.date ? task.date : "-"}</td>
                    <td>${task.status || "pending"}</td>
                    <td class="action-buttons">
                        <button class="complete-btn" data-idx="${realIdx}">
                            <i class="fa-solid fa-${
                                task.status === "done" ? "rotate-left" : "check"
                            }"></i>
                        </button>
                        <button class="edit-btn" data-idx="${realIdx}" ${
                task.status === "done" ? "disabled" : ""
            }>
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button class="delete-btn" data-idx="${realIdx}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        });

        updateStatusCounts();
    }

    // --- Add/Edit Task ---
    const form = document.querySelector("section.form form");
    const warnDiv = document.createElement("div");
    warnDiv.className = "form-warn";
    form.appendChild(warnDiv);

    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            const taskInput = form.querySelector('input[name="task"]');
            const dateInput = form.querySelector('input[name="date"]');
            const task = taskInput.value.trim();
            const date = dateInput.value;

            if (!task) {
                warnDiv.textContent = "Task name cannot be empty!";
                warnDiv.classList.add("show");
                setTimeout(() => {
                    warnDiv.classList.remove("show");
                    warnDiv.textContent = "";
                }, 5000);
                return;
            }

            let tasks = getTasks();

            if (editIndex !== null) {
                // Edit mode
                tasks[editIndex].task = task;
                tasks[editIndex].date = date;
                editIndex = null;
                form.querySelector('button[type="submit"]').innerHTML =
                    '<i class="fa-regular fa-calendar-plus"></i>';
            } else {
                // Add mode
                tasks.push({ task, date, status: "pending" });
            }
            saveTasks(tasks);

            taskInput.value = "";
            dateInput.value = "";
            renderTasks(currentFilter, currentSearch);
            taskInput.focus(); // <-- Add this line
        });
    }

    // --- Delete, Complete, Edit Task ---
    let deleteTaskIndex = null; // Track which task to delete

    document.addEventListener("click", function (e) {
        const tasks = getTasks();

        // Delete (show modal)
        if (e.target.closest(".delete-btn")) {
            deleteTaskIndex = e.target.closest(".delete-btn").dataset.idx;
            document.getElementById("modal-delete-task").style.display = "flex";
        }

        // Complete/Incomplete
        if (e.target.closest(".complete-btn")) {
            const idx = e.target.closest(".complete-btn").dataset.idx;
            tasks[idx].status =
                tasks[idx].status === "done" ? "pending" : "done";
            saveTasks(tasks);
            renderTasks(currentFilter, currentSearch);
        }

        // Edit
        if (e.target.closest(".edit-btn")) {
            const idx = e.target.closest(".edit-btn").dataset.idx;
            if (tasks[idx].status === "done") return;
            editIndex = parseInt(idx);
            const taskInput = form.querySelector('input[name="task"]');
            const dateInput = form.querySelector('input[name="date"]');
            taskInput.value = tasks[idx].task;
            dateInput.value = tasks[idx].date;
            form.querySelector('button[type="submit"]').innerHTML =
                '<i class="fa-solid fa-floppy-disk"></i>';
            taskInput.focus();
        }
    });

    // --- Modal logic for deleting a single task ---
    const modalDelete = document.getElementById("modal-delete-task");
    const modalDeleteYes = document.getElementById("modal-delete-yes");
    const modalDeleteNo = document.getElementById("modal-delete-no");

    if (modalDelete && modalDeleteYes && modalDeleteNo) {
        modalDeleteNo.addEventListener("click", function () {
            modalDelete.style.display = "none";
            deleteTaskIndex = null;
        });
        modalDeleteYes.addEventListener("click", function () {
            if (deleteTaskIndex !== null) {
                const tasks = getTasks();
                tasks.splice(deleteTaskIndex, 1);
                saveTasks(tasks);
                renderTasks(currentFilter, currentSearch);
                updateStatusCounts();
                deleteTaskIndex = null;
            }
            modalDelete.style.display = "none";
        });
    }

    // --- Delete All Tasks (modal) ---
    // (You need to add the modal HTML as described previously)
    const deleteAllBtn = document.querySelector(".delete-all-btn");
    const modal = document.getElementById("modal-confirm");
    const modalYes = document.getElementById("modal-yes");
    const modalNo = document.getElementById("modal-no");

    if (deleteAllBtn && modal && modalYes && modalNo) {
        deleteAllBtn.addEventListener("click", function () {
            modal.style.display = "flex";
        });
        modalNo.addEventListener("click", function () {
            modal.style.display = "none";
        });
        modalYes.addEventListener("click", function () {
            saveTasks([]);
            renderTasks(currentFilter, currentSearch);
            updateStatusCounts(); // <-- Add this
            modal.style.display = "none";
        });
    }

    // --- Filter Dropdown (with smooth animation) ---
    const filterBtn = document.querySelector(".filter-btn");
    const filterDropdown = document.querySelector(".filter-dropdown");
    let filterDropdownOpen = false;

    if (filterBtn && filterDropdown) {
        filterDropdown.style.transition = "opacity 0.2s";
        filterDropdown.style.opacity = 0;
        filterDropdown.style.pointerEvents = "none";
        filterDropdown.style.display = "flex";

        filterBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            filterDropdownOpen = !filterDropdownOpen;
            if (filterDropdownOpen) {
                filterDropdown.style.opacity = 1;
                filterDropdown.style.pointerEvents = "auto";
            } else {
                filterDropdown.style.opacity = 0;
                filterDropdown.style.pointerEvents = "none";
            }
        });

        document.addEventListener("click", function (e) {
            if (
                filterDropdownOpen &&
                !filterDropdown.contains(e.target) &&
                e.target !== filterBtn
            ) {
                filterDropdown.style.opacity = 0;
                filterDropdown.style.pointerEvents = "none";
                filterDropdownOpen = false;
            }
        });

        // Filter buttons
        filterDropdown
            .querySelectorAll("button[data-filter]")
            .forEach((btn) => {
                btn.addEventListener("click", function () {
                    currentFilter = btn.dataset.filter;
                    renderTasks(currentFilter, currentSearch);
                    filterDropdown.style.opacity = 0;
                    filterDropdown.style.pointerEvents = "none";
                    filterDropdownOpen = false;
                });
            });
    }

    // --- Search ---
    let currentFilter = "all";
    let currentSearch = "";
    const searchInput = document.querySelector(".search-input");
    if (searchInput) {
        searchInput.addEventListener("input", function () {
            currentSearch = searchInput.value;
            renderTasks(currentFilter, currentSearch);
        });
    }

    // --- Initial Render ---
    renderTasks();
});
