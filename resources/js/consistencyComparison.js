import { getAggregateByDate, getNewestAggregateDate } from "./indexdb.js";
import { formatDate } from "./helpers.js";

const dateInput = document.querySelector(".consCompDateInput");
const graphsContainer = document.querySelectorAll(".consCompGraph");

let graphs = [];

export async function initConsCompGraph() {
    dateInput.value = (await getNewestAggregateDate()) ?? "";
    dateInput.addEventListener("change", updateConsCompGraph);

    await updateConsCompGraph();
}

function getLastWeekSameDay(yyMmDd) {
    const [yy, mm, dd] = yyMmDd.split("-").map(Number);
    const date = new Date(yy, mm - 1, dd);
    date.setDate(date.getDate() - 7);

    const outYY = String(date.getFullYear());
    const outMM = String(date.getMonth() + 1).padStart(2, "0");
    const outDD = String(date.getDate()).padStart(2, "0");

    return `${outYY}-${outMM}-${outDD}`;
}

export async function getConsCompGraphData() {
    if (!dateInput.value) {
        dateInput.value = (await getNewestAggregateDate()) ?? "";
    }

    const inputDate = dateInput.value;
    if (!inputDate) return null;

    const selectedDate = formatDate(inputDate);
    const lastWeekDate = getLastWeekSameDay(selectedDate);

    const selectedData = await getAggregateByDate(selectedDate);
    const lastWeekData = await getAggregateByDate(lastWeekDate);

    if (selectedData.length === 0 && lastWeekData.length === 0) {
        return null;
    }

    const lteData = selectedData.filter((el) => el.technology === "lte").map((el) => el.consistency);
    const nrData = selectedData.filter((el) => el.technology == "5g").map((el) => el.consistency);
    const cellular = selectedData.filter((el) => el.technology == "cellular").map((el) => el.consistency);

    const oldLteData = lastWeekData.filter((el) => el.technology === "lte").map((el) => el.consistency);
    const oldNrData = lastWeekData.filter((el) => el.technology === "5g").map((el) => el.consistency);
    const oldCellularData = lastWeekData.filter((el) => el.technology === "cellular").map((el) => el.consistency);

    return {
        selectedDate,
        lastWeekDate,
        charts: [
            { title: "Cellular", currentData: cellular, oldData: oldCellularData },
            { title: "lte", currentData: lteData, oldData: oldLteData },
            { title: "5g", currentData: nrData, oldData: oldNrData },
        ],
    };
}

export function buildConsCompChartConfig(title, selectedDate, lastWeekDate, currentData, oldData) {
    return {
        type: "bar",
        data: {
            labels: ["Smart", "Globe", "DITO"],
            datasets: [
                {
                    label: lastWeekDate,
                    data: oldData,
                    backgroundColor: "#f59e0b",
                },
                {
                    label: selectedDate,
                    data: currentData,
                    backgroundColor: "#2563eb",
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                },
            },
            plugins: {
                title: {
                    display: true,
                    text: title,
                    align: "center",
                    font: {
                        size: 16,
                        weight: "bold",
                    },
                },
            },
        },
    };
}

function createGraph(index, title, selectedDate, lastWeekDate, currentData, oldData) {
    const ctx = graphsContainer[index];
    if (!ctx) return;

    if (graphs[index]) {
        graphs[index].destroy();
    }

    graphs[index] = new Chart(
        ctx,
        buildConsCompChartConfig(title, selectedDate, lastWeekDate, currentData, oldData)
    );
}

export async function updateConsCompGraph() {
    const graphBoxes = document.querySelectorAll(".graph3Wrapper, .graph4Wrapper, .graph5Wrapper");
    const noDataLabel = document.querySelector(".consCompNoData");

    const graphData = await getConsCompGraphData();

    if (!graphData) {
        graphs.forEach((chart) => {
            if (chart) chart.destroy();
        });
        graphs = [];
        graphBoxes.forEach((box) => {
            box.style.display = "none";
        });
        if (noDataLabel) noDataLabel.style.display = "flex";
        return;
    }

    if (noDataLabel) noDataLabel.style.display = "none";
    graphBoxes.forEach((box) => {
        box.style.display = "block";
    });

    graphData.charts.forEach((chart, index) => {
        createGraph(
            index,
            chart.title,
            graphData.selectedDate,
            graphData.lastWeekDate,
            chart.currentData,
            chart.oldData
        );
    });
}
