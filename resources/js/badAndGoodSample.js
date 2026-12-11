import { getAggregateDateRange, getNewestAggregateDate, getOldestAggregateDate } from "./indexdb.js";
import { formatDate, groupByAggregateDateAsArray } from "./helpers.js";

const samplesStartDateInput = document.querySelector(".samplesStartDateInput");
const samplesEndDateInput = document.querySelector(".samplesEndDateInput");
const sampleTechSelect = document.querySelector(".sampleTechSelect");
const sampleNetworkSelect = document.querySelector(".sampleNetworkSelect");

let sampleGraph = null;

export async function initSampleGraph() {
    samplesStartDateInput.value = (await getOldestAggregateDate()) ?? "";
    samplesEndDateInput.value = (await getNewestAggregateDate()) ?? "";
    sampleTechSelect.value = "lte";
    sampleNetworkSelect.value = "Globe";

    samplesStartDateInput.addEventListener("change", updateSampleGraph);
    samplesEndDateInput.addEventListener("change", updateSampleGraph);
    sampleTechSelect.addEventListener("change", updateSampleGraph);
    sampleNetworkSelect.addEventListener("change", updateSampleGraph);

    await updateSampleGraph();
}

export async function getSampleGraphData() {
    if (!samplesStartDateInput.value) {
        samplesStartDateInput.value = (await getOldestAggregateDate()) ?? "";
    }
    if (!samplesEndDateInput.value) {
        samplesEndDateInput.value = (await getNewestAggregateDate()) ?? "";
    }

    const startDate = formatDate(samplesStartDateInput.value);
    const endDate = formatDate(samplesEndDateInput.value);
    const network = sampleNetworkSelect.value;
    const tech = sampleTechSelect.value;

    if (!startDate || !endDate || !network || !tech) {
        return null;
    }

    const provider = network.toLowerCase();
    const technology = tech.toLowerCase();

    const collectedData = await getAggregateDateRange(startDate, endDate);
    const groupedByDate = groupByAggregateDateAsArray(collectedData);

    const indexOfStartDate = groupedByDate.findIndex((el) => el.aggregate_date == startDate);
    const indexOfEndDate = groupedByDate.findIndex((el) => el.aggregate_date == endDate);
    const slicedDates =
        indexOfStartDate !== -1 && indexOfEndDate !== -1
            ? groupedByDate.slice(indexOfStartDate, indexOfEndDate + 1)
            : groupedByDate;

    const filteredData = slicedDates.map((el) => {
        const samples = el.items.filter(
            (item) =>
                item.provider.toLowerCase() === provider &&
                item.technology.toLowerCase() === technology
        );

        return {
            date: el.aggregate_date,
            good: samples.reduce((sum, item) => sum + Number(item.good_sample), 0),
            bad: samples.reduce((sum, item) => sum + Number(item.bad_sample), 0),
        };
    });

    return {
        startDate,
        endDate,
        network,
        tech,
        labels: filteredData.map((el) => el.date),
        goodSamples: filteredData.map((el) => el.good),
        badSamples: filteredData.map((el) => el.bad),
    };
}

export function buildSampleChartConfig(labels, goodSamples, badSamples, isExpanded = false) {
    return {
        type: "bar",
        data: {
            labels: labels,
            datasets: [
                {
                    type: "line",
                    label: "Good Samples",
                    data: goodSamples,
                    tension: 0.1,
                    yAxisID: "y1",
                },
                {
                    label: "Bad Samples",
                    data: badSamples,
                    borderWidth: 1,
                    yAxisID: "y",
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: !isExpanded,
            scales: {
                y: {
                    beginAtZero: true,
                },
            },
        },
    };
}

export async function updateSampleGraph() {
    const ctx = document.querySelector(".sampleGraph");
    const noDataLabel = document.querySelector(".sampleNoData");
    if (!ctx) return;

    const graphData = await getSampleGraphData();

    if (!graphData || graphData.labels.length === 0) {
        if (sampleGraph) {
            sampleGraph.destroy();
            sampleGraph = null;
        }
        ctx.style.display = "none";
        if (noDataLabel) noDataLabel.style.display = "flex";
        return;
    }

    if (noDataLabel) noDataLabel.style.display = "none";
    ctx.style.display = "block";

    if (sampleGraph) {
        sampleGraph.destroy();
    }

    sampleGraph = new Chart(
        ctx,
        buildSampleChartConfig(graphData.labels, graphData.goodSamples, graphData.badSamples)
    );
}
