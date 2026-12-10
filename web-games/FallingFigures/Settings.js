import * as Main from './Main.js';
import * as Storage from './Storage.js';
import * as Consts from './Consts.js';
import * as Utils from './Utils.js';
import * as Effects from './Effects.js';

export function calcMusicVolume(storage, user_volume=1) {
    return Utils.volumeNormalize(user_volume * (storage.master_volume ?? Consts.DEF_MASTER_VOLUME) * (storage.music_volume ?? Consts.DEF_MUSIC_VOLUME));
}

export function calcEffectsVolume(storage, user_volume=1) {
    return Utils.volumeNormalize(user_volume * (storage.master_volume ?? Consts.DEF_MASTER_VOLUME) * (storage.effects_volume ?? Consts.DEF_EFFECTS_VOLUME));
}

function bindSliderToSetting(id, localResetButton, setting, defkey, callback=null) {
    const _storage = Storage.getStorage();
    const element = document.getElementById(id);
    element.value = _storage[setting] ?? Consts[defkey];
    
    element.addEventListener("input", (e) => {
        const new_value = Number(e.target.value);
        const new_storage = Storage.getStorage();
        new_storage[setting] = new_value;
        if (callback) callback(new_storage);
    });

    element.addEventListener("change", (e) => {
        const new_value = Number(e.target.value);
        const new_storage = Storage.getStorage();
        new_storage[setting] = new_value;
        Storage.setStorage(new_storage);
        if (callback) callback(new_storage);
    });

    const resetSlider = () => {
        const new_value = Consts[defkey];
        element.value = new_value;
        const new_storage = Storage.getStorage();
        new_storage[setting] = new_value;
        Storage.setStorage(new_storage);
        if (callback) callback(new_storage);
    };

    document.getElementById(localResetButton).addEventListener("click", resetSlider);
    document.getElementById("reset-settings").addEventListener("click", resetSlider);
}

function updateMusicVolume(new_storage) {
    Main.setMusicVolume(calcMusicVolume(new_storage));
}

bindSliderToSetting("volume-master", "volume-master-reset", "master_volume", "DEF_MASTER_VOLUME", updateMusicVolume);
bindSliderToSetting("volume-music", "volume-music-reset", "music_volume", "DEF_MUSIC_VOLUME", updateMusicVolume);
bindSliderToSetting("volume-effects", "volume-effects-reset", "effects_volume", "DEF_EFFECTS_VOLUME");

document.getElementById("goto-settings").addEventListener("click", () => {
    Main.selectScene("scene-settings");
});

document.getElementById("settings-done").addEventListener("click", () => {
    Main.selectScene("scene-main");
});
