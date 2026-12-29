import {normalLevels} from './score.mjs';

export const modes = {
  train:{title:'ฝึกซ้อม', count:5},
  normal:{title:'Normal', count:normalLevels},
  hard:{title:'ท้าทาย', count:5},
  escape:{title:'หนี Kraken', count:6}
};
export const islandModes = ['train','normal','hard'];
export const islands = [
  {name:'เกาะมาดากัสการ์', english:'Madagascar Island', skill:'Forward', art:'forward'},
  {name:'เกาะไดโน', english:'Dino Island', skill:'Turn Left', art:'left'},
  {name:'เกาะมังกร', english:'Dragon Island', skill:'Turn Right', art:'right'}
];
export const dinoIsland = 1;
export const dragonIsland = islands.length - 1;
export const krakenIsland = islands.length;
export const kraken = {name:'Kraken', art:'kraken'};
export const legacyCourseVersion = 1;
export const currentCourseVersion = 2;
const dragonFinale = {island:dragonIsland, mode:'hard', count:modes.hard.count, label:'ด่านท้าทายเกาะมังกร'};
const krakenFinale = {island:krakenIsland, mode:'escape', count:modes.escape.count, label:'ด่านหนี Kraken ทั้ง 6 ด่าน'};

export function finalChallenge(version) {
  return version === legacyCourseVersion ? dragonFinale : krakenFinale;
}
export const commands = {
  F:{label:'Forward', icon:'/assets/block-forward.webp'},
  L:{label:'Turn Left', icon:'/assets/block-left.webp'},
  R:{label:'Turn Right', icon:'/assets/block-right.webp'}
};
export const offsets = [[-1,0], [0,1], [1,0], [0,-1]];
export const headings = ['back','right','front','left'];
export const arrows = ['↑','→','↓','←'];
// Each straight route pairs its number of steps with its starting heading.
const forwardRoutes = {
  train: [[2,1], [4,1], [4,1], [5,1], [6,1]],
  normal: [
    [3,1], [4,1], [3,2], [4,2], [4,3],
    [4,0], [5,3], [5,2], [5,1], [5,0]
  ],
  hard: [[8,0], [9,3], [9,2], [10,1], [10,0]]
};
// Straight runs and the starting heading for Dino Island.
const trainingCorners = [
  [[1,1],1], [[2,1],1], [[1,2],1],
  [[2,2],2], [[3,2],1]
];
const normalCorners = [
  [[2,1],1],
  [[1,2],0],
  [[2,1],2],
  [[1,3],3],
  [[3,1],1],
  [[1,1,1],1],
  [[2,1,1],2],
  [[1,2,1],0],
  [[1,1,2],3],
  [[2,1,2],0]
];
const bonusCorners = [
  [[2,4,5,2],1],
  [[4,3,6,1],0],
  [[3,4,6,2],2],
  [[5,4,6,2],3],
  [[2,5,6,3],1]
];
// Keep the original finale for competition rounds created with the first course.
const legacyDragonCorners = [
  [[2,1,2],1,['R','L']],
  [[1,3,2],2,['L','R']],
  [[2,2,1,1],0,['R','L','R']],
  [[1,2,2,1,1],3,['L','L','R','L']],
  [[1,2,2,2,1,1],0,['R','R','L','L','R']]
];
const rightChallengeCorners = [
  [[2,2],1,['R']],
  [[1,3],0,['R']],
  [[2,2,1],3,['R','R']],
  [[2,3,2],2,['R','R']],
  [[1,2,3,1],1,['R','R','R']]
];
const krakenRoutes = [
  [[1,1,1],1,['R','L']],
  [[2,1,2],2,['L','R']],
  [[1,2,2,1],0,['R','L','R']],
  [[2,2,1,2],3,['L','R','L']],
  [[1,2,2,1,2],1,['R','L','R','L']],
  [[2,2,2,1,2,1],0,['L','R','R','L','R']]
];

function makeRoute(lengths, heading, turns = []) {
  const path = [[0,0]];
  let direction = heading;
  for (const [index,length] of lengths.entries()) {
    if (index > 0) direction = (direction + (turns[index - 1] === 'L' ? 3 : 1)) % 4;
    const [dr,dc] = offsets[direction];
    for (let step = 0; step < length; step++) {
      const [row,col] = path.at(-1);
      path.push([row + dr,col + dc]);
    }
  }
  const blocks = Object.keys(commands).filter(key => key === 'F' || turns.includes(key));
  const program = lengths.map((length,index) => 'F'.repeat(length) + (turns[index] ?? '')).join('');
  return {path, direction:heading, blocks, blockCount:program.length, program};
}

