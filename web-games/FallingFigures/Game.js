import * as Main from './Main.js';
import * as Storage from './Storage.js';
import * as Consts from './Consts.js';
import * as FallingGame from './FallingGame.js';

const game_zone = document.getElementById("game-zone");
const game_control_pad = document.getElementById("game-control-pad");

export let game_size_x = null;
export let game_size_y = null;
export let game_array = null;
let game_funcs_tbl = null;
let game_score = 0;

export const game_buttons = {
    up: false,
    down: false,
    right: false,
    left: false,

    action1: false
};

function updateGameArrayBlocks() {
    if (!game_array) return;

    document.querySelectorAll('.game-block').forEach(el => {
        el.style.width = el.offsetHeight + 'px';
    });
}

window.addEventListener('resize', updateGameArrayBlocks);

function realStart() {
    if (game_funcs_tbl) return;
    game_funcs_tbl = FallingGame.start();
}

function realStop() {
    if (!game_funcs_tbl) return;
    clearInterval(game_funcs_tbl.interval_id)
    game_funcs_tbl.close();
    game_funcs_tbl = null;
}

function gameInterval() {
    if (!game_funcs_tbl) return;
    game_funcs_tbl.control_update();
}

function rawStop() {
    realStop();
    game_zone.replaceChildren();
    game_size_x = null;
    game_size_y = null;
    game_array = null;
    game_score = 0;
}

export function stop() {
    rawStop();
    Main.selectScene("scene-main");
}

export function start() {
    rawStop();
    update_score_show();
    game_array = [];
    
    const settings = Storage.getStorage();
    game_size_x = settings.size_x ?? Consts.DEF_SIZE_X;
    game_size_y = settings.size_y ?? Consts.DEF_SIZE_Y;

    game_zone.style.gridTemplateColumns = `repeat(${game_size_x}, 1fr)`;
    game_zone.style.gridTemplateRows = `repeat(${game_size_y}, 1fr)`;

    for (let iy = 0; iy < game_size_y; iy++) {
        game_array[iy] = [];
        for (let ix = 0; ix < game_size_x; ix++) {
            const element = document.createElement("div")
            element.classList.add("game-block");

            game_array[iy][ix] = element;
            game_zone.appendChild(element);
        }
    }

    setTimeout(updateGameArrayBlocks, 100);
    realStart();
    game_funcs_tbl.interval_id = setInterval(gameInterval, 10);
    Main.selectScene("scene-game");
}

const game_pause = document.getElementById("game-pause");
const game_modal_bg = document.getElementById("game-modal-bg");
const game_over = document.getElementById("game-over");
const game_exit_modal = document.getElementById("game-exit-modal");

export function pause() {
    if (!game_funcs_tbl) return;
    if (game_funcs_tbl.pause_flag) return;
    game_funcs_tbl.pause_flag = true;

    clearInterval(game_funcs_tbl.interval_id);
    game_funcs_tbl.pause();
}

export function unpause() {
    if (!game_funcs_tbl) return;
    if (!game_funcs_tbl.pause_flag) return;
    game_funcs_tbl.pause_flag = false;

    game_funcs_tbl.interval_id = setInterval(gameInterval, 10);
    game_funcs_tbl.unpause();
}

let old_control_pad_state = false;
function enableControlPad(state) {
    if (state == old_control_pad_state) return;
    old_control_pad_state = state;

    if (state) {
        game_control_pad.classList.add("selected");
    } else {
        game_control_pad.classList.remove("selected");
    }

    updateGameArrayBlocks();
}

function update_score_show() {
    document.querySelectorAll(".score-show").forEach(el => {
        el.textContent = game_score;
    });
}

export function addScore(add) {
    game_score += add;
    update_score_show();
}

export function gameover() {
    game_modal_bg.classList.add("selected");
    game_over.classList.add("selected");
    realStop();
}

document.querySelectorAll(".goto-menu").forEach(el => el.addEventListener("click", stop));

document.querySelectorAll(".pause-continue").forEach(el => el.addEventListener("click", () => {
    game_pause.classList.remove("selected");
    game_exit_modal.classList.remove("selected");
    game_modal_bg.classList.remove("selected");

    unpause();
}));

document.getElementById("pause-game").addEventListener("click", () => {
    game_pause.classList.add("selected");
    game_modal_bg.classList.add("selected");

    pause();
});

document.getElementById("open-exit-modal").addEventListener("click", () => {
    game_exit_modal.classList.add("selected");
    game_modal_bg.classList.add("selected");

    pause();
});

document.addEventListener("pointerdown", (e) => enableControlPad(e.pointerType === "touch"));
document.addEventListener("pointermove", (e) => enableControlPad(e.pointerType === "touch"));

function bindGuiButton(id, key) {
    const el = document.getElementById(id);
    
    el.addEventListener("pointerdown", () => {
        if (!game_buttons[key]) {
            game_buttons[key] = true;
            if (game_funcs_tbl && !game_funcs_tbl.pause_flag) game_funcs_tbl.control_update();
        }
    });

    const pointerup_cb = () => {
        if (game_buttons[key]) {
            game_buttons[key] = false;
            if (game_funcs_tbl && !game_funcs_tbl.pause_flag) game_funcs_tbl.control_update();
        }
    }

    document.addEventListener("pointerup", pointerup_cb);
    document.addEventListener("pointercancel", pointerup_cb);
}

function bindKeyboardButton(keycode, key) {
    document.addEventListener('keydown', (event) => {
        if (event.code === keycode && !game_buttons[key]) {
            game_buttons[key] = true;
            if (game_funcs_tbl && !game_funcs_tbl.pause_flag) game_funcs_tbl.control_update();
        }
    });

    document.addEventListener('keyup', (event) => {
        if (event.code === keycode && game_buttons[key]) {
            game_buttons[key] = false;
            if (game_funcs_tbl && !game_funcs_tbl.pause_flag) game_funcs_tbl.control_update();
        }
    });
}

bindGuiButton("gui-key-up", "up");
bindGuiButton("gui-key-left", "left");
bindGuiButton("gui-key-right", "right");
bindGuiButton("gui-key-down", "down");
bindGuiButton("gui-key-action1", "action1");

bindKeyboardButton("KeyW", "up");
bindKeyboardButton("KeyS", "down");
bindKeyboardButton("KeyA", "left");
bindKeyboardButton("KeyD", "right");
bindKeyboardButton("ArrowUp", "up");
bindKeyboardButton("ArrowDown", "down");
bindKeyboardButton("ArrowLeft", "left");
bindKeyboardButton("ArrowRight", "right");
bindKeyboardButton("Space", "action1");
bindKeyboardButton("Enter", "action1");
