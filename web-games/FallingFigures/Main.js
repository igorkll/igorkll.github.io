import * as BackgroundList from './backgrounds/BackgroundList.js';
import * as MusicList from './music/MusicList.js';
import * as SoundsList from './sounds/SoundsList.js';
import * as Consts from './Consts.js';
import * as Game from './Game.js';
import * as Storage from './Storage.js';
import * as Settings from './Settings.js';
import * as Utils from './Utils.js';
import * as Effects from './Effects.js';

export function selectBackground(path, instantly=false) {
    const old_backgrounds = document.querySelectorAll(".background");

    if (instantly) {
        old_backgrounds.forEach(old_background => {
            old_background.remove();
        });
    } else {
        old_backgrounds.forEach(old_background => {
            old_background.classList.add("background-low");
        });

        setTimeout(() => {
            old_backgrounds.forEach(old_background => {
                old_background.remove();
            });
        }, Consts.BACKGROUD_OPACITY_DELAY);
    }

    const new_background = document.createElement("img");
    new_background.classList.add("background");
    new_background.src = path;
    if (instantly) {
        new_background.classList.add("background-en");
        document.body.appendChild(new_background);
    } else {
        document.body.appendChild(new_background);
        new_background.getBoundingClientRect();
        new_background.classList.add("background-en");
    }
}

function fillSelecterSelect(selecter, index) {
    for (const child of selecter.children) {
        child.classList.remove("selected");
    }
    selecter.children[index].classList.add("selected");
}

function fillSelecter(selecter, list, callback) {
    selecter.replaceChildren();

    let index = 0;
    list.forEach(listElement => {
        const local_index = index;
        const element = document.createElement("div");
        element.classList.add("menu-selecter-item");
        element.textContent = listElement.title;
        element.addEventListener("click", () => {
            fillSelecterSelect(selecter, local_index);
            callback(list[local_index], local_index);
        });
        selecter.appendChild(element);
        index++;
    });
}

export function selectScene(id) {
    for (const child of document.body.children) {
        child.classList.remove("selected");
    }

    document.getElementById(id).classList.add("selected");
}

// --------------------------------------------

Effects.preloadSounds(SoundsList.list);

const selecterBackground = document.getElementById("selecter-background");
const selecterMusic = document.getElementById("selecter-music");

const _settings = Storage.getStorage();
const default_selected_background = _settings.selected_background ?? Consts.DEF_SELECTED_BACKGROUND;
const default_selected_music = _settings.selected_music ?? Consts.DEF_SELECTED_MUSIC;

fillSelecter(selecterBackground, BackgroundList.list, (selectedElement, index) => {
    const local_settings = Storage.getStorage();
    local_settings.selected_background = index;
    Storage.setStorage(local_settings);

    selectBackground(selectedElement.url)
});

fillSelecter(selecterMusic, MusicList.list, (selectedElement, index) => {
    const local_settings = Storage.getStorage();
    local_settings.selected_music = index;
    Storage.setStorage(local_settings);

    selectMusic(selectedElement.url)
});

fillSelecterSelect(selecterBackground, default_selected_background);
fillSelecterSelect(selecterMusic, default_selected_music);

const audio = new Audio();
audio.loop = true;

let musicStarted = false;

export function setMusicVolume(volume) {
    audio.volume = volume;
}

export function selectMusic(path) {
    musicStarted = true;
    audio.src = path;
    setMusicVolume(Settings.calcMusicVolume(Storage.getStorage()));
    audio.load();
    audio.play();
}

selectBackground(BackgroundList.list[default_selected_background].url, true);

document.addEventListener("click", () => {
    if (!musicStarted) {
        selectMusic(MusicList.list[default_selected_music].url);
    }
});

document.getElementById("start-game").addEventListener("click", () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
    }
    
    Game.start();
});

document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
});
