import Dexie from "dexie";

const db = new Dexie("aggregateDb");

db.version(1).stores({
    aggregate_data: "id, aggregate_date" 
});

// Optional: expose if other scripts check it
window.aggregateDB = db;

window.getOldestAggregateDate = async function () {
    // Oldest valid aggregate_date (ascending index order)
    const oldestRow = await db.aggregate_data
        .orderBy("aggregate_date")
        .filter((row) => Boolean(row.aggregate_date))
        .first();

    return oldestRow ? oldestRow.aggregate_date : null
};

window.getNewestAggregateDate = async function () {
    const newestRow = await db.aggregate_data
        .orderBy("aggregate_date")
        .reverse()
        .filter((row) => Boolean(row.aggregate_date))
        .first();

    return newestRow ? newestRow.aggregate_date : null;
}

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

window.getAggregateDateRange = async function (startDate, endDate) {
    if (!startDate || !endDate) {
        return [];
    }

    // Normalize dates to strings
    const start = startDate instanceof Date
        ? startDate.toISOString().slice(0, 10)
        : String(startDate);

    const end = endDate instanceof Date
        ? endDate.toISOString().slice(0, 10)
        : String(endDate);

    if (start > end) {
        throw new Error("Start date must be before or equal to end date.");
    }

    // Get all available rows sorted by date
    const rows = await db.aggregate_data
        .orderBy("aggregate_date")
        .toArray();

    if (rows.length === 0) {
        return [];
    }

    // Remove rows without valid dates
    const validRows = rows.filter(row => row.aggregate_date);

    if (validRows.length === 0) {
        return [];
    }

    const oldestDate = validRows[0].aggregate_date;
    const newestDate = validRows[validRows.length - 1].aggregate_date;

    // Clamp requested dates to available boundaries
    let adjustedStart = start;
    let adjustedEnd = end;

    if (adjustedStart < oldestDate) {
        adjustedStart = oldestDate;
    }

    if (adjustedEnd > newestDate) {
        adjustedEnd = newestDate;
    }

    // Find nearest available start date
    if (!validRows.some(row => row.aggregate_date === adjustedStart)) {
        adjustedStart = validRows
            .filter(row => row.aggregate_date >= adjustedStart)
            .map(row => row.aggregate_date)[0] ?? newestDate;
    }

    // Find nearest available end date
    if (!validRows.some(row => row.aggregate_date === adjustedEnd)) {
        adjustedEnd = validRows
            .filter(row => row.aggregate_date <= adjustedEnd)
            .map(row => row.aggregate_date)
            .pop() ?? oldestDate;
    }

    // Return rows within adjusted range
    return validRows.filter(row =>
        row.aggregate_date >= adjustedStart &&
        row.aggregate_date <= adjustedEnd
    );
};

window.getAggregateByDate = async function (date) {
    if (!date) return [];

    const requestedDate = date instanceof Date
        ? date.toISOString().slice(0, 10)
        : String(date);

    // Find the nearest available date
    const nearestRow = await db.aggregate_data
        .orderBy("aggregate_date")
        .toArray();

    if (nearestRow.length === 0) return [];

    const availableDates = [
        ...new Set(
            nearestRow
                .map(row => row.aggregate_date)
                .filter(Boolean)
        )
    ];

    // Find closest date
    const nearestDate = availableDates.reduce((closest, current) => {
        return Math.abs(new Date(current) - new Date(requestedDate)) <
            Math.abs(new Date(closest) - new Date(requestedDate))
            ? current
            : closest;
    }, availableDates[0]);

    // Return ALL records matching the nearest date
    return await db.aggregate_data
        .where("aggregate_date")
        .equals(nearestDate)
        .toArray();
};

window.getUniqueAggregateDates = async function () {
    const uniqueDates = await db.aggregate_data
        .orderBy("aggregate_date")
        .uniqueKeys();

    return uniqueDates.filter(Boolean);
};