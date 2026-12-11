import { getMissingDates, setLastUpdate, storeAggregateData } from "./indexdb.js";

const MONTH_MAP = {
    jan: 0,
    january: 0,
    feb: 1,
    february: 1,
    mar: 2,
    march: 2,
    apr: 3,
    april: 3,
    may: 4,
    jun: 5,
    june: 5,
    jul: 6,
    july: 6,
    aug: 7,
    august: 7,
    sep: 8,
    sept: 8,
    september: 8,
    oct: 9,
    october: 9,
    nov: 10,
    november: 10,
    dec: 11,
    december: 11,
};

function buildValidDate(year, monthIndex, day) {
    if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
    const d = new Date(year, monthIndex, day);
    if (d.getFullYear() !== year || d.getMonth() !== monthIndex || d.getDate() !== day) {
        return null;
    }
    return d;
}

export function formatDate(dateInput, options = {}) {
    if (!dateInput && dateInput !== 0) return "";

    if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
        const yy = String(dateInput.getFullYear());
        const mm = String(dateInput.getMonth() + 1).padStart(2, "0");
        const dd = String(dateInput.getDate()).padStart(2, "0");
        return `${yy}-${mm}-${dd}`;
    }

    const raw = String(dateInput).trim();
    if (!raw) return "";

    // 1. YYYY-MM-DD or YYYY/MM/DD (with optional timestamp)
    let match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/.exec(raw);
    if (match) {
        const year = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        const day = parseInt(match[3], 10);
        if (buildValidDate(year, month - 1, day)) {
            return `${String(year).padStart(2, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        }
    }

    // 2. Month name first: "Nov 11, 2026", "Nov-11-26", "November 11 2026"
    match = /^([A-Za-z]+)[-\s]+(\d{1,2})(?:st|nd|rd|th)?[,\s-]+(\d{2,4})$/.exec(raw);
    if (match && match[1].toLowerCase() in MONTH_MAP) {
        const monthIndex = MONTH_MAP[match[1].toLowerCase()];
        const day = parseInt(match[2], 10);
        const rawYear = parseInt(match[3], 10);
        const fullYear = match[3].length === 2 ? (rawYear <= 69 ? 2000 + rawYear : 1900 + rawYear) : rawYear;
        if (buildValidDate(fullYear, monthIndex, day)) {
            return `${match[3]}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        }
    }

    // 3. Day first with month name: "11 Nov 2026", "11-Nov-26"
    match = /^(\d{1,2})(?:st|nd|rd|th)?[-\s]+([A-Za-z]+)[,\s-]+(\d{2,4})$/.exec(raw);
    if (match && match[2].toLowerCase() in MONTH_MAP) {
        const day = parseInt(match[1], 10);
        const monthIndex = MONTH_MAP[match[2].toLowerCase()];
        const rawYear = parseInt(match[3], 10);
        const fullYear = match[3].length === 2 ? (rawYear <= 69 ? 2000 + rawYear : 1900 + rawYear) : rawYear;
        if (buildValidDate(fullYear, monthIndex, day)) {
            return `${match[3]}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        }
    }

    // 4. Numeric slashes or dashes: MM/DD/YYYY, DD/MM/YYYY, YY-MM-DD, etc.
    match = /^(\d{1,4})[-/](\d{1,2})[-/](\d{1,4})$/.exec(raw);
    if (match) {
        const a = parseInt(match[1], 10);
        const b = parseInt(match[2], 10);
        const c = parseInt(match[3], 10);

        if (match[1].length >= 2 && b >= 1 && b <= 12 && c >= 1 && c <= 31 && a > 31) {
            const fullYear = match[1].length === 2 ? (a <= 69 ? 2000 + a : 1900 + a) : a;
            if (buildValidDate(fullYear, b - 1, c)) {
                return `${match[1]}-${String(b).padStart(2, "0")}-${String(c).padStart(2, "0")}`;
            }
        }

        let dayFirst = Boolean(options.dayFirst);
        if (a > 12 && b <= 12) dayFirst = true;
        if (b > 12 && a <= 12) dayFirst = false;

        const day = dayFirst ? a : b;
        const month = dayFirst ? b : a;
        const fullYear = match[3].length === 2 ? (c <= 69 ? 2000 + c : 1900 + c) : c;

        if (buildValidDate(fullYear, month - 1, day)) {
            return `${match[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        }
    }

    // 5. Fallback native Date parser
    const fallback = new Date(raw);
    if (!Number.isNaN(fallback.getTime())) {
        const yy = String(fallback.getFullYear());
        const mm = String(fallback.getMonth() + 1).padStart(2, "0");
        const dd = String(fallback.getDate()).padStart(2, "0");
        return `${yy}-${mm}-${dd}`;
    }

    return raw;
}

export function groupByAggregateDateAsArray(items, options = {}) {
    const map = new Map();

    for (const item of items) {
        const key = formatDate(item.aggregate_date, options);
        if (!map.has(key)) {
            map.set(key, {
                aggregate_date: key,
                items: [],
            });
        }
        map.get(key).items.push(item);
    }

    return Array.from(map.values());
}

export async function getNewUpdateFromDB(date) {
    const response = await fetch("/get/updates", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-CSRF-TOKEN": document.querySelector('meta[name="csrf-token"]').content,
        },
        body: JSON.stringify({
            lastUpdate: date,
        }),
    });

    return await response.json();
}

