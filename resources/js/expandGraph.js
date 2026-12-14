import {
    buildSampleChartConfig,
    getSampleGraphData,
    updateSampleGraph,
} from "./badAndGoodSample.js";
import {
    buildConsistencyChartConfig,
    getConsistencyGraphData,
    updateConsistencyGraph,
} from "./consistency.js";
import {
    buildConsCompChartConfig,
    getConsCompGraphData,
    updateConsCompGraph,
} from "./consistencyComparison.js";

const fullScreenModal = document.querySelector(".fullScreenViewModal");
const modalTitle = document.querySelector(".graphFullScreenViewContainer h4");
const selectedDatesText = document.querySelector(".exportDiv p");
const exportBtn = document.querySelector(".exportBtn");
const closeBtn = document.querySelector(".closeBtn");
const canvasWrapper = document.querySelector(".fullScreenCanvasWrapper");
const fullScreenFilterModal = document.querySelector(".fullScreenFilterModal");

// Filter groups inside the expanded modal
const expandedSampleFilter = document.querySelector(".expandedSampleFilter");
const expandedConsistencyFilter = document.querySelector(".expandedConsistencyFilter");
const expandedConsCompFilter = document.querySelector(".expandedConsCompFilter");

// Expanded filter inputs
const expSamplesStartDateInput = document.querySelector(".expSamplesStartDateInput");
const expSamplesEndDateInput = document.querySelector(".expSamplesEndDateInput");
const expSampleNetworkSelect = document.querySelector(".expSampleNetworkSelect");
const expSampleTechSelect = document.querySelector(".expSampleTechSelect");

const expConsistencyStartDateInput = document.querySelector(".expConsistencyStartDateInput");
const expConsistencyEndDateInput = document.querySelector(".expConsistencyEndDateInput");
const expConsistencyTechSelect = document.querySelector(".expConsistencyTechSelect");

const expConsCompDateInput = document.querySelector(".expConsCompDateInput");

// Main card filter inputs (kept in sync with expanded filters)
const mainSamplesStartDateInput = document.querySelector(".samplesStartDateInput");
const mainSamplesEndDateInput = document.querySelector(".samplesEndDateInput");
const mainSampleNetworkSelect = document.querySelector(".sampleNetworkSelect");
const mainSampleTechSelect = document.querySelector(".sampleTechSelect");

const mainConsistencyStartDateInput = document.querySelector(".consistencyStartDateInput");
const mainConsistencyEndDateInput = document.querySelector(".consistencyEndDateInput");
const mainConsistencyTechSelect = document.querySelector(".consistencyTechSelect");

const mainConsCompDateInput = document.querySelector(".consCompDateInput");

let expandedCharts = [];
let currentFileName = "graph.png";

function setInputValue(input, value) {
    if (!input) return;

    if (input._flatpickr) {
        input._flatpickr.setDate(value || null, false);
    } else {
        input.value = value ?? "";
    }
}

function showFilterGroup(type) {
    expandedSampleFilter.style.display = type === "sample" ? "flex" : "none";
    expandedConsistencyFilter.style.display = type === "consistency" ? "flex" : "none";
    expandedConsCompFilter.style.display = type === "comparison" ? "flex" : "none";
}

function clearExpandedCharts() {
    expandedCharts.forEach((chart) => chart.destroy());
    expandedCharts = [];
    canvasWrapper.innerHTML = "";
    canvasWrapper.classList.remove("threeGraphs");
}

function closeExpandModal() {
    fullScreenModal.style.display = "none";
    if (fullScreenFilterModal) {
        fullScreenFilterModal.classList.remove("openFilter");
    }
    clearExpandedCharts();
}

function createCanvasBox() {
    const box = document.createElement("div");
    box.className = "fullScreenChartBox";

    const canvas = document.createElement("canvas");
    box.appendChild(canvas);
    canvasWrapper.appendChild(box);

    return canvas;
}

function showExpandedNoData(title, fileName) {
    clearExpandedCharts();
    modalTitle.textContent = title;
    selectedDatesText.textContent = "No data available";
    currentFileName = fileName;

    const noDataDiv = document.createElement("div");
    noDataDiv.className = "noDataLabel";
    noDataDiv.style.display = "flex";
    noDataDiv.textContent = "No data available";
    canvasWrapper.appendChild(noDataDiv);
}

async function renderSampleExpandGraph() {
    const data = await getSampleGraphData();
    if (!data || data.labels.length === 0) {
        showExpandedNoData("Good And Bad Samples", "good-and-bad-samples.png");
        return;
    }

    clearExpandedCharts();
    modalTitle.textContent = "Good And Bad Samples";
    selectedDatesText.textContent = `${data.startDate} to ${data.endDate} (${data.network} - ${data.tech})`;
    currentFileName = `good-and-bad-samples-${data.startDate}-to-${data.endDate}.png`;

    const canvas = createCanvasBox();
    const chart = new Chart(
        canvas,
        buildSampleChartConfig(data.labels, data.goodSamples, data.badSamples, true)
    );
    expandedCharts.push(chart);
}

async function openSampleExpandGraph() {
    showFilterGroup("sample");
    setInputValue(expSamplesStartDateInput, mainSamplesStartDateInput.value);
    setInputValue(expSamplesEndDateInput, mainSamplesEndDateInput.value);
    expSampleNetworkSelect.value = mainSampleNetworkSelect.value;
    expSampleTechSelect.value = mainSampleTechSelect.value;

    fullScreenModal.style.display = "grid";
    await renderSampleExpandGraph();
}

