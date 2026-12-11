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
        <div class="noDataLabel sampleNoData">No data available</div>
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
        <div class="noDataLabel consistencyNoData">No data available</div>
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
        <div class="noDataLabel consCompNoData">No data available</div>
    </div>
    <div class="fullScreenViewModal">
        <div class="graphFullScreenViewContainer">
            <h4>Good Sample Graph</h4>
            <div class="exportDiv">
                <button class="exportBtn">Export</button>
                <p>Selected Dates</p>
            </div>
            <div class="fullScreenActions">
                <div class="filterContainer fullScreenFilterContainer">
                    <button class="filterBtn fullScreenFilterBtn"><img src="{{ asset('/images/icons/filter.png') }}" alt="" title="Filter"></button>
                    <div class="filterModal fullScreenFilterModal">
                        <div class="expandedFilterGroup expandedSampleFilter">
                            <div>
                                <label for="expSamplesStartDateInput">Start Date</label>
                                <input class="expSamplesStartDateInput custom-date" id="expSamplesStartDateInput" type="date">
                            </div>
                            <div>
                                <label for="expSamplesEndDateInput">End Date</label>
                                <input class="expSamplesEndDateInput custom-date" id="expSamplesEndDateInput" type="date">
                            </div>
                            <div>
                                <label for="expSampleNetworkSelect">Network</label>
                                <select class="expSampleNetworkSelect" id="expSampleNetworkSelect">
                                    <option value="" disabled selected>Select Network</option>
                                    <option value="Globe">Globe</option>
                                    <option value="Smart">Smart</option>
                                    <option value="DITO">DITO</option>
                                </select>
                            </div>
                            <div>
                                <label for="expSampleTechSelect">Technology</label>
                                <select class="expSampleTechSelect" id="expSampleTechSelect">
                                    <option value="" disabled selected>Select Tech Type</option>
                                    <option value="lte">lte</option>
                                    <option value="5g">5g</option>
                                    <option value="cellular">cellular</option>
                                </select>
                            </div>
                        </div>

                        <div class="expandedFilterGroup expandedConsistencyFilter">
                            <div>
                                <label for="expConsistencyStartDateInput">Start Date</label>
                                <input class="expConsistencyStartDateInput custom-date" id="expConsistencyStartDateInput" type="date">
                            </div>
                            <div>
                                <label for="expConsistencyEndDateInput">End Date</label>
                                <input class="expConsistencyEndDateInput custom-date" id="expConsistencyEndDateInput" type="date">
                            </div>
                            <div>
                                <label for="expConsistencyTechSelect">Technology</label>
                                <select class="expConsistencyTechSelect" id="expConsistencyTechSelect">
                                    <option value="" disabled selected>Select Tech Type</option>
                                    <option value="lte">lte</option>
                                    <option value="5g">5g</option>
                                    <option value="cellular">cellular</option>
                                </select>
                            </div>
                        </div>

                        <div class="expandedFilterGroup expandedConsCompFilter">
                            <div>
                                <label for="expConsCompDateInput">Date</label>
                                <input class="expConsCompDateInput custom-date" id="expConsCompDateInput" type="date">
                            </div>
                        </div>
                    </div>
                </div>
                <button class="closeBtn">X</button>
            </div>
            <div class="fullScreenCanvasWrapper"></div>
        </div>
    </div>

    <div class="importPreviewModal">
        <div class="importPreviewContainer">
            <div class="importPreviewHeader">
                <div>
                    <h4>Import Preview</h4>
                    <small class="importPreviewFileName">CSV File</small>
                </div>
                <button class="closeBtn importCloseBtn">X</button>
            </div>
            <p class="importPreviewDatesInfo">Detecting dates...</p>
            <div class="importStatsGrid">
                <div class="importStatCard statNew">
                    <small>New</small>
                    <h4 class="importNewCount">0</h4>
                </div>
                <div class="importStatCard statModified">
                    <small>Modified</small>
                    <h4 class="importModifiedCount">0</h4>
                </div>
                <div class="importStatCard statUnchanged">
                    <small>Unchanged</small>
                    <h4 class="importUnchangedCount">0</h4>
                </div>
            </div>
            <div class="importPreviewTableWrapper">
                <table class="importPreviewTable">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Status</th>
                            <th>New</th>
                            <th>Modified</th>
                            <th>Unchanged</th>
                        </tr>
                    </thead>
                    <tbody class="importPreviewTableBody"></tbody>
                </table>
            </div>
            <div class="importPreviewActions">
                <button class="cancelImportBtn">Cancel</button>
                <button class="confirmImportBtn">Import</button>
            </div>
        </div>
    </div>

    <script>
        window.lastDbUpdate = @json($lastDbUpdate);
    </script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    @vite(['resources/js/app.js'])
</body>
</html>
