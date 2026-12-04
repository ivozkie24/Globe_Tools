<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="ie=edge">
    <title>Document</title>
    <meta name="csrf-token" content="{{ csrf_token() }}">
    @vite(['resources/css/app.css'])
</head>

<body>
    <section class="dropDownSection">
        <h1>CS MONITORING TOOL</h1>
        <h4>Convert your csv file into graphs <span class="highlightSpan">INSTANTLY!<span></h4>
        <div class="dropDownArea">
            <img class="dropDownImage" src="{{ asset('images/icons/document.png') }}" alt="">
            <h4>Drop Your Daily CS Score Here!!!</h4>
            <p>Accepts .csv file</p>
        </div>
    </section>
    <section class="graphsSection">
        <div>
            <h4>Good And Bad Samples</h4>
            <input class="samplesStartDateInput" type="date">
            <input class="samplesEndDateInput" type="date">
            <select class="sampleNetworkSelect">
                <option value="" disabled selected>Select Network</option>
                <option value="Globe">Globe</option>
                <option value="Smart">Smart</option>
                <option value="DITO">DITO</option>
            </select>
            <select class="sampleTechSelect">
                <option value="" disabled selected>Select Tech Type</option>
                <option value="lte">lte</option>
                <option value="5g">5g</option>
                <option value="cellular">cellular</option>
            </select>
        </div>
        <div class="sampleGraphContainer">
            <canvas class="sampleGraph"></canvas>
        </div>
    </section>
    <section class="consistencyGraphs">
        <div class="consistencyGraphContainer">
            <canvas class="consistencyGraph"></canvas>
        </div>
        <div>
            <h4>Consistency Scores</h4>
            <input class="consistencyStartDateInput" type="date">
            <input class="consistencyEndDateInput" type="date">
            <select class="consistencyTechSelect">
                <option value="" disabled selected>Select Tech Type</option>
                <option value="lte">lte</option>
                <option value="5g">5g</option>
                <option value="cellular">cellular</option>
            </select>
        </div>
    </section>
    <section class="consistencyComparisonSection">
        <div>
            <h4>Consistency Comparison</h4>
            <input class="consCompDateInput" type="date">
        </div>
        <div class="consComGraphContainer">
            <div class="consComCard">
                <h5>Smart</h5>
                <p>Increased by 25%</p>
                <canvas class="consCompGraph"></canvas>
            </div>
            <div class="consComCard">
                <h5>Smart</h5>
                <p>Increased by 25%</p>
                <canvas class="consCompGraph"></canvas>
            </div>
            <div class="consComCard">
                <h5>Smart</h5>
                <p>Increased by 25%</p>
                <canvas class="consCompGraph"></canvas>
            </div>
        </div>
    </section>
