const conStartDateInput = document.querySelector('.consistencyStartDateInput')
const conEndDateInput = document.querySelector('.consistencyEndDateInput')
const conTechSelect = document.querySelector('.consistencyTechSelect')
let consistencyGraphs

conStartDateInput.value = await getOldestAggregateDate()
conEndDateInput.value = await getNewestAggregateDate()
conTechSelect.value = 'lte'

conStartDateInput.addEventListener('change', (event) => updateConsistencyGraph())
conEndDateInput.addEventListener('change', (event) => updateConsistencyGraph())
conTechSelect.addEventListener('change', (event) => updateConsistencyGraph())

window.updateConsistencyGraph = function() {
    const startDate = conStartDateInput.value
    const endDate = conEndDateInput.value
    const tech = conTechSelect.value

    if(!startDate || !endDate || !tech)
        return

    const filteredStartDate = formatDate(startDate);    
    const filteredEndDate = formatDate(endDate); 
    
    filterConsistency(filteredStartDate, filteredEndDate, tech)
}

async function filterConsistency(startDate, endDate, tech) {
    const dataRange = await getAggregateDateRange(startDate, endDate);

    const groupedByDate = groupByAggregateDateAsArray(dataRange);

    const start = groupedByDate.findIndex((el) => el.aggregate_date == startDate)
    const end = groupedByDate.findIndex((el) => el.aggregate_date == endDate)
    
    const sliceDates = groupedByDate.slice(start, end + 1)

    const filteredData = sliceDates.map((el) => {
        return {
            aggregate_date: el.aggregate_date,
            items: el.items
                .filter(item =>
                    item.technology.toLowerCase() === tech.toLowerCase()
                )
                .map(item => ({
                    provider: item.provider,
                    technology: item.technology,
                    consistency: item.consistency
                }))
        };
    });

    const dates = filteredData.map((el) => el.aggregate_date)
    const consistencies = filteredData.map((el) => {return el.items.map((item) => item.consistency)})
    const smart = consistencies.map((el) => el[0])
    const globe = consistencies.map((el) => el[1])
    const dito = consistencies.map((el) => el[2])

    renderConsistencyGraphs(dates, globe, smart, dito)
}

function renderConsistencyGraphs(labels, globe, smart, dito) {
    const ctx = document.querySelector(".consistencyGraph");

    if(consistencyGraphs) {
        consistencyGraphs.destroy() 
    }

    consistencyGraphs = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    type: 'line',
                    label: 'Globe',
                    data: globe,
                    tension: 0.1,
                    // backgroundColor: 'skyblue',
                    // borderColor: 'blue'
                },
                {
                    type: 'line',
                    label: 'Smart',
                    data: smart,
                    tension: 0.1,
                    // backgroundColor: 'yellowgreen',
                    // borderColor: 'green'
                },
                {
                    type: 'line',
                    label: 'DITO',
                    data: dito,
                    tension: 0.1,
                    // backgroundColor: 'pink',
                    // borderColor: 'red'
                }
            ],
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: false
                }
            }
        }
    })
}