async function renderConsistencyExpandGraph() {
    const data = await getConsistencyGraphData();
    if (!data || data.labels.length === 0) {
        showExpandedNoData("Consistency Scores", "consistency-scores.png");
        return;
    }

    clearExpandedCharts();
    modalTitle.textContent = "Consistency Scores";
    selectedDatesText.textContent = `${data.startDate} to ${data.endDate} (${data.tech})`;
    currentFileName = `consistency-scores-${data.startDate}-to-${data.endDate}.png`;

    const canvas = createCanvasBox();
    const chart = new Chart(
        canvas,
        buildConsistencyChartConfig(data.labels, data.globe, data.smart, data.dito, true)
    );
    expandedCharts.push(chart);
}

async function openConsistencyExpandGraph() {
    showFilterGroup("consistency");
    setInputValue(expConsistencyStartDateInput, mainConsistencyStartDateInput.value);
    setInputValue(expConsistencyEndDateInput, mainConsistencyEndDateInput.value);
    expConsistencyTechSelect.value = mainConsistencyTechSelect.value;

    fullScreenModal.style.display = "grid";
    await renderConsistencyExpandGraph();
}

async function renderConsCompExpandGraph() {
    const data = await getConsCompGraphData();
    if (!data) {
        showExpandedNoData("Last Week Consistency Comparison", "consistency-comparison.png");
        return;
    }

    clearExpandedCharts();
    canvasWrapper.classList.add("threeGraphs");
    modalTitle.textContent = "Last Week Consistency Comparison";
    selectedDatesText.textContent = `${data.lastWeekDate} vs ${data.selectedDate}`;
    currentFileName = `consistency-comparison-${data.selectedDate}.png`;

    data.charts.forEach((item) => {
        const canvas = createCanvasBox();
        const chart = new Chart(
            canvas,
            buildConsCompChartConfig(
                item.title,
                data.selectedDate,
                data.lastWeekDate,
                item.currentData,
                item.oldData
            )
        );
        expandedCharts.push(chart);
    });
}

async function openConsCompExpandGraph() {
    showFilterGroup("comparison");
    setInputValue(expConsCompDateInput, mainConsCompDateInput.value);

    fullScreenModal.style.display = "grid";
    await renderConsCompExpandGraph();
}

function initExpandedFilters() {
    const handleSampleFilterChange = async () => {
        setInputValue(mainSamplesStartDateInput, expSamplesStartDateInput.value);
        setInputValue(mainSamplesEndDateInput, expSamplesEndDateInput.value);
        mainSampleNetworkSelect.value = expSampleNetworkSelect.value;
        mainSampleTechSelect.value = expSampleTechSelect.value;

        await updateSampleGraph();
        await renderSampleExpandGraph();
    };

    expSamplesStartDateInput.addEventListener("change", handleSampleFilterChange);
    expSamplesEndDateInput.addEventListener("change", handleSampleFilterChange);
    expSampleNetworkSelect.addEventListener("change", handleSampleFilterChange);
    expSampleTechSelect.addEventListener("change", handleSampleFilterChange);

    const handleConsistencyFilterChange = async () => {
        setInputValue(mainConsistencyStartDateInput, expConsistencyStartDateInput.value);
        setInputValue(mainConsistencyEndDateInput, expConsistencyEndDateInput.value);
        mainConsistencyTechSelect.value = expConsistencyTechSelect.value;

        await updateConsistencyGraph();
        await renderConsistencyExpandGraph();
    };

    expConsistencyStartDateInput.addEventListener("change", handleConsistencyFilterChange);
    expConsistencyEndDateInput.addEventListener("change", handleConsistencyFilterChange);
    expConsistencyTechSelect.addEventListener("change", handleConsistencyFilterChange);

    expConsCompDateInput.addEventListener("change", async () => {
        setInputValue(mainConsCompDateInput, expConsCompDateInput.value);

        await updateConsCompGraph();
        await renderConsCompExpandGraph();
    });
}

function exportExpandedGraph() {
    const canvases = canvasWrapper.querySelectorAll("canvas");
    if (canvases.length === 0) return;

    const gap = 16;
    let totalWidth = 0;
    let maxHeight = 0;

    canvases.forEach((canvas, index) => {
        totalWidth += canvas.width;
        if (index > 0) totalWidth += gap;
        if (canvas.height > maxHeight) maxHeight = canvas.height;
    });

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = totalWidth;
    tempCanvas.height = maxHeight;

    const ctx = tempCanvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

    let offsetX = 0;
    canvases.forEach((canvas) => {
        ctx.drawImage(canvas, offsetX, 0);
        offsetX += canvas.width + gap;
    });

    const link = document.createElement("a");
    link.download = currentFileName;
    link.href = tempCanvas.toDataURL("image/png");
    link.click();
}

export function expandInit() {
    const expandButtons = document.querySelectorAll(".expandBtn");

    if (expandButtons[0]) {
        expandButtons[0].addEventListener("click", openSampleExpandGraph);
    }

    if (expandButtons[1]) {
        expandButtons[1].addEventListener("click", openConsistencyExpandGraph);
    }

    if (expandButtons[2]) {
        expandButtons[2].addEventListener("click", openConsCompExpandGraph);
    }

    initExpandedFilters();

    if (closeBtn) {
        closeBtn.addEventListener("click", closeExpandModal);
    }

    if (exportBtn) {
        exportBtn.addEventListener("click", exportExpandedGraph);
    }

    if (fullScreenModal) {
        fullScreenModal.addEventListener("click", (e) => {
            if (e.target === fullScreenModal) {
                closeExpandModal();
            }
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && fullScreenModal.style.display === "grid") {
            closeExpandModal();
        }
    });
}
