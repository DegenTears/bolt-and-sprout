/**
 * Bolt & Sprout — hand-crafted puzzle maps.
 *
 * Each level is a self-contained object. Maps are arrays of equal-length
 * strings. Contributors can copy a level, edit the map, and add it to LEVELS.
 *
 * Map legend
 *   #  wall
 *   .  floor
 *   S  Bolt's start tile (floor)
 *   P  power cell
 *   G  sleeping garden bot
 *   >  conveyor pushing right
 *   <  conveyor pushing left
 *   ^  conveyor pushing up
 *   v  conveyor pushing down
 *   1  floor switch (opens gate A)
 *   2  floor switch (opens gate B)
 *   3  floor switch (opens gate C)
 *   A  closed gate matching switch 1
 *   B  closed gate matching switch 2
 *   C  closed gate matching switch 3
 *
 * pace: "calm" | "standard" | "challenge"
 * par:  move target for 3 stars (Standard & Challenge). Calm levels omit par.
 */
var LEVELS = [
  {
    id: "calm-1",
    name: "First Light",
    pace: "calm",
    blurb: "Meet Bolt, pick up a power cell, and wake the first garden bot.",
    map: [
      "#######",
      "#S...P#",
      "#.....#",
      "#.....#",
      "#G....#",
      "#######"
    ]
  },
  {
    id: "calm-2",
    name: "Around the Hedge",
    pace: "calm",
    blurb: "A hedge sits in the way. Walk around it, then bring the cell home.",
    map: [
      "#######",
      "#S.#P.#",
      "#..#..#",
      "#..#..#",
      "#....G#",
      "#######"
    ]
  },
  {
    id: "calm-3",
    name: "Two Sleepy Friends",
    pace: "calm",
    blurb: "Two garden bots, two power cells. Bolt carries one cell at a time.",
    map: [
      "########",
      "#S.P..G#",
      "#......#",
      "#......#",
      "#G..P..#",
      "########"
    ]
  },
  {
    id: "calm-4",
    name: "Garden Path",
    pace: "calm",
    blurb: "Follow the winding path, gather both cells, and wake both friends.",
    map: [
      "#########",
      "#S..#..P#",
      "#.#.#.#.#",
      "#.#...#G#",
      "#.###.#.#",
      "#P....#G#",
      "#########"
    ]
  },
  {
    id: "standard-1",
    name: "Courtyard",
    pace: "standard",
    par: 12,
    blurb: "A quiet courtyard with a few hedges and one delivery to make.",
    map: [
      "########",
      "#S.....#",
      "#.##.#.#",
      "#.#..#P#",
      "#.#.##.#",
      "#....#G#",
      "########"
    ]
  },
  {
    id: "standard-2",
    name: "Twin Beds",
    pace: "standard",
    par: 22,
    blurb: "Two garden bots nap on opposite sides of the beds.",
    map: [
      "#########",
      "#S..#..P#",
      "#.#.#.#.#",
      "#.#...#.#",
      "#.###.#G#",
      "#P....#.#",
      "#..G....#",
      "#########"
    ]
  },
  {
    id: "standard-3",
    name: "Long Walk",
    pace: "standard",
    par: 38,
    blurb: "An 8×8 garden. Take the long way, then come back with sunshine.",
    map: [
      "##########",
      "#S.......#",
      "#.######.#",
      "#.#....#.#",
      "#.#.##.#P#",
      "#.#.#G.#.#",
      "#...#..#.#",
      "#.######.#",
      "#........#",
      "##########"
    ]
  },
  {
    id: "standard-4",
    name: "Three Little Naps",
    pace: "standard",
    par: 30,
    blurb: "Three cells, three garden bots, and a maze of hedges.",
    map: [
      "##########",
      "#S.P.#..G#",
      "#.##.#.#.#",
      "#....#.#P#",
      "####.#.#.#",
      "#G...#...#",
      "#.######.#",
      "#P....G..#",
      "##########"
    ]
  },
  {
    id: "challenge-1",
    name: "Conveyor Lane",
    pace: "challenge",
    par: 13,
    blurb: "Conveyor belts slide Bolt one tile in the arrow's direction.",
    map: [
      "########",
      "#S>>.P.#",
      "#......#",
      "#......#",
      "#..<<..#",
      "#G.....#",
      "########"
    ]
  },
  {
    id: "challenge-2",
    name: "The Kind Gate",
    pace: "challenge",
    par: 14,
    blurb: "Step on the round switch to open the matching gate.",
    map: [
      "########",
      "#S..1..#",
      "#......#",
      "####A###",
      "#..P...#",
      "#.....G#",
      "########"
    ]
  },
  {
    id: "challenge-3",
    name: "Belt and Latch",
    pace: "challenge",
    par: 20,
    blurb: "Ride the belts, press the switch, then carry the cell through the gate.",
    map: [
      "#########",
      "#S>>..P.#",
      "#.......#",
      "#..1....#",
      "####A####",
      "#.......#",
      "#......G#",
      "#########"
    ]
  },
  {
    id: "challenge-4",
    name: "Workshop Wake-up",
    pace: "challenge",
    par: 34,
    blurb: "Two bots, two cells, a belt, a switch, and a gate. Take it slowly.",
    map: [
      "##########",
      "#S.>..P.G#",
      "#........#",
      "#..2.....#",
      "#####B####",
      "#P.......#",
      "#.......G#",
      "##########"
    ]
  }
];