export async function uploadNewDatesToDB(data) {
    const response = await fetch("/upload/aggregate_data", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-CSRF-TOKEN": document.querySelector('meta[name="csrf-token"]').content,
        },
        body: JSON.stringify({
            data: data,
        }),
    });

    return await response.json();
}

function parseCSVLine(line) {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === "," && !inQuotes) {
            result.push(current.trim());
            current = "";
        } else {
            current += char;
        }
    }

    result.push(current.trim());
    return result;
}

function removeUnnecessaryChar(text) {
    return text
        .trim()
        .split(/\r?\n/)
        .filter((line) => line.trim() !== "")
        .map(parseCSVLine);
}

function removeUnnecessaryData(text) {
    return text
        .filter((row) => row[9] !== "")
        .map((row) => {
            const goodSample = (row[4] * row[9]) / 100;
            const badSample = row[4] - goodSample;

            return {
                provider: row[0],
                aggregate_date: row[2],
                sample_count: row[4],
                technology: row[6],
                consistency: row[9],
                good_sample: goodSample,
                bad_sample: badSample,
            };
        });
}

export function dropAreaInit(onUploadComplete) {
    const dropArea = document.querySelector(".dropDownArea");
    if (!dropArea) return;

    const active = () => dropArea.classList.add("dragOver");
    const inactive = () => dropArea.classList.remove("dragOver");
    const prevents = (e) => e.preventDefault();

    ["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
        dropArea.addEventListener(eventName, prevents);
    });

    ["dragenter", "dragover"].forEach((eventName) => {
        dropArea.addEventListener(eventName, active);
    });

    ["dragleave", "drop"].forEach((eventName) => {
        dropArea.addEventListener(eventName, inactive);
    });

    dropArea.addEventListener("drop", async (e) => {
        const file = e.dataTransfer.files[0];
        if (!file) return;

        const rawText = await file.text();
        const unFilteredRows = removeUnnecessaryChar(rawText);
        unFilteredRows.shift();

        const rows = removeUnnecessaryData(unFilteredRows);
        const groupedByDate = groupByAggregateDateAsArray(rows);
        const allDates = groupedByDate.map((el) => el.aggregate_date);
        const missingDates = await getMissingDates(allDates);

        const missingDateSet = new Set(missingDates);
        const preparedData = groupedByDate.filter((el) =>
            missingDateSet.has(el.aggregate_date)
        );

        const result = await uploadNewDatesToDB(preparedData);

        if (result.status != 200) {
            console.log("Error Looks like The server got issue saving the data");
            return;
        }

        const filteredData = result.data.map((item) => ({
            ...item,
            aggregate_date: item.aggregate_date ? item.aggregate_date.slice(0, 10) : item.aggregate_date,
        }));

        await storeAggregateData(filteredData);
        setLastUpdate(result.latestUpdate);

        if (onUploadComplete) {
            await onUploadComplete();
        }
    });
}
