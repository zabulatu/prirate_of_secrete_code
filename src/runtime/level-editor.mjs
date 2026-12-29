import {commands,createCourse,drawLevel,getRoute,headings,islands,kraken,krakenIsland,levelProblem,
  maxLevelBlocks,modes,offsets,stageKey,stages} from './routes.mjs';
import {mountProgramDrag} from './program-drag.mjs';
import {playBlockTap} from './block-audio.mjs';

const $ = id => document.getElementById(id);
const boardMargin = 2;
const maxCellSize = 76;
const minPathCells = 3;
const samePoint = ([row,col],[otherRow,otherCol]) => row === otherRow && col === otherCol;
const sameLevel = (a,b) => a.direction === b.direction && a.program === b.program;
const defaults = createCourse(null);

function defaultLevel({island,mode,level}) {
  const {direction,program} = getRoute(island,mode,level,defaults);
  return {direction,program};
}

function levelFromPath(path) {
  const steps = path.slice(1).map(([row,col],index) =>
    offsets.findIndex(([dr,dc]) => samePoint([row - dr,col - dc],path[index])));
  const program = steps.map((heading,index) => {
    const turn = index ? (heading - steps[index - 1] + 4) % 4 : 0;
    return (turn === 1 ? 'R' : turn === 3 ? 'L' : '') + 'F';
  }).join('');
  return {direction:steps[0],program};
}

// Pull the last tile toward the pointer; moving back over the path shortens it.
function pullEnd(path, target, isValid) {
  const visited = path.findIndex(point => samePoint(point,target));
  if (visited >= 0) {
    const shorter = path.slice(0,Math.max(visited + 1,minPathCells));
    return isValid(shorter) ? shorter : path;
  }
  let current = path;
  for (;;) {
    const [row,col] = current.at(-1);
    const down = target[0] - row;
    const across = target[1] - col;
    const moves = [[Math.sign(down),0,Math.abs(down)],[0,Math.sign(across),Math.abs(across)]]
      .filter(([, ,distance]) => distance).sort((a,b) => b[2] - a[2]);
    const next = moves.map(([dr,dc]) => [...current,[row + dr,col + dc]]).find(isValid);
    if (!next) return current;
    current = next;
  }
}

// Slide a straight run sideways; the runs on either side stretch to stay connected.
function slideRun(path, index, down, across, isValid) {
  const vertical = Math.abs(down) >= Math.abs(across);
  const axis = vertical ? 0 : 1;
  const corners = path.flatMap((point,i) => {
    const before = path[i - 1];
    const after = path[i + 1];
    return !before || !after || (before[0] !== after[0] && before[1] !== after[1]) ? [i] : [];
  });
  const run = corners.findIndex((from,i) => i < corners.length - 1 && from <= index && index <= corners[i + 1]
    && path[from][axis] === path[corners[i + 1]][axis]);
  if (run < 0 || corners.length < 3) return path;
  const distance = vertical ? down : across;
  for (let shift = distance; shift; shift -= Math.sign(shift)) {
    const points = corners.map((corner,i) => {
      const point = [...path[corner]];
      if (i === run || i === run + 1) point[axis] += shift;
      return point;
    });
    const moved = [points[0]];
    for (const [row,col] of points.slice(1)) {
      while (!samePoint(moved.at(-1),[row,col])) {
        const [r,c] = moved.at(-1);
        moved.push([r + Math.sign(row - r),c + Math.sign(col - c)]);
      }
    }
    if (isValid(moved)) return moved;
  }
  return path;
}

