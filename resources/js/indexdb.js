const request = window.indexedDB.open('aggregateDb', 1)

request.onupgradeneeded = (event) => {
    const db = event.target.result;
    db.createObjectStore("aggregate_data", {
        keyPath: "id"
    })
}

request.onsuccess = (event) => {
    window.aggregateDB = event.target.result;
}

window.setLastUpdate = function(date) {
    window.localStorage.setItem('indexDBLastUpdate', date)
    return true
}

window.getLastUpdate = function() {
    return window.localStorage.getItem('indexDBLastUpdate') ?? null
}

window.storeAggregateData = function (data) {
    return new Promise((resolve, reject) => {
        if (!window.aggregateDB) {
            reject(new Error("aggregateDB is not initialized yet."));
            return;
        }

        const transaction = window.aggregateDB.transaction(["aggregate_data"], "readwrite");
        const objectStore = transaction.objectStore("aggregate_data");

        const records = Array.isArray(data) ? data : [data];
        for (const item of records) {
            objectStore.put(item);
        }

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error("Transaction aborted."));
    });
};

