export function renderTeamRoster(list, count, names) {
  const label = 'เข้าร่วมแล้ว ' + names.length + ' ทีม';
  if (count.textContent !== label) count.textContent = label;
  if (names.length === list.children.length && names.every((name,i) => list.children[i].textContent === name)) return;
  list.replaceChildren(...names.map(name => {
    const item = document.createElement('li');
    item.textContent = name;
    return item;
  }));
  list.hidden = names.length === 0;
}
