// IndexedDB wrapper for Ragnarok Leveling MMORPG
// Provides asynchronous, non-blocking storage methods

class GameDB {
    static getDB() {
        if (this._dbPromise) return this._dbPromise;
        this._dbPromise = new Promise((resolve, reject) => {
            const request = indexedDB.open("RagnarokLevelingDB", 1);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains("saves")) {
                    db.createObjectStore("saves");
                }
            };
            request.onsuccess = (e) => resolve(e.target.result);
            request.onerror = (e) => reject(e.target.error);
        });
        return this._dbPromise;
    }

    static async get(key) {
        try {
            const db = await this.getDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction("saves", "readonly");
                const store = tx.objectStore("saves");
                const request = store.get(key);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        } catch (err) {
            console.error("IndexedDB get error:", err);
            return null;
        }
    }

    static async set(key, value) {
        try {
            const db = await this.getDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction("saves", "readwrite");
                const store = tx.objectStore("saves");
                const request = store.put(value, key);
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        } catch (err) {
            console.error("IndexedDB set error:", err);
        }
    }

    static async remove(key) {
        try {
            const db = await this.getDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction("saves", "readwrite");
                const store = tx.objectStore("saves");
                const request = store.delete(key);
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        } catch (err) {
            console.error("IndexedDB remove error:", err);
        }
    }
}
