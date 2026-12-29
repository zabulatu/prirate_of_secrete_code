const dragDistance = 7;
const scrollEdge = 28;

function inside(rect,x,y) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function scrollStep(value,start,end) {
  if (value - start < scrollEdge) return -6;
  if (end - value < scrollEdge) return 6;
  return 0;
}

export function mountProgramDrag(pane,palette,commit) {
  const editor = pane.closest('.controls');
  const steps = pane.querySelector('.program-steps');
  let drag = null;
  let drop = null;
  let suppressClick = false;

  const buttons = () => [...steps.querySelectorAll('.cmd')];

  function findDrop(x,y) {
    if (!inside(pane.getBoundingClientRect(),x,y)) return null;
    const tiles = buttons().map((button,index) => ({button,index,rect:button.getBoundingClientRect()}));
    if (!tiles.length) return {slot:0};
    const distanceToRow = ({rect}) => Math.abs(y - rect.top - rect.height / 2);
    const nearest = tiles.reduce((closest,tile) => distanceToRow(tile) < distanceToRow(closest) ? tile : closest);
    const row = tiles.filter(tile => tile.rect.top === nearest.rect.top);
    const item = row.find(({rect}) => x <= rect.right) ?? row.at(-1);
    const overBlock = x >= item.rect.left && x <= item.rect.right;
    const after = drag.from >= 0 && overBlock
      ? item.index > drag.from
      : x >= item.rect.left + item.rect.width / 2;
    return {slot:item.index + Number(after),button:item.button,side:after ? 'after' : 'before'};
  }

  function markDrop(next) {
    if (drop?.button) delete drop.button.dataset.dropSide;
    drop = next;
    if (drop?.button) drop.button.dataset.dropSide = drop.side;
    pane.classList.toggle('program-drop-ready',Boolean(drop));
  }

  function scrollWhileDragging() {
    if (!drag?.ghost) return;
    const {x,y} = drag;
    const box = pane.getBoundingClientRect();
    if (inside(box,x,y)) {
      const {scrollLeft,scrollTop} = pane;
      pane.scrollLeft += scrollStep(x,box.left,box.right);
      pane.scrollTop += scrollStep(y,box.top,box.bottom);
      if (pane.scrollLeft !== scrollLeft || pane.scrollTop !== scrollTop) markDrop(findDrop(x,y));
    }
    drag.frame = requestAnimationFrame(scrollWhileDragging);
  }

  function cancel() {
    if (!drag) return;
    const {button,pointerId,ghost,frame} = drag;
    drag = null;
    if (ghost) {
      cancelAnimationFrame(frame);
      ghost.remove();
      delete button.dataset.dragSource;
      markDrop(null);
      suppressClick = true;
    }
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
  }

  editor.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const button = event.target.closest('button[data-command]');
    if (!button || button.disabled || (!steps.contains(button) && !palette.contains(button))) return;
    const {pointerId,clientX,clientY} = event;
    drag = {button,pointerId,from:buttons().indexOf(button),command:button.dataset.command,
      startX:clientX,startY:clientY,x:clientX,y:clientY,ghost:null,frame:null};
    button.setPointerCapture(pointerId);
  });

  editor.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const {clientX:x,clientY:y} = event;
    if (!drag.ghost) {
      if (Math.hypot(x - drag.startX,y - drag.startY) < dragDistance) return;
      const ghost = document.createElement('div');
      ghost.className = 'program-drag-ghost';
      ghost.setAttribute('aria-hidden','true');
      ghost.append(drag.button.querySelector('img').cloneNode());
      document.body.append(ghost);
      const {width,height} = drag.button.getBoundingClientRect();
      ghost.style.setProperty('--drag-size',Math.min(78,Math.max(width,height)) + 'px');
      drag.button.dataset.dragSource = '';
      drag.ghost = ghost;
      drag.frame = requestAnimationFrame(scrollWhileDragging);
    }
    drag.x = x;
    drag.y = y;
    drag.ghost.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-58%)';
    markDrop(findDrop(x,y));
  });

  editor.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const {command,from,ghost} = drag;
    const destination = ghost ? findDrop(event.clientX,event.clientY) : null;
    cancel();
    if (destination) commit(command,from,destination.slot);
  });

  const cancelPointer = event => {
    if (drag?.pointerId === event.pointerId) cancel();
  };
  editor.addEventListener('pointercancel',cancelPointer);
  editor.addEventListener('lostpointercapture',cancelPointer);
  editor.addEventListener('click', event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  editor.addEventListener('contextmenu', event => {
    if (event.target.closest('button[data-command]')) event.preventDefault();
  });

  return {cancel};
}
