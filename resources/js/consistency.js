import { getAggregateDateRange, getNewestAggregateDate, getOldestAggregateDate } from "./indexdb.js";
import { formatDate, groupByAggregateDateAsArray } from "./helpers.js";

const conStartDateInput = document.querySelector(".consistencyStartDateInput");
const conEndDateInput = document.querySelector(".consistencyEndDateInput");
const conTechSelect = document.querySelector(".consistencyTechSelect");

let consistencyGraphs = null;

export async function initConsistencyGraph() {
    conStartDateInput.value = (await getOldestAggregateDate()) ?? "";
    conEndDateInput.value = (await getNewestAggregateDate()) ?? "";
    conTechSelect.value = "lte";

    conStartDateInput.addEventListener("change", updateConsistencyGraph);
    conEndDateInput.addEventListener("change", updateConsistencyGraph);
    conTechSelect.addEventListener("change", updateConsistencyGraph);

    await updateConsistencyGraph();
}

export async function getConsistencyGraphData() {
    if (!conStartDateInput.value) {
        conStartDateInput.value = (await getOldestAggregateDate()) ?? "";
    }
    if (!conEndDateInput.value) {
        conEndDateInput.value = (await getNewestAggregateDate()) ?? "";
    }

    const startDate = formatDate(conStartDateInput.value);
    const endDate = formatDate(conEndDateInput.value);
    const tech = conTechSelect.value;

    if (!startDate || !endDate || !tech) {
        return null;
    }

    const dataRange = await getAggregateDateRange(startDate, endDate);
    const groupedByDate = groupByAggregateDateAsArray(dataRange);

    const start = groupedByDate.findIndex((el) => el.aggregate_date == startDate);
    const end = groupedByDate.findIndex((el) => el.aggregate_date == endDate);
    const sliceDates =
        start !== -1 && end !== -1
            ? groupedByDate.slice(start, end + 1)
            : groupedByDate;

    const filteredData = sliceDates.map((el) => ({
        aggregate_date: el.aggregate_date,
        items: el.items
            .filter((item) => item.technology.toLowerCase() === tech.toLowerCase())
            .map((item) => ({
                provider: item.provider,
                technology: item.technology,
                consistency: item.consistency,
            })),
    }));

    const dates = filteredData.map((el) => el.aggregate_date);
    const consistencies = filteredData.map((el) => el.items.map((item) => item.consistency));
    const smart = consistencies.map((el) => el[0]);
    const globe = consistencies.map((el) => el[1]);
    const dito = consistencies.map((el) => el[2]);

    return {
        startDate,
        endDate,
        tech,
        labels: dates,
        globe,
        smart,
        dito,
    };
}

export function buildConsistencyChartConfig(labels, globe, smart, dito, isExpanded = false) {
    return {
        type: "bar",
        data: {
            labels: labels,
            datasets: [
                {
                    type: "line",
                    label: "Globe",
                    data: globe,
                    tension: 0.1,
                },
                {
                    type: "line",
                    label: "Smart",
                    data: smart,
                    tension: 0.1,
                },
                {
                    type: "line",
                    label: "DITO",
                    data: dito,
                    tension: 0.1,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: !isExpanded,
            scales: {
                y: {
                    beginAtZero: false,
                },
            },
        },
    };
}

export async function updateConsistencyGraph() {
    const ctx = document.querySelector(".consistencyGraph");
    const noDataLabel = document.querySelector(".consistencyNoData");
    if (!ctx) return;

    const graphData = await getConsistencyGraphData();

    if (!graphData || graphData.labels.length === 0) {
        if (consistencyGraphs) {
            consistencyGraphs.destroy();
            consistencyGraphs = null;
        }
        ctx.style.display = "none";
        if (noDataLabel) noDataLabel.style.display = "flex";
        return;
    }

    if (noDataLabel) noDataLabel.style.display = "none";
    ctx.style.display = "block";

    if (consistencyGraphs) {
        consistencyGraphs.destroy();
    }

    consistencyGraphs = new Chart(
        ctx,
        buildConsistencyChartConfig(graphData.labels, graphData.globe, graphData.smart, graphData.dito)
    );
}
