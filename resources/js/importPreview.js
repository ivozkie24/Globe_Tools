const importPreviewModal = document.querySelector(".importPreviewModal");
const importPreviewFileName = document.querySelector(".importPreviewFileName");
const importPreviewDatesInfo = document.querySelector(".importPreviewDatesInfo");
const importNewCount = document.querySelector(".importNewCount");
const importModifiedCount = document.querySelector(".importModifiedCount");
const importUnchangedCount = document.querySelector(".importUnchangedCount");
const importPreviewTableBody = document.querySelector(".importPreviewTableBody");
const importCloseBtn = document.querySelector(".importCloseBtn");
const cancelImportBtn = document.querySelector(".cancelImportBtn");
const confirmImportBtn = document.querySelector(".confirmImportBtn");

let pendingOnConfirm = null;
let isImporting = false;

function closeImportPreview() {
    if (isImporting) return;
    importPreviewModal.style.display = "none";
    pendingOnConfirm = null;
}

export function showImportPreview(analysis, onConfirm) {
    pendingOnConfirm = onConfirm;

    importPreviewFileName.textContent = analysis.fileName || "CSV File";

    const totalDates = analysis.detectedDates.length;
    if (totalDates === 0) {
        importPreviewDatesInfo.textContent = "No valid dates detected in this CSV.";
    } else {
        importPreviewDatesInfo.textContent =
            `Detected ${totalDates} date(s): ${analysis.newDatesCount} new, ${analysis.existingDatesCount} already in IndexedDB`;
    }

    importNewCount.textContent = analysis.newCount;
    importModifiedCount.textContent = analysis.modifiedCount;
    importUnchangedCount.textContent = analysis.unchangedCount;

    importPreviewTableBody.innerHTML = "";

    if (analysis.dateBreakdown.length === 0) {
        const emptyRow = document.createElement("tr");
        const emptyCell = document.createElement("td");
        emptyCell.colSpan = 5;
        emptyCell.textContent = "No valid rows found.";
        emptyCell.className = "importPreviewEmptyCell";
        emptyRow.appendChild(emptyCell);
        importPreviewTableBody.appendChild(emptyRow);
    } else {
        analysis.dateBreakdown.forEach((item) => {
            const tr = document.createElement("tr");

            const dateTd = document.createElement("td");
            dateTd.textContent = item.date;

            const statusTd = document.createElement("td");
            const badge = document.createElement("span");
            badge.className = item.isNewDate ? "dateStatusBadge newDate" : "dateStatusBadge existingDate";
            badge.textContent = item.isNewDate ? "New Date" : "Existing";
            statusTd.appendChild(badge);

            const newTd = document.createElement("td");
            newTd.textContent = item.newCount;

            const modTd = document.createElement("td");
            modTd.textContent = item.modifiedCount;

            const unchTd = document.createElement("td");
            unchTd.textContent = item.unchangedCount;

            tr.append(dateTd, statusTd, newTd, modTd, unchTd);
            importPreviewTableBody.appendChild(tr);
        });
    }

    const totalChanges = analysis.newCount + analysis.modifiedCount;
    confirmImportBtn.disabled = totalChanges === 0;
    confirmImportBtn.textContent =
        totalChanges === 0 ? "No Changes to Import" : `Import ${totalChanges} Record(s)`;

    importPreviewModal.style.display = "grid";
}

export function importPreviewInit() {
    if (importCloseBtn) {
        importCloseBtn.addEventListener("click", closeImportPreview);
    }

    if (cancelImportBtn) {
        cancelImportBtn.addEventListener("click", closeImportPreview);
    }

    if (importPreviewModal) {
        importPreviewModal.addEventListener("click", (e) => {
            if (e.target === importPreviewModal) {
                closeImportPreview();
            }
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && importPreviewModal.style.display === "grid") {
            closeImportPreview();
        }
    });

    if (confirmImportBtn) {
        confirmImportBtn.addEventListener("click", async () => {
            if (!pendingOnConfirm || isImporting) return;

            isImporting = true;
            confirmImportBtn.disabled = true;
            confirmImportBtn.textContent = "Importing...";

            try {
                await pendingOnConfirm();
                importPreviewModal.style.display = "none";
                pendingOnConfirm = null;
            } finally {
                isImporting = false;
            }
        });
    }
}