export function hasClearWalkway(path) {
  return path.every(([row,col],index) => path.slice(0,Math.max(0,index - 1))
    .every(([earlierRow,earlierCol]) => Math.abs(row - earlierRow) + Math.abs(col - earlierCol) > 1));
}

function spaceWalkway(route) {
  if (hasClearWalkway(route.path)) return route;
  const lengths = route.program.split(/[LR]/).map(run => run.length);
  const turns = route.program.match(/[LR]/g);
  for (const extra of [1,2]) {
    for (const leg of lengths.keys()) {
      const longer = [...lengths];
      longer[leg] += extra;
      const candidate = makeRoute(longer,route.direction,turns);
      if (hasClearWalkway(candidate.path)) return candidate;
    }
  }
  return makeRoute(lengths.map(length => 2 * length),route.direction,turns);
}

function spaceLegacyWalkways(routes, island, version) {
  // Existing competition rounds validate the original finale programs.
  return version === legacyCourseVersion && (island === dinoIsland || island === dragonIsland)
    ? routes.map(spaceWalkway) : routes;
}

function stageRecipe(island, mode, level) {
  if (island === 0) {
    const [length,direction] = forwardRoutes[mode][level];
    return [[length],direction];
  }
  if (island === dragonIsland && mode === 'hard') return legacyDragonCorners[level];
  const corners = mode === 'train' ? trainingCorners : mode === 'normal' ? normalCorners : bonusCorners;
  const [lengths,heading] = corners[level];
  const isDino = island === dinoIsland;
  const turn = isDino ? 'L' : 'R';
  const direction = isDino ? heading : (heading + 2) % 4;
  return [lengths,direction,Array(lengths.length - 1).fill(turn)];
}

function routeVariants(recipe, minSteps, maxSteps, needsUniqueSolution) {
  const [lengths,heading,turns] = recipe;
  const baseline = makeRoute(...recipe);
  const variants = [baseline];
  for (const [leg,original] of lengths.entries()) {
    for (let length = Math.max(1,original - 3); length <= Math.min(10,original + 3); length++) {
      const delta = length - original;
      const steps = baseline.path.length - 1 + delta;
      if (!delta || steps < minSteps || steps > maxSteps) continue;
      const adjusted = [...lengths];
      adjusted[leg] = length;
      const candidate = makeRoute(adjusted,heading,turns);
      const simple = candidate.path.every(([row,col],index) => candidate.path.slice(0,index).every(([r,c],earlier) => {
        const distance = Math.abs(row - r) + Math.abs(col - c);
        return distance > 0 && (!needsUniqueSolution || earlier === index - 1 || distance > 1);
      }));
      if (simple) variants.push(candidate);
    }
  }
  return variants;
}

const legacyRecipes = islands.map((_,island) => Object.fromEntries(islandModes.map(mode => [
  mode,Array.from({length:modes[mode].count},(_,level) => stageRecipe(island,mode,level))
])));
const currentRecipes = [
  ...legacyRecipes.slice(0,dragonIsland),
  {...legacyRecipes[dragonIsland],hard:rightChallengeCorners},
  {escape:krakenRoutes}
];
const alternateFinalRecipe = [[1,1,1,1,2,2],0,['R','L','R','L','R']];

function stepLimits(island, mode, recipe, legacy) {
  if (mode === 'escape') {
    const steps = recipe[0].reduce((total,length) => total + length,0);
    return steps === 3 ? [3,5] : [steps - 1,steps + 1];
  }
  if (mode === 'train') return [2,6];
  if (mode === 'normal') return [3,6];
  return [[7,10],[11,17],legacy ? [4,9] : [3,9]][island];
}

function prepareCourses(recipes, version) {
  const legacy = version === legacyCourseVersion;
  const final = finalChallenge(version);
  const standard = recipes.map((chapter,island) => Object.fromEntries(Object.entries(chapter).map(([mode,levels]) =>
    [mode,spaceLegacyWalkways(levels.map(recipe => makeRoute(...recipe)),island,version)]
  )));
  const variants = recipes.map((island,index) => Object.fromEntries(Object.entries(island).map(([mode,levels]) =>
    [mode,levels.map((recipe,level) => {
      const isFinal = index === final.island && mode === final.mode;
      const [minSteps,maxSteps] = stepLimits(index,mode,recipe,legacy);
      const routes = routeVariants(recipe,minSteps,maxSteps,isFinal);
      if (legacy && isFinal && level === levels.length - 1) {
        routes.push(...routeVariants(alternateFinalRecipe,minSteps,maxSteps,true));
      }
      return routes;
    })]
  )));
  return {standard,variants};
}

