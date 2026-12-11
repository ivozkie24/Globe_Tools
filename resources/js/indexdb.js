import Dexie from "dexie";

export const aggregateDB = new Dexie("aggregateDb");

aggregateDB.version(1).stores({
    aggregate_data: "id, aggregate_date",
});

export async function getOldestAggregateDate() {
    const oldestRow = await aggregateDB.aggregate_data
        .orderBy("aggregate_date")
        .filter((row) => Boolean(row.aggregate_date))
        .first();

    return oldestRow ? oldestRow.aggregate_date : null;
}

export async function getNewestAggregateDate() {
    const newestRow = await aggregateDB.aggregate_data
        .orderBy("aggregate_date")
        .reverse()
        .filter((row) => Boolean(row.aggregate_date))
        .first();

    return newestRow ? newestRow.aggregate_date : null;
}

export function setLastUpdate(date) {
    const value = date instanceof Date ? date.toISOString() : String(date);
    window.localStorage.setItem("indexDBLastUpdate", value);
    return true;
}

export function getLastUpdate() {
    return window.localStorage.getItem("indexDBLastUpdate") ?? null;
}

export async function storeAggregateData(data) {
    const records = Array.isArray(data) ? data : [data];
    if (records.length === 0) {
        return false;
    }

    await aggregateDB.aggregate_data.bulkPut(records);
    return true;
}

export async function getMissingDates(dates) {
    if (!Array.isArray(dates) || dates.length === 0) {
        return [];
    }

    const uniqueDates = [...new Set(dates.filter(Boolean))];
    if (uniqueDates.length === 0) {
        return [];
    }

    const existingRows = await aggregateDB.aggregate_data
        .where("aggregate_date")
        .anyOf(uniqueDates)
        .toArray();

    const existingDateSet = new Set(
        existingRows.map((row) => row.aggregate_date)
    );

    return uniqueDates.filter((date) => !existingDateSet.has(date));
}

export async function getAggregateDateRange(startDate, endDate) {
    if (!startDate || !endDate) {
        return [];
    }

    const start =
        startDate instanceof Date
            ? startDate.toISOString().slice(0, 10)
            : String(startDate);

    const end =
        endDate instanceof Date
            ? endDate.toISOString().slice(0, 10)
            : String(endDate);

    if (start > end) {
        throw new Error("Start date must be before or equal to end date.");
    }

    const rows = await aggregateDB.aggregate_data
        .orderBy("aggregate_date")
        .toArray();

    if (rows.length === 0) {
        return [];
    }

    const validRows = rows.filter((row) => row.aggregate_date);
    if (validRows.length === 0) {
        return [];
    }

    const oldestDate = validRows[0].aggregate_date;
    const newestDate = validRows[validRows.length - 1].aggregate_date;

    let adjustedStart = start;
    let adjustedEnd = end;

    if (adjustedStart < oldestDate) {
        adjustedStart = oldestDate;
    }

    if (adjustedEnd > newestDate) {
        adjustedEnd = newestDate;
    }

    if (!validRows.some((row) => row.aggregate_date === adjustedStart)) {
        adjustedStart =
            validRows
                .filter((row) => row.aggregate_date >= adjustedStart)
                .map((row) => row.aggregate_date)[0] ?? newestDate;
    }

    if (!validRows.some((row) => row.aggregate_date === adjustedEnd)) {
        adjustedEnd =
            validRows
                .filter((row) => row.aggregate_date <= adjustedEnd)
                .map((row) => row.aggregate_date)
                .pop() ?? oldestDate;
    }

    return validRows.filter(
        (row) =>
            row.aggregate_date >= adjustedStart &&
            row.aggregate_date <= adjustedEnd
    );
}

export async function getAggregateByDate(date) {
    if (!date) return [];

    const requestedDate =
        date instanceof Date ? date.toISOString().slice(0, 10) : String(date);

    const nearestRow = await aggregateDB.aggregate_data
        .orderBy("aggregate_date")
        .toArray();

    if (nearestRow.length === 0) return [];

    const availableDates = [
        ...new Set(
            nearestRow.map((row) => row.aggregate_date).filter(Boolean)
        ),
    ];

    const nearestDate = availableDates.reduce((closest, current) => {
        return Math.abs(new Date(current) - new Date(requestedDate)) <
            Math.abs(new Date(closest) - new Date(requestedDate))
            ? current
            : closest;
    }, availableDates[0]);

    return await aggregateDB.aggregate_data
        .where("aggregate_date")
        .equals(nearestDate)
        .toArray();
}

export async function getUniqueAggregateDates() {
    const uniqueDates = await aggregateDB.aggregate_data
        .orderBy("aggregate_date")
        .uniqueKeys();

    return uniqueDates.filter(Boolean);
}

export async function getAggregateByDates(dates) {
    if (!Array.isArray(dates) || dates.length === 0) {
        return [];
    }

    const uniqueDates = [...new Set(dates.filter(Boolean))];
    if (uniqueDates.length === 0) {
        return [];
    }

    return await aggregateDB.aggregate_data
        .where("aggregate_date")
        .anyOf(uniqueDates)
        .toArray();
}
