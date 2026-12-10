import * as Consts from './Consts.js';
import * as ConstData from './ConstData.js';
import * as Game from './Game.js';
import * as Utils from './Utils.js';
import * as Effects from './Effects.js';

let current_game = null;

function print_game_array() {
    for (let iy = 0; iy < Game.game_size_y; iy++) {
        for (let ix = 0; ix < Game.game_size_x; ix++) {
            Game.game_array[iy][ix].style.backgroundColor = current_game.raw_game_array[iy][ix];
        }
    }

    const figure_size = current_game.figure.length;
    for (let iy = 0; iy < figure_size; iy++) {
        for (let ix = 0; ix < figure_size; ix++) {
            if (current_game.figure[iy][ix]) {
                const tix = ix + current_game.figure_x;
                const tiy = iy + current_game.figure_y;
                if (tix >= 0 && tiy >= 0 && tix < Game.game_size_x && tiy < Game.game_size_y) {
                    Game.game_array[tiy][tix].style.backgroundColor = current_game.figure[iy][ix];
                }
            }
        }
    }

    for (let iy = 0; iy < Game.game_size_y; iy++) {
        for (let ix = 0; ix < Game.game_size_x; ix++) {
            const el = Game.game_array[iy][ix];
            if (el.style.backgroundColor == "") {
                el.classList.remove("game-block-used");
            } else {
                el.classList.add("game-block-used");
            }
        }
    }
}

function set_pixel(x, y, color) {
    current_game.raw_game_array[y][x] = color ?? "";
}

function get_pixel(x, y) {
    return current_game.raw_game_array[y][x];
}

function is_pixel(x, y) {
    return get_pixel(x, y) != "";
}

function rotate_figure(figure, times = 1) {
    let result = figure.map(row => [...row]);

    times = ((times % 4) + 4) % 4;

    for (let i = 0; i < times; i++) {
        result = result[0].map((_, x) =>
            result.map(row => row[x]).reverse()
        );
    }

    return result;
}

function burn_line(burn_index) {
    for (let iy = burn_index - 1; iy >= 0; iy--) {
        for (let ix = 0; ix < Game.game_size_x; ix++) {
            set_pixel(ix, iy + 1, get_pixel(ix, iy));
        }
    }

    for (let ix = 0; ix < Game.game_size_x; ix++) {
        set_pixel(ix, 0, null);
    }

    Game.addScore(1);
}

function burn_line_check() {
    for (let iy = 0; iy < Game.game_size_y; iy++) {
        let line_exists = true;
        for (let ix = 0; ix < Game.game_size_x; ix++) {
            if (!is_pixel(ix, iy)) {
                line_exists = false;
                break;
            }
        }

        if (line_exists) {
            burn_line(iy);
            return true; //remove one line
        }
    }

    return false;
}

function select_figure() {
    const figures_set = ConstData.figures_4;
    return figures_set[Utils.randomInt(0, figures_set.length - 1)];
}

function select_color() {
    const colors_set = ConstData.colors_1;
    const index = Utils.randomInt(0, (colors_set.length / 2) - 1) * 2;
    if (Utils.randomInt(0, 1) == 0) {
        return [colors_set[index+1], colors_set[index]];
    }
    return [colors_set[index], colors_set[index+1]];
}

function random_paint_figure(figure) {
    const colors = select_color();
    const figure_size = figure.length;
    const cloned_figure = structuredClone(figure);

    for (let iy = 0; iy < figure_size; iy++) {
        for (let ix = 0; ix < figure_size; ix++) {
            if (figure[iy][ix]) {
                const color_index = (ix + iy) % 2;
                cloned_figure[iy][ix] = colors[color_index];
            }
        }
    }

    return cloned_figure;
}

function get_figure_dimensions(figure) {
    const figure_size = figure.length;
    
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (let iy = 0; iy < figure_size; iy++) {
        for (let ix = 0; ix < figure_size; ix++) {
            if (figure[iy][ix]) {
                if (ix < minX) minX = ix;
                if (iy < minY) minY = iy;
                if (ix > maxX) maxX = ix;
                if (iy > maxY) maxY = iy;
            }
        }
    }

    // offsetX, offsetY, sizeX, sizeY
    return [minX, minY, (maxX - minX) + 1, (maxY - minY) + 1];
}

function check_figure_collision(x, y, figure) {
    const figure_size = figure.length;
    for (let iy = 0; iy < figure_size; iy++) {
        for (let ix = 0; ix < figure_size; ix++) {
            if (figure[iy][ix]) {
                const checkX = ix + x;
                const checkY = iy + y;

                let collide = false;
                if (checkX >= 0 && checkY >= 0 && checkX < Game.game_size_x && checkY < Game.game_size_y) {
                    collide = is_pixel(checkX, checkY);
                } else if (checkY >= Game.game_size_y || checkX < 0 || checkX >= Game.game_size_x) {
                    collide = true;
                }

                if (collide) return true;
            }
        }
    }

    return false;
}

function gameover() {
    Effects.playSound("gameover");
    Game.gameover();
}

function weld_figure(reselect_figure_cb) {
    const figure = current_game.figure;
    const figure_size = figure.length;
    for (let iy = 0; iy < figure_size; iy++) {
        for (let ix = 0; ix < figure_size; ix++) {
            if (figure[iy][ix]) {
                const tiy = current_game.figure_y + iy;
                if (tiy < 0) {
                    gameover();
                    return;
                }
                set_pixel(current_game.figure_x + ix, tiy, figure[iy][ix]);
            }
        }
    }
    
    reselect_figure_cb();
    Effects.playSound("weld");
}

