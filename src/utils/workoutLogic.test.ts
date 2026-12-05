import test from 'node:test';
import assert from 'node:assert/strict';
import { WORKOUT_PROGRAM, WEEKLY_SCHEDULE } from '../data/program';
import {
  addExerciseToDay,
  buildYouTubeSearchUrl,
  calculateDayProgress,
  clearDayPrHighlights,
  cloneDefaultProgram,
  createInitialLogs,
  evaluatePersonalRecord,
  extractYouTubeVideoId,
  formatBytes,
  formatTimer,
  formatWeightKg,
  isExerciseComplete,
  normalizeLogs,
  normalizePersonalRecords,
  normalizeProgram,
  parseWeightKg,
  removeExerciseFromDay,
  resetDayCompletion,
  toggleSetCompleted,
  updateExerciseInDay,
  updateSetField,
  updateWorkoutDayInfo,
} from './workoutLogic';

test('PPLUL program dataset has 5 days, 32 exercises, target muscles, and 3 tips each', () => {
  assert.equal(WORKOUT_PROGRAM.length, 5);
  assert.equal(WEEKLY_SCHEDULE.length, 7);

  const expectedCounts = [7, 6, 6, 7, 6];
  WORKOUT_PROGRAM.forEach((day, idx) => {
    assert.equal(day.exercises.length, expectedCounts[idx], `${day.id} exercise count`);
    day.exercises.forEach((ex, exIdx) => {
      assert.equal(ex.order, exIdx + 1);
      assert.ok(ex.targetMuscle.trim().length > 0);
      assert.equal(ex.tips.length, 3);
      ex.tips.forEach((tip) => assert.ok(tip.trim().length > 10));
    });
  });
});

test('set logging, progress calculation, and exercise completion work accurately', () => {
  let logs = createInitialLogs(WORKOUT_PROGRAM);
  const day1 = WORKOUT_PROGRAM[0];
  const bench = day1.exercises[0];

  assert.deepEqual(calculateDayProgress(logs, day1), {
    completedSets: 0,
    totalSets: 22,
    percentage: 0,
  });
  assert.equal(isExerciseComplete(logs, bench), false);

  logs = updateSetField(logs, bench.id, 0, 'weight', '60,5');
  logs = updateSetField(logs, bench.id, 0, 'reps', '10abc');
  assert.equal(logs[bench.id][0].weight, '60.5');
  assert.equal(logs[bench.id][0].reps, '10');

  for (let i = 0; i < bench.sets; i++) {
    const toggled = toggleSetCompleted(logs, bench.id, i);
    assert.equal(toggled.nowCompleted, true);
    logs = toggled.nextLogs;
  }

  assert.equal(isExerciseComplete(logs, bench), true);
  assert.deepEqual(calculateDayProgress(logs, day1), {
    completedSets: 3,
    totalSets: 22,
    percentage: 14,
  });
});

test('resetDayCompletion clears only active day checkmarks while keeping weight, reps, and other days', () => {
  let logs = createInitialLogs(WORKOUT_PROGRAM);
  const day1 = WORKOUT_PROGRAM[0];
  const day2 = WORKOUT_PROGRAM[1];
  const bench = day1.exercises[0];
  const pulldown = day2.exercises[0];

  logs = updateSetField(logs, bench.id, 0, 'weight', '80');
  logs = updateSetField(logs, bench.id, 0, 'reps', '8');
  logs = toggleSetCompleted(logs, bench.id, 0).nextLogs;
  logs = toggleSetCompleted(logs, pulldown.id, 0).nextLogs;

  const afterReset = resetDayCompletion(logs, day1);
  assert.equal(afterReset[bench.id][0].completed, false);
  assert.equal(afterReset[bench.id][0].weight, '80');
  assert.equal(afterReset[bench.id][0].reps, '8');
  assert.equal(afterReset[pulldown.id][0].completed, true);
});

test('normalizeLogs safely restores partial or corrupted localStorage data', () => {
  const restored = normalizeLogs({
    'd1-bench-press': [{ weight: '50', reps: '12', completed: true }],
  });
  assert.equal(restored['d1-bench-press'].length, 3);
  assert.deepEqual(restored['d1-bench-press'][0], { weight: '50', reps: '12', completed: true });
  assert.deepEqual(restored['d1-bench-press'][1], { weight: '', reps: '', completed: false });
});

test('updateWorkoutDayInfo edits workout day type and focus and persists through normalizeProgram', () => {
  const base = cloneDefaultProgram(WORKOUT_PROGRAM);
  const updated = updateWorkoutDayInfo(base, 'day1', 'Chest & Shoulders', 'Dada & Bahu');
  assert.equal(updated[0].shortLabel, 'Chest & Shoulders');
  assert.equal(updated[0].tabLabel, 'Hari 1 (Chest & Shoulders)');
  assert.equal(updated[0].title, 'Hari 1: Chest & Shoulders');
  assert.equal(updated[0].muscleFocus, 'Dada & Bahu');
  assert.equal(updated[1].shortLabel, 'Pull');

  const restored = normalizeProgram(JSON.parse(JSON.stringify(updated)));
  assert.equal(restored[0].tabLabel, 'Hari 1 (Chest & Shoulders)');
  assert.equal(restored[0].muscleFocus, 'Dada & Bahu');
});

