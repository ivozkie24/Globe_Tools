const DB_NAME = 'aggregate_date_db';
const DB_VERSION = 3;
const SAMPLES_STORE = 'aggregate_dates';
const META_STORE = 'sync_meta';

let dbInstance = null;

function wrapRequest(request) {
    return new Promise(function (resolve, reject) {
        request.onsuccess = function (event) {
            resolve(event.target.result);
        };
        request.onerror = function (event) {
            reject(event.target.error);
        };
    });
}

function waitTransaction(tx) {
    return new Promise(function (resolve, reject) {
        tx.oncomplete = function () {
            resolve(true);
        };
        tx.onerror = function (event) {
            reject(event.target.error || tx.error);
        };
        tx.onabort = function (event) {
            reject(event.target.error || tx.error || new Error('Transaction aborted'));
        };
    });
}

function normalizeSample(item, fallbackUpdateTime) {
    const row = {
        aggregate_date: String(item.aggregate_date || '').trim(),
        provider: String(item.provider || '').trim(),
        technology: String(item.technology || '').trim().toLowerCase(),
        good_sample: Number(item.good_sample) || 0,
        bad_sample: Number(item.bad_sample) || 0,
        sample_count: Number(item.sample_count) || 0,
        consistency: Number(item.consistency) || 0,
        deleted_at: item.deleted_at || null,
        updated_at: item.updated_at || fallbackUpdateTime || null,
    };

    // Preserve MySQL primary key if provided so upserts match the same row
    if (item.id !== undefined && item.id !== null && item.id !== '') {
        row.id = Number(item.id);
    }

    return row;
}

window.openNetworkDb = async function() {
    if (dbInstance) {
        return dbInstance;
    }

    return new Promise(function (resolve, reject) {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = function (event) {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(SAMPLES_STORE)) {
                const store = db.createObjectStore(SAMPLES_STORE, {
                    keyPath: 'id',
                    autoIncrement: true,
                });

                store.createIndex('by_date', 'aggregate_date', { unique: false });
                store.createIndex('by_provider', 'provider', { unique: false });
                store.createIndex('by_technology', 'technology', { unique: false });
                store.createIndex('by_updated_at', 'updated_at', { unique: false });
                store.createIndex('by_deleted_at', 'deleted_at', { unique: false });
            }

            if (!db.objectStoreNames.contains(META_STORE)) {
                db.createObjectStore(META_STORE, {
                    keyPath: 'key',
                });
            }
        };

        request.onsuccess = function (event) {
            dbInstance = event.target.result;

            dbInstance.onversionchange = function () {
                dbInstance.close();
                dbInstance = null;
            };

            resolve(dbInstance);
        };

        request.onerror = function (event) {
            reject(event.target.error);
        };
    });
}

// Get full metadata object for a dataset key
window.getSyncMeta = async function (metaKey = 'aggregate_dates') {
    const db = await openNetworkDb();
    const tx = db.transaction(META_STORE, 'readonly');
    const store = tx.objectStore(META_STORE);
    return wrapRequest(store.get(metaKey));
}

// Get only the stored lastDateTimeUpdate string (or null if not synced yet)
window.getLocalLastUpdate = async function(metaKey = 'aggregate_dates') {
    const meta = await getSyncMeta(metaKey);
    return meta && meta.lastDateTimeUpdate ? meta.lastDateTimeUpdate : null;
}

// Save/update lastDateTimeUpdate in sync_meta
window.setLastUpdate = async function(lastDateTimeUpdate, rowCount = null, metaKey = 'aggregate_dates') {
    const db = await openNetworkDb();
    const tx = db.transaction(META_STORE, 'readwrite');
    const store = tx.objectStore(META_STORE);

    const existing = (await wrapRequest(store.get(metaKey))) || {};

    store.put({
        key: metaKey,
        lastDateTimeUpdate: lastDateTimeUpdate,
        rowCount: rowCount !== null ? rowCount : (existing.rowCount || 0),
        checkedAt: new Date().toISOString(),
    });

    await waitTransaction(tx);
}

// Compare controller's lastDbUpdate against IndexedDB's lastDateTimeUpdate
window.isSyncedWithMysql = async function(mysqlLastUpdate, metaKey = 'aggregate_dates') {
    if (!mysqlLastUpdate) {
        return false;
    }

    const localLastUpdate = await getLocalLastUpdate(metaKey);
    if (!localLastUpdate) {
        return false;
    }

    const localMs = Date.parse(localLastUpdate);
    const remoteMs = Date.parse(mysqlLastUpdate);

    if (!Number.isNaN(localMs) && !Number.isNaN(remoteMs)) {
        return localMs === remoteMs;
    }

    return String(localLastUpdate) === String(mysqlLastUpdate);
}

// Insert or update incremental rows from AJAX without wiping existing rows
window.upsertSamples = async function(items, newestUpdateTime = null, metaKey = 'aggregate_dates') {
    const db = await openNetworkDb();
    const tx = db.transaction([SAMPLES_STORE, META_STORE], 'readwrite');
    const samplesStore = tx.objectStore(SAMPLES_STORE);
    const metaStore = tx.objectStore(META_STORE);

    let count = 0;
    if (Array.isArray(items)) {
        for (let i = 0; i < items.length; i++) {
            samplesStore.put(normalizeSample(items[i], newestUpdateTime));
            count++;
        }
    }

    if (newestUpdateTime) {
        const existingMeta = (await wrapRequest(metaStore.get(metaKey))) || {};
        metaStore.put({
            key: metaKey,
            lastDateTimeUpdate: newestUpdateTime,
            rowCount: existingMeta.rowCount || 0,
            checkedAt: new Date().toISOString(),
        });
    }

    await waitTransaction(tx);
    return count;
}

// Full replace (useful if doing a clean reset/full sync)
window.replaceMirrorFromMysql = async function(items, mysqlLastUpdate, metaKey = 'aggregate_dates') {
    const timestamp = mysqlLastUpdate || new Date().toISOString();
    const db = await openNetworkDb();
    const tx = db.transaction([SAMPLES_STORE, META_STORE], 'readwrite');
    const samplesStore = tx.objectStore(SAMPLES_STORE);
    const metaStore = tx.objectStore(META_STORE);

    samplesStore.clear();

    const rows = Array.isArray(items) ? items : [];
    for (let i = 0; i < rows.length; i++) {
        samplesStore.add(normalizeSample(rows[i], timestamp));
    }

    metaStore.put({
        key: metaKey,
        lastDateTimeUpdate: timestamp,
        rowCount: rows.length,
        checkedAt: new Date().toISOString(),
    });

    await waitTransaction(tx);
    return rows.length;
}

// Read active (non-soft-deleted) rows for graphing/display
window.getActiveSamples = async function() {
    const db = await openNetworkDb();
    const tx = db.transaction(SAMPLES_STORE, 'readonly');
    const store = tx.objectStore(SAMPLES_STORE);
    const allRows = await wrapRequest(store.getAll());

    return allRows.filter(function (row) {
        return !row.deleted_at;
    });
}

// Read all stored rows including soft-deleted ones
window.getAllSamples = async function() {
    const db = await openNetworkDb();
    const tx = db.transaction(SAMPLES_STORE, 'readonly');
    const store = tx.objectStore(SAMPLES_STORE);
    return wrapRequest(store.getAll());
}

window.clearSamples = async function() {
    const db = await openNetworkDb();
    const tx = db.transaction(SAMPLES_STORE, 'readwrite');
    const store = tx.objectStore(SAMPLES_STORE);
    await wrapRequest(store.clear());
    await waitTransaction(tx);
}