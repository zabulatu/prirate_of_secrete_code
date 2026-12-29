import {arrows,commands,headings,offsets} from './routes.mjs';
import {activateAudio} from './audio-context.mjs';
import {playBlockTap} from './block-audio.mjs';
import {speakProgramBlock,stopCountAudio} from './count-audio.mjs';

const side = 5;
const sampleProgram = ['F','L','F'];
const instructions = {
  F:'เดินหน้า 1 ช่อง',
  L:'หันซ้ายอยู่ช่องเดิม',
  R:'หันขวาอยู่ช่องเดิม'
};

export function mountBlockDemo(section, commandIcon, readSpeed) {
  const grid = section.querySelector('#block-demo-grid');
  const actor = section.querySelector('#block-demo-actor');
  const pirate = section.querySelector('#block-demo-pirate');
  const arrow = section.querySelector('#block-demo-arrow');
  const message = section.querySelector('#block-demo-message');
  const palette = section.querySelector('#block-demo-palette');
  const lesson = section.querySelector('#block-demo-lesson');
  const practicePanel = section.querySelector('#block-demo-practice');
  const sequence = section.querySelector('#block-demo-sequence');
  const title = section.querySelector('#block-demo-title');
  const closeButton = section.querySelector('#back-block-demo');
  const resetButton = section.querySelector('#reset-block-demo');
  const speedControls = section.querySelector('.speed-controls');
  const coin = section.querySelector('#block-demo-coin');
  const coinCount = section.querySelector('#block-demo-coins');
  let row, col, direction, coinTile;
  let practicing = false;
  let collected = 0;
  let motionTimer = null;
  let playbackId = 0;
  let speaking = false;

  grid.style.setProperty('--demo-cells',side);
  for (let i = 0; i < side * side; i++) {
    const cell = document.createElement('div');
    cell.className = 'block-demo-cell';
    cell.setAttribute('aria-hidden','true');
    grid.insertBefore(cell,actor);
  }

  function draw(moving) {
    actor.classList.toggle('stepping',moving);
    actor.style.transform = 'translate(' + col * 100 + '%,' + row * 100 + '%)';
    pirate.src = '/assets/pirate-' + headings[direction] + '.webp';
    pirate.alt = 'โจรสลัด ' + arrows[direction];
    arrow.dataset.heading = direction;
  }

  function placeCoin(tile) {
    coinTile = tile;
    const coinRow = Math.floor(tile / side);
    const coinCol = tile % side;
    coin.style.transform = 'translate(' + coinCol * 100 + '%,' + coinRow * 100 + '%)';
  }

  function setBusy(busy) {
    for (const button of palette.children) button.disabled = busy;
  }

  function stop() {
    playbackId++;
    speaking = false;
    window.clearTimeout(motionTimer);
    motionTimer = null;
    delete actor.dataset.turn;
    setBusy(false);
    stopCountAudio();
  }

  function move(key) {
    void playBlockTap();
    if (key === 'F') {
      const [dr,dc] = offsets[direction];
      const nextRow = row + dr, nextCol = col + dc;
      if (nextRow < 0 || nextRow >= side || nextCol < 0 || nextCol >= side) return false;
      row = nextRow;
      col = nextCol;
    } else {
      actor.dataset.turn = key;
      direction = (direction + (key === 'L' ? 3 : 1)) % 4;
    }
    draw(key === 'F');
    return true;
  }

  async function playSample(index) {
    delete actor.dataset.turn;
    sequence.children[index - 1]?.removeAttribute('aria-current');
    if (index === sampleProgram.length) {
      motionTimer = null;
      message.textContent = 'สาธิตจบแล้ว กด × เพื่อไปทดลองบล็อก';
      return;
    }
    const key = sampleProgram[index];
    sequence.children[index].setAttribute('aria-current','step');
    message.textContent = 'คำสั่งที่ ' + (index + 1) + ' · ' + instructions[key];
    const playback = playbackId;
    await speakProgramBlock(key);
    if (playback !== playbackId) return;
    move(key);
    motionTimer = window.setTimeout(() => playSample(index + 1),720);
  }

  async function run(key) {
    if (!practicing || speaking || motionTimer !== null) return;
    const playback = playbackId;
    speaking = true;
    setBusy(true);
    message.textContent = instructions[key];
    await speakProgramBlock(key);
    if (playback !== playbackId) return;
    speaking = false;
    if (!move(key)) {
      message.textContent = 'ถึงขอบสนามแล้ว ลองหันซ้ายหรือขวา';
      setBusy(false);
      return;
    }
    motionTimer = window.setTimeout(() => {
      motionTimer = null;
      delete actor.dataset.turn;
      setBusy(false);
      const position = row * side + col;
      if (key === 'F' && position === coinTile) {
        coinCount.textContent = ++collected;
        const next = Math.floor(Math.random() * (side * side - 1));
        placeCoin(next >= position ? next + 1 : next);
        message.textContent = 'เก็บได้ 1 เหรียญ! ไปหาเหรียญถัดไป';
      }
    },Math.max(280 / readSpeed(),key === 'F' ? 0 : 650));
  }

  for (const key of sampleProgram) {
    const item = document.createElement('li');
    const icon = commandIcon(key);
    icon.alt = commands[key].label;
    item.append(icon);
    sequence.append(item);
  }

  for (const [key,{label}] of Object.entries(commands)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label',label);
    button.append(commandIcon(key));
    button.onclick = () => run(key);
    palette.append(button);
  }

  function reset() {
    stop();
    row = col = Math.floor(side / 2);
    direction = 1;
    collected = 0;
    for (const item of sequence.children) item.removeAttribute('aria-current');
    draw(false);
    coin.hidden = !practicing;
    coinCount.textContent = '0';
    if (practicing) {
      placeCoin(row * side + col + 1);
      message.textContent = 'แตะบล็อกเพื่อพาโจรสลัดไปเก็บเหรียญ';
      return;
    }
    message.textContent = 'ดูว่าบล็อกไหนสว่างขึ้น แล้วสังเกตโจรสลัดทำตาม';
    // Use the opening tap to allow narration before the first move.
    try {
      void activateAudio()?.resumed.catch(() => {});
    } catch {
      // The animation can run without audio.
    }
    motionTimer = window.setTimeout(() => playSample(0),400);
  }

  function showPractice(enabled) {
    practicing = enabled;
    lesson.hidden = enabled;
    practicePanel.hidden = !enabled;
    title.textContent = enabled ? 'ทดลองบล็อก' : 'เตรียมออกเรือ';
    closeButton.setAttribute('aria-label',enabled ? 'ปิดหน้าทดลองบล็อก' : 'ปิดหน้าสาธิต');
    resetButton.hidden = speedControls.hidden = !enabled;
    reset();
  }

  function closeLesson() {
    if (practicing) return false;
    showPractice(true);
    title.focus({preventScroll:true});
    return true;
  }

  section.querySelector('#demo-open-lesson').onclick = () => {
    showPractice(false);
    title.focus({preventScroll:true});
  };
  return {open:() => showPractice(false),closeLesson,reset,stop};
}
