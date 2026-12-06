const dateInput = document.querySelector('.consCompDateInput')
const graphsContainer = document.querySelectorAll('.consCompGraph')
let graphs = []

dateInput.value = '2026-11-15'

dateInput.addEventListener('change', (event) => updateConsCompGraph())

window.updateConsCompGraph = function() {
  const inputDate = dateInput.value

  if(!inputDate)
    return

  const selectedDate = formatDate(inputDate)
  const lastWeekDate = getLastWeekSameDay(selectedDate)
  const groupedByDate = groupByAggregateDateAsArray(rows);


  const selectedData = groupedByDate.find((el) => el.aggregate_date == selectedDate)
  const lastWeekData = groupedByDate.find((el) => el.aggregate_date == lastWeekDate)
  
  if(!lastWeekData)
    return

  const lteData = selectedData.items.filter((el) => el.technology === "lte").map((el) => el.consistency)
  const nrData = selectedData.items.filter((el) => el.technology == "5g").map((el) => el.consistency)
  const cellular = selectedData.items.filter((el) => el.technology == "cellular").map((el) => el.consistency)
  
  const oldLteData = lastWeekData.items.filter((el) => el.technology === "lte").map((el) => el.consistency)
  const oldNrData = lastWeekData.items.filter((el) => el.technology === "5g").map((el) => el.consistency)
  const oldCellularData = lastWeekData.items.filter((el) => el.technology === "cellular").map((el) => el.consistency)

  createGraph(0, 'Cellular', selectedDate, lastWeekDate, cellular, oldCellularData)
  createGraph(1, 'lte', selectedDate, lastWeekDate, nrData, oldNrData)
  createGraph(2, '5g', selectedDate, lastWeekDate, lteData, oldLteData)
}

function getLastWeekSameDay(yyMmDd) {
  const [yy, mm, dd] = yyMmDd.split("-").map(Number);
  const year = yy;

  const date = new Date(year, mm - 1, dd);
  date.setDate(date.getDate() - 7);

  const outYY = String(date.getFullYear());
  const outMM = String(date.getMonth() + 1).padStart(2, "0");
  const outDD = String(date.getDate()).padStart(2, "0");

  return `${outYY}-${outMM}-${outDD}`;
}

function createGraph(index, title, selectedDate, lastWeekDate, cellular, oldCellularData) {
  const ctx = graphsContainer[index]

  if(graphs[index])
    graphs[index].destroy()

  graphs[index] = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ['Smart', 'Globe', 'DITO'],
      datasets: [
        {
          label: lastWeekDate ,
          data: oldCellularData,
          backgroundColor: "#f59e0b",
        },
        {
          label: selectedDate, 
          data: cellular,
          backgroundColor: "#2563eb",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
        },
      },
      plugins: {
        title: {
          display: true,
          text: title,
          align: "center",
          font: {
            size: 16,
            weight: "bold",
          },
        },
      },
    },
  });
}