const originalCourses = prepareCourses(legacyRecipes,legacyCourseVersion);
const currentCourses = prepareCourses(currentRecipes,currentCourseVersion);

export function seededPicker(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0),16777619);
  return length => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return Math.floor(state / 0x100000000 * length);
  };
}

function chooseStages(levels, pick, recentCounts) {
  return levels.map(variants => {
    const available = variants.filter(route => !recentCounts.includes(route.blockCount));
    const candidates = available.length ? available : variants;
    const counts = [...new Set(candidates.map(route => route.blockCount))];
    const count = counts[pick(counts.length)];
    const matching = candidates.filter(route => route.blockCount === count);
    recentCounts.push(count);
    if (recentCounts.length > 2) recentCounts.shift();
    return matching[pick(matching.length)];
  });
}

export const stages = [
  ...islands.flatMap((_,island) => islandModes.flatMap(mode =>
    Array.from({length:modes[mode].count},(_,level) => ({island,mode,level})))),
  ...Array.from({length:modes.escape.count},(_,level) => ({island:krakenIsland,mode:'escape',level}))
];
export const maxLevelBlocks = 24;

export function stageKey({island,mode,level}) {
  return island + ':' + mode + ':' + level;
}

// A level is stored as its starting heading and the program that solves it.
export function drawLevel({direction,program}) {
  return makeRoute(program.split(/[LR]/).map(run => run.length),direction,program.match(/[LR]/g) ?? []);
}

export function levelProblem(island, level) {
  const {direction,program} = level ?? {};
  if (!Number.isInteger(direction) || direction < 0 || direction > 3
    || typeof program !== 'string' || !/^[FLR]*$/.test(program)) return 'ข้อมูลด่านไม่ถูกต้อง';
  if (program.length > maxLevelBlocks) return 'ใช้ได้ไม่เกิน ' + maxLevelBlocks + ' บล็อก';
  if (program.replace(/[LR]/g,'').length < 2) return 'ต้องเดินอย่างน้อย 2 ช่อง';
  if (!/^F.*F$/.test(program)) return 'ต้องเริ่มและจบด้วย Forward';
  if (/[LR]{2}/.test(program)) return 'ต้องมี Forward คั่นระหว่างการเลี้ยว';
  const {path} = drawLevel(level);
  if (new Set(path.map(String)).size !== path.length) return 'เส้นทางทับกัน';
  // These boards have no walls, so touching paths would open a shortcut.
  if ((island === 0 || island === krakenIsland) && !hasClearWalkway(path)) return 'เส้นทางชิดกันเกินไป เว้นอย่างน้อย 1 ช่อง';
  return null;
}

export function validLevels(value) {
  return Object.fromEntries(stages.flatMap(stage => {
    const key = stageKey(stage);
    const level = value?.[key];
    return level && !levelProblem(stage.island,level)
      ? [[key,{direction:level.direction,program:level.program}]] : [];
  }));
}

function applyLevels(course, levels) {
  const custom = validLevels(levels);
  if (!Object.keys(custom).length) return course;
  return course.map((chapter,island) => Object.fromEntries(Object.entries(chapter).map(([mode,routes]) =>
    [mode,routes.map((route,level) => {
      const replacement = custom[stageKey({island,mode,level})];
      if (!replacement) return route;
      const drawn = drawLevel(replacement);
      return island === krakenIsland ? {...drawn,blocks:Object.keys(commands)} : drawn;
    })]
  )));
}

export function createCourse(seed, version = currentCourseVersion, levels = {}) {
  const course = generateCourse(seed,version);
  return version === legacyCourseVersion ? course : applyLevels(course,levels);
}

function generateCourse(seed, version) {
  const {standard,variants} = version === legacyCourseVersion ? originalCourses : currentCourses;
  if (!seed) return standard;
  const pick = seededPicker(seed);
  const final = finalChallenge(version);
  const requiredCounts = [];
  return variants.map((chapter,island) => Object.fromEntries(Object.entries(chapter).map(([mode,levels]) => {
    const required = mode === 'normal' || (island === final.island && mode === final.mode);
    const selected = chooseStages(levels,pick,required ? requiredCounts : []);
    return [mode,spaceLegacyWalkways(selected,island,version)];
  })));
}

export function getRoute(island, mode, level, course = currentCourses.standard) {
  return course[island]?.[mode]?.[level];
}

export function validFinalChallengeProgram(level, program, course, version = currentCourseVersion) {
  const {island,mode} = finalChallenge(version);
  return typeof program === 'string' && getRoute(island,mode,level,course ?? createCourse(null,version))?.program === program;
}