test('addExerciseToDay, updateExerciseInDay, and removeExerciseFromDay manage exercises and logs safely', () => {
  let program = cloneDefaultProgram(WORKOUT_PROGRAM);
  let logs = createInitialLogs(program);

  // Add exercise
  const added = addExerciseToDay(
    program,
    logs,
    'day1',
    {
      name: 'Cable Crossover',
      targetMuscle: 'Dada Bawah',
      sets: 4,
      reps: '12-15',
      restSeconds: 75,
      tips: ['Tip 1', 'Tip 2', 'Tip 3'],
    },
    'd1-cable-crossover',
  );
  program = added.nextProgram;
  logs = added.nextLogs;

  assert.equal(program[0].exercises.length, 8);
  assert.equal(program[0].exercises[7].order, 8);
  assert.equal(program[0].exercises[7].name, 'Cable Crossover');
  assert.equal(logs['d1-cable-crossover'].length, 4);

  // Record weight on set 1 then edit exercise increasing sets 4 -> 5
  logs = updateSetField(logs, 'd1-cable-crossover', 0, 'weight', '15');
  logs = toggleSetCompleted(logs, 'd1-cable-crossover', 0).nextLogs;

  const edited = updateExerciseInDay(program, logs, 'day1', 'd1-cable-crossover', {
    name: 'High-to-Low Cable Crossover',
    targetMuscle: 'Dada Bawah & Dalam',
    sets: 5,
    reps: '10-12',
    restSeconds: 90,
    tips: ['Updated 1', 'Updated 2', 'Updated 3'],
  });
  program = edited.nextProgram;
  logs = edited.nextLogs;

  assert.equal(program[0].exercises[7].name, 'High-to-Low Cable Crossover');
  assert.equal(logs['d1-cable-crossover'].length, 5);
  assert.equal(logs['d1-cable-crossover'][0].weight, '15');
  assert.equal(logs['d1-cable-crossover'][0].completed, true);
  assert.equal(logs['d1-cable-crossover'][4].completed, false);

  // Remove first exercise and verify re-indexing
  const removed = removeExerciseFromDay(program, logs, 'day1', 'd1-bench-press');
  program = removed.nextProgram;
  logs = removed.nextLogs;

  assert.equal(program[0].exercises.length, 7);
  assert.equal(program[0].exercises[0].id, 'd1-incline-db-press');
  assert.equal(program[0].exercises[0].order, 1);
  assert.equal(program[0].exercises[6].order, 7);
  assert.equal(logs['d1-bench-press'], undefined);
});

test('extractYouTubeVideoId handles watch, shorts, youtu.be, embed, and rejects invalid URLs', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=15'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtube.com/shorts/abcDEF12345?feature=share'), 'abcDEF12345');
  assert.equal(extractYouTubeVideoId('youtube.com/embed/abcDEF12345'), 'abcDEF12345');
  assert.equal(extractYouTubeVideoId('https://example.com/video'), null);
  assert.equal(extractYouTubeVideoId('not a url'), null);
  assert.equal(extractYouTubeVideoId(''), null);
});

test('formatTimer, formatBytes, and buildYouTubeSearchUrl format expected output', () => {
  assert.equal(formatTimer(150), '02:30');
  assert.equal(formatTimer(5), '00:05');
  assert.equal(formatTimer(-10), '00:00');
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(1024 * 1024 * 1.5), '1.50 MB');
  assert.ok(
    buildYouTubeSearchUrl('Leg Press').includes(
      encodeURIComponent('Leg Press exercise animation proper form'),
    ),
  );
});

test('Personal Record tracking establishes baseline, detects surpassed records, and clears session highlights on day reset', () => {
  assert.equal(parseWeightKg('62,5'), 62.5);
  assert.equal(parseWeightKg('0'), 0);
  assert.equal(parseWeightKg('abc'), 0);
  assert.equal(formatWeightKg(65), '65');
  assert.equal(formatWeightKg(62.5), '62.5');

  // 1. First positive completed lift establishes baseline (no previous record surpassed yet)
  const first = evaluatePersonalRecord({}, 'd1-bench-press', '60', '10', 1000);
  assert.equal(first.updated, true);
  assert.equal(first.surpassedPrevious, false);
  assert.equal(first.nextRecords['d1-bench-press'].bestWeight, 60);
  assert.equal(first.nextRecords['d1-bench-press'].previousBestWeight, 0);

  // 2. Equal or lower lift does NOT trigger a PR update
  const same = evaluatePersonalRecord(first.nextRecords, 'd1-bench-press', '60', '12', 2000);
  assert.equal(same.updated, false);
  assert.equal(same.surpassedPrevious, false);

  const lower = evaluatePersonalRecord(first.nextRecords, 'd1-bench-press', '55', '12', 2500);
  assert.equal(lower.updated, false);
  assert.equal(lower.surpassedPrevious, false);

  // 3. Strictly higher lift surpasses previous record -> surpassedPrevious = true
  const broken = evaluatePersonalRecord(first.nextRecords, 'd1-bench-press', '67.5', '8', 3000);
  assert.equal(broken.updated, true);
  assert.equal(broken.surpassedPrevious, true);
  assert.equal(broken.newWeight, 67.5);
  assert.equal(broken.previousWeight, 60);
  assert.equal(broken.deltaKg, 7.5);
  assert.equal(broken.nextRecords['d1-bench-press'].bestWeight, 67.5);
  assert.equal(broken.nextRecords['d1-bench-press'].previousBestWeight, 60);

  // 4. Normalization restores valid records and drops invalid entries
  const normalized = normalizePersonalRecords({
    'd1-bench-press': broken.nextRecords['d1-bench-press'],
    invalid: { bestWeight: -5 },
  });
  assert.equal(normalized['d1-bench-press'].bestWeight, 67.5);
  assert.equal(normalized.invalid, undefined);

  // 5. Clearing active day PR session highlights preserves other days
  const cleared = clearDayPrHighlights(
    { 'd1-bench-press': true, 'd2-lat-pulldown': true },
    WORKOUT_PROGRAM[0],
  );
  assert.equal(cleared['d1-bench-press'], undefined);
  assert.equal(cleared['d2-lat-pulldown'], true);
});
