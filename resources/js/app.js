import { getLastUpdate, setLastUpdate, storeAggregateData } from "./indexdb.js";
import { dropAreaInit, getNewUpdateFromDB } from "./helpers.js";
import { initSampleGraph, updateSampleGraph } from "./badAndGoodSample.js";
import { initConsistencyGraph, updateConsistencyGraph } from "./consistency.js";
import { initConsCompGraph, updateConsCompGraph } from "./consistencyComparison.js";
import { initFlatpickr } from "./flatpickr.js";
import { expandInit } from "./expandGraph.js";
import { importPreviewInit } from "./importPreview.js";

document.addEventListener("DOMContentLoaded", pageInit);

async function pageInit() {
    const lastDbUpdate = window.lastDbUpdate ?? null;
    const idbLastUpdate = getLastUpdate();

    if (lastDbUpdate != idbLastUpdate) {
        const newUpdates = await getNewUpdateFromDB(idbLastUpdate);
        if (await storeAggregateData(newUpdates.data)) {
            setLastUpdate(newUpdates.latestDate);
        }
    }

    importPreviewInit();

    dropAreaInit(async () => {
        await updateSampleGraph();
        await updateConsistencyGraph();
        await updateConsCompGraph();
        await initFlatpickr();
    });

    await initSampleGraph();
    await initConsistencyGraph();
    await initConsCompGraph();
    await initFlatpickr();

    filterInit();
    expandInit();
}

function filterInit() {
    const filterButtons = document.querySelectorAll(".filterBtn");

    filterButtons.forEach((btn) => {
        btn.addEventListener("click", (event) => {
            event.stopPropagation();

            const wrapper = btn.closest(".graph2Wrapper, .filterContainer");
            const filterModal = wrapper ? wrapper.querySelector(".filterModal") : null;

            if (!filterModal) {
                console.warn("Could not find .filterModal for button:", btn);
                return;
            }

            document.querySelectorAll(".filterModal.openFilter").forEach((openModal) => {
                if (openModal !== filterModal) {
                    openModal.classList.remove("openFilter");
                }
            });

            filterModal.classList.toggle("openFilter");
        });
    });

    document.addEventListener("click", (e) => {
        if (
            !e.target.closest(".filterModal") &&
            !e.target.closest(".filterBtn") &&
            !e.target.closest(".flatpickr-calendar")
        ) {
            document.querySelectorAll(".filterModal.openFilter").forEach((openModal) => {
                openModal.classList.remove("openFilter");
            });
        }
    });
}