</body>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script>
    document.addEventListener("DOMContentLoaded", pageInit)

    async function pageInit() {
        const lastDbUpdate = @json($lastDbUpdate);
        const idbLastUpdate = getLastUpdate();

        if(lastDbUpdate === idbLastUpdate){
            console.log('matched')
            return
        }

        const newUpdates = await getNewUpdateFromDB(idbLastUpdate)
        const test = await storeAggregateData(newUpdates.data)
        setLastUpdate(newUpdates.latestDate)

        dropAreaInit()
    }

    async function getNewUpdateFromDB(date) {
        const response = await fetch('/get/updates', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
            },

            body: JSON.stringify({
                lastUpdate: date
            })
        })

        return await response.json()
    }

    // async function updateDatabase() {
    //     const response = await fetch('/data/store', {
    //         method: 'POST',

    //         headers: {
    //             'Content-Type': 'application/json',
    //             'Accept': 'application/json',
    //             'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
    //         },
    //         body: JSON.stringify({
    //             data: groupByAggregateDateAsArray(rows)
    //         })
    //     })

    //     const resultTest = await response.json()

    //     console.log(resultTest)
    // }


    rows = []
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

    function dropAreaInit() {
        const dropArea = document.querySelector(".dropDownArea");

        const active = () => dropArea.classList.add("dragOver")

        const inactive = () => dropArea.classList.remove("dragOver")

        const prevents = (e) => e.preventDefault();

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
            dropArea.addEventListener(eventName, prevents)
        });

        ['dragenter', 'dragover'].forEach((eventName) => {
            dropArea.addEventListener(eventName, active)
        });

        ['dragleave', 'drop'].forEach((eventName) => {
            dropArea.addEventListener(eventName, inactive)
        });

        dropArea.addEventListener('drop', handleDrop)
    }

    const handleDrop = async (e) => {
        const dt = e.dataTransfer
        const files = dt.files
        const file = await files[0]
        const rawText = await file.text()
        const unFilteredRows = rawText
            .trim()
            .split(/\r?\n/)
            .filter((line) => line.trim() !== "")
            .map(parseCSVLine);

        unFilteredRows.shift();

        unFilteredRows.filter((row) => row[9] !== "").forEach((row) => {
            const goodSample = (row[4] * row[9]) / 100;
            const badSample = row[4] - goodSample;

            const rowData = {
                provider: row[0],
                aggregate_date: row[2],
                sample_count: row[4],
                technology: row[6],
                consistency: row[9],
                good_sample: goodSample,
                bad_sample: badSample,
            }
            rows.push(rowData)
        })

        updateSampleGraph()
        updateConsistencyGraph()
        updateConsCompGraph()

        console.log(rows)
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
                    inQuotes = !inQuotes; // Toggle inside/outside quotes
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

    function buildValidDate(year, monthIndex, day) {
        if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
        const d = new Date(year, monthIndex, day);
        if (d.getFullYear() !== year || d.getMonth() !== monthIndex || d.getDate() !== day) {
            return null;
        }
        return d;
    }

    window.formatDate = function(dateInput, options = {}) {
        if (!dateInput && dateInput !== 0) return '';

        if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
            const yy = String(dateInput.getFullYear());
            const mm = String(dateInput.getMonth() + 1).padStart(2, '0');
            const dd = String(dateInput.getDate()).padStart(2, '0');
            return `${yy}-${mm}-${dd}`;
        }

        const raw = String(dateInput).trim();
        if (!raw) return '';

        // 1. YYYY-MM-DD or YYYY/MM/DD (with optional timestamp)
        let match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/.exec(raw);
        if (match) {
            const year = parseInt(match[1], 10);
            const month = parseInt(match[2], 10);
            const day = parseInt(match[3], 10);
            if (buildValidDate(year, month - 1, day)) {
                return `${String(year).padStart(2, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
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
                return `${(match[3])}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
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
                return `${(match[3])}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            }
        }

        // 4. Numeric slashes or dashes: MM/DD/YYYY, DD/MM/YYYY, YY-MM-DD, etc.
        match = /^(\d{1,4})[-/](\d{1,2})[-/](\d{1,4})$/.exec(raw);
        if (match) {
            const a = parseInt(match[1], 10);
            const b = parseInt(match[2], 10);
            const c = parseInt(match[3], 10);

            // If first part is 2 or 4 digits and third part looks like day (1..31) with middle as month (1..12)
            if (match[1].length >= 2 && b >= 1 && b <= 12 && c >= 1 && c <= 31 && a > 31) {
                const fullYear = match[1].length === 2 ? (a <= 69 ? 2000 + a : 1900 + a) : a;
                if (buildValidDate(fullYear, b - 1, c)) {
                    return `${(match[1])}-${String(b).padStart(2, '0')}-${String(c).padStart(2, '0')}`;
                }
            }

            // Otherwise treat as MM/DD/YY(YY) or DD/MM/YY(YY)
            let dayFirst = Boolean(options.dayFirst);
            if (a > 12 && b <= 12) dayFirst = true;
            if (b > 12 && a <= 12) dayFirst = false;

            const day = dayFirst ? a : b;
            const month = dayFirst ? b : a;
            const fullYear = match[3].length === 2 ? (c <= 69 ? 2000 + c : 1900 + c) : c;

            if (buildValidDate(fullYear, month - 1, day)) {
                return `${(match[3])}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            }
        }

        // 5. Fallback native Date parser
        const fallback = new Date(raw);
        if (!Number.isNaN(fallback.getTime())) {
            const yy = String(fallback.getFullYear());
            const mm = String(fallback.getMonth() + 1).padStart(2, '0');
            const dd = String(fallback.getDate()).padStart(2, '0');
            return `${yy}-${mm}-${dd}`;
        }

        return raw;
    };

    window.groupByAggregateDateAsArray = function(items, options = {}) {
        const map = new Map();

        for (const item of items) {
            const key = window.formatDate(item.aggregate_date, options);
            if (!map.has(key)) {
                map.set(key, {
                    aggregate_date: key,
                    items: []
                });
            }
            map.get(key).items.push(item);
        }

        return Array.from(map.values());
    };
</script>
@vite(['resources/js/badAndGoodSample.js'])
@vite(['resources/js/consistency.js'])
@vite(['resources/js/consistencyComparison.js'])
@vite(['resources/js/indexdb.js'])

</html>
