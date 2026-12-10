import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.min.css";

import "flatpickr/dist/themes/material_blue.css";

document.addEventListener("DOMContentLoaded", async () => {

    const dates = await getUniqueAggregateDates();

    flatpickr(".custom-date", {
        dateFormat: "Y-m-d",
        altInput: true,
        altFormat: "F j, Y",
        allowInput: true,

        onDayCreate: function(dObj, dStr, fp, dayElem) {

            const date = fp.formatDate(dayElem.dateObj, "Y-m-d");

            if (dates.includes(date)) {
                dayElem.classList.add("date-green");            
            }
        }
    });
});