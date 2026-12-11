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
    <nav class="sideNav wrappers">
        <h4>Globe Tools</h4>
        <label for="">Add new Data</label>
        <div class="dropDownArea">
            <img class="dropDownImage" src="{{ asset('images/icons/document.png') }}" alt="">
            <h6>Drop Your Daily CS Score Here!!!</h6>
            <p>Accepts .csv file</p>
        </div>
    </nav>
    <div class="graph1Wrapper wrappers graphWrappers">
        <h5>Good And Bad Samples</h5>
        <div class="filterContainer">
            <button class="expandBtn"><img src="{{ asset('images/icons/expand.png') }}" alt="" title="Expand"></button>
            <button class="filterBtn"><img src="{{ asset('/images/icons/filter.png') }}" alt="" title="Filter"></button>
            <div class="filterModal">
                <div>
                    <label for="samplesStartDateInput">Start Date</label>
                    <input class="samplesStartDateInput custom-date" id="samplesStartDateInput" type="date">
                </div>
                <div>
                    <label for="samplesEndDateInput">End Date</label>
                    <input class="samplesEndDateInput custom-date" id="samplesEndDateInput" type="date">
                </div>
                <div>
                    <label for="sampleNetworkSelect">Network</label>
                    <select class="sampleNetworkSelect" id="sampleNetworkSelect">
                        <option value="" disabled selected>Select Network</option>
                        <option value="Globe">Globe</option>
                        <option value="Smart">Smart</option>
                        <option value="DITO">DITO</option>
                    </select>
                </div>
                <div>
                    <label for="sampleTechSelect">Technology</label>
                    <select class="sampleTechSelect" id="sampleTechSelect">
                        <option value="" disabled selected>Select Tech Type</option>
                        <option value="lte">lte</option>
                        <option value="5g">5g</option>
                        <option value="cellular">cellular</option>
                    </select>
                </div>
            </div>
        </div>
        <canvas class="sampleGraph graph"></canvas>
    </div>
    <div class="graph2Wrapper wrappers graphWrappers">
        <h5>Consistency Scores</h5>
        <div class="filterContainer">
            <button class="expandBtn"><img src="{{ asset('images/icons/expand.png') }}" alt="" title="Expand"></button>
            <button class="filterBtn consistencyFilterBtn"><img src="{{ asset('/images/icons/filter.png') }}" alt="" title="Filter"></button>
            <div class="filterModal consistencyFilterWrapper">
                <div>
                    <label for="consistencyStartDateInput">Start Date</label>
                    <input class="consistencyStartDateInput custom-date" id="consistencyStartDateInput" type="date">
                </div>
                <div>
                    <label for="consistencyEndDateInput">End Date</label>
                    <input class="consistencyEndDateInput custom-date" id="consistencyEndDateInput" type="date">
                </div>
                <div>
                    <label for="consistencyTechSelect">Technology</label>
                    <select class="consistencyTechSelect" id="consistencyTechSelect">
                        <option value="" disabled selected>Select Tech Type</option>
                        <option value="lte">lte</option>
                        <option value="5g">5g</option>
                        <option value="cellular">cellular</option>
                    </select>
                </div>
            </div>
        </div>
        <canvas class="consistencyGraph graph"></canvas>
    </div>
    <div class="graph345Wrapper graphWrappers">
        <h5>Last Week Consistency Comparison</h5>
        <div class="filterContainer">
            <button class="expandBtn"><img src="{{ asset('images/icons/expand.png') }}" alt="" title="Expand"></button>
            <button class="filterBtn"><img src="{{ asset('/images/icons/filter.png') }}" alt="" title="Filter"></button>
            <div class="filterModal consCompWrapper">
                <label for="consCompDateInput">Date</label>
                <input class="consCompDateInput custom-date" id="consCompDateInput" type="date">
            </div>
        </div>
        <div class="graph3Wrapper">
            <canvas class="graph consCompGraph"></canvas>
        </div>
        <div class="graph4Wrapper">
            <canvas class=" graph consCompGraph"></canvas>
        </div>
        <div class="graph5Wrapper">
            <canvas class="graph consCompGraph"></canvas>
        </div>
    </div>
    <div class="fullScreenViewModal">
        <div class="graphFullScreenViewContainer">
            <h4>Good Sample Graph</h4>
            <div class="exportDiv">
                <button class="exportBtn">Export</button>
                <p>Selected Dates</p>
            </div>
            <button class="closeBtn">X</button>
            <div class="fullScreenCanvasWrapper">
                <canvas></canvas>
            </div>
        </div>
    </div>
