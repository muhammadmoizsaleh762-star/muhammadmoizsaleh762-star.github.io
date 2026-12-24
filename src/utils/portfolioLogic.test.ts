import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../data/portfolioData';
import {
  filterProjects,
  getCategoryCounts,
  computeMajorityVote,
  getMajorityTruthTable,
  resolveRunnerHit,
  validateContactForm,
  buildMailtoHref,
  buildFormSubmitEndpoint,
  buildContactEmailPayload,
  parseFormSubmitResponse,
  formatPhoneHref,
} from './portfolioLogic';

test('getCategoryCounts matches project distribution exactly', () => {
  const counts = getCategoryCounts(PROJECTS);
  assert.equal(counts.All, 6);
  assert.equal(counts['3D & Games'], 2);
  assert.equal(counts['Web Apps'], 3);
  assert.equal(counts['Hardware & Logic'], 1);
});

test('filterProjects filters by category and case-insensitive search query', () => {
  assert.equal(filterProjects(PROJECTS, 'All').length, 6);
  assert.equal(filterProjects(PROJECTS, '3D & Games').length, 2);
  assert.equal(filterProjects(PROJECTS, 'All', 'unity 6').length, 1);
  assert.equal(filterProjects(PROJECTS, 'Web Apps', 'codespaces').length, 1);
  assert.equal(filterProjects(PROJECTS, 'Hardware & Logic', 'unity').length, 0);
  assert.equal(filterProjects(PROJECTS, 'All', '  ').length, 6);
});

test('computeMajorityVote implements Y = AB + BC + AC across all 8 states', () => {
  const table = getMajorityTruthTable();
  assert.equal(table.length, 8);
  for (const row of table) {
    assert.equal(row.output, row.activeCount >= 2);
  }
  const case101 = computeMajorityVote(true, false, true);
  assert.equal(case101.ab, false);
  assert.equal(case101.bc, false);
  assert.equal(case101.ac, true);
  assert.equal(case101.output, true);
});

test('resolveRunnerHit detects lane-matched orb and barrier collisions only inside window', () => {
  assert.equal(resolveRunnerHit(1, { id: 1, lane: 1, z: 0.02, kind: 'orb' }), 'orb');
  assert.equal(resolveRunnerHit(0, { id: 2, lane: 1, z: 0.02, kind: 'barrier' }), 'none');
  assert.equal(resolveRunnerHit(2, { id: 3, lane: 2, z: 0.5, kind: 'barrier' }), 'none');
  assert.equal(resolveRunnerHit(2, { id: 4, lane: 2, z: 0.0, kind: 'barrier' }), 'barrier');
});

