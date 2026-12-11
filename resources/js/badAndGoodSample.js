const samplesStartDateInput = document.querySelector('.samplesStartDateInput')
const samplesEndDateInput = document.querySelector('.samplesEndDateInput')
const sampleTechSelect = document.querySelector('.sampleTechSelect')
const sampleNetworkSelect = document.querySelector('.sampleNetworkSelect')

samplesStartDateInput.value = await getOldestAggregateDate()
samplesEndDateInput.value = await getNewestAggregateDate()
sampleTechSelect.value = 'lte'
sampleNetworkSelect.value = 'Globe'

let sampleGraph

samplesStartDateInput.addEventListener('change', (event) => {
    updateSampleGraph()
});

samplesEndDateInput.addEventListener('change', (event) => {
    updateSampleGraph()
});

sampleTechSelect.addEventListener('change', (event) => {
    updateSampleGraph()
});

sampleNetworkSelect.addEventListener('change', (event) => {
    updateSampleGraph()
});

window.updateSampleGraph = function() {
    const startDate = formatDate(samplesStartDateInput.value);    
    const endDate = formatDate(samplesEndDateInput.value);    
    const network = sampleNetworkSelect.value
    const tech = sampleTechSelect.value

    if(!startDate || !endDate || !network || !tech)
        return

    calcGoodAndBad(startDate, endDate, network, tech)
}

async function calcGoodAndBad(startDate, endDate, network, tech) {

    const provider = network.toLowerCase();
    const technology = tech.toLowerCase();

    const collectedData = await getAggregateDateRange(startDate, endDate)

    const groupedByDate = groupByAggregateDateAsArray(collectedData);

    const indexOfStartDate = groupedByDate.findIndex((el) => el.aggregate_date == startDate)
    const indexOfEndDate = groupedByDate.findIndex((el) => el.aggregate_date == endDate)
    const slicedDates = groupedByDate.slice(indexOfStartDate, indexOfEndDate + 1)
    
    const filteredData = slicedDates.map((el) => {
        const samples = el.items.filter((item) =>
            item.provider.toLowerCase() === provider &&
            item.technology.toLowerCase() === technology
        );

        return {
            date: el.aggregate_date,
            good: samples.reduce((sum, item) => sum + Number(item.good_sample), 0),
            bad: samples.reduce((sum, item) => sum + Number(item.bad_sample), 0)
        };
    });

    const dates = filteredData.map(el => el.date);
    
    const goodSamples = filteredData.map(el => el.good);
    const badSamples = filteredData.map(el => el.bad);

    renderSampleGraphs(dates, goodSamples, badSamples);
}

function renderSampleGraphs(labels, goodSamples, badSamples) {
    const ctx = document.querySelector(".sampleGraph");

    if(sampleGraph) {
        sampleGraph.destroy() 
    }

    sampleGraph = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    type: 'line',
                    label: 'Good Samples',
                    data: goodSamples,
                    tension: 0.1,
                    yAxisID: "y1",
                    // backgroundColor: 'skyblue',
                    // borderColor: 'blue',
                },
                {
                    label: 'Bad Samples',
                    data: badSamples,
                    borderwidth: 1,
                    yAxisID: "y",
                    // backgroundColor: 'orange',
                },
            ],
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    })
}

window.showBADExpandGraph = async function(isOpen) {
    const graphFullScreenContainer = document.querySelector('.graphFullScreenViewContainer')

    if(!isOpen){
        graphFullScreenContainer.style.display = 'none'
        return
    }

    graphFullScreenContainer.style.display = 'grid'

    graphFullScreenContainer.querySelector('h4').textContent = 'Good and Bad Graph'
}