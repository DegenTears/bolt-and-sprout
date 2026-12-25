/**
 * Bolt & Sprout — grid engine, undo, auto-pathing, hints, audio, and scanner.
 * Zero dependencies. Works from a static file host or GitHub Pages.
 */
(function (root) {
  "use strict";

  var DIRS = {
    up: { dr: -1, dc: 0, label: "up" },
    down: { dr: 1, dc: 0, label: "down" },
    left: { dr: 0, dc: -1, label: "left" },
    right: { dr: 0, dc: 1, label: "right" }
  };
  var DIR_ORDER = ["up", "right", "down", "left"];
  var CONVEYOR = { ">": "right", "<": "left", "^": "up", v: "down" };
  var SWITCH_TO_GATE = { "1": "A", "2": "B", "3": "C" };
  var GATE_TO_SWITCH = { A: "1", B: "2", C: "3" };
  var STORAGE_KEY = "bolt-and-sprout-v1";
  var SCAN_MS = { slow: 1800, medium: 1100, fast: 650 };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function keyOf(r, c) {
    return r + "," + c;
  }

  function parseLevel(level) {
    var rows = level.map.length;
    var cols = level.map[0].length;
    var tiles = [];
    var robot = null;
    var cells = [];
    var bots = [];
    var gates = {};
    var r;
    var c;
    var ch;
    var row;

    for (r = 0; r < rows; r += 1) {
      if (level.map[r].length !== cols) {
        throw new Error(level.id + " has a ragged map row");
      }
      row = [];
      for (c = 0; c < cols; c += 1) {
        ch = level.map[r][c];
        if (ch === "S") {
          robot = { r: r, c: c };
          row.push({ kind: "floor" });
        } else if (ch === "P") {
          cells.push({ id: "cell-" + cells.length, r: r, c: c });
          row.push({ kind: "floor" });
        } else if (ch === "G") {
          bots.push({ id: "bot-" + bots.length, r: r, c: c, awake: false });
          row.push({ kind: "floor" });
        } else if (ch === "#") {
          row.push({ kind: "wall" });
        } else if (CONVEYOR[ch]) {
          row.push({ kind: "conveyor", dir: CONVEYOR[ch] });
        } else if (SWITCH_TO_GATE[ch]) {
          row.push({ kind: "switch", id: ch, gate: SWITCH_TO_GATE[ch] });
        } else if (GATE_TO_SWITCH[ch]) {
          gates[ch] = false;
          row.push({ kind: "gate", id: ch });
        } else {
          row.push({ kind: "floor" });
        }
      }
      tiles.push(row);
    }

    if (!robot) {
      throw new Error(level.id + " is missing a start tile S");
    }

    return {
      id: level.id,
      name: level.name,
      pace: level.pace,
      par: typeof level.par === "number" ? level.par : null,
      blurb: level.blurb || "",
      rows: rows,
      cols: cols,
      tiles: tiles,
      start: {
        robot: robot,
        carrying: null,
        cells: cells,
        bots: bots,
        gates: gates,
        moves: 0
      }
    };
  }

  function cellAt(state, r, c) {
    var i;
    for (i = 0; i < state.cells.length; i += 1) {
      if (state.cells[i].r === r && state.cells[i].c === c) {
        return state.cells[i];
      }
    }
    return null;
  }

  function botAt(state, r, c) {
    var i;
    for (i = 0; i < state.bots.length; i += 1) {
      if (state.bots[i].r === r && state.bots[i].c === c) {
        return state.bots[i];
      }
    }
    return null;
  }

  function isWalkable(parsed, state, r, c) {
    var tile;
    if (r < 0 || c < 0 || r >= parsed.rows || c >= parsed.cols) {
      return false;
    }
    tile = parsed.tiles[r][c];
    if (tile.kind === "wall") {
      return false;
    }
    if (tile.kind === "gate" && !state.gates[tile.id]) {
      return false;
    }
    return true;
  }

  function occupy(parsed, state, events) {
    var r = state.robot.r;
    var c = state.robot.c;
    var tile = parsed.tiles[r][c];
    var cell = cellAt(state, r, c);
    var bot = botAt(state, r, c);
    var i;

    if (cell && !state.carrying) {
      state.carrying = cell.id;
      state.cells = state.cells.filter(function (item) {
        return item.id !== cell.id;
      });
      events.push({ type: "pickup" });
    }

    bot = botAt(state, r, c);
    if (bot && !bot.awake && state.carrying) {
      for (i = 0; i < state.bots.length; i += 1) {
        if (state.bots[i].id === bot.id) {
          state.bots[i].awake = true;
        }
      }
      state.carrying = null;
      events.push({ type: "deliver", bot: bot.id });
    }

    if (tile.kind === "switch" && !state.gates[tile.gate]) {
      state.gates[tile.gate] = true;
      events.push({ type: "switch", gate: tile.gate });
    }
  }

  function applyMove(parsed, state, dirName) {
    var dir = DIRS[dirName];
    var next;
    var events = [];
    var tile;
    var push;
    var destR;
    var destC;

    if (!dir) {
      return null;
    }

    next = clone(state);
    destR = next.robot.r + dir.dr;
    destC = next.robot.c + dir.dc;
    if (!isWalkable(parsed, next, destR, destC)) {
      return null;
    }

    next.robot = { r: destR, c: destC };
    next.moves += 1;
    events.push({ type: "move", dir: dirName, r: destR, c: destC });
    occupy(parsed, next, events);

    tile = parsed.tiles[next.robot.r][next.robot.c];
    if (tile.kind === "conveyor") {
      push = DIRS[tile.dir];
      destR = next.robot.r + push.dr;
      destC = next.robot.c + push.dc;
      if (isWalkable(parsed, next, destR, destC)) {
        next.robot = { r: destR, c: destC };
        events.push({ type: "conveyor", dir: tile.dir, r: destR, c: destC });
        occupy(parsed, next, events);
      }
    }

    if (isComplete(next)) {
      events.push({ type: "complete", moves: next.moves });
    }

    return { state: next, events: events };
  }

  function isComplete(state) {
    return state.bots.every(function (bot) {
      return bot.awake;
    });
  }

  function stateKey(state) {
    var cells = state.cells
      .map(function (cell) {
        return cell.id + "@" + cell.r + "," + cell.c;
      })
      .sort()
      .join(";");
    var bots = state.bots
      .map(function (bot) {
        return bot.id + ":" + (bot.awake ? "1" : "0");
      })
      .join(";");
    var gates = Object.keys(state.gates)
      .sort()
      .map(function (id) {
        return id + (state.gates[id] ? "1" : "0");
      })
      .join("");
    return [
      state.robot.r,
      state.robot.c,
      state.carrying || "-",
      cells,
      bots,
      gates
    ].join("|");
  }

  function neighbors(parsed, state) {
    var out = [];
    var i;
    var result;
    for (i = 0; i < DIR_ORDER.length; i += 1) {
      result = applyMove(parsed, state, DIR_ORDER[i]);
      if (result) {
        out.push({ dir: DIR_ORDER[i], state: result.state, events: result.events });
      }
    }
    return out;
  }

  function solve(parsed, startState) {
    var queue = [{ state: startState, path: [] }];
    var seen = {};
    var head = 0;
    var current;
    var nexts;
    var i;

    seen[stateKey(startState)] = true;
    if (isComplete(startState)) {
      return [];
    }

    while (head < queue.length) {
      current = queue[head];
      head += 1;
      nexts = neighbors(parsed, current.state);
      for (i = 0; i < nexts.length; i += 1) {
        if (isComplete(nexts[i].state)) {
          return current.path.concat([nexts[i].dir]);
        }
        if (!seen[stateKey(nexts[i].state)]) {
          seen[stateKey(nexts[i].state)] = true;
          queue.push({
            state: nexts[i].state,
            path: current.path.concat([nexts[i].dir])
          });
        }
      }
      if (queue.length > 200000) {
        return null;
      }
    }
    return null;
  }

  function findPath(parsed, startState, targetR, targetC) {
    var queue = [{ state: startState, path: [] }];
    var seen = {};
    var head = 0;
    var current;
    var nexts;
    var i;
    var landed;
    var eventIndex;

    if (startState.robot.r === targetR && startState.robot.c === targetC) {
      return [];
    }

    seen[stateKey(startState)] = true;

    while (head < queue.length) {
      current = queue[head];
      head += 1;
      nexts = neighbors(parsed, current.state);
      for (i = 0; i < nexts.length; i += 1) {
        landed = false;
        for (eventIndex = 0; eventIndex < nexts[i].events.length; eventIndex += 1) {
          if (
            (nexts[i].events[eventIndex].type === "move" ||
              nexts[i].events[eventIndex].type === "conveyor") &&
            nexts[i].events[eventIndex].r === targetR &&
            nexts[i].events[eventIndex].c === targetC
          ) {
            landed = true;
          }
        }
        if (
          landed ||
          (nexts[i].state.robot.r === targetR && nexts[i].state.robot.c === targetC)
        ) {
          return current.path.concat([nexts[i].dir]);
        }
        if (!seen[stateKey(nexts[i].state)]) {
          seen[stateKey(nexts[i].state)] = true;
          queue.push({
            state: nexts[i].state,
            path: current.path.concat([nexts[i].dir])
          });
        }
      }
      if (queue.length > 80000) {
        return null;
      }
    }
    return null;
  }

  function starsFor(moves, par) {
    if (typeof par !== "number") {
      return 0;
    }
    if (moves <= par) {
      return 3;
    }
    if (moves <= Math.ceil(par * 1.5)) {
      return 2;
    }
    return 1;
  }

  function validMoves(parsed, state) {
    return DIR_ORDER.filter(function (dir) {
      return !!applyMove(parsed, state, dir);
    });
  }

  var Engine = {
    DIRS: DIRS,
    DIR_ORDER: DIR_ORDER,
    parseLevel: parseLevel,
    applyMove: applyMove,
    isComplete: isComplete,
    isWalkable: isWalkable,
    solve: solve,
    findPath: findPath,
    starsFor: starsFor,
    validMoves: validMoves,
    clone: clone
  };

  root.BoltSproutEngine = Engine;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Engine;
  }

  if (typeof document === "undefined") {
    return;
  }

  var parsedLevels = LEVELS.map(parseLevel);
  var parsedById = {};
  parsedLevels.forEach(function (level) {
    parsedById[level.id] = level;
  });

  var ui = {};
  var audioCtx = null;
  var walkTimer = null;
  var scanTimer = null;
  var scanIndex = 0;
  var scanItems = [];

  var game = {
    levelId: parsedLevels[0].id,
    parsed: parsedLevels[0],
    state: clone(parsedLevels[0].start),
    undo: [],
    hintDir: null,
    walking: false,
    settings: {
      pace: "calm",
      theme: "default",
      reducedMotion: false,
      muted: false,
      scan: false,
      scanSpeed: "medium"
    },
    progress: {}
  };

  function $(id) {
    return document.getElementById(id);
  }

  function loadStore() {
    var raw;
    var data;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      data = raw ? JSON.parse(raw) : {};
    } catch (err) {
      data = {};
    }
    game.progress = data.progress || {};
    if (data.settings) {
      Object.keys(game.settings).forEach(function (key) {
        if (typeof data.settings[key] !== "undefined") {
          game.settings[key] = data.settings[key];
        }
      });
    }
    if (data.lastLevel && parsedById[data.lastLevel]) {
      game.levelId = data.lastLevel;
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          settings: game.settings,
          progress: game.progress,
          lastLevel: game.levelId
        })
      );
    } catch (err) {
      /* Private mode can block storage; the game still plays. */
    }
  }

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function motionOff() {
    return !!game.settings.reducedMotion;
  }

  function announce(message) {
    ui.live.textContent = "";
    window.setTimeout(function () {
      ui.live.textContent = message;
    }, 20);
    ui.status.textContent = message;
  }

  function ensureAudio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      return null;
    }
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function chime(kind) {
    var ctx;
    var now;
    var notes;
    var i;
    if (game.settings.muted) {
      return;
    }
    ctx = ensureAudio();
    if (!ctx) {
      return;
    }
    now = ctx.currentTime;
    if (kind === "move") {
      notes = [523.25];
    } else if (kind === "pickup") {
      notes = [659.25, 783.99];
    } else if (kind === "deliver") {
      notes = [523.25, 659.25, 783.99];
    } else if (kind === "complete") {
      notes = [392.0, 523.25, 659.25, 783.99];
    } else if (kind === "hint") {
      notes = [698.46];
    } else if (kind === "undo") {
      notes = [392.0];
    } else if (kind === "blocked") {
      notes = [246.94];
    } else {
      notes = [440.0];
    }
    notes.forEach(function (freq, index) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var start = now + index * 0.09;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  function svgIcon(kind, extra) {
    var common =
      'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false"';
    if (kind === "robot") {
      return (
        "<svg " +
        common +
        ' class="icon icon-robot"><rect x="16" y="22" width="32" height="26" rx="9" fill="currentColor"/><circle cx="32" cy="15" r="9" fill="currentColor"/><rect x="30" y="3" width="4" height="6" rx="1" fill="currentColor"/><circle cx="32" cy="3" r="3.2" fill="currentColor"/><rect x="22" y="28" width="20" height="9" rx="2" fill="var(--icon-cut)"/><circle cx="26" cy="32.5" r="2" fill="currentColor"/><circle cx="38" cy="32.5" r="2" fill="currentColor"/><circle cx="23" cy="52" r="5.5" fill="currentColor"/><circle cx="41" cy="52" r="5.5" fill="currentColor"/></svg>'
      );
    }
    if (kind === "cell") {
      return (
        "<svg " +
        common +
        ' class="icon icon-cell"><rect x="18" y="14" width="28" height="40" rx="7" fill="currentColor"/><rect x="27" y="7" width="10" height="9" rx="2" fill="currentColor"/><path d="M35 24 L25 38 H32 L29 50 L41 34 H33 Z" fill="var(--icon-cut)"/></svg>'
      );
    }
    if (kind === "sleep") {
      return (
        "<svg " +
        common +
        ' class="icon icon-sleep"><path d="M14 38 H50 L45 58 H19 Z" fill="currentColor"/><circle cx="32" cy="28" r="14" fill="currentColor"/><path d="M23 28 Q27 32 31 28" fill="none" stroke="var(--icon-cut)" stroke-width="3" stroke-linecap="round"/><path d="M33 28 Q37 32 41 28" fill="none" stroke="var(--icon-cut)" stroke-width="3" stroke-linecap="round"/><path d="M46 12 H56 L46 22 H56" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      );
    }
    if (kind === "awake") {
      return (
        "<svg " +
        common +
        ' class="icon icon-awake"><path d="M14 40 H50 L45 60 H19 Z" fill="currentColor"/><circle cx="32" cy="32" r="13" fill="currentColor"/><circle cx="27" cy="32" r="2.4" fill="var(--icon-cut)"/><circle cx="37" cy="32" r="2.4" fill="var(--icon-cut)"/><path d="M32 20 C32 8 22 8 20 14 C27 14 30 18 32 20 C34 18 37 14 44 14 C42 8 32 8 32 20 Z" fill="currentColor"/></svg>'
      );
    }
    if (kind === "wall") {
      return (
        "<svg " +
        common +
        ' class="icon icon-wall"><path d="M32 8 C40 8 46 16 46 24 C54 24 58 32 54 40 C58 48 50 56 42 54 C38 60 26 60 22 54 C14 56 6 48 10 40 C6 32 10 24 18 24 C18 16 24 8 32 8 Z" fill="currentColor"/><path d="M32 20 V46 M32 30 L24 24 M32 34 L40 26" fill="none" stroke="var(--wall)" stroke-width="3.5" stroke-linecap="round"/></svg>'
      );
    }
    if (kind === "conveyor") {
      var rot =
        extra === "right"
          ? 0
          : extra === "down"
            ? 90
            : extra === "left"
              ? 180
              : 270;
      return (
        "<svg " +
        common +
        ' class="icon icon-conveyor" style="transform:rotate(' +
        rot +
        'deg)"><rect x="8" y="20" width="48" height="24" rx="6" fill="currentColor"/><path d="M18 32 H40 L34 26 M40 32 L34 38" fill="none" stroke="var(--icon-cut)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      );
    }
    if (kind === "switch") {
      var mark =
        extra === "1"
          ? '<circle cx="32" cy="32" r="6" fill="var(--icon-cut)"/>'
          : extra === "2"
            ? '<rect x="26" y="26" width="12" height="12" fill="var(--icon-cut)"/>'
            : '<path d="M32 24 L40 40 H24 Z" fill="var(--icon-cut)"/>';
      return (
        "<svg " +
        common +
        ' class="icon icon-switch"><circle cx="32" cy="32" r="18" fill="currentColor"/><circle cx="32" cy="32" r="12" fill="none" stroke="var(--icon-cut)" stroke-width="3"/>' +
        mark +
        "</svg>"
      );
    }
    if (kind === "gate-closed") {
      return (
        "<svg " +
        common +
        ' class="icon icon-gate"><rect x="12" y="10" width="8" height="44" rx="2" fill="currentColor"/><rect x="44" y="10" width="8" height="44" rx="2" fill="currentColor"/><rect x="12" y="18" width="40" height="6" fill="currentColor"/><rect x="12" y="30" width="40" height="6" fill="currentColor"/><rect x="12" y="42" width="40" height="6" fill="currentColor"/></svg>'
      );
    }
    if (kind === "gate-open") {
      return (
        "<svg " +
        common +
        ' class="icon icon-gate-open"><rect x="12" y="10" width="8" height="44" rx="2" fill="currentColor"/><rect x="44" y="10" width="8" height="44" rx="2" fill="currentColor"/><rect x="12" y="10" width="18" height="6" fill="currentColor"/><rect x="34" y="10" width="18" height="6" fill="currentColor"/></svg>'
      );
    }
    return "";
  }

  function tileLabel(parsed, state, r, c) {
    var tile = parsed.tiles[r][c];
    var parts = ["Row " + (r + 1) + ", column " + (c + 1)];
    var cell = cellAt(state, r, c);
    var bot = botAt(state, r, c);
    if (tile.kind === "wall") {
      parts.push("wall");
    } else if (tile.kind === "conveyor") {
      parts.push("conveyor belt pointing " + tile.dir);
    } else if (tile.kind === "switch") {
      parts.push(
        "floor switch " + tile.id + (state.gates[tile.gate] ? ", already pressed" : "")
      );
    } else if (tile.kind === "gate") {
      parts.push(state.gates[tile.id] ? "open gate " + tile.id : "closed gate " + tile.id);
    } else {
      parts.push("floor");
    }
    if (cell) {
      parts.push("power cell");
    }
    if (bot) {
      parts.push(bot.awake ? "awakened garden bot" : "sleeping garden bot");
    }
    if (state.robot.r === r && state.robot.c === c) {
      parts.push("Bolt is here");
    }
    return parts.join(", ");
  }

  function renderBoard() {
    var parsed = game.parsed;
    var state = game.state;
    var r;
    var c;
    var tile;
    var button;
    var html;
    var cell;
    var bot;
    var hintTarget = null;

    ui.board.style.setProperty("--cols", String(parsed.cols));
    ui.board.style.setProperty("--rows", String(parsed.rows));
    ui.board.innerHTML = "";
    ui.board.setAttribute(
      "aria-label",
      parsed.name + " puzzle board, " + parsed.rows + " by " + parsed.cols
    );

    if (game.hintDir && DIRS[game.hintDir]) {
      hintTarget = {
        r: state.robot.r + DIRS[game.hintDir].dr,
        c: state.robot.c + DIRS[game.hintDir].dc
      };
    }

    for (r = 0; r < parsed.rows; r += 1) {
      for (c = 0; c < parsed.cols; c += 1) {
        tile = parsed.tiles[r][c];
        button = document.createElement("button");
        button.type = "button";
        button.className = "tile tile-" + tile.kind;
        button.dataset.r = String(r);
        button.dataset.c = String(c);
        button.setAttribute("aria-label", tileLabel(parsed, state, r, c));

        html = "";
        if (tile.kind === "wall") {
          html += svgIcon("wall");
          button.disabled = true;
        } else if (tile.kind === "conveyor") {
          html += svgIcon("conveyor", tile.dir);
          button.classList.add("tile-conveyor-" + tile.dir);
        } else if (tile.kind === "switch") {
          html += svgIcon("switch", tile.id);
          if (state.gates[tile.gate]) {
            button.classList.add("is-latched");
          }
        } else if (tile.kind === "gate") {
          html += svgIcon(state.gates[tile.id] ? "gate-open" : "gate-closed");
          button.classList.add(state.gates[tile.id] ? "is-open" : "is-closed");
          if (!state.gates[tile.id]) {
            button.disabled = true;
          }
        }

        cell = cellAt(state, r, c);
        bot = botAt(state, r, c);
        if (cell) {
          html += svgIcon("cell");
          button.classList.add("has-cell");
        }
        if (bot) {
          html += svgIcon(bot.awake ? "awake" : "sleep");
          button.classList.add(bot.awake ? "has-awake" : "has-sleep");
        }
        if (state.robot.r === r && state.robot.c === c) {
          html += svgIcon("robot");
          button.classList.add("has-robot");
          button.setAttribute("aria-current", "true");
        }
        if (hintTarget && hintTarget.r === r && hintTarget.c === c) {
          button.classList.add("is-hint");
        }
        button.innerHTML = html;
        ui.board.appendChild(button);
      }
    }
  }

  function renderHud() {
    var parsed = game.parsed;
    var state = game.state;
    var awake = state.bots.filter(function (bot) {
      return bot.awake;
    }).length;
    var progress = game.progress[parsed.id] || {};
    var showPar =
      game.settings.pace !== "calm" && typeof parsed.par === "number";

    ui.levelName.textContent = parsed.name;
    ui.levelBlurb.textContent = parsed.blurb;
    ui.moveCount.textContent = String(state.moves);
    ui.carryState.textContent = state.carrying
      ? "Carrying a power cell"
      : "Hands free";
    ui.botState.textContent = awake + " of " + state.bots.length + " garden bots awake";
    ui.parWrap.hidden = !showPar;
    if (showPar) {
      ui.parValue.textContent = String(parsed.par);
    }
    ui.bestWrap.hidden = !progress.completed;
    if (progress.completed) {
      ui.bestValue.textContent =
        progress.bestMoves +
        (progress.stars ? " · " + progress.stars + " star" + (progress.stars === 1 ? "" : "s") : "");
    }
    ui.undoBtn.disabled = game.undo.length === 0 || game.walking;
    ui.hintBtn.disabled = game.walking || isComplete(state);
    ui.padUp.disabled = game.walking;
    ui.padDown.disabled = game.walking;
    ui.padLeft.disabled = game.walking;
    ui.padRight.disabled = game.walking;
  }

  function renderLevelList() {
    var groups = { calm: ui.listCalm, standard: ui.listStandard, challenge: ui.listChallenge };
    Object.keys(groups).forEach(function (pace) {
      groups[pace].innerHTML = "";
    });
    parsedLevels.forEach(function (level) {
      var progress = game.progress[level.id] || {};
      var item = document.createElement("li");
      var button = document.createElement("button");
      var stars = "";
      var i;
      button.type = "button";
      button.className = "level-btn";
      button.dataset.level = level.id;
      if (level.id === game.levelId) {
        button.setAttribute("aria-current", "true");
        button.classList.add("is-current");
      }
      if (progress.completed) {
        button.classList.add("is-complete");
      }
      if (level.pace !== "calm" && progress.stars) {
        for (i = 0; i < 3; i += 1) {
          stars += i < progress.stars ? "★" : "☆";
        }
      } else if (progress.completed) {
        stars = "Done";
      }
      button.innerHTML =
        "<span class='level-btn-name'></span><span class='level-btn-meta'></span>";
      button.querySelector(".level-btn-name").textContent = level.name;
      button.querySelector(".level-btn-meta").textContent = stars || level.pace;
      item.appendChild(button);
      groups[level.pace].appendChild(item);
    });
  }

  function applySettingsToDom() {
    document.documentElement.setAttribute("data-theme", game.settings.theme);
    document.documentElement.classList.toggle("reduce-motion", motionOff());
    document.documentElement.classList.toggle("scan-mode", game.settings.scan);
    ui.pace.value = game.settings.pace;
    ui.theme.value = game.settings.theme;
    ui.motion.checked = game.settings.reducedMotion;
    ui.mute.checked = game.settings.muted;
    ui.scan.checked = game.settings.scan;
    ui.scanSpeed.value = game.settings.scanSpeed;
    ui.scanSpeed.disabled = !game.settings.scan;
    ui.scanBanner.hidden = !game.settings.scan;
  }

  function renderAll() {
    applySettingsToDom();
    renderBoard();
    renderHud();
    renderLevelList();
    refreshScanItems();
  }

  function recordProgress() {
    var parsed = game.parsed;
    var prev = game.progress[parsed.id] || {};
    var stars =
      parsed.pace === "calm" ? 0 : starsFor(game.state.moves, parsed.par);
    var bestMoves =
      typeof prev.bestMoves === "number"
        ? Math.min(prev.bestMoves, game.state.moves)
        : game.state.moves;
    var bestStars = Math.max(prev.stars || 0, stars);
    game.progress[parsed.id] = {
      completed: true,
      bestMoves: bestMoves,
      stars: parsed.pace === "calm" ? 0 : starsFor(bestMoves, parsed.par) || bestStars
    };
    saveStore();
  }

  function describeEvents(events) {
    var parts = [];
    events.forEach(function (event) {
      if (event.type === "move") {
        parts.push("Bolt moved " + event.dir + ".");
      } else if (event.type === "conveyor") {
        parts.push("A conveyor slid Bolt " + event.dir + ".");
      } else if (event.type === "pickup") {
        parts.push("Bolt picked up a power cell.");
      } else if (event.type === "deliver") {
        parts.push("A garden bot woke up and sprouted.");
      } else if (event.type === "switch") {
        parts.push("The switch opened gate " + event.gate + ".");
      } else if (event.type === "complete") {
        parts.push(
          "Level complete in " +
            event.moves +
            " moves. Every garden bot is awake."
        );
      }
    });
    return parts.join(" ");
  }

  function playEvents(events) {
    var kinds = events.map(function (event) {
      return event.type;
    });
    if (kinds.indexOf("complete") !== -1) {
      chime("complete");
    } else if (kinds.indexOf("deliver") !== -1) {
      chime("deliver");
    } else if (kinds.indexOf("pickup") !== -1) {
      chime("pickup");
    } else if (kinds.indexOf("switch") !== -1) {
      chime("pickup");
    } else {
      chime("move");
    }
  }

  function commitMove(dirName, fromWalk) {
    var result;
    if (game.walking && !fromWalk) {
      return false;
    }
    result = applyMove(game.parsed, game.state, dirName);
    if (!result) {
      if (!fromWalk) {
        announce("Bolt cannot move " + dirName + ".");
        chime("blocked");
      }
      return false;
    }
    game.undo.push(clone(game.state));
    game.state = result.state;
    game.hintDir = null;
    renderBoard();
    renderHud();
    playEvents(result.events);
    announce(describeEvents(result.events));
    if (isComplete(game.state)) {
      recordProgress();
      renderLevelList();
      ui.nextBtn.hidden = false;
    }
    refreshScanItems();
    return true;
  }

  function stopWalk() {
    if (walkTimer) {
      window.clearTimeout(walkTimer);
      walkTimer = null;
    }
    game.walking = false;
  }

  function walkPath(path) {
    var index = 0;
    var delay = motionOff() ? 0 : 140;

    stopWalk();
    if (!path || !path.length) {
      return;
    }
    game.walking = true;
    renderHud();

    function step() {
      if (index >= path.length) {
        game.walking = false;
        renderHud();
        refreshScanItems();
        return;
      }
      commitMove(path[index], true);
      index += 1;
      if (index >= path.length) {
        game.walking = false;
        walkTimer = null;
        renderHud();
        refreshScanItems();
        return;
      }
      if (delay === 0) {
        step();
      } else {
        walkTimer = window.setTimeout(step, delay);
      }
    }

    step();
  }

  function tryMove(dirName) {
    if (isComplete(game.state)) {
      announce("This garden is already awake. Choose another level, or reset to play again.");
      return;
    }
    commitMove(dirName, false);
  }

  function undo() {
    if (!game.undo.length) {
      announce("Nothing to undo yet.");
      return;
    }
    stopWalk();
    game.state = game.undo.pop();
    game.hintDir = null;
    ui.nextBtn.hidden = !isComplete(game.state);
    chime("undo");
    renderAll();
    announce("Undid the last move. Bolt is back to the previous tile.");
  }

  function resetLevel(silent) {
    stopWalk();
    game.state = clone(game.parsed.start);
    game.undo = [];
    game.hintDir = null;
    ui.nextBtn.hidden = true;
    renderAll();
    if (!silent) {
      announce("Level reset. " + game.parsed.blurb);
    }
  }

  function loadLevel(id, silent) {
    if (!parsedById[id]) {
      return;
    }
    game.levelId = id;
    game.parsed = parsedById[id];
    saveStore();
    resetLevel(true);
    if (!silent) {
      announce("Now playing " + game.parsed.name + ". " + game.parsed.blurb);
    }
  }

  function showHint() {
    var path;
    if (isComplete(game.state)) {
      announce("The garden is already awake.");
      return;
    }
    path = solve(game.parsed, game.state);
    if (!path || !path.length) {
      announce("No hint path was found from here. Try undo or reset.");
      return;
    }
    game.hintDir = path[0];
    renderBoard();
    chime("hint");
    announce(
      "Hint: move " +
        path[0] +
        ". The glowing tile is Bolt's next step. About " +
        path.length +
        " moves remain on a short path."
    );
  }

  function onBoardClick(event) {
    var tile = event.target.closest(".tile");
    var r;
    var c;
    var path;
    if (!tile || game.settings.scan) {
      return;
    }
    if (game.walking) {
      return;
    }
    if (isComplete(game.state)) {
      announce("This garden is already awake.");
      return;
    }
    r = Number(tile.dataset.r);
    c = Number(tile.dataset.c);
    if (!isWalkable(game.parsed, game.state, r, c) && game.parsed.tiles[r][c].kind !== "gate") {
      announce("That tile is not a place Bolt can stand.");
      chime("blocked");
      return;
    }
    if (game.parsed.tiles[r][c].kind === "gate" && !game.state.gates[game.parsed.tiles[r][c].id]) {
      announce("That gate is closed. Step on the matching switch first.");
      chime("blocked");
      return;
    }
    path = findPath(game.parsed, game.state, r, c);
    if (!path) {
      announce("Bolt cannot find a safe path to that tile.");
      chime("blocked");
      return;
    }
    if (!path.length) {
      announce("Bolt is already on that tile.");
      return;
    }
    announce("Bolt is walking to row " + (r + 1) + ", column " + (c + 1) + ".");
    walkPath(path);
  }

  function nextLevel() {
    var index = parsedLevels.findIndex(function (level) {
      return level.id === game.levelId;
    });
    var next = parsedLevels[index + 1] || parsedLevels[0];
    loadLevel(next.id);
  }

  function scanActionList() {
    var items = [];
    validMoves(game.parsed, game.state).forEach(function (dir) {
      items.push({ id: "move-" + dir, label: "Move " + dir, run: function () { tryMove(dir); } });
    });
    if (game.undo.length) {
      items.push({ id: "undo", label: "Undo", run: undo });
    }
    if (!isComplete(game.state)) {
      items.push({ id: "hint", label: "Hint", run: showHint });
    }
    items.push({ id: "reset", label: "Reset", run: function () { resetLevel(false); } });
    if (isComplete(game.state)) {
      items.push({ id: "next", label: "Next level", run: nextLevel });
    }
    parsedLevels.forEach(function (level) {
      items.push({
        id: "level-" + level.id,
        label: "Play " + level.name,
        run: function () { loadLevel(level.id); }
      });
    });
    items.push({
      id: "scan-off",
      label: "Turn scan mode off",
      run: function () {
        game.settings.scan = false;
        saveStore();
        stopScan();
        renderAll();
        announce("Scan mode off.");
      }
    });
    return items;
  }

  function clearScanHighlight() {
    document.querySelectorAll(".scan-focus").forEach(function (node) {
      node.classList.remove("scan-focus");
    });
  }

  function highlightScanItem(item) {
    var node = null;
    clearScanHighlight();
    if (!item) {
      return;
    }
    if (item.id.indexOf("move-") === 0) {
      node = $("pad-" + item.id.slice(5));
    } else if (item.id === "undo") {
      node = ui.undoBtn;
    } else if (item.id === "hint") {
      node = ui.hintBtn;
    } else if (item.id === "reset") {
      node = ui.resetBtn;
    } else if (item.id === "next") {
      node = ui.nextBtn;
    } else if (item.id.indexOf("level-") === 0) {
      node = document.querySelector('[data-level="' + item.id.slice(6) + '"]');
    } else if (item.id === "scan-off") {
      node = ui.scan;
    }
    if (node) {
      node.classList.add("scan-focus");
    }
    ui.scanBanner.textContent = "Scan: " + item.label + ". Press Space, Enter, or tap to choose.";
  }

  function refreshScanItems() {
    if (!game.settings.scan) {
      return;
    }
    scanItems = scanActionList();
    if (scanIndex >= scanItems.length) {
      scanIndex = 0;
    }
    highlightScanItem(scanItems[scanIndex]);
  }

  function stopScan() {
    if (scanTimer) {
      window.clearInterval(scanTimer);
      scanTimer = null;
    }
    clearScanHighlight();
  }

  function startScan() {
    stopScan();
    if (!game.settings.scan) {
      return;
    }
    scanItems = scanActionList();
    scanIndex = 0;
    highlightScanItem(scanItems[0]);
    scanTimer = window.setInterval(function () {
      if (!scanItems.length) {
        return;
      }
      scanIndex = (scanIndex + 1) % scanItems.length;
      highlightScanItem(scanItems[scanIndex]);
    }, SCAN_MS[game.settings.scanSpeed] || SCAN_MS.medium);
  }

  function activateScan() {
    var item = scanItems[scanIndex];
    if (!item) {
      return;
    }
    item.run();
    scanIndex = 0;
    refreshScanItems();
  }

  function onKey(event) {
    var key = event.key;
    var dir = null;
    var tag = event.target && event.target.tagName;
    if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") {
      return;
    }
    if (key === "ArrowUp" || key === "w" || key === "W") {
      dir = "up";
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
      dir = "down";
    } else if (key === "ArrowLeft" || key === "a" || key === "A") {
      dir = "left";
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      dir = "right";
    }

    if (game.settings.scan && (key === " " || key === "Enter")) {
      if (event.target && (event.target.tagName === "SELECT" || event.target.tagName === "INPUT")) {
        return;
      }
      event.preventDefault();
      activateScan();
      return;
    }

    if (dir) {
      event.preventDefault();
      tryMove(dir);
      return;
    }
    if (key === "z" || key === "Z" || key === "u" || key === "U") {
      event.preventDefault();
      undo();
    } else if (key === "h" || key === "H") {
      event.preventDefault();
      showHint();
    } else if (key === "r" || key === "R") {
      event.preventDefault();
      resetLevel(false);
    }
  }

  function bind() {
    ui.board.addEventListener("click", onBoardClick);
    ui.padUp.addEventListener("click", function () { tryMove("up"); });
    ui.padDown.addEventListener("click", function () { tryMove("down"); });
    ui.padLeft.addEventListener("click", function () { tryMove("left"); });
    ui.padRight.addEventListener("click", function () { tryMove("right"); });
    ui.undoBtn.addEventListener("click", undo);
    ui.hintBtn.addEventListener("click", showHint);
    ui.resetBtn.addEventListener("click", function () { resetLevel(false); });
    ui.nextBtn.addEventListener("click", nextLevel);

    ui.levelNav.addEventListener("click", function (event) {
      var button = event.target.closest("[data-level]");
      if (button) {
        loadLevel(button.dataset.level);
      }
    });

    ui.pace.addEventListener("change", function () {
      game.settings.pace = ui.pace.value;
      saveStore();
      renderHud();
      announce(
        game.settings.pace === "calm"
          ? "Calm pace: unlimited undo, hints, and no par pressure."
          : game.settings.pace === "standard"
            ? "Standard pace: move-par stars are shown on Standard and Challenge gardens."
            : "Challenge pace: conveyor, switch, and gate gardens are ready when you are."
      );
    });
    ui.theme.addEventListener("change", function () {
      game.settings.theme = ui.theme.value;
      saveStore();
      applySettingsToDom();
      announce(ui.theme.options[ui.theme.selectedIndex].text + " theme on.");
    });
    ui.motion.addEventListener("change", function () {
      game.settings.reducedMotion = ui.motion.checked;
      saveStore();
      applySettingsToDom();
      announce(game.settings.reducedMotion ? "Animations off." : "Gentle animations on.");
    });
    ui.mute.addEventListener("change", function () {
      game.settings.muted = ui.mute.checked;
      saveStore();
      announce(game.settings.muted ? "Sound muted." : "Gentle chimes on.");
    });
    ui.scan.addEventListener("change", function () {
      game.settings.scan = ui.scan.checked;
      saveStore();
      applySettingsToDom();
      if (game.settings.scan) {
        startScan();
        announce("Scan mode on. Space, Enter, or a tap chooses the highlighted action.");
      } else {
        stopScan();
        announce("Scan mode off.");
      }
    });
    ui.scanSpeed.addEventListener("change", function () {
      game.settings.scanSpeed = ui.scanSpeed.value;
      saveStore();
      if (game.settings.scan) {
        startScan();
      }
    });

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", function (event) {
      if (!game.settings.scan) {
        return;
      }
      if (event.target.closest(".a11y-bar")) {
        return;
      }
      event.preventDefault();
      activateScan();
    });
  }

  function cacheUi() {
    ui.live = $("live-status");
    ui.status = $("status-line");
    ui.board = $("board");
    ui.levelName = $("level-name");
    ui.levelBlurb = $("level-blurb");
    ui.moveCount = $("move-count");
    ui.carryState = $("carry-state");
    ui.botState = $("bot-state");
    ui.parWrap = $("par-wrap");
    ui.parValue = $("par-value");
    ui.bestWrap = $("best-wrap");
    ui.bestValue = $("best-value");
    ui.padUp = $("pad-up");
    ui.padDown = $("pad-down");
    ui.padLeft = $("pad-left");
    ui.padRight = $("pad-right");
    ui.undoBtn = $("btn-undo");
    ui.hintBtn = $("btn-hint");
    ui.resetBtn = $("btn-reset");
    ui.nextBtn = $("btn-next");
    ui.levelNav = $("level-nav");
    ui.listCalm = $("list-calm");
    ui.listStandard = $("list-standard");
    ui.listChallenge = $("list-challenge");
    ui.pace = $("pace-mode");
    ui.theme = $("theme-mode");
    ui.motion = $("toggle-motion");
    ui.mute = $("toggle-mute");
    ui.scan = $("toggle-scan");
    ui.scanSpeed = $("scan-speed");
    ui.scanBanner = $("scan-banner");
  }

  function boot() {
    cacheUi();
    loadStore();
    if (typeof game.settings.reducedMotion !== "boolean") {
      game.settings.reducedMotion = prefersReducedMotion();
    } else if (!localStorage.getItem(STORAGE_KEY) && prefersReducedMotion()) {
      game.settings.reducedMotion = true;
    }
    bind();
    loadLevel(game.levelId, true);
    if (game.settings.scan) {
      startScan();
    }
    announce("Welcome to Bolt and Sprout. " + game.parsed.blurb);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(typeof window !== "undefined" ? window : globalThis);