test('validateContactForm enforces name, valid email, subject, and message length', () => {
  const invalid = validateContactForm({
    name: '',
    email: 'not-an-email',
    subject: '',
    message: 'short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.subject);
  assert.ok(invalid.errors.message);

  const valid = validateContactForm({
    name: 'Aisha Khan',
    email: 'aisha@example.com',
    subject: '3D Project Collaboration',
    message: 'Would love to collaborate on an interactive WebGL showcase.',
  });
  assert.equal(valid.valid, true);
  assert.equal(Object.keys(valid.errors).length, 0);
});

test('buildMailtoHref and formatPhoneHref produce clean links', () => {
  assert.equal(formatPhoneHref('+92 317 1312886'), 'tel:+923171312886');
  const mailto = buildMailtoHref('muhammadmoiz.saleh762@gmail.com', {
    name: 'Ali',
    email: 'ali@example.com',
    subject: 'Hello',
    message: 'Interested in working together on a Unity project.',
  });
  assert.ok(mailto.startsWith('mailto:muhammadmoiz.saleh762@gmail.com?'));
  assert.ok(mailto.includes('subject=Hello'));
});

test('SpatialHashGrid queries local neighbors accurately in O(1) cell lookup', async () => {
  const { SpatialHashGrid } = await import('./spatialDsa');
  const grid = new SpatialHashGrid(100, 10, 500, 500);
  const pts: [number, number][] = [
    [50, 50],
    [80, 60],
    [450, 450],
    [120, 110],
  ];
  for (let i = 0; i < pts.length; i += 1) {
    grid.insert(i, pts[i][0], pts[i][1]);
  }

  const found: number[] = [];
  grid.forEachInRadius(60, 60, 100, (idx) => found.push(idx));
  assert.ok(found.includes(0));
  assert.ok(found.includes(1));
  assert.ok(found.includes(3));
  assert.ok(!found.includes(2));

  grid.clear();
  const afterClear: number[] = [];
  grid.forEachInRadius(60, 60, 100, (idx) => afterClear.push(idx));
  assert.equal(afterClear.length, 0);
});

test('insertTopK retains strictly K closest entries sorted ascending by distSq', async () => {
  const { insertTopK } = await import('./spatialDsa');
  const buf = Array.from({ length: 3 }, () => ({ index: -1, distSq: Infinity }));
  let count = 0;
  const samples = [
    [0, 900],
    [1, 100],
    [2, 400],
    [3, 25],
    [4, 2500],
    [5, 225],
  ];
  for (const [id, d] of samples) {
    count = insertTopK(buf, count, 3, id, d);
  }
  assert.equal(count, 3);
  assert.deepEqual(
    buf.map((item) => item.index),
    [3, 1, 5]
  );
  assert.deepEqual(
    buf.map((item) => item.distSq),
    [25, 100, 225]
  );
});

test('insertionSortByZDesc sorts depth buffers descending in-place', async () => {
  const { insertionSortByZDesc } = await import('./spatialDsa');
  const items = [{ z: 0.2 }, { z: 0.9 }, { z: 0.5 }, { z: 0.1 }, { z: 0.9 }];
  insertionSortByZDesc(items);
  assert.deepEqual(
    items.map((x) => x.z),
    [0.9, 0.9, 0.5, 0.2, 0.1]
  );
});

test('binarySearchSectionIndex finds last offset <= probe in O(log n)', async () => {
  const { binarySearchSectionIndex } = await import('./spatialDsa');
  const offsets = [700, 1500, 2300, 3100];
  assert.equal(binarySearchSectionIndex(offsets, 400), -1);
  assert.equal(binarySearchSectionIndex(offsets, 700), 0);
  assert.equal(binarySearchSectionIndex(offsets, 1499), 0);
  assert.equal(binarySearchSectionIndex(offsets, 1500), 1);
  assert.equal(binarySearchSectionIndex(offsets, 2900), 2);
  assert.equal(binarySearchSectionIndex(offsets, 4500), 3);
});

test('createProjectSearchIndex powers fast inverted-token and prefix queries', async () => {
  const { createProjectSearchIndex, filterProjects } = await import('./portfolioLogic');
  const index = createProjectSearchIndex(PROJECTS);
  assert.equal(index.counts.All, 6);
  assert.equal(filterProjects(PROJECTS, 'All', 'uni', index).length, 1);
  assert.equal(filterProjects(PROJECTS, 'All', 'react three', index).length, 1);
  assert.equal(filterProjects(PROJECTS, 'Hardware & Logic', '555 timer', index).length, 1);
  assert.equal(filterProjects(PROJECTS, 'All', 'nonexistent_xyz', index).length, 0);
});

test('validateContactForm enforces maximum field lengths', () => {
  const oversized = validateContactForm({
    name: 'A'.repeat(121),
    email: `${'a'.repeat(155)}@example.com`,
    subject: 'S'.repeat(181),
    message: 'M'.repeat(4001),
  });
  assert.equal(oversized.valid, false);
  assert.ok(oversized.errors.name);
  assert.ok(oversized.errors.email);
  assert.ok(oversized.errors.subject);
  assert.ok(oversized.errors.message);
});

test('FormSubmit helpers build endpoint, payload, and parse responses accurately', () => {
  assert.equal(
    buildFormSubmitEndpoint('muhammadmoiz.saleh762@gmail.com'),
    'https://formsubmit.co/ajax/muhammadmoiz.saleh762%40gmail.com'
  );

  const payload = buildContactEmailPayload({
    name: '  Aisha  ',
    email: ' aisha@example.com ',
    subject: ' Internship ',
    message: '  Excited to discuss a Unity 6 internship! ',
  });
  assert.equal(payload.name, 'Aisha');
  assert.equal(payload.email, 'aisha@example.com');
  assert.equal(payload._replyto, 'aisha@example.com');
  assert.equal(payload._subject, '[Portfolio] Internship');
  assert.equal(payload.message, 'Excited to discuss a Unity 6 internship!');

  assert.equal(
    parseFormSubmitResponse(true, { success: 'true', message: 'The email was sent successfully.' }).status,
    'sent'
  );
  assert.equal(parseFormSubmitResponse(true, { success: true }).status, 'sent');
  assert.equal(
    parseFormSubmitResponse(true, {
      success: 'false',
      message: 'This form needs Activation. We have sent you an email.',
    }).status,
    'activation_required'
  );
  assert.equal(parseFormSubmitResponse(false, { success: 'true' }).status, 'error');
  assert.equal(parseFormSubmitResponse(false, null).status, 'error');
});
