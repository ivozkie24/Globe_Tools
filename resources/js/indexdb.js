import Dexie from "dexie";

const db = new Dexie("aggregateDb");

db.version(1).stores({
    aggregate_data: "id, aggregate_date" 
});

// Optional: expose if other scripts check it
window.aggregateDB = db;

window.setLastUpdate = function (date) {
    const value = date instanceof Date ? date.toISOString() : String(date);
    window.localStorage.setItem("indexDBLastUpdate", value);
    return true;
};

window.getLastUpdate = function () {
    return window.localStorage.getItem("indexDBLastUpdate") ?? null;
};

window.storeAggregateData = async function (data) {
    const records = Array.isArray(data) ? data : [data];
    if (records.length === 0) {
        return false;
    }

    await db.aggregate_data.bulkPut(records);
    return true;
};

window.getMissingDates = async function (dates) {
    if (!Array.isArray(dates) || dates.length === 0) {
        return [];
    }

    // Normalize/deduplicate input dates (expects "YY-MM-DD", e.g. "26-11-18")
    const uniqueDates = [...new Set(dates.filter(Boolean))];
    if (uniqueDates.length === 0) {
        return [];
    }

    const existingRows = await db.aggregate_data
        .where("aggregate_date")
        .anyOf(uniqueDates)
        .toArray();

    const existingDateSet = new Set(
        existingRows.map((row) => row.aggregate_date)
    );

    // Returns only dates from the input array that do not exist in IndexedDB yet
    return uniqueDates.filter((date) => !existingDateSet.has(date));
};