</body>
@vite([
    'resources/css/app.css',
    'resources/js/indexdb.js',
    'resources/js/badAndGoodSample.js',
    'resources/js/consistency.js',
    'resources/js/consistencyComparison.js',
    'resources/js/flatpickr.js',
])
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script>
    document.addEventListener("DOMContentLoaded", pageInit)

    async function pageInit() {
        const lastDbUpdate = @json($lastDbUpdate);
        const idbLastUpdate = getLastUpdate();

        if(lastDbUpdate != idbLastUpdate){
            const newUpdates = await getNewUpdateFromDB(idbLastUpdate)
            if(storeAggregateData(newUpdates.data))
                setLastUpdate(newUpdates.latestDate)
        }

        dropAreaInit()
        setTimeout(function() {
            updateSampleGraph()
            updateConsistencyGraph()
            updateConsCompGraph()
        }, 100)

        filterInit()
        expandInit()
    }

    function filterInit() {
        const filterButtons = document.querySelectorAll('.filterBtn');

        filterButtons.forEach((btn) => {
            btn.addEventListener('click', (event) => {
                event.stopPropagation();

                // Finds the wrapping card/container even if the user clicks the <img> inside the button
                const wrapper = btn.closest('.graph2Wrapper, .filterContainer');
                const filterModal = wrapper ? wrapper.querySelector('.filterModal') : null;

                if (!filterModal) {
                    console.warn('Could not find .filterModal for button:', btn);
                    return;
                }

                // Close other open filter modals first (optional)
                document.querySelectorAll('.filterModal.openFilter').forEach((openModal) => {
                    if (openModal !== filterModal) {
                        openModal.classList.remove('openFilter');
                    }
                });

                filterModal.classList.toggle('openFilter');
            });
        });

        // Close all filter modals when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.filterModal') && !e.target.closest('.filterBtn')) {
                document.querySelectorAll('.filterModal.openFilter').forEach((openModal) => {
                    openModal.classList.remove('openFilter');
                });
            }
        });
    }

    function expandInit() {
        const expandGABBtn = document.querySelectorAll('.expandBtn')[0]
        expandGABBtn.addEventListener('click', showBADExpandGraph(true))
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

    async function uploadNewDatesToDB(data) {
        const response = await fetch('/upload/aggregate_data', {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"').content,
            },

            body: JSON.stringify({
                data: data
            })
        })

        return await response.json()
    }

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

        const unFilteredRows = await removeUnnecessaryChar(rawText)
        unFilteredRows.shift();
        rows = await removeUnnecessaryData(unFilteredRows);

        const groupedByDate = await groupByAggregateDateAsArray(rows);
        const allDates = groupedByDate.map((e) => e.aggregate_date);
        const missingDates = await getMissingDates(allDates);

        const missingDateSet = new Set(missingDates);
        const preparedData = groupedByDate.filter((el) =>
            missingDateSet.has(el.aggregate_date)
        );

        const result = await uploadNewDatesToDB(preparedData)

        if(result.status != 200) {
            console.log("Error Looks like The server got issue saving the data")
        }

        const filteredData = result.data.map((item) => ({
            ...item,
            aggregate_date: item.aggregate_date ? item.aggregate_date.slice(0, 10) : item.aggregate_date,
        }));

        await storeAggregateData(filteredData)
        setLastUpdate(result.latestUpdate)
    }

    async function removeUnnecessaryData(text) {
        data = await text.filter((row) => row[9] !== "").map((row) => {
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
            return rowData
        })

        return data
    } 

    async function removeUnnecessaryChar(text) {
        const data = await text
            .trim()
            .split(/\r?\n/)
            .filter((line) => line.trim() !== "")
            .map(parseCSVLine);
        return data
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
</html>