export function mountLevelEditor(commandIcon, save) {
  const board = $('editor-board');
  const steps = $('editor-steps');
  const picker = $('editor-stage');
  const drafts = new Map();
  let levels = {};
  let stage = stages[0];
  let current = defaultLevel(stage);
  let undo = [];
  let redo = [];
  let view = null;
  let grab = null;
  let saving = false;
  const programDrag = mountProgramDrag($('editor-program'),$('editor-palette'),dropBlock);

  const savedLevel = item => levels[stageKey(item)] ?? defaultLevel(item);

  for (const [index,chapter] of [...islands,kraken].entries()) {
    for (const mode of new Set(stages.filter(item => item.island === index).map(item => item.mode))) {
      const group = document.createElement('optgroup');
      group.label = chapter.name + ' · ' + modes[mode].title;
      group.append(...stages.filter(item => item.island === index && item.mode === mode)
        .map(item => new Option('',stageKey(item))));
      picker.append(group);
    }
  }

  function showStatus(message) {
    const problem = levelProblem(stage.island,current);
    const {length} = current.program;
    $('editor-message').textContent = message ?? (problem
      || 'เดิน ' + current.program.replace(/[LR]/g,'').length + ' ช่อง ใช้ ' + length + ' บล็อก'
        + (drafts.has(stageKey(stage)) ? ' · ยังไม่บันทึก' : ''));
    $('editor-message').classList.toggle('editor-problem',!message && Boolean(problem));
    $('editor-save').disabled = saving || Boolean(problem) || !drafts.has(stageKey(stage));
    $('editor-test').disabled = Boolean(problem);
    $('editor-undo').disabled = !undo.length;
    $('editor-redo').disabled = !redo.length;
    $('editor-default').disabled = sameLevel(current,defaultLevel(stage));
    $('editor-previous').disabled = stage === stages[0];
    $('editor-next').disabled = stage === stages.at(-1);
    for (const button of $('editor-palette').children) button.disabled = length >= maxLevelBlocks;
  }

  function labelStages() {
    for (const [index,option] of [...picker.options].entries()) {
      const item = stages[index];
      const key = stageKey(item);
      option.textContent = (islands[item.island] ?? kraken).name + ' · ' + modes[item.mode].title + ' ' + (item.level + 1)
        + (drafts.has(key) ? ' (ยังไม่บันทึก)' : levels[key] ? ' (แก้แล้ว)' : '');
    }
    picker.value = stageKey(stage);
  }

  function fitView(path) {
    const rows = path.map(point => point[0]);
    const cols = path.map(point => point[1]);
    const height = Math.max(...rows) - Math.min(...rows) + 1 + 2 * boardMargin;
    const width = Math.max(...cols) - Math.min(...cols) + 1 + 2 * boardMargin;
    const size = Math.min(maxCellSize,board.clientWidth / width,board.clientHeight / height);
    if (!(size > 0)) return;
    // Fill the board with spare squares so there is always room to drag into.
    const visibleCols = Math.max(width,Math.floor(board.clientWidth / size));
    const visibleRows = Math.max(height,Math.floor(board.clientHeight / size));
    view = {
      size,rows:visibleRows,cols:visibleCols,
      top:Math.min(...rows) - boardMargin - Math.floor((visibleRows - height) / 2),
      left:Math.min(...cols) - boardMargin - Math.floor((visibleCols - width) / 2),
      x:(board.clientWidth - visibleCols * size) / 2,
      y:(board.clientHeight - visibleRows * size) / 2
    };
  }

  function drawBoard(refit = true) {
    const {path} = drawLevel(current);
    if (refit || !view) fitView(path);
    if (!view) return;
    const {size,rows,cols,top,left,x,y} = view;
    const visits = new Map();
    for (const point of path) visits.set(String(point),(visits.get(String(point)) ?? 0) + 1);
    const cells = Array.from({length:rows * cols},(_,index) => {
      const point = [top + Math.floor(index / cols),left + index % cols];
      const cell = document.createElement('div');
      const count = visits.get(String(point));
      cell.className = count > 1 ? 'editor-cell on-path clash' : count ? 'editor-cell on-path' : 'editor-cell';
      cell.style.cssText = 'width:' + size + 'px;height:' + size + 'px;transform:translate('
        + (x + (point[1] - left) * size) + 'px,' + (y + (point[0] - top) * size) + 'px)';
      if (samePoint(point,path[0])) {
        const pirate = new Image();
        pirate.src = '/assets/' + (stage.island === krakenIsland ? 'kraken-ship-' : 'pirate-') + headings[current.direction] + '.webp';
        pirate.alt = 'จุดเริ่ม';
        pirate.draggable = false;
        cell.classList.add('handle');
        cell.append(pirate);
      } else if (samePoint(point,path.at(-1))) {
        const flag = document.createElement('span');
        flag.className = 'flat-icon';
        flag.dataset.icon = 'flag';
        flag.setAttribute('role','img');
        flag.setAttribute('aria-label','ปลายทาง');
        cell.classList.add('handle');
        cell.append(flag);
      }
      return cell;
    });
    board.replaceChildren(...cells);
  }

  function drawProgram() {
    programDrag.cancel();
    steps.replaceChildren(...[...current.program].map((key,index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cmd';
      button.dataset.command = key;
      button.setAttribute('aria-label','ลบ ' + commands[key].label + ' ลำดับ ' + (index + 1));
      button.append(commandIcon(key));
      button.onclick = () => change({...current,program:current.program.slice(0,index) + current.program.slice(index + 1)});
      return button;
    }));
  }

  function setCurrent(next, refit = true) {
    current = next;
    const key = stageKey(stage);
    if (sameLevel(current,savedLevel(stage))) drafts.delete(key);
    else drafts.set(key,current);
    drawBoard(refit);
    drawProgram();
    labelStages();
    showStatus();
  }

  function change(next) {
    if (sameLevel(next,current) || next.program.length > maxLevelBlocks) return;
    undo.push(current);
    redo = [];
    setCurrent(next);
  }

  function dropBlock(key, from, slot) {
    const program = [...current.program];
    if (from >= 0) program.splice(from,1);
    program.splice(slot - Number(from >= 0 && from < slot),0,key);
    change({...current,program:program.join('')});
    void playBlockTap();
  }

  $('editor-palette').append(...Object.entries(commands).map(([key,{label}]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.command = key;
    button.setAttribute('aria-label',label);
    button.append(commandIcon(key));
    button.onclick = () => {
      change({...current,program:current.program + key});
      void playBlockTap();
    };
    return button;
  }));

  function pointAt(event) {
    const box = board.getBoundingClientRect();
    const {size,top,left,x,y} = view;
    return [
      top + Math.floor((event.clientY - box.top - board.clientTop - y) / size),
      left + Math.floor((event.clientX - box.left - board.clientLeft - x) / size)
    ];
  }

  const validPath = path => !levelProblem(stage.island,levelFromPath(path));

  board.addEventListener('pointerdown', event => {
    if (grab || !view || !event.isPrimary || event.button !== 0) return;
    const {path} = drawLevel(current);
    const origin = pointAt(event);
    const index = path.findIndex(point => samePoint(point,origin));
    if (index < 0) return;
    const atEnd = samePoint(origin,path.at(-1));
    grab = {pointerId:event.pointerId,origin,path,index,before:current,
      part:atEnd ? 'end' : index === 0 ? 'start' : 'run'};
    board.setPointerCapture(event.pointerId);
    board.classList.add('dragging');
  });

  board.addEventListener('pointermove', event => {
    if (event.pointerId !== grab?.pointerId) return;
    const target = pointAt(event);
    if (grab.target && samePoint(grab.target,target)) return;
    grab.target = target;
    let path;
    if (grab.part === 'run') {
      path = slideRun(grab.path,grab.index,target[0] - grab.origin[0],target[1] - grab.origin[1],validPath);
    } else if (grab.part === 'end') {
      path = grab.path = pullEnd(grab.path,target,validPath);
    } else {
      const reversed = pullEnd([...grab.path].reverse(),target,points => validPath([...points].reverse()));
      path = grab.path = reversed.reverse();
    }
    // An unfinished program can draw a path that is not valid until it is dragged.
    if (validPath(path)) setCurrent(levelFromPath(path),false);
  });

  function release(event) {
    if (event.pointerId !== grab?.pointerId) return;
    const {before} = grab;
    grab = null;
    board.classList.remove('dragging');
    if (!sameLevel(before,current)) {
      undo.push(before);
      redo = [];
    }
    drawBoard();
    showStatus();
  }
  board.addEventListener('pointerup',release);
  board.addEventListener('pointercancel',release);

  function open(next = stage) {
    grab = null;
    stage = stages.find(item => stageKey(item) === stageKey(next));
    undo = [];
    redo = [];
    $('editor-screen').dataset.art = (islands[stage.island] ?? kraken).art;
    $('editor-hint').textContent = 'ลากโจรสลัด ธง หรือช่องกลางทางเพื่อเปลี่ยนเส้นทาง หรือลากบล็อกลงใน Program'
      + (stage.island === krakenIsland ? ' หนวด Kraken จะวางให้อัตโนมัติตามมุมเลี้ยว' : '');
    setCurrent(drafts.get(stageKey(stage)) ?? savedLevel(stage));
  }

  picker.onchange = () => open(stages[picker.selectedIndex]);
  $('editor-previous').onclick = () => open(stages[stages.indexOf(stage) - 1]);
  $('editor-next').onclick = () => open(stages[stages.indexOf(stage) + 1]);
  $('editor-rotate').onclick = () => change({...current,direction:(current.direction + 1) % 4});
  $('editor-default').onclick = () => change(defaultLevel(stage));
  $('editor-undo').onclick = () => {
    if (!undo.length) return;
    redo.push(current);
    setCurrent(undo.pop());
  };
  $('editor-redo').onclick = () => {
    if (!redo.length) return;
    undo.push(current);
    setCurrent(redo.pop());
  };
  $('editor-save').onclick = async () => {
    const item = stage;
    const key = stageKey(item);
    const sent = current;
    saving = true;
    showStatus('กำลังบันทึก…');
    const result = await save(key,sameLevel(sent,defaultLevel(item)) ? null : sent);
    saving = false;
    if (result.levels) {
      levels = result.levels;
      if (drafts.has(key) && sameLevel(drafts.get(key),savedLevel(item))) drafts.delete(key);
      labelStages();
    }
    showStatus(result.levels ? 'บันทึกแล้ว รอบใหม่และผู้เล่นใหม่จะได้ด่านนี้' : result.error);
  };
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => { if (!grab) drawBoard(); }).observe(board);
  }

  return {
    open,
    stage:() => stage,
    // Drafts can be tried in the admin game before they are saved.
    levels:() => ({...levels,...Object.fromEntries(drafts)}),
    hasDrafts:() => drafts.size > 0,
    reset(next) {
      levels = next;
      drafts.clear();
    }
  };
}