function fall_figure(reselect_figure_cb) {
    if (check_figure_collision(current_game.figure_x, current_game.figure_y + 1, current_game.figure)) {
        weld_figure(reselect_figure_cb);
    } else {
        current_game.figure_y++;
    }
}

function action_rotate_figure() {
    let rotated_figure = rotate_figure(current_game.figure);
    if (!check_figure_collision(current_game.figure_x, current_game.figure_y, rotated_figure)) {
        current_game.figure = rotated_figure;
        return true;
    }
    return false;
}

function action_offset_figure(offsetX) {
    if (!check_figure_collision(current_game.figure_x + offsetX, current_game.figure_y, current_game.figure)) {
        current_game.figure_x += offsetX;
        return true;
    }
    return false;
}

export function start(default_period=1000, period_level_div=1.05) {
    current_game = {};

    current_game.raw_game_array = [];
    for (let iy = 0; iy < Game.game_size_y; iy++) {
        current_game.raw_game_array[iy] = [];
        for (let ix = 0; ix < Game.game_size_x; ix++) {
            current_game.raw_game_array[iy][ix] = "";
        }
    }
    
    const reselect_figure = () => {
        let rotate = Utils.randomInt(0, 3);
        let figure = rotate_figure(random_paint_figure(select_figure()), rotate);
        let dimensions = get_figure_dimensions(figure);

        current_game.figure_x = Utils.randomInt(0, Game.game_size_x - dimensions[2]) - dimensions[0];
        current_game.figure_y = 1 - dimensions[1] - dimensions[3];
        current_game.figure = figure;
    };

    reselect_figure();
    print_game_array();

    let current_period = default_period;
    let timerId = null;

    let timer_cb;
    const change_timer_period = (new_period) => {
        if (timerId) clearInterval(timerId);
        timerId = setInterval(timer_cb, new_period);
    };

    const timer_restart = () => {
        if (Game.game_buttons.down) {
            change_timer_period(current_period / Consts.SPEED_UP_GAME_BOOST);
            return true;
        } else {
            change_timer_period(current_period);
        }
        return false;
    };

    const div_timer_period = () => {
        current_period = current_period / period_level_div;
        if (current_period < Consts.MIN_GAME_TIMER_PERIOD) current_period = Consts.MIN_GAME_TIMER_PERIOD;
        timer_restart();
    };

    timer_cb = () => {
        if (burn_line_check()) {
            Effects.playSound("line_burn");
            div_timer_period();
        }

        fall_figure(reselect_figure);
        if (Game.game_buttons.down) {
            Effects.playSound("click");
        }

        print_game_array();
    };

    timerId = setInterval(timer_cb, current_period);

    let old_game_buttons = null;
    let left_press_ms = -1;
    let first_left_press_ms = -1;
    let right_press_ms = -1;
    let first_right_press_ms = -1;
    return {
        close: () => {
            if (!current_game) return;
            if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
            current_game = null;
        },
        pause: () => {
            if (!current_game) return;
            if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
        },
        unpause: () => {
            if (!current_game) return;
            if (!timerId) {
                timer_restart();
            }
        },
        control_update: () => {
            if (!current_game) return;
            if (!old_game_buttons) old_game_buttons = {...Game.game_buttons};

            const uptime_ms = performance.now();

            if (Game.game_buttons.down != old_game_buttons.down) {
                if (timer_restart()) timer_cb();
            }

            if (!Game.game_buttons.left) {
                left_press_ms = -1
                first_left_press_ms = -1;
            };
            if ((Game.game_buttons.left && !old_game_buttons.left) || (left_press_ms >= 0 && uptime_ms - first_left_press_ms >= Consts.AUTOPRESS_DELAY_MS && uptime_ms - left_press_ms >= Consts.AUTOPRESS_PERIOD_MS)) {
                if (first_left_press_ms < 0) first_left_press_ms = uptime_ms;
                left_press_ms = uptime_ms;

                if (action_offset_figure(-1)) {
                    Effects.playSound("click");
                    print_game_array();
                } else {
                    Effects.playSound("blocked");
                }
            }

            if (!Game.game_buttons.right) {
                right_press_ms = -1;
                first_right_press_ms = -1;
            }
            if ((Game.game_buttons.right && !old_game_buttons.right) || (right_press_ms >= 0 && uptime_ms - first_right_press_ms >= Consts.AUTOPRESS_DELAY_MS && uptime_ms - right_press_ms >= Consts.AUTOPRESS_PERIOD_MS)) {
                if (first_right_press_ms < 0) first_right_press_ms = uptime_ms;
                right_press_ms = uptime_ms;

                if (action_offset_figure(1)) {
                    Effects.playSound("click");
                    print_game_array();
                } else {
                    Effects.playSound("blocked");
                }
            }

            if ((Game.game_buttons.action1 && !old_game_buttons.action1) || (Game.game_buttons.up && !old_game_buttons.up)) {
                if (action_rotate_figure()) {
                    Effects.playSound("rotate");
                    print_game_array();
                } else {
                    Effects.playSound("blocked");
                }
            }
            
            old_game_buttons = {...Game.game_buttons};
        }
    };
}
