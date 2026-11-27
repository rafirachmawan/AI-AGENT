import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIENT_ANCHORS,
  ANCHORS,
  findGridPath,
  gridToWorld,
  inferZoneFromWorld,
  isCellWalkable,
  worldToGrid,
} from '../shared/officeLayout.ts';

test('all named core and ambient office anchors sit on walkable grid cells', () => {
  for (const [id, anchor] of Object.entries(ANCHORS)) {
    assert.equal(
      isCellWalkable(anchor.grid.col, anchor.grid.row),
      true,
      `Core anchor "${id}" at (${anchor.grid.col}, ${anchor.grid.row}) must be walkable`
    );
  }
  for (const [id, anchor] of Object.entries(AMBIENT_ANCHORS)) {
    assert.equal(
      isCellWalkable(anchor.grid.col, anchor.grid.row),
      true,
      `Ambient anchor "${id}" at (${anchor.grid.col}, ${anchor.grid.row}) must be walkable`
    );
  }
});

test('A* pathfinding routes around walls and furniture without touching blocked cells', () => {
  const start = ANCHORS.nadya_desk.grid;
  const goal = ANCHORS.manager_guest.grid;
  const path = findGridPath(start, goal);

  assert.ok(path.length > 0, 'Path from Nadya desk to Manager guest area should be non-empty');

  for (const wp of path) {
    const g = worldToGrid(wp);
    assert.equal(
      isCellWalkable(g.col, g.row),
      true,
      `Waypoint (${g.col}, ${g.row}) must not intersect walls or furniture`
    );
  }

  const finalWorld = path[path.length - 1];
  const expectedGoalWorld = gridToWorld(goal);
  assert.equal(finalWorld.x, expectedGoalWorld.x);
  assert.equal(finalWorld.z, expectedGoalWorld.z);
});

test('A* pathfinding finds route from Dev Bullpen into Meeting Zone and Lounge', () => {
  const pathToMeeting = findGridPath(ANCHORS.dimas_desk.grid, ANCHORS.meeting_dimas.grid);
  assert.ok(pathToMeeting.length > 2);
  for (const wp of pathToMeeting) {
    const g = worldToGrid(wp);
    assert.equal(isCellWalkable(g.col, g.row), true);
  }

  const pathToCoffee = findGridPath(ANCHORS.arga_desk.grid, ANCHORS.coffee_machine.grid);
  assert.ok(pathToCoffee.length > 2);
  for (const wp of pathToCoffee) {
    const g = worldToGrid(wp);
    assert.equal(isCellWalkable(g.col, g.row), true);
  }

  const ambientPath = findGridPath(
    AMBIENT_ANCHORS.ambient_pod_nw.grid,
    AMBIENT_ANCHORS.ambient_focus_pod.grid
  );
  assert.ok(ambientPath.length > 2);
  for (const wp of ambientPath) {
    const g = worldToGrid(wp);
    assert.equal(isCellWalkable(g.col, g.row), true);
  }
});

test('zone inference maps anchor world coordinates to expected office zones', () => {
  assert.equal(inferZoneFromWorld(gridToWorld(ANCHORS.rafi_desk.grid)), 'manager_office');
  assert.equal(inferZoneFromWorld(gridToWorld(ANCHORS.meeting_nadya.grid)), 'meeting_zone');
  assert.equal(inferZoneFromWorld(gridToWorld(ANCHORS.coffee_machine.grid)), 'lounge');
  assert.equal(inferZoneFromWorld(gridToWorld(ANCHORS.dimas_desk.grid)), 'dev_bullpen');
});
