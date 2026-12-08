export function setStorage(storageData) {
    localStorage.setItem("settings", JSON.stringify(storageData));
}

export function getStorage() {
    return JSON.parse(localStorage.getItem("settings")) ?? {};
}