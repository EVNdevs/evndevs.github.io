# The robot simulator

The simulator is an EVN ALPHA you can run programs on without a board: a robot on a line-following course, in a
panel next to your program - with the RoboCup Junior Rescue Line course's 3D elements (ramps, raised tiles and bridges,
seesaws, speed bumps, debris, obstacles) and its evacuation zone, which the robot climbs, rides, scrapes over and bumps into, and a
WRO RoboMission Junior, Elementary and Senior tables with their game objects and referee. It is a board like any other to the extension - you connect to it, Run your program,
watch it in the Board view, open the REPL, stop it - and the same program file runs on a real EVN ALPHA built like
the simulated robot.

## Opening it

Any of these opens the **EVN Simulator** panel and makes the simulated board the one in use:

- **Simulator** under *Start*, in the EVN ALPHA side bar;
- the **Simulator** row of the *Board* view (under the port row);
- **EVN: Open the simulator (a simulated robot to run programs on)** from the Command Palette;
- **EVN: Select board port** and then **EVN simulator** (in the browser IDE: the last entry of the port list).

While the panel is open the simulated board is "plugged in": it is listed as the port **EVN simulator**, the status
bar names it, and the *Board* view's live console connects to it. Close the panel and it is unplugged: the window
goes back to the board it used before (the board you chose, or auto-detect), and other VS Code windows never
switch to the simulator. A real board plugged in while the simulator is open is listed too; **EVN: Select board
port** chooses between them. A board in BOOTSEL mode can be flashed while the simulator is open.

The simulator needs no Python and no mpremote on your computer (a real board does), and it runs in the browser IDE
as it does on the desktop. It is free until the end of 2026; from 2027 it has a 14-day trial, then opens with a licence
key ([Licence](#licence)).

## Licence

The simulator is **free until 31 December 2026**. From 1 January 2027 it is free for **14 days from the first time it
opens** (the trial), and after that it opens with a **licence key**. The panel's header shows which (*Free until 31 Dec
2026*, or the trial's days left: click it to see the licence), and so does the *Simulator* row of the *Board* view (in
its tooltip while the panel is open). A panel that is open when the trial ends stays open: the next opening asks for the
key.

- **Entering a key.** Once the trial is over, opening the simulator asks for one: **Enter licence key**, and paste the
  key - one line of text that starts with `EVNSIM1.` (line breaks that a mail put into it are taken out). It is
  checked as you paste it, and kept once it is right; **EVN: Enter a simulator licence key** does the same at any time.
  A key needs no internet connection and works in the browser IDE as on the desktop; on the desktop, with Settings
  Sync on, it reaches your other computers too.
- **Your licence.** **EVN: Show the simulator licence** says who the licence is for and its last day (or that it does
  not end) - or, without one, until when the simulator is free or the trial's days left. **EVN: Remove the simulator
  licence key** takes the key off this computer.
- **Getting a licence.** Schools in Singapore can buy them through Vendors@Gov. Anyone else: write to
  [kenneth@coresg.tech](mailto:kenneth@coresg.tech).

Turning the computer's clock back does not give the trial's days back. With the clock more than a week before the day
the trial began, the simulator stays shut and says the day it opens again.

### Lessons

The lessons at [learn.coresg.tech](https://learn.coresg.tech) open with a licence key that unlocks them. Not every key
does, so ask for the lessons when you get one. Anyone can read the site's [free preview](https://learn.coresg.tech/preview/).

- **From VS Code.** **EVN: Open lessons** opens the lessons in your browser. If the licence key you entered unlocks
  them, you are signed in; otherwise you see the sign-in page.
- **In a browser.** Paste the key on the site's sign-in page.
- **Devices.** A key is signed in on a few devices at once (each browser is one). The site's *Account* page lists them;
  sign out on one to free its place for another. A device not used for 30 days frees its place by itself.

## Running a program

Everything you do with a board works on the simulated one:

- **Run** (Ctrl+F5, the Run button, *Run on the board* on a file or an example, Run of a blocks program) runs the
  program in the simulator. Its prints and its traceback come to the **EVN ALPHA** terminal; a line number in the
  traceback jumps to the line. **Ctrl-C** in the terminal, the red **Stop** in the status bar, **EVN: Stop all
  motors** or the panel's **Stop** button stop it, and every motor coasts.
- **Upload as main.py** puts the file on the simulated board and starts it, as the board does after
  `evn.reset(start=True)`. Files uploaded to the board can be imported by your programs.
- **The REPL** (the REPL button in the status bar) is the simulated board's prompt.
- **The Board view** shows the simulated robot live: the motors' angles and speeds, the battery, the colour sensors,
  the distance sensors, the IMU and the touch arrays under *I2C devices*. A touch array is listed as the board lists an
  MPR121 (by address), its row `TouchArray(<port>)`; read live, it shows `touched` as a fresh `TouchArray` reads it at the
  chip's defaults: a bit per electrode whose switch is closed (`touched 1`: electrode 0's feeler pressed; OQ 4480 (a)), so
  dragging the robot onto a wall shows it. Its buttons drive the motors (a jog turns a wheel, and the robot moves), and *Read this
  device live* reads a colour sensor over the course. The command line runs Python on the simulated board, with
  `m1`..`m4` and `d<port>` for each colour sensor.

**New program** in the panel's header writes a first line follower for the robot you configured
(`line_follower.py` in your projects folder) and opens it: press Ctrl+F5 to watch it drive. It follows the curves
and the sharp corners; the Rescue Line course's tight zigzags are where a better program starts
(`tools/linefollow/programs/lf_recommended.py` in the firmware repository finishes the whole course). Neither looks
for the 3D elements: on the *Hazards sample* a line follower meets what a real course gives it - a speed bump that
lifts its sensors, the top of a ramp where they read the white as dark, and last an obstacle on the line (on the
straight to the Goal, with floor on both sides for a detour round it) - and a program that handles them (a distance
sensor for the obstacle, the IMU's pitch for the ramp) is the next step.

## The panel

- **Course**: the floor. *Rescue Line* is 28 RoboCup Junior Rescue Line style tiles (300 mm, a 20 mm black line on
  white): curves, sharp corners, zigzags, bumps, hairpins, gaps and a crossing, about 9 m. *Tile set sample* is a map
  of 21 tiles of a real competition set (below), from its Start tile to its Goal, 7.7 m. *Hazards sample (3D)* is a
  map of the rules' 3D elements (below): a speed bump and debris, a long ramp up to a bridge 275 mm over the floor, a
  long ramp down, a seesaw, the way back under the bridge (another bump), and an obstacle on the straight to the Goal. *RCJ game
  sample* is a whole game on 25 tiles: a gap, a bump, a seesaw, a ramp up and down, a T junction and a dead end with
  their green markers, an obstacle, two checkpoints, the evacuation zone with two live victims and a dead one, and the
  line from its exit to the Goal; it lays out with no warnings. The *Oval* is a closed
  loop for timing laps; *Straight*, *Curves*, *Corners*, *Zigzag*, *Bumps*, *Hairpins*, *Gaps* and *Crossings* are
  one kind of tile each; *Empty floor* has no line, for driving and turning. *WRO RoboMission Junior 2026* is the WRO
  table with its 27 game objects and its referee ([WRO RoboMission](#wro-robomission)), *WRO RoboMission Elementary
  2026* the same table with Elementary's mat, its 16 game objects and its referee
  ([WRO RoboMission Elementary 2026](#wro-robomission-elementary-2026)), *WRO RoboMission Senior 2026* the same table
  with Senior's mat, the mosaic frame on its pattern paper, its 71 game objects and its referee
  ([WRO RoboMission Senior 2026](#wro-robomission-senior-2026)). The maps you build are listed
  under *Your maps*.
- **Speed**: how fast simulated time runs against the clock (¼× to 4×). Your program's clock - `wait()`,
  `StopWatch`, `time.ticks_ms()` - is the simulated one, so a program behaves the same at every speed.
- **Board time** (off unless you tick it; remembered): Python's own time counts on that clock too, as on the board -
  each line of your program and each `print()` take about the time the board takes (an approximation from bench
  measurements). Off, only the board's calls (motors, sensors, `wait()`) take time and Python runs at your computer's
  speed. Changing it restarts the simulated board (a few seconds; the robot stays where it is, a WRO card's last score
  is cleared), so it cannot be changed while a program, a challenge or a refereed WRO run runs. A challenge is always scored with it off: a practice Run with it ticked says "no
  score", and a refereed run's score is marked "Board time on".
- **Back to start** puts the robot back on the course's start. **Drag the robot** to put it anywhere, and its
  handle (the dot in front of it) to turn it (Shift: 15° steps). The robot can be moved when no program runs.
- **Follow** keeps the robot in the middle of the view; drag the floor to pan, scroll to zoom.
- **3D** shows the course and the robot in 3D: the tiles at their heights with their line on them, the obstacles,
  bumps and debris, the robot at its height, pitch and roll, and its distance sensors' beams. Drag to turn the view,
  Shift+drag (or a right drag) to move it, scroll to zoom; with **Follow** on, the view follows the robot from behind.
  The robot is put down and turned in the 2D view.
- **Button** is the board's user button (hold it): `evn.button.pressed()` reads it while the program runs (see
  "Good to know" for where). With no program running, pressing and releasing it starts `main.py` when the board has
  one (Upload as main.py, then press the Button). One difference from the board: the board's button starts `main.py`
  only while the board waits for it after a boot, before a computer speaks to it (then it is the REPL's), and again
  after `main.py` ends; the simulator's starts it whenever no program runs. The simulator's button does not stop a
  program (`set_stop_button()` changes nothing here): Stop does.
- The figures in the top left: the run's **time** (from the moment the robot first moves after it was put down;
  it stops when the robot reaches the end of the course, which shows as *finished in ... s*), how far the robot is
  **off the line**, how much of the **course** it has done (laps on the oval), the **battery**, on a course with 3D
  elements the robot's **height** (mm) and its pitch and roll, and each colour sensor's reading, each distance
  sensor's range, the IMU's heading and each motor's speed. When the robot drives off an edge or tips over, the panel
  says so. **Back to start** also puts the seesaws, the obstacles and the debris back where the map has them.

### The tools pane

**Tools** opens a pane where everything works from the keyboard and states its values as text; what a tool does is
also said through a live region, so a screen reader announces it (the panel's route for a learner who cannot drag).

- **The robot's pose** is shown as text (`x 400 mm, y 300 mm, heading 40°`; 0° faces +x, + is to the left). Type a
  **start x, y and heading** and press **Put robot here** (or Enter in a field): the robot is put down there as a drag
  would, when no program runs. A pose off the course, or an empty field, is refused and the reason said.
- **Nudge buttons** move the robot 10 mm along x or y and turn it 5°.
- **Select robot** (or a click on the robot) lets the **arrow keys** do the same: left, right, up, down move it 10 mm
  across the view, Shift with left or right turns it 5°. Escape or a click on the floor lets go. A press that moves
  under 5 px is a click, under 12 px by finger, and past that a drag, which puts the robot down. A dashed box and a line
  of text on the floor mark a selected robot; the keys belong to a text field while it has the focus, and to the map
  builder while it is open. A key never throws a game away: during an RCJ game (and with its result on the card) and
  during a WRO run the arrow keys leave the robot where it is, and say why. A drag, a typed pose and the buttons are
  deliberate, and do what they always did: a new RCJ game, or the end of the WRO run.
- **The pen** sits at the middle of the axle and draws the trail. **Pen is down / up** lifts and lowers it, for every run
  after, and a run's own `simtrail.pen_up()` lasts for that run. **Copy path as CSV** copies what was drawn as
  `x_mm,y_mm` lines, a blank line where the pen came up. **Wheels too** (off by default) draws where each wheel
  touches the floor as well, half the axle track either side of the middle: the left wheel dashed, the right dotted, so
  a spin on the spot draws two circles. With it on, the CSV has `x_mm,y_mm,left_x_mm,left_y_mm,right_x_mm,right_y_mm`.
  The track is the panel's robot's (a level that draws its robot's track per run draws the base robot's here).
  **Keep earlier trails** (off by default) keeps the trail, faint, each time the robot is put back (Back to start, a
  drag, the fields), up to 10: run, put it back, run again, and the runs fan out on the floor (G7.4.3). The line under
  it says how many are kept and how far apart their ends are at most. Unticking it, a new course, a new robot or a
  restarted simulator (Stop where the worker is started again) clears them.
  **Fans** (on by default) draws each run of your last two **Run challenge** batches (a Practice and a round's runs
  too) on the challenge's own course, in a layer of their own (docs/design/BATCH_TRAILS.md D3): the newest batch full,
  the one before faint, each run a thin line numbered at its end, dashed where it did not reach the goal (on a level
  with no goal every run is solid), with a box at each run's start. It is not Keep earlier trails: unticking that leaves
  the fans. A batch on another level replaces them; a new course or a new robot clears them; unticking Fans hides them.
  The line under it says what is drawn. A teacher's Verify draws nothing here (its paths go to the report). The card
  under the runs says the fan in words: "Fan: the ends 62 mm apart at the widest, headings within 9.4° over 10 runs."
- **The errors** show after each run as one line, said by a screen reader too, and with **Print these to the output
  when a run ends** ticked they go to the output as well (off by default, so a program's output stays what the board
  would print). They read the simulator's true pose:
  - the **end-point error** is the gap from the robot to the **target** (typed here, or `simtrail.target()`; with no
    target, the run's start);
  - the **closing error** is the gap between the two ends of the last stroke, from where the pen went down to where it
    came up (no stroke: from the run's start), with the heading faced off beside it. On a level that scores the two as
    one number (its constant `headW`, mm a degree: *Translate and beat*, Grade 5's closing error) the line adds that
    number, from the two it shows: *Closing error 5.0 mm, 3.0° faced off: as one number, 5.0 + 2 × 3.0 = 11.0 mm*; on
    every other course (Empty floor, Shape artist, which score the gap alone) it does not;
  - the **true heading error** is the robot's heading less the target's (no heading given: the run's start's), the
    smaller way round, + to the left.
  - **wheels travelled** is each wheel's true contact path since the Run's start:
    the left and right contact points (the middle +- the axle track / 2, the Wheels too pens' points) summed every
    physics tick from the Run's start to the program's end, so a spin on the spot reads pi x the axle track for each
    wheel (559.2 mm on 178 mm). It is not the encoders: a slipping wheel turns further than it travels, and a program
    reads its encoders itself. A robot moved by hand after the program is not counted (`trailState.ts` `wheelStep`), nor
    is a placement during the Run (the referee's lack of progress, the LoP button: `World.placeGen`). The length is the
    floor plan's (x and y): on a ramp of pitch p the rolled path is longer by 1 / cos p. A program run outside a Run
    (the REPL) leaves the last Run's lengths shown.

  A Run, a robot put down and a new course start the measuring again. After Stop on a computer that has to end the
  worker to stop a program, measuring starts again from where the robot stands.

- **The grid** draws a line every 50, 100, 300 or 500 mm over the course, labelled in mm.
- **Workspace** (off by default; greyed out, with the reason as its tip and its text, on a robot with no arm) shows where
  the arm's hand reaches - the middle of a closed claw, or the last arm's tip without a claw - over the joints' limits and
  the servos' travel, worked out once for the robot as configured (again after an Apply while it is ticked; never each
  tick, and nothing a program reads). The 2D view draws it top-down: the turntable's sector (without a turntable, the ring the robot
  turns in place through), the arm's plane where the turntable points now as a line, and in a second colour how far out
  the claw can point within 10° of straight down, captioned "top-down: heights not shown". The 3D view stands the reach
  in the arm's own plane, turned with the turntable; a camera never sees it. What it says, every number the answer's:
  `Workspace on, with the joint limits: the hand reaches 58 to 225 mm from the shoulder (30 mm ahead of the turntable's
  axis, 70 mm up); nearer than 58 mm the elbow's 150 degree limit stops it, and not every direction is reached at every
  distance. The turntable turns -180 to 180 degrees. ...` (on the turntable preset; with both limits opened, "5 to 225 mm"
  and "the links cannot fold closer (110 and 115 mm long)"). With it on, each marker's line adds the heights the hand
  reaches above that marker (on the preset, 150 mm from the turntable's axis: "the hand reaches above it from 0 to 260 mm
  up"; out of reach: "the hand cannot reach above it"). A
  chain the overlay cannot draw (an arm that leaves its plane, more than two arm joints, an arm riding on a scoop) turns
  the box off and says why. A page can tick it too (`workspace(true)` beside `grid()`).
- **Hand path** (off by default; greyed out, with the reason as its tip and its text, on a robot with no hand: no arm, or
  no arm on a servo or a motor) draws the hand's path - the same hand as the Workspace's - seen from the side, in the
  arm's own plane: s forward from the turntable's axis (no turntable: from the middle of the axle), z up from the floor.
  The plane turns with the turntable, so a turn moves nothing in the view; the text says the turn instead. The simulator
  takes a point every 10 ms of simulated time from each Run's start to its program's end (never while the robot idles
  after it), at the same moments at any Speed, while the pen is down: each pen-down starts a new stroke, so lift the pen
  while homing (a stroke stops at 6000 points, 60 s, and says so). The view is fitted to this Run's path at one scale for
  s and z, so a 1 mm bow on a 66 mm move shows; **Fit all** fits the kept paths too. It draws the floor line when it is
  in view, the shoulder's pivot as a dot with a cross, each stroke solid with a ring at its start and a square at its
  end, the straight line from start to end dashed, and the bow - from the stroke's farthest point square to that line.
  With **Keep earlier trails** on, each Run keeps the path before it (and a put-down keeps it, once), faint and
  dash-dot, up to 10; unticking Keep, a new course or a new robot clears them. With **Workspace** on, the cells the hand
  reaches are shaded behind. The line under the view is said once, when a stroke or the Run ends, e.g.
  `Hand path: stroke 2: 115 mm long, 103 mm start to end; it bows 10.1 mm off the straight line (at 0.24 s, below);
  out of the arm's plane up to 0.0 mm; 1.49 s.` (a stroke under 10 points is "too fast to trace"; one that ends within
  5 mm of its start "barely moved", or "back to within ... of where it began"). **Copy hand path as CSV** copies
  `t_s,s_mm,z_mm,d_mm` lines (d: mm left of the plane), a blank line between strokes. It is for looking only: no
  program reads it and no score uses it, and with the box off the simulator does nothing extra each tick.
- **The ruler** and **the protractor** take typed coordinates: the ruler two points, the protractor a vertex and two
  arms. **Measure** (or Enter in a field) draws them on the 2D view and states the value:
  `Ruler: 500.0 mm from (0, 0) to (300, 400), bearing 53.1°.`,
  `Protractor: 90.0° at (10, 20), from arm 1 (110, 20) to the left to arm 2 (10, 120).` **From robot** fills the first
  point from the robot (the protractor's first arm along its heading), and **Pick on floor** takes clicks for the points
  in turn (Escape stops).
- **Markers** are numbered crosses to drop on the floor, to mark where the robot stopped: **Drop at robot** (or M while
  the robot is selected) marks the middle of the axle, **Drop here** a typed x and y, **Pick on floor** a click each.
  The list states where each one is, how far from the one before and from the robot, with a Remove button for each;
  **Clear** takes them all. They stay across runs, go with the course, and nothing on the course senses them (up to 50).
  With **Mark each run's end** ticked (off at first), each Run drops one where the robot really was when its program
  ended (the run-end line's End), and that line says its number and place (a Python error or a Stop is still marked where the robot was; a Run the simulator itself failed, or whose worker stopped, marks nothing): run again and again to see how far the ends spread (G8.2.1).

**Say the robot's position** (the command *EVN: Say the robot's position*, Ctrl+Alt+P or on a Mac Cmd+Alt+P while the
Simulator panel is active) says the robot's pose through the same live region, in either view: `Robot at x 612 mm, y
448 mm, heading 2°.` On a challenge course with named items (the ones **Show names** labels) it adds the nearest one,
measured from the middle of the axle to the item's middle (an area's centre; a ball where it is now), and its side: `...; nearest: the blue zone,
40 mm ahead.` Ahead and behind are within 45° of the heading and of its back; otherwise to the left or to the right.
It is the pose the panel draws, so it tells a learner who cannot see the screen what a sighted one sees; it is said in
the panel only and never reaches a program, which still cannot read the true pose in a scored run. A panel behind
another tab comes to the front first.

A program reads the same through `simtrail`, a simulator-only module (the board has no pen and no true pose, so `evn`
stays the board's API, and `import simtrail` fails on the board):

```python
import simtrail

simtrail.pen_up()                 # and pen_down(): a new stroke starts where the pen goes down
simtrail.target(600, 450, 90)     # x and y in mm together, heading in degrees (optional); target() goes back to the run's start
simtrail.believed(512, 300)       # where the program thinks the robot is: drawn as a second trail; believed() breaks it
simtrail.believed(512, 300, truth=(520, 296))   # the same, beside a true point the program knows itself (a model's)
print(simtrail.end_error())       # mm
print(simtrail.closing_error())   # mm, the last stroke's ends; closing_error(2) adds 2 mm for each degree between them
print(simtrail.heading_error())   # degrees, + to the left
print(simtrail.report())          # the panel's line
```

`believed(x, y)` (a heading too if wanted) draws what the program believes, an odometry or a twin's estimate, as an
orange dash-dot trail beside the true one (G11's believed path that wanders off the true one). It draws only: it reads
nothing back, so it works in every run, and does nothing where there is no panel (a challenge run, a verification). Each
point is paired with where the robot truly was: the simulated robot at the moment of the call, or, with
`truth=(x, y)` (or `(x, y, heading)`), a true point the program gives itself - for a program whose "robot" is a model of
its own that the simulated one does not follow (G11.3's pure-Python run); those true points are drawn too, as their own
path, green with long dashes, so the believed path is seen leaving them. The pairing is at the call: a program that
calls `believed()` after the robot has stopped pairs every point with where it stopped. A point within 3 mm of the last
is not drawn; `believed()` with no arguments, a point whose x, y or heading is nan or inf (an estimate that ran away:
the point is dropped and the program goes on), and each new Run start a new piece. Under the errors the Tools pane says how many points there are and how far the
last one was from its true point (and which kind of truth it was), and **Copy believed path as CSV** copies
`believed_x_mm,believed_y_mm,believed_heading_deg,true_x_mm,true_y_mm,true_heading_deg,true_from` (a heading empty where
none was given, `true_from` `robot` or `program`). Its other arguments follow `target()`'s rule. Putting the robot down,
a new course or a new robot clears it, as it clears the trail.

`closing_error(2)` is G5's closing error while the pen stays down for the whole run, as the last stroke is then the run.
After a `pen_up()` they part: G5 measures from the run's start to its end, and `closing_error()` stays with the stroke
that ended at the `pen_up()`, whatever the robot does next.

`target()` takes x and y together, with or without a heading, or nothing at all; anything else (`target(100)`,
`target(heading=90)`, `target('a', 5)`, `target(float('nan'), 0)`) raises a `ValueError`, in every run, as the panel's
fields refuse it, and the target set before stays.

**A read is refused in a scored or sealed run**, with `simtrail.ReadRefused` (a `RuntimeError`): every one of these is the true pose. A challenge
run or a verification has no reader at all, and runs in a worker hardened against the program. Under the panel's RCJ or
WRO referee `simtrail` refuses in the same way, but that is the API's refusal and no more: the panel's worker is not
hardened, a program there can use `import js` to read what the worker sends the panel, or to turn the referee off, and
nothing the panel's referee scores is sealed. The pen and the target still work in all of these, doing nothing to the
run, so a program that draws runs as it is. A program that reads stops there, and in a Run challenge that is the program's
end, not a failed run: the run is judged as it stands, and the refusal is stated under its row, so a program that draws
and prints `closing_error()` last keeps its points, while a read mid-program still stops the program at that line. Reads take no simulated time: a loop that calls nothing else stops the simulated clock, as any loop that never
calls the board does.

### The plot

**Plot** opens a pane that plots what a program could print, against time: any motor, any sensor, and every printed
`name=value`. Open it before you press **Run**: nothing is kept while it is shut, and each Run starts it again, shut or
open, so a Run made with it shut leaves it empty, and it says so. To compare two Runs, print both from one program, or
**Copy CSV** after each: a Run keeps no earlier trace.

- **The robot's channels** are named as **Copy setup code** names the objects, and hold what those getters return:
  `left.angle()`, `right.speed()`, `sensor1.normalized()[0]` (the clear channel; `[1]` to `[3]` red, green, blue),
  `distance5.distance()`, `imu.heading()`, `battery.voltage()`; a motor with no object there is `motor4.angle()`, as `motor4 = Motor(4)`. A getter's
  sign and rounding are kept (a mirrored `left` reads as `Motor(1, Direction.COUNTERCLOCKWISE)`), and a motor's angle and
  the heading read from the Run, as `Motor(...)` and `IMU(...)` at a program's start do, on every Run. A colour reading is
  to within a count of the chip. A distance with no target is a gap in the line.
- **The robot's channels assume the setup code, unchanged, made at the program's start.** They do not know what a program
  did to its own objects. After `reset_angle()`, `reset_heading()`, `Motor(..., reset_angle=False)`, a different `Direction`,
  gear or `speed_unit`, `calibrate_black()` or `calibrate_white()` (by far more than a count) or a new exposure on a colour
  sensor, an IMU's `axes()` or its full-turn setting, an object made after a wait, or a second object on a port (the channel
  keeps the first's zero and sign), the program's numbers and these
  differ; with a wheel still turning at **Run**, the zero is out by what it turned until the object was made. For an
  exact value, print it: the pane says this too.
- **Printed channels**: a `name=value` in a printed line is a sample of `name`, so `print("error=%d" % e)` makes a
  channel called `error`, and `print("t=%d w=%d" % (t, w))` makes two. `v = 3 mm/s` and `a=1, b=2` count too. A name is
  ASCII letters, digits and `_`, and the value a number standing alone: `speed=100mm` and `tempé=5` make no channel, and
  `x=1,000` reads 1. `None`, `nan` and `inf` are gaps, `True` and `False` 1 and 0. Printed names are ticked as they come, up
  to six.
- **Traces** are told apart by their line (solid, dashed, dotted and so on), their marker, and a label at the end of the
  line, which sits beside the trace's marker. The list under the plot gives each trace's look and its lowest, highest and
  latest value in words. Six at most. Values closer than a millionth of a millionth of their size are ruled as one value.
  **Each trace in its own strip, on its own scale** gives each trace a strip of its own, stacked over the one x axis
  (time, or what **Against** chooses), for channels of different sizes: each strip states its own lowest and highest
  value at their heights (where both will not fit, the highest as how much more it is, `+0.0003`), so traces on
  different scales never cross or touch. Up to three strips fit the usual plot; four to six make it taller, and the pane
  scrolls. The grid is lighter than the axes, so the traces are the strongest lines on the plot.
- **Pause** stops taking samples so that you can read them: the run goes on, and the line has a gap when you resume. A Run
  that comes while paused has no start here, and the pane says so.
  **Clear** throws the samples away.
- **Cursors A and B** read the samples as text: `A at 2.5 s: left.angle() -120 deg, distance5.distance() 430 mm.`, and with
  both placed the difference, `B less A: ...`. Each is a slider, so the arrow keys step it one sample at a time, Home and
  End go to the ends, and a screen reader says each stop; or type an x and press **Go** (or Enter), or click the plot
  (Shift-click for B). A cursor stays on its sample as more come, until that sample is pushed out; then it moves to the
  oldest. **Cursors off** takes them away.
- **Against** chooses the x axis. On **Automatic** it is time since the plot started, except for a log printed after its
  run: those lines come all at once and carry no time, so they go against their own `t` if they print one, else against
  the line number. A printed channel can be the axis too, for speed against distance. A line printed while the run goes
  sits at the time of the last frame the panel had, about 33 ms of your computer's time; for exact times print your own.

- **Table** shows the samples as a table, the plot's x axis first, 50 rows at a time, following the latest rows until you
  go back with **Earlier rows**. A dash is no sample in that row, `none` a reading of no number. The table, the cursors and
  the list give values to three decimals, or three figures under 1. An axis rules its own step's decimals; where those are too
  wide for the tick, the ticks count from a base the plot states once (`y: 23.0000002 + tick`).
- **Copy CSV** and **Save CSV** export the ticked channels, with `time_s`, the printed `line` where there are printed
  channels, and the column a log is plotted against, every value in full. An empty cell is no sample or no reading. Times
  are the plot's, from its start; a line's own `t` is its own column, and a printed `line`, `time_s` or `run` is headed
  `printed line`, `printed time_s` or `printed run`. Samples that cross a Run (one came while paused) get a `run` column, 1 the
  oldest, as each Run reads from its own zeros. In the browser IDE, **Save CSV** writes to that browser's own store of projects, not
  to your disk; there **Copy CSV** is the way to a spreadsheet.
- **Listen** plays the first ticked trace (the channel list's order) as a tone: the higher the value, the higher the note,
  its lowest value 220 Hz and its highest two octaves up (880 Hz), the pitch exponential in the value (equal steps of value,
  equal musical steps; a trace the axis rules as one value plays one note, 440 Hz). A robot channel, and a printed one the
  pane draws against time, plays on its own clock: each sample lasts to the next, lines printed at one time share the
  time to the next sample evenly (a frame, 1/30 s, when a break or the end comes next), and the sample before a break or
  the end is held 0.1 s. No reading (None) is silence: a run of None is one silence of its own length, at least 0.05 s
  (less when there are so many that 0.05 s each would take over half the time the trace has). A break (a pause, the pane shut, a Run challenge) is a quarter second of silence
  with its own length cut out. Against a printed line or value (a log printed at once) each line is a quarter second. A
  trace longer than 20 s is sped up by the least that fits it in 20 s (a break's silence and the holds are not sped up);
  with more than 10 s of breaks and their holds the trace still gets 10 s, so it plays longer. The words say the time, the speed and a
  silence's shortest. Press it again (**Stop sound**), **Clear**,
  shutting the pane, or a Run that starts the plot again stops it. A program never hears it. (G8.1.7's Deepen: the outer
  wheel's speed as a pitch that stops rising at the motor's limit.)

Each channel keeps its last 6000 samples (200 s of frames), and at most 32 printed names are read: the pane says what went.
A program never sees the plot, and **the plot shows only what a program could print**: never the true pose, the course's
progress, a motor's voltage or a servo's true shaft, so judged runs in the panel show nothing a sensor would not. During
**Run challenge** nothing is taken at all: those runs happen apart from the panel, and their output is in their report.

## Building a map

**Map builder** in the panel's header opens the map builder beside the floor: the tiles of a RoboCup Junior Rescue
Line competition set ("Tile List for Single Set": 37 kinds of tile, 104 tiles), each drawn as it is printed.

- **Place a tile**: click it in the list, then click the grid; it stays picked, so you can place several (Esc puts it
  down). A tile placed on others replaces them.
- **Turn** it with **R** (Shift+R the other way) or a right click, before or after you place it; **drag** a placed
  tile to move it; **Delete** removes the selected one. A drag or turn that would lay a tile on another (closer than
  a bridge's clearance, below) is not made and the builder says so (the map builder has no undo): to replace that
  tile, pick this one in the list and put it on the cell.
- **Green markers** (RoboCup Junior Rescue Line 2026 rules, 3.6): click it, and every junction of the placed tiles
  shows dashed squares where a marker can go - a 25 mm square in the corner between two arms at right angles, just
  before the junction. Click one to put a marker down, click it again to take it up. A robot coming to a junction
  turns left for a marker on its left, right for one on its right, turns round for one on each side (a dead end),
  and goes straight on with none - so one marker serves the two arms on either side of it, as in the rules'
  figures. The T (#70), the crossings (#80, #81), the Y (#71) and the roundabouts (#49, #50: one junction where the
  stem meets the circle, one where the exit leaves it) have them.
- **Heights** (rules 3.2, 3.7): select a tile to give it a **height** (mm, its top over the floor; a ramp's, at its
  drawn bottom end, where the line enters it as drawn: turned round, it is a ramp down). A ramp climbs the height its
  slope makes over its plan: 137.5 mm for a short ramp (#91, #92), 275 mm for a long one (#93, #94). A tile placed
  next to another takes that tile's height where they meet, so a course carries on at the top of a ramp by itself. A
  tile 260 mm or more up (250 mm clear under its 10 mm slab) stands on four 25 mm pillars at its corners and another tile may lie under it - a **bridge**
  (rules 3.2.3: the robot drives under it; Shift+click picks the lower of two tiles); a lower raised tile is solid down
  to the floor, unless a tile lies under it: then it is a bridge too, on pillars, as long as it is at least 225 mm clear
  under its slab over the top of the tile under it (a ramp's high end). Less than the rules' 250 mm clear ("The minimum
  height (space between the floor and the ceiling) will be 25 cm") is warned, within 3.11.5's -10 %; under 225 mm is
  refused, and a tile the builder puts on a cell at any other height takes the place of what is there. A **Height**
  edit that would leave a tile less than that clearance from another tile on its cell is refused instead (the map
  builder has no undo): the tile keeps its height and the builder says the least clearance and the height that
  makes a bridge; to replace the other tile, put this one on the cell. The builder says where the line steps more than the rules' 3 mm from one tile to the next.
- **Seesaw** (rules 3.8): a selected straight (#10, #10E) can be a seesaw: it pivots about a hinge across its middle,
  15° either way unless you set its tilt beside the box (any angle over 0 up to 45°; 20° or more is warned: rules 3.8.2
  "The seesaw will have an incline of less than 20 degrees when tilted to one side", within 3.11.5's +10 % under 22°),
  its drawn bottom end down at the start (turn the tile round for the other end), a 3 mm board.
- **Ramp** (rules 3.7.5: "The line along the ramps can contain gaps, speed bumps, intersections, obstacles, and
  debris."): tick **Ramp** on a selected line tile - a straight, a corner, a curve, a gap tile, a T or a crossing with
  its green markers - to lay it as a ramp of the short ramp's slope (24.6°, climbing 137.5 mm over its cell from its
  height at its drawn bottom end; turn it round for a ramp down). The angle beside the box sets its incline (any angle
  over 0 up to 45°: it climbs 300 mm x tan(angle) over its cell, its slope 300 mm / cos(angle) long); one of the set's
  ramps (#91-#94) has the same **Incline** field. Past the rules' 25° it is warned (3.7.2 "Ramps will not exceed an
  incline of 25 degrees from the horizontal"; within 3.11.5's +10 % to 27.5°, or past it), never refused. Its paint, line and markers lie on the slope, and it
  is a ramp in every rule: its sides are walls, nothing goes under it, it is never a checkpoint, and the referee scores
  it with the ramp it belongs to. A curve's arcs lie on the slope as polylines, a point every 2 mm of arc (seen from
  above every point is on the flat tile's circle; the chords sag at most 0.0125 mm, so the 20 mm line and what a colour
  sensor reads across it are the flat curve's). The Start, the Goal, the raised tiles (#..E) and the set's own ramps
  cannot be laid as one. Its list beside the box picks the drawn side it climbs to - its
  top (as the set's ramps), left, bottom or right - whatever way its line runs, so a T can climb along its stem or
  along its through line. A line that leaves a ramp across its side (the T's stem across the slope) needs a matching
  ramp beside it - a tile laid as a ramp climbing the same way from the same height (a wide ramp), whose joint is
  level: onto a flat tile that side is a wall of up to half the rise, which the builder warns of (rules 3.2.1: 3 mm
  between tiles) and the robot cannot cross. Ticking Ramp or changing its way re-seats the speed bumps, debris and
  obstacles on the tile on its new top. In a map's JSON it is `"ramp": true` on the tile
  (climbing to its drawn top), or `"ramp": 1`, `2` or `3` (its drawn left, bottom, right: quarter turns as `rot` turns;
  `0` is read as `true`).
- **No peak, no dip** (rules 3.7.6: "The ramp must NOT have a drop-off immediately following a rise section, creating
  a peak-line structure or viceversa."): where the line runs from one ramp straight onto another over both their high
  ends (a rise into a drop-off) or both their low ends (a drop-off into a rise), the builder warns - any ramp, the
  set's or a tile laid as one. A flat tile between them is the legal way (as on the RCJ game sample); the map still
  runs (a warning, not a refusal, so a map saved before still loads).
- **Clear of the field's edge** (rules 3.3.4: "The line will be at least 10 cm away from any edge of the field, walls,
  pillars to support ramps, seesaws, and obstacles that do not lie ahead of the robot's path"; 3.5.7: "Obstacles will
  not be placed closer than 25 cm from the edge of the field (including edges of tiles that are elevated by ramps) and
  inclined tiles"): the builder warns, naming the tile and the distance, where the line's ink (its centre less half its
  width) comes within 100 mm of any of those, and where an obstacle comes within 250 mm of the field's edge or of an
  inclined tile. The field's edge is a tile's side with no tile beyond it, or where the tile beyond is more than 5 mm
  higher or lower (judged every 10 mm along the side): a raised tile's side, a ramp's sloped side beside a flat tile
  (not the stretch where they are level), a bridge's sides (an edge for what is at its height, not for the line on the
  floor under it). A ramp's low and high ends where the floor and the raised tile meet them are not edges, nor its side
  beside a ramp climbing the same way from the same height (a wide ramp), nor a side against the evacuation zone at
  its floor's height (the zone's walls count as walls; the line inside the zone is not checked, and an obstacle in it
  keeps 100 mm from its walls, 3.9.6). A seesaw's sides along its axis are always edges (it tilts); its ends are not,
  where the line crosses onto it. An inclined tile (a ramp, a seesaw) counts whole for an obstacle that does not stand
  on it; one standing on a ramp (3.7.5) is measured to the field's edges only, every tile of its ramp left out (a
  wide ramp, a ramp two tiles long: the ramp tiles level with each other along their shared sides). The line keeps clear of the pillars under
  a bridge where it runs below their top, and of an obstacle at its level that it does not run through. A warning, not
  a refusal: a map saved before still opens. The *RCJ game sample* has none; the *Tile set sample* (a showcase of the
  set's tiles, several of them on the field's edge) and the *Hazards sample* (its obstacle on a one-tile-wide straight
  with floor either side to drive round it) are warned.
- **Checkpoint** (rules 3.4): a selected tile can be a checkpoint, where the referee (below) puts the robot back after
  a lack of progress, drawn with a blue *CP* disc; never a tile with a scoring element (3.4.2 "Checkpoints will not be
  located on tiles with scoring elements": a gap, a junction, a ramp, a seesaw, a speed bump or an obstacle - the 5.6.1
  hazards), which the builder refuses. The Goal is refused too, as the simulator's choice (no rule names it): its points
  come at the stop (5.6.3).
- **Obstacle**, **Speed bump**, **Debris** (rules 3.5): click one, then click where it goes; select one to set its
  size (an obstacle's shape, width, depth, height and mass - 0 g fixes it to the floor; a bump's length, width and
  height, at most a tile, 300 x 300 mm, and 10 mm high; a piece of debris's length and diameter, at most 3 mm; the rules'
  figures are accepted to their 3.11.5 tolerance of +-10 % - a bump 330 mm, 11 mm high, debris 3.3 mm - with a warning,
  and refused past it (a bump's length is accepted to 900 mm, as in 0.2.71, so no saved map is dropped: said past
  300 mm); an obstacle under 150 mm is said, under 135 mm as no rules obstacle); R turns it 15°, drag moves it,
  Delete removes it. Each lies on the tile under it (on a ramp: along its slope); what lies on a tile moves with it.
- **Evacuation zone** (rules 3.9): click it, then click the cell for the zone's bottom-left corner. It covers 4 x 3
  cells of the grid (3 x 4 turned), the rules' 120 x 90 cm with its walls: they stand inside its cells (20 mm thick,
  100 mm high), so the tiles round it are untouched and its inside is 1160 x 860 mm. Select it to set its **entrance** and **exit** (a doorway is one cell's edge of its
  outline, 300 mm open - 280 mm on a corner cell, where the next side's wall stands: the entrance has a 25 x 250 mm silver strip on the floor in it, the exit a black one), its **red** and
  **green** evacuation points (30 x 30 cm right-angled triangles in two corners no doorway touches, 60 mm walls,
  hollow), its height, its walls' height (rules 3.9.3: "at least 10 cm high"; 90 to 100 mm is built and warned, within
  3.11.5's -10 %; under 90 refused) and colour (any but red, green and black: white, grey,
  blue, yellow, wood). R turns it, drag moves it (with what lies in it), Delete removes it; no tile goes on its cells.
  Put a tile's line up to each doorway: the line ends at the entrance and begins again at the exit (rules 3.9.1,
  3.9.2), and the dashed line crosses the zone straight from one to the other. The builder says when the line does
  not come to the entrance, runs into a wall, comes in by the exit, or has no line leaving by the exit, and an
  obstacle in the zone less than 100 mm from its wall (3.9.6). One zone a map.
- **Set start**, then click a tile near the side the robot comes in by (on a Start tile, #1, near its middle: the
  robot starts on its bar). Without a start the robot starts on the Start tile, else on the first tile you placed.
  A robot whose body reaches past the start tile's joint from there is pulled back until its front is 5 mm behind it
  (rules 5.4.1: robots start behind the joint); the builder says so when even its axle at the tile's back edge leaves
  its front over the joint, and so does the panel's note at every Run.
- The dashed blue line is the line the robot is scored along, from the start (the green arrow) tile by tile: across
  each tile on its line (through the gaps), into the tile it leads to, turning at each junction as its green markers
  say, until it reaches the Goal (#99), a tile with no line where it arrives, or its own start again (a loop). Under
  the buttons the builder says how long that line is, how many tiles it crosses, and what is wrong: a tile not on
  the line, a line that stops at the edge of a tile, a junction with no marker and no way straight on (a T entered by
  its stem), a roundabout with no marker to leave it by (the line would go round for ever), no Goal at its end, a step
  between tiles, an obstacle under the rules' 150 mm. It also counts the map's 3D elements.
- **Save** keeps the map (in every window, as the robot is); **Drive this map** saves it and makes it the course.
  **Open…** reopens a saved map or a copy of the tile set sample, the hazards sample or the RCJ game sample, **New** starts an empty one, **Delete** forgets a
  saved one. **Export…** writes the map to a `.evnmap.json` file to share, **Import…** reads one. **Import RCJ
  field…** reads a field saved by the RCJ Map Editor (the rescue CMS's JSON), and **Open…** lists the eight **2026
  official fields** (see "Official RCJ fields" below).

The progress, the "off the line" figure and the finish time work on a map as on the named courses. The progress
follows the line in its order. A dead end's arm is on the scoring line twice, out to its end and back. A robot
that turns round within about 100 mm of the end carries on down the arm and on along the line. One that turns
round further from the end, backs down the arm still facing it, or is put down on the way back is not scored on
the way back: its progress counts back down the arm to the junction. One that skips the arm is not given it,
except an arm shorter than about 100 mm, which the progress search reaches across. A robot that leaves the line is scored again where it comes back on if the line it skipped is no longer than 200 mm plus how far
it drove (forward, back and round alike) since its progress last moved. A detour round an obstacle always is, so it
picks up where the robot rejoins. A cut across to a part of the course further on is not: the progress stays where
the robot left the line for the rest of the run, as it follows the line on from there (so a cut is never scored,
and the run does not finish). The one way round that is to drive back and forth off the line for as long as the
part skipped - the distance counts every way the robot goes. The finish time is taken when the robot arrives at the
end of the course from short of it, after it first moved: a robot put down at the end and moved there does not
finish until it leaves and comes back.

What the simulator makes of the tiles:

- **A ramp is 24.6° steep unless its incline is set**: 300 mm of floor for its 330 mm of slope (under the rules' 25°: the tile list gives only
  the length along the slope, so the plan is an assumption), so a long ramp covers two cells and climbs 275 mm. Set
  to another angle it keeps its plan (one cell, two for a long ramp) and climbs plan x tan(angle); its paint keeps its
  place seen from above. The
  *elevated* tiles (#10E, #41E) are the tiles a raised course is built of; any tile can be given a height.
- **Green markers are part of the floor**: the colour sensors see them (green on white: a TCS34725 reads them with
  green above red and blue, and `color()` says `Color.GREEN`: it is the board's classifier), so a program finds them as
  on a real course. The starter program (**New program**)
  does not look for them: it goes straight over a crossing, which is right only where the course has no markers.
- The tiles' geometry comes from the drawings' dimensions and is checked against the drawings' own ink: every
  tile matches within 2 mm (`scripts/test_simulator.js`; the ink is taken out of the PDF by
  `tools/rescue_tiles/extract_masks.py` in the firmware repository).

### Custom tiles: any design within the rules

The library is examples (rules 3.1.4: "There are different tile designs (teams can find examples under Section 3.3,
'Line')"). A map may define its own 300 x 300 mm tiles in `customTiles` and place them by id like a library tile (`rot`,
`z`, `ramp`, `incline`, `checkpoint`, `seesaw`):

```json
"customTiles": [{ "id": "t10", "name": "T, marker 10 mm back",
  "elements": [{ "type": "line", "pts": [[0, 150], [300, 150]], "w": 20, "color": "black" },
               { "type": "line", "pts": [[150, 0], [150, 140]], "w": 20, "color": "black" }],
  "markers": [{ "at": [172.5, 117.5] }] }]
```

- Elements are the library's: `line` (a polyline) and `arc` (centre, radius, from / to degrees), black or red, in the
  tile's frame (x right, y up, 0-300 mm). Routes are derived from the black ink: pieces joined end to end, a line that
  ends on another's ink or crosses it makes a junction, two straight ends facing each other on one line are a gap, a
  line ending at a red strip through the centre (25 x 300 mm, perpendicular to it) makes the tile a Goal. `routes` may
  be declared too; each must be one the drawing carries, and the reverse.
- Green markers are printed on the tile (no `green` on a placement). A marker counts in the corner between two arms at
  right angles of a junction; elsewhere it is painted and warned, not counted.
- Two straight ends of two neighbouring custom tiles facing each other on one line across their seam are a gap too:
  the line runs on across it, the referee scores it once (on whichever of the two tiles comes first in the map's
  `tiles` list, whichever way the line runs), and it is checked as a gap inside a tile is. Each end keeps its own
  tile's height (a ramp beside the seam is no step).
- Ink drawn over ink (a straight drawn again over another on the same line, within 1 degree and 1 mm, or an arc
  drawn again over another on the same circle, centres and radii within 1 mm; either way round, all of it or part) is
  one piece of ink: the union of the two, at the wider width. Ink drawn over ink beside its centre line (a straight
  within 5 degrees, or an arc on the same centre, over 1 mm and under half the two widths' sum apart over more than
  the wider width; ink that only touches is not warned) is not merged - which line is meant is yours to say - and is
  warned "ink drawn over ink near (x, y)", the middle of where they overlap, in the tile editor and in the map.
- The rules' checks warn and never refuse (an official tile may break one); the message says the rule and whether the
  value is within 3.11.5's +-10 %: a black line 10-20 mm wide (3.3.1; each piece has its own width), a gap at most 200
  mm (3.3.2), 50 mm of straight line before each gap (3.3.2; on the tile, when neither way the line runs can have it;
  at the map, for the way the line runs, back to a turn - less half the line's width at the gap - or to the previous
  gap: each gap needs its own 50 mm), the red strip 25 x 300 mm (3.3.5), a junction not at right angles or with more
  than 4 branches (3.6.5), red ink that is not the strip, a strip no line ends at, a marker not "just before" its
  junction (3.6.6), a gap or a marker on a seesaw (3.8.3).
- Refused (the tile cannot be built): an unknown element or colour, a library tile's id or a repeated one, a point or
  ink off the tile, a width over 40 mm, an arc whose radius is not more than half its width or that turns more than
  360 degrees, declared routes the drawing does not carry, more than 64 custom tiles, 200 elements or 32 markers. A
  seesaw needs one straight line along the tile's middle, edge to edge, either way (it tips along it); any other
  custom tile is refused as one.
- The simulator's own readings (not rules): "just before" is within 5 mm of the arm beside the marker and 25 mm of the
  crossing arm; a marker overlapping the line by more than 1 mm is warned; ends join within 0.5 mm, lines are collinear
  within 1 mm and 1 degree; junction arms at right angles within 9 degrees (3.11.5's +-10 % of 90).

**The tile editor** (Map builder, under Tiles: **New tile…**, or select a placed tile and **Edit a copy**; a custom tile
also has **Edit tile**). It draws on one 300 mm tile with a snapping grid: every point on 5 mm (a marker's centre on
2.5 mm, so its side can touch a 10-20 mm line), an arc's radius in 5 mm steps and its ends in 15-degree steps.

- **Straight**: click its two ends. **Arc**: click its centre, its start (that sets the radius), its end (the shorter
  way round; Shift+click the longer). The canvas shows 100 mm round the tile: an arc's centre may lie there (a gentle
  curve), every other point and all the ink stay on the tile. **Gap**: click two points on a straight; the ink between them is cut out.
  **Marker**: click to print a 25 mm green square, click one to take it off. **Red strip**: the Goal's 25 x 300 mm strip
  across the middle, on or off. **Select**: click a piece to select it (outlined). **Line width** (10-20 mm) sets the
  selected piece and the pieces drawn next; **All pieces** sets every black piece of the tile. **Undo** takes back the
  last change; a right click starts the piece being drawn again; Delete or Backspace takes off the selected piece. While
  the editor is open the builder's keys (Delete, R) act on it, never on the placed tile behind it.
- Every change is checked as the map will check it (the same code): the messages under the tile say what is refused and
  why, or the routes, gaps and markers it carries and each warning; the derived routes are drawn dashed on it. A warned
  tile can be saved; a refused one cannot.
- **Save tile** keeps it in the map (`customTiles`, ids `c1`, `c2`, …) and picks it: click the grid to place it, R or a
  right click turns it, as a library tile. It is in the palette before the library. Editing a custom tile changes every
  placement of it; **Delete tile** takes it out with its placements. **Edit a copy** of a library tile loads its lines
  and arcs, with the green markers chosen on that placement printed.

### Official RCJ fields

The RoboCup Junior Rescue Committee publishes the Rescue Line fields it builds in the RCJ Map Editor, the field
editor of the rescue CMS (<https://github.com/robocup-junior/rcj-rescue-cms>). The builder imports such a field as a
map: **Open…** > **2026 official fields** gives the eight 2026 practice fields, #01 `RL2026D1_1` to #08 `RL2026D2_4`
(bundled with the extension), and **Import RCJ field…** reads any field saved from the editor as JSON. The map opens
in the builder as an unsaved copy; **Save** or **Drive this map** keeps it. The import's warnings are in the EVN log.

- **Tiles.** Each CMS tile image is drawn from its traced geometry (`assets/rcj/tiles.json`): a tile the library
  draws the same is the library tile (the start, the straight, the Goal and other common tiles); any other design is
  a custom tile of the map (`cms-tile-12`, …), its lines and arcs as the image draws them, its green markers printed
  on it. The trace's pixel noise is taken out on import (vertices on the editor's 10 mm grid, line ends on the
  junctions and tile edges, widths 10-20 mm); six designs are corrected by hand from their images (named in
  `tiles.json`, `hand`).
- **Course.** The tiles are placed at the CMS's rotations and levels (one level is one ramp tile's rise, 137.5 mm), the
  ramps sloped the way the CMS marks them, the evacuation zone on its cells with its entrance and exit, the
  checkpoints on their tiles. Each tile's speed bumps and obstacles are spread along its line (the RCJ game sample's
  sizes); a speed bump lies wholly on its own tile across the line (10-30 mm of its length on the black ink), off the
  tile's corners and junctions and level on a ramp, at the place where the line
  crosses it nearest its middle (within 40 mm of it on the eight 2026 fields, 50 where the line runs 10 mm off the
  tile's edge) - slid along its length where the line runs close to the tile's edge, so the
  referee scores it on the tile the CMS gives it; where no place on the tile takes it at full length, or none near its
  middle, it is shortened (said); where none takes it at all, it is laid at its share of the line only if that is
  clear of the other items, else left out (said); the victims and
  the evacuation points' corners are placed at random from seed 1, so a field imports the same map every time
  ("Randomise victims" draws others).
- **Checked against the CMS.** For every 2026 field the simulator's tests check that the imported course follows
  the CMS's order tile by tile, from the start through the evacuation zone to the Goal, and that the published
  counts (checkpoints, ramps, seesaws, intersections, gaps, speed bumps, obstacles) read back from the map; the ramps
  as the slopes placed plus the ramp cells laid flat (below), each field's split pinned.
- **Warnings.** The official fields keep their own design; the simulator says where it reads a rule otherwise.
  Most are rules 3.3.4 (a line under 100 mm from the field's edge, a wall or a seesaw), some 3.5.7 (an obstacle
  under 250 mm from an edge or a ramp); #04's tile-76 has 40 mm of straight line before its gap where 3.3.2 asks
  for 50. These are warnings, never refusals: a custom tile's rule checks warn, only its structure is refused. A
  ramp tile the CMS marks with no level change on it or beside it is laid flat, and said; a ramp laid flat is not
  scored as a ramp by the referee (#05 has 3 such cells, #06 all 8, #08 3; on #06 and #08 one of them is the Goal).
- **Not imported:** the field's time limit (`duration`), its second start tile and the evacuation zone's
  lack-of-progress index (the referee keeps its own settings).

The 2026 fields (`assets/rcj/fields-2026`) are the RCJ Rescue Committee's, bundled unmodified with its fields'
copyright kept by the Committee. The tile images (`assets/rcj/tiles`) are from the rescue CMS, used under its MIT
licence (Copyright (c) 2016 Fredrik Lofgren); each folder's `NOTICE.md` gives the source and the licence text.

## The 3D elements

The RoboCup Junior Rescue Line 2026 rules' 3D elements, as the simulator builds them and as the robot meets them:

| Element | Rules | In the simulator |
|---|---|---|
| Ramp | 3.7: up to 25°, one or more tiles; gaps, bumps, intersections, obstacles and debris on it (3.7.5) | a slope of 24.6° (a short ramp climbs 137.5 mm, a long one 275 mm) or the placement's `incline` (over 0 to 45°, warned past 25°), solid down to the floor; its sides are walls; any straight-lined tile laid as one (its *Ramp* box) |
| Raised tile, bridge | 3.2: tiles on a backing, bridges at least 25 cm high on 25 x 25 mm pillars | a tile at a height: under 260 mm solid to the floor unless a tile lies under it, from 260 mm (or over another tile, at least 225 mm clear under its slab; under 250 mm clear warned, 3.11.5's -10 %) a 10 mm slab on corner pillars that the robot drives under; its edges are walls from below and drops from above |
| Seesaw | 3.8: pivots about its middle, under 20°, a straight line | a straight tile tilting 15° either way (or its `incline`, over 0 to 45°, warned from 20°), its low end 3 mm up; it tips when the robot's weight passes its hinge, and stays where it tipped |
| Speed bump | 3.5.1: at most a tile (30 x 30 cm), at most 1 cm, white, black where it crosses the line, fixed | a rounded bump (a circular segment) of the size given, the line's paint on it; 5-900 mm long (0.2.71's limit) and 5-330 mm wide, 1-11 mm high (3.11.5: +-10 %, said past 300 mm or 10 mm) |
| Debris | 3.5.3: at most 3 mm, toothpicks and dowels, not fixed | a dowel of the size given (up to 3.3 mm thick, said past 3 mm), light brown (the sensors see it on the line); a wheel rolling over it kicks it back a little |
| Obstacle | 3.5.4-3.5.6: 15 cm or more, may be heavy or fixed, may be moved | a box or a cylinder of the size and mass given: fixed (0 g) or too heavy to push, the robot stops against it (its wheels slip); light, the robot pushes it, and it slides to rest on the floor |
| Evacuation zone | 3.9: 120 x 90 cm, walls at least 10 cm high (not red, green or black), a silver strip at the entrance, a black one at the exit, red and green evacuation points (30 cm triangles, 6 cm walls, hollow) in corners away from the doorways | 4 x 3 cells, 1200 x 900 mm with its walls: 20 mm thick inside its cells (fixed, 100 mm high unless set; 90 to 100 warned), open at the two doorways, so its inside is 1160 x 860 mm; the strips are painted on the floor in the doorways (25 mm in from the outline); the evacuation points' walls are 10 mm thick and 60 mm high inside their triangles (a robot whose body clears 60 mm passes over them, a distance sensor under 60 mm sees them) |
| Victims | 3.10: 4-5 cm spheres, at most 80 g, an off-centre centre of mass; 2 live (silver, reflective, conductive) and 1 dead (black, not conductive), placed at random on the zone's floor; fake victims (objects or images) to ignore | loose balls (below), 45 mm across, 70 g, the centre of mass 5 mm off the middle (put down with it underneath, as a weighted ball lies); accepted 36-55 mm and up to 88 g (3.11.5's +-10 %, said outside 40-50 mm / 80 g); a live one reads as the silver strip does and is `conductive` (for a gripper's contacts), a dead one reads black; a fake is a 30 mm grey or black ball (not conductive) or a printed disc on the floor (grey print or black); each on the zone's floor, off the evacuation points |


What the robot does on them:

- **It rolls over the heights.** Each wheel rolls over the floor as a circle would - up a bump's edge before it is over
  it - the caster rests on the floor, and the robot's pitch, roll and height follow; where the body or a colour
  sensor would go into the floor (at the foot of a ramp, over a bump) it scrapes over it instead, the caster in the
  air. A robot that drives off an edge lands at once on what is below it (the height is worked out tick by tick: there
  is no falling or bouncing).
- **Gravity pulls it along a slope**: up a ramp the motors push harder (2.3 V more for the default robot at its 0.6 kg)
  and slow down when they cannot; held on a ramp, the robot stays (the tyres grip); left coasting, it rolls back down.
- **Solid things stop it**: obstacles, pillars, the side of a raised tile or a ramp, a seesaw's raised end, the
  evacuation zone's walls and its evacuation points' walls (they stop a pushed obstacle too). A light
  obstacle is pushed, and is stopped in turn by the side of a raised tile, a ramp or a seesaw (it slides onto what
  is at most 20 mm over the surface it stands on, so up a ramp onto the tile at its top; pushed off a raised tile, it
  slides off the edge a few mm a tick rather than tipping, and the side goes on pushing it out after it has come to
  rest, shoving the loose obstacles it then meets - a row of them, up to 8 deep - as far as they can go, at most
  3 mm a tick; a box jammed between the side and a fixed obstacle, or a row stopped by one, stays where it is; a row
  of 12 or more touching loose boxes does not move and stops the robot). What it can climb is about a third of its wheel's diameter (a 3 mm step, a speed bump).
- **Its sensors see the heights**: a colour sensor's view widens and its light falls with its height over the floor
  (half its reading at about 12 mm for one calibrated at 8 mm: a sensor lifted at the top of a ramp reads the white as
  dark), and it sees the line of the tile it is over (not a bridge's over it); a distance sensor's beam stops at the
  first solid thing, the floor ahead of a robot pitched down included; the IMU reads the robot's pitch and roll.
- **The silver strip reads brighter than the white**: tape like a mirror sends a sensor's own light straight back, so
  the simulator gives it about 1.3 times the white paper's reading - at the default exposure a colour sensor's clear
  channel saturates on it (`raw()` and `percent()` tell it from the white; `normalized()` reads 100 on both). That is
  an assumption, not a measurement: a real strip read at an angle sends the light away and reads dark, which the
  simulator does not do.

The robot's **mass**, **body** and **caster** (the configurator's *Chassis*) decide how it climbs, scrapes and
fits under a bridge.

**Loose balls** (the ground the victims, rules 3.10, are built on; a map's `"type": "ball"` object, below) are bodies
of their own, stepped with the robot every millisecond:

- **They fall, bounce and roll.** Dropped, a ball bounces a little (restitution 0.3: about a tenth of the drop back
  up; under 150 mm/s an impact does not bounce) and comes to rest on the floor, a tile or a ramp. On a ramp it rolls as
  a solid sphere does (5/7 of g sin of the slope, less its rolling resistance: 0.01 of its weight's lever), not as a
  sliding block; sliding friction 0.5 turns a skid into rolling.
- **Rolling resistance and an off-centre centre of mass hold it on a slope.** A centred ball stays on a slope under
  about 0.6° and rolls down anything steeper; a ball whose centre of mass is `com` mm off its middle rocks back to rest
  with that point low, so it stays on a slope whose sin is under about `com` / radius (its centre of mass over the
  point it touches: a 45 mm ball with com 11 mm, up to about 29°). A ball at rest for 0.3 s sleeps (costs nothing)
  until something moving comes near it; a ball touching a mechanism's shape does not sleep.
- **Solid things stop it**: the floor, tiles and ramps (their tops, their sides, a bridge's underside), speed bumps
  and debris (it rolls over them), the zone's walls and its evacuation points' walls, the obstacles and pillars (a
  light obstacle takes its push), the robot's body (the robot pushes it, and feels it: a free ball slows it, and a
  ball held by a wall - or by a row of balls a wall holds, or by an obstacle a wall holds - stops it as the wall would,
  the ball never pushed into the wall or up over it; a ball between the robot and an obstacle it pushes, or one too
  heavy for it to push, stays between them, neither drives into it), and the other balls (their momentum kept, the
  same bounce between them). A robot put down on a ball pushes it out of its body 3 mm a tick (3 m/s), and is itself
  moved back off a ball held by a wall at that speed, so a ball beside a wall is never pushed through it.
- **Not modelled**: a ball tipping a seesaw (it rides one, the seesaw does not feel it), the off-centre ball's
  gyroscopic effect, air drag, a ball deforming. The loose obstacles still slide as before (they do not tip or fall
  off an edge).

For a mechanism (a scoop, a claw, a lift's tray) the engine has kinematic shapes: boxes fixed to the robot, placed
each tick relative to its chassis; a shape's motion pushes, carries and lifts the balls it touches (a tray lifts a
ball, a claw closing round one holds it, opening drops it). Two shapes closing on a ball past its size squeeze it:
it stays centred between them and each presses on it with 5 N per mm of overlap. A shape's point meets a ball at most
2 m/s fast: a pose that jumps (a servo snapped round) moves the shape there but hits as 2 m/s, so a ball is never
thrown through a wall - a mechanism that should hit harder must move in steps. Each shape reports what the balls
press on it with (their weight on a tray, a push, a squeeze), the load a motor or servo model stalls on. A squeeze's
force is a stiffness (5 N per mm); a single shape pushing a ball that a wall holds is not: it moves on into the ball
regardless, and the force it reports (about 140 N for a 70 g ball) is the engine's push-out of that overlap (its
200 mm/s limit, the ball's mass, the solver's passes), not a spring - read it as "stalled against something solid",
not as a measure of how hard. They are the
engine's hook for the mechanisms (`World.bodies.addShape` / `setShape` / `removeShape` / `touching` / `shapeForce`),
and the configurator's mechanisms ("Mechanisms", below) are built on them.

**Victims** (rules 3.10) are balls with a kind. The builder's **Live victim**, **Dead victim**, **Fake victim** and
**Fake image** buttons place them (select one to set its kind, size, mass and how far off-centre its centre of mass
is); the evacuation zone's **Randomise victims** puts 2 live + 1 dead (and as many fakes as asked) at random on its
floor from the seed shown - the same seed gives the same places, and the seed moves on by one after each use. They
are 5 mm clear of the walls and 10 mm clear of the evacuation points, the obstacles and each other. A colour sensor
looking down at a victim reads what its patch's rays meet: a live one as the silver strip (brighter than the white), a
dead one as the black paint, each at its own distance (`brightness()`: a sensor mounted 70 mm up reads a live victim
under it about 5 times the white floor and a dead one about half of it, since the ball is closer than the floor it
was calibrated on). A distance sensor's beam meets a victim at the height it is. Not modelled: a silver victim's
mirror (a tilted mirror sends the light away), a fake's shape other than a ball.
For the referee (engine, `victims.ts`): `victimsInPoints(world)` says, for each victim, the evacuation point it lies
entirely inside (in plan, its bottom under the points' 60 mm wall tops) and whether the robot's body or a mechanism's
shape touches it (within 0.5 mm) - rules 5.6.6's successful rescue; `replaceVictimInWorld(world, ball, seed)` puts a
victim carried out of the zone back at random (5.5.6).

## The referee

On a map (built in the map builder, or the samples), a RoboCup Junior Rescue Line referee watches the run and keeps
the score by the 2026 rules (draft of 2026-01-28, sections 3.4 and 5.3-5.7). Its card is under the figures in the
top left: the **score** (the field score, and its line, exit bonus and multiplier), the time **left** of the game,
the **LoP** count with the attempt and the tile reached, and its last events. **referee** turns it off (nothing is
scored and the robot is never put back) and on again (a new game from where the robot is, on the map's field).

- **The game** is 8 minutes, calibration included (5.3.1). It starts when the robot first moves after it was put down
  (a robot needs no calibration here: **calib** counts that many seconds before the run). It ends at 8 minutes, when
  the robot has stood still on the Goal for more than 5 s (the exit bonus), or with **End game** (5.7); its time stops
  there and is the game time (5.7.1).
- **The tile sequence** is the line's, from the start: each tile it crosses, in order (a tile crossed twice is two
  steps; an intersection's routes one step; the evacuation zone one step). The robot has **reached** the next tile
  when more than half of it (25 points of its footprint) is on that tile while it is over that tile's line - its
  line sensors seen from above cover part of it (5.4.6, read with the figures at the end of 5.5 at their drawn
  scale): the band across the robot between its outermost colour sensors, widened by the line's half width and 3 mm
  each side (a sensor that close to the line's centre reads its ink: one edge follower is over the line as well as a
  pair either side of it; a robot with no colour sensor: its centre line, the line's width wide); it crossed into the tile over the
  line, or it came back onto the line there; the zone, when more than half of it is inside.
- **Hazards** (5.6.1) score when the robot reaches the tile after them, once a pass of the sequence (5.6.4: a retry
  after a lack of progress does not score them again): 10 a tile with a gap (a stretch of its route no line covers),
  10 a tile with a speed bump anywhere on it (each bump once: one lying across two tiles scores on the first, a
  tile the course crosses twice scores its bumps on the first pass it scores - a pass skipped after three
  failed attempts leaves them to the next: 5.6.4), 10 each intersection or dead end it passes (5.6.1 counts "10 points per
  intersection/dead end", where gaps and bumps are "per tile with one or more": a roundabout passed through two of its
  junctions scores 20), 10 each inclined tile of a ramp (a long ramp, #93 / #94, is one tile: 10; two ramp tiles in a row: 20), 20 an obstacle by
  its line, 20 a seesaw; nothing in the evacuation zone (5.6.5). **Ramp** sets how a ramp of several inclined tiles
  scores: *per tile* (3.7.4, the default: each inclined tile 10, once) or *per ramp* (10 once for the whole run of
  inclined tiles). The 2025 rules already scored per ramp tile (3.7.4, the summary and the change list) with one
  once-a-ramp sentence left in 5.6.1, and the 2026 final removed that sentence; *per ramp* is kept for a referee who
  reads it the old way.
- **Checkpoints** (3.4): the start tile, and the tiles marked *Checkpoint* in the map builder. A game started on the
  Start tile scores it 5 points as the scoring run starts (the figure under 5.6.3: "When the robot is placed on the
  start tile it receives 5 points for visiting the implicit checkpoint"; always 5, whatever the attempt later).
  Reaching a checkpoint scores each tile since the last one (the zone counts none) at 5 points on the first attempt,
  3 on the second, 1 on the third and 0 after (5.6.3); stopping on the Goal scores the last stretch the same way.
- **A lack of progress** (5.5) is called with **Lack of progress** (the team captain's), or by the referee for what
  5.5.1 names, judged by the figures at the end of 5.5: the robot may lose the line as long as it regains it by the
  next tile, its projection over the line where it leaves that tile. The line lost (5.5.1b): once the robot has lost the line on a tile it may go anywhere within the
  next tile - round an obstacle, bulging over a tile's side onto a tile beside the course or off the tiles - but as
  more than half of it (its footprint's centre) crosses the next tile's exit (the side holding the end of its line,
  or that side's line beside the tile, up to a tile on, not along the tile it is on) its line sensors must be over
  the tile's line there (within the robot's length); it is then the next tile reached, else a lack of progress (figures 1 and 4 fine; 2, and 7 - a
  corner cut out of the corner tile's exit side away from its line - not). A line not in the sequence (5.5.1c), the
  edge-point latch: the front sensors' middle within 20 mm of a tile's line where it crosses the tile's edge,
  20-50 mm past that point the way the robot moves, within 20 degrees of the line there - except where the course's
  own line crosses a joint up to the tile after next and the robot moves on along it. So a branch not taken, a line
  beside the course (figure 5), a later part of it (figure 6) and the course's line driven back onto the tile before
  (figure 3: turned round, or reversing on past the whole tile before) are called; a back-up within the tile or
  back over the joint it has just crossed or the one ahead of it (heading on along the course), a back-up from short
  of a joint it never crossed (the small backward settle at the end of a straight among them), a turn on the spot
  (which also leaves a back-up's call standing), crossing a line square or passing beside it are not. Moving forward,
  the robot must also have been carried at least 5 mm along that line, on it, since its sensors came onto that side of
  the point. That means crossing it (driving over it, or a turn that swings them over it) or coming up beside it, and
  a back-up can take that distance away but never add it. A robot that turns round, or drives on tail first, and stops
  near a joint is not called, and neither is one that stops on a wrong line it has only turned onto. Driving back onto
  the tile before after turning round is called, after 5 mm when the turn or a back-up left the sensors deep past the
  joint, within 60 mm of it. A robot coming back into its own tile over the joint ahead of it is not called either,
  nor one that backs a few mm over the end of a line that is not the course's own joint (on a junction, the branch not
  taken) and drives forward back over it, on along the course: crossing back undoes the back-up's crossing, so that
  side counts its carry from before it. Over a joint of the course up to the tile after next nothing is undone: turned
  round, backed tail first onto the next tile and driven back onto the tile before is figure 3. A branch the course
  takes only later, coming back through the junction, is not yet such a joint, so that back-up and return is not
  called on the first pass either; on the second pass the branch it took the first time is a joint, and the same
  back-up and return over it is called.
  Nothing else is automatic: stopping, circling or wandering off
  the course are not against the rules. For unattended runs the engine's `autoCaptain`
  setting (off) calls the team captain's 5.5.1a, logged as the captain's, when the robot's centre is over `offTiles`
  (300 mm) off the tiles, over `lostOff` (400 mm) from the line, or after `autoCaptainS` (30 s) without 10 mm of
  progress along the course; and, on an RCJ course level's run (OQ 839, ruled 2026-12-02), after 60 s in the
  evacuation zone or on the step before it without reaching the next step or a rescue (`zoneCaptainS`; the panel's
  settings leave it off). Reaching the next tile is 5.4.6's, the same test: more than half of the robot on it
  while its body is over its part of the line, or its exit crossed over the line as above. The robot is put
  on the last checkpoint, on its line facing on (the start: where the course starts), with its program still running;
  the seesaws ahead are tipped down toward it (5.5.7); with **press** on (the default) the start button is held 200
  ms for it (4.2.8: after a lack of progress a team may use only this button and at most one switch cutting the power), which
  `evn.button.pressed()` reads - turn **press** off for a program that stops itself on a button press, or the
  referee's press stops it. **LoP: restart** (4.2.8's power switch: the team's declared procedure) restarts the
  program instead, as switching the robot off and on would: the running program ends at once (a KeyboardInterrupt, every
  motor coasts), so the robot stays on the checkpoint; the board resets and runs `main.py` (upload the program as
  main.py; without one the board just restarts); and with **press** on, main.py's first read of the button (within
  10 s of its start) sees it held for 200 ms, so a program that waits for the button when it starts runs either way,
  after a pause or a calibration too. The restart is given up when the robot moves before main.py runs (the extension
  did not run it: the console was busy, say). What remains: a program that makes no further board call (a
  pure-Python loop) may not take that stop, and where the panel has no shared memory the board's restart then ends the
  panel's worker - a new game, as a **Stop** there is. A program started or the
  board reset right after a lack of progress (before the robot moves again) is that procedure, not practice (below). After three failed attempts at a checkpoint the robot goes on to the next one, its
  tiles and hazards unscored (5.5.5: *skip after 3*, the default); *retry after 3* keeps it trying, at 0 points a tile.
- **The evacuation zone multiplier** (5.6.6-5.6.10): each live victim rescued into the green point, no part of the
  robot touching it, x 1.4; the dead one into the red point, once both live ones are, x 1.4; each lack of progress
  between the checkpoints round the zone takes 0.05 off each of them, never below 1.25. A victim is rescued when it
  lies entirely inside its point (in plan, below the point's walls), nothing of the robot (its body or a mechanism)
  touches it, and it has been at rest for 0.2 s (a ball still falling, bouncing or rolling in does not count yet); the
  referee then takes it out of the play (off the field: the sensors no longer see it) and counts it once. A live
  victim in the red point, or the dead one in the red point before both live ones are rescued, stays and is not
  counted. The dead one scores only "if both living victims have already been successfully evacuated" (5.6.6) when it
  is placed: one at rest in the red point before then is not credited later where it lies - it counts once it has left
  the point (no longer entirely in it) and is placed there again after both live ones are rescued. The card's **rescued** shows live x/2, dead x/1.
  Putting the robot down by hand (a new game) puts the rescued victims back where the map has them, the referee on
  or off.
- **Victims at a lack of progress** (5.5.6): the victims in the zone stay where they are, one the robot's body or a
  single mechanism (a plough, one jaw, a jaw pinning it to a wall) is only pushing along the floor too; one the robot
  holds (it touches the robot or a mechanism off the floor: on the body, in a bin, on a lift arm; or two mechanism
  parts grip it from opposite sides, a claw's jaws, at any height) is put down at rest on the zone's floor at the clear
  spot nearest under where it is, so the put-back does not carry it - "roughly on the robot's location": straight
  under it where that is clear (the robot is put back on the checkpoint at the same moment, so it is not in the way),
  inside the walls, 10 mm clear of the other balls and the obstacles, never onto an evacuation point (held over one:
  the nearest spot outside it - only the robot's placing scores, 5.6.7); one outside the zone (carried out), or held as
  the robot leaves the zone, is put back at random on the zone's floor, from the referee's `seed` setting (**seed** in the
  card's settings, a whole number 0 to 4294967295, default 1; the same run, the same places, so another seed gives
  other places; anything else keeps the seed in use). The evacuation points are never moved (3.9.10's "may" is not done).
- **The exit bonus** (5.6.11): 60 - 5 x the lacks of progress (not below 0), when the robot has stood still on the Goal
  for more than 5 s; then the game ends. **Field score** = (line tracing + exit bonus) x multiplier (5.6.12).
- Putting the robot down by hand (dragging it, **Back to start**, another course, **Apply** in Configure robot) starts
  a new game from the tile it is on, and with the referee on every new game starts from the map's field: the victims,
  obstacles, debris and seesaws back where the map puts them, nothing rescued (5.6.7: only the victims the robot placed
  in this game score). With the referee off, the robot put down leaves the field as it is. The reset can put a victim
  under the robot when it is put down on that victim's place on the map. Turning the referee on while a program runs
  is a new game too: the wheels stop where they are and the field is reset under the robot.
- **Practice** (5.3.7, 4.1.1, 4.1.2): a game that is not a rules run is still scored, and the card says *practice* and
  why: it was put down off the Start tile, a motor was driven from the Board view (any motor button, coast, brake and
  stop included, and a motor model changed there), code was uploaded, or a program
  was started or the board reset mid-game and then drove a motor or moved a servo (a servo's `stop()` and the
  extension's own file listing or soft reset drive nothing and do not count) - except right after a lack of progress, the team's 4.2.8 procedure. The referee is the simulator's reading of the draft rules; a real referee decides what "following the line"
  is.

## Lesson checks

A lesson can say whether your program does what its page asks: a **check**. The page names it, and a line at the top of your
program picks it (one of its first ten lines):

```python
# check: PRG.FUNC.define-vs-call
```

Press **Check** in the panel's header, or run **EVN: Check this program**. With no `# check:` line it asks for the check's
name. The check runs your program on its own, in worlds of its own (a fresh robot each time, on the course the check names;
a check on *your* robot uses the one in **Configure robot**): the field in the panel and the program on the board are left
alone, and a check never runs at the same time as a challenge. A check that asks you to predict shows its question and a box
first: type your number, then press **Run check**. Your words never leave the box; what is kept, in your progress on this
computer, is that you predicted, when, your number (when the box held one: `1440`, `1,440`, `12,5` and `1440 degrees` are
numbers, `about 1440` is words) and whether it was within the check's tolerance of what the run gave. The box keeps your text for **Run check again**,
and a box you did not change since the last press is no new prediction; **Close** empties it.

The check card then shows one line for the whole check, *PASS 3 of 3 checks: ...* or *FAIL 2 of 3 checks: ...: what was
wrong*, a line for each thing it checked (*Part 1:*, *Part 2:* when it ran your program more than once), a hint when one
failed, and the *PREDICTED* line (*PREDICTED in words: not scored* for words, *the run gave nothing to compare* when the
run had no such value; a turn or a distance is compared by its size, so -1440 matches four clockwise turns). A screen reader reads the first line out, and it is written to the *EVN ALPHA log*; from
the command it is also a notification. A FAIL shows what your program did, and what was wanted only where the page asks for
that motion. **Run check again** checks the program as it is now. A program that never stops fails at the check's time
limit, and the card says so. When the check cannot run at all, the card says why in words: *This check is not in your
version of the extension. Update the extension, or ask your teacher.* when your version has no check of that name. A check
is practice: only the prediction is recorded yet, and nothing it says is a mark. Checks ship for some lessons (some of G1's, G5.1's and G5.2's, G6.1's, and O2's sessions 2, 5 and 6, which use G5.1's); more come with later versions.

## Challenges

A challenge is a course with a task, scored by the simulator: get the robot from the blue start box into the green goal,
around red obstacles or through a maze, as fast and as reliably as you can. Choose one in the **Course** list:

| Level | Course | What it asks | Starts vary by | Par |
| :--- | :--- | :--- | :--- | :--- |
| 1 | *Obstacle course · Level 1: Around the block* (2000 x 1000 mm) | round the block in the middle, into the goal on the far side | ±10 mm, ±1° | 6 s |
| 2 | *Obstacle course · Level 2: Slalom* (2400 x 1200 mm) | over the first barrier, under the second, into the far corner | ±20 mm, ±2° | 10 s |
| 3 | *Obstacle course · Level 3: The gauntlet* (2400 x 1200 mm) | through a 400 mm gap, round a pillar, up into a bay through its 320 mm opening | ±30 mm, ±4° | 8 s |
| 1 | *Maze runner · Level 1: One corridor* (5 x 3 cells of 400 mm) | one winding corridor from the blue cell to the green cell | ±15 mm, ±3° | 30 s |
| 2 | *Maze runner · Level 2: A dead end* (5 x 4 cells) | one branch, one dead end | ±20 mm, ±3° | 45 s |
| 3 | *Maze runner · Level 3: The island* (6 x 5 cells) | the green cell opens off an island: a right hand on the wall comes back to the blue cell | ±20 mm, ±4° | 70 s |

The obstacle course's walls are 100 mm high and its obstacles 150 mm, so the distance sensor sees both; Maze runner's walls
are 100 mm high and 20 mm thick, 380 mm clear between them, for the class robot with a side sensor on I2C 7, 40 mm right of centre (*left* −40 in Configure robot). The colour
sensors read the start box as blue and the goal as green. On a challenge course the robot works as on any other: run your program with
Ctrl+F5 and watch it, as often as you like.

### Every challenge

The **Course** list holds these challenges; the table gives the module each comes from. A level marked practice has no
pass rule: its runs are never PASS or FAIL. A *bench* challenge is a task set up for a lesson page's bench (a stand-in
camera, an arm, a fall stand, a flywheel, a pendulum and cart), and is practice. A challenge whose levels come from two
modules names both. Each level's description in the Course list says what it asks; a few levels with a pass rule
say there that they are practice until a later version; today their runs are graded PASS or FAIL like any other level's.

| Challenge | Module | Levels |
| :--- | :--- | :--- |
| *Robot says hello* | G1.1 | 1 *One visitor*, 2 *Two visitors*, 3 *On the star* |
| *Neighbourhood delivery* | G1.2 | 1 *House 3*, 2 *Bakery, then house 7*, 3 *The house the panel draws* |
| *Zoo trip* | G1.3 | 1 *The lion*, 2 *The lion, then the giraffe*, 3 *Every animal on the card* |
| *Robot parade* | G1.4 | 1 *The square*, 2 *The square dance*, 3 *The star* |
| *Perfect parking* | G2.1 | 1 *The bay at 54 cm*, 2 *Turn back, then park*, 3 *The bay the panel draws* |
| *Robot vacuum* | G2.2 | 1 *An empty room*, 2 *The sofa*, 3 *The sofa and the chair* |
| *Traffic-light town* | G2.3 | 1 *Main Street*, 2 *Turn at the sign*, 3 *Across town* |
| *Bus route* | G2.4 | 1 *The Oval*, 2 *The yellow square*, 3 *The sharp bend* |
| *Drag race* | G3.1 | 1 *The class robot*, 2 *81.6 mm wheels*, 3 *A 300 g load* |
| *Line time-trial* | G3.2 | 1 *The Oval*, 2 *S-bends and zigzags*, 3 *Corners and gaps* |
| *Maze runner* | G3.3 | 1 *One corridor*, 2 *A dead end*, 3 *The island* |
| *Ball rescue* | G3.4 | 1 *One ball home*, 2 *Two balls home* |
| *Shape artist* | G4.1 | 1 *A square that closes*, 2 *Triangle, then hexagon*, 3 *A star on a mystery robot* |
| *Ship navigator* | G4.2 | 1 *Sailing orders*, 2 *The crosswind current*, 3 *Five buoys*, 4 *A gentle current* (practice), 5 *A strong current* (practice), 6 *A creeping gyro* (practice) |
| *Mini mission* | G4.3 | 1 *Two cubes home*, 2 *Cubes home, then park*, 3 *Four tasks in the round*, 4 *Blue cube moved (level 1 practice)* (practice) |
| *Colour sorter* | G4.4 | 1 *Red and blue*, 2 *Three colours*, 3 *Under a dimmer light*, 4 *A slightly dimmer light* (practice) |
| *Translate and beat* | G5.1 | 1 *A square that closes*, 2 *Triangle, hexagon, star*, 3 *A rosette* |
| *Obstacle course* | G5.2 | 1 *Around the block*, 2 *Slalom*, 3 *The gauntlet* |
| *Rescue line lite* | G5.3 | 1 *Smooth line*, 2 *Gaps and markers*, 3 *Ramp and debris* |
| *Warehouse picker* | G5.4 | 1 *Fetch the red crate*, 2 *Fetch in the order on the slip*, 3 *Read the slip off the floor, one aisle blocked* |
| *Treasure map* | G6.1 | 1 *Four treasures, square legs*, 2 *Four treasures, any angle*, 3 *Five treasures, your order*, 4 *Slippery patches* (practice) |
| *Hill climb and push* | G6.2 | 1 *Up the ramp*, 2 *Up the ramp with a load*, 3 *Push the box* |
| *Full rescue line* | G6.3 | 1, 2, 3 |
| *Shared-space service robot* | G6.4 | 1 *Clear one table*, 2 *Clear a table while people cross*, 3 *A full service loop* |
| *Precision stop* | G7.1 | 1 *Stop at 100 mm*, 2 *A moving start*, 3 *A moving start, a wider angle* |
| *Weightlifter* | G7.2 | 1 *Lift 50 g*, 2 *The heaviest payload*, 3 *Lift 150 g fastest, energy counted* |
| *Cruise control* | G7.3 | 1 *The flat lane*, 2 *The bump and the ramp*, 3 *The payload* |
| *Cruise control practice* | G7.3 | 1 *The held start*, 2 *The push*: all practice |
| *EVN Cup mission* | G7.4 | 1 *Rover, beacon, park*, 2 *All six missions*, 3 *All six, shuffled* |
| *Slalom gates* | G8.1 | 1 *Through the gates*, 2 *Faster*, 3 *Random gates* |
| *Blind navigator* | G8.2 | 1 *A square*, 2 *Five waypoints*, 3 *Slippery patches and a gyro bias* |
| *Maze mapper* | G8.3 | 1 *Find the exit*, 2 *Map it, come home*, 3 *The centre, a map, home* |
| *Rescue line open* | G8.4 | 1 *Field #01, no victims*, 2 *An unseen field, no victims*, 3 *An unseen field with victims* |
| *Model match* | G9.1 | 1 *The free motor's step*, 2 *The arm's step*, 3 *The robot's drive*: all practice |
| *Arm position shoot-out* | G9.2 | 1 *Five targets, bare arm*, 2 *Five targets, 200 g payload*, 3 *Five targets, a payload on or off, a noisy angle*: all practice |
| *Arm bench* | G9.2 | 1 *The bare arm*, 2 *A 200 g payload*, 3 *The bare arm, a noisy angle*: all practice |
| *Line grand prix* | G9.3 | 1 *Flowing loop*, 2 *Hairpins*, 3 *Unseen tracks* |
| *Balancer* | G9.4 | 1 *Balance 30 s*, 2 *Hold your place under three pushes*, 3 *Drive the course, balancing* |
| *Balancer bench* | G9.4 | 1 *The fall stand, released at 3 deg*, 2 *The fall stand, released at 6 deg*, 3 *The fall stand, released at 10 deg*, 4 *Held still at 10 deg*, 5 *Held, tilted and shaken*: all practice |
| *Ball chaser* | G10.1 | 1 *Touch the ball*, 2 *The right ball*, 3 *Changing light* (practice) |
| *Ball chaser bench* | G10.1 | 1 *Touch the ball*, 2 *The right ball*: all practice |
| *Measure with a camera* | G10.2 | 1, 2 |
| *Lane keeper* | G10.3 | 1 *Two laps*, 2 *Cones*, 3 *An unseen track* |
| *Lane keeper bench* | G10.3 | 1 *Two laps*, 2 *Cones*, 3 *An unseen track*: all practice |
| *Tag navigator* | G10.4 | 1 *Visit all four*, 2 *The printed order*, 3 *Hidden tags* |
| *Tag navigator bench* | G10.4 | 1 *Visit all four*, 2 *The printed order*, 3 *Hidden tags*: all practice |
| *Digital twin* | G11.1 | 1 *Predict a scripted drive*, 2 *A hidden payload*, 3 *An unseen robot* |
| *See the unseen* | G11.2 | 1 *The speed from the angle*, 2 *The hidden weight*, 3 *The changing load* |
| *Flywheel bench* | G11.2 | 1 *The bare disc*, 2 *A 200 g weight on the pulley*: all practice |
| *LAB bench* | G11.1, G11.2 | 1 *The pendulum, hanging, laid at 20 deg*, 2 *The pendulum, upright, released at 10 deg*, 3 *The cart on its rail*, 4 *The pendulum on the cart, upright from 5 deg*, 5 *The pendulum on the cart, hanging*: all practice |
| *Keep track* | G11.3 | 1 *Odometry and gyro on a slippery patch*, 2 *Landmark fixes from the camera* (practice), 3 *A sensor fails* (practice) |
| *Disturbance gauntlet* | G11.4 | 1 *Hold 300 deg/s*, 2 *Hold the arm level*, 3 *Twenty plants, one tuning* (practice) |
| *Autonomous courier* | G12.1 | 1 *The known map*, 2 *Boxes not on the map*, 3 *Drops and a person* |
| *Sort by sight* | G12.2 | 1 *The training light*, 2 *The hidden light*, 3 *Objects you have not seen* |
| *Pick and place* | G12.3 | 1 *four balls to spots whose coordinates are given*, 2 *Coloured spots*, 3 *From the conveyor* |
| *Pick and place bench* | G12.3 | 1 *Balls of four masses*, 2 *Coloured spots*, 3 *From the conveyor*: all practice |
| *EVN Open practice* | G12.4 | 1 *Four requirements, five runs*, 2 *Twenty unseen starts, the Wilson bound*, 3 *A shifted start and a push* |
| *EVN Open car practice* | G12.4 | 1 *One lap, a crossing, a sign, a cone*, 2 *Twenty unseen starts, the Wilson bound*, 3 *A shifted start and a push* |

The list also holds scenes to practise on, with no pass rule: each run scores 100 if the robot touches nothing and 0 if
it does. They are *Checkerboard on a stand*, *Ten-cell corridor*, *A thin green mark*, *Maze A*, *Maze A, noisy distance
sensors*, *Maze D*, *Island maze*, *Measure with a camera, level 1's field*, *One wheel on a slippery strip*, *Slippery
strip and a biased gyro*, *Slippery patch*, *Tag navigator field*, *Tag navigator field, AprilTag prints*, *Tag range*
and *Wall board*.

### Running a challenge

1. Open the program in the editor (one file: the challenge runs it on a fresh board, without the files you uploaded).
2. Set **Runs** in the panel's header: how many times the program runs, 1 to 20 (5 to start with; the
   `evn.challenge.runs` setting keeps it). A level that fixes its runs (the obstacle course's levels: 5) sets the box to
   that number and greys it out: the level always runs that many, a submission holds that many, and a pass needs them.
3. Press **Run challenge**. The first run starts from the course's start; every other run from a start moved and turned
   a little, at random, as a robot put down by hand is. The runs are fast: simulated time is not paced to the clock.
   A run that drives into the goal takes a few seconds of your computer's time, most of it starting Python; one that
   calls the board in a tight loop until the time limit can take a minute.
4. The results card lists every run: where it started, how it ended (*goal*, *out of time*, *stopped short*, *error*),
   its time, how many times the robot touched a wall or an obstacle, and its points. **Try** puts the robot at that
   run's start, so you can run your program from there with Ctrl+F5 and see what went wrong. A level with a pass rule
   adds one line, which a screen reader also reads out: *PASS level 1: score 92.1, at the goal 5 of 5*, *FAIL ...*, or
   *NOT YET ...: this level needs 5 runs* when the rule holds on fewer runs than the level needs.
   On a level whose runs end at a goal box (Obstacle course, Maze runner, EVN Open), a run that missed the goal has a
   line under it: *Stopped 62 % of the way to the goal (the shortest clear way).* It is how much nearer the goal the
   robot ended than it started, measured along the shortest way a robot of its width could drive round the walls and
   obstacles; at most 99 % on a miss, and 0 % when it ended further away. It is worked out after the run, from where
   the run started and ended: it is not part of the score, is not saved in a submission and no program can read it.
   The teacher's report shows the same line under each re-run and re-test run, from that run's own end.
   On a level scored in three parts, 50 for the job, up to 40 for how well and 10 for the bonus (Grades 1 to 6 and
   Weightlifter; what each part is for is in the level's description), each run has a bar of three boxes under it,
   each filled to what the run earned, and the same in words: *The job 50 of 50 + how well 31.3 of 40 + the bonus 0 of
   10 = 81.3 points*. The parts are worked out from the level's own points rule (`src/sim/course/scoreParts.ts`) and
   are shown only when they add up to the run's points.
   **Read aloud** on the card reads it with a voice built into your computer (never a voice on a server): the title,
   the line, each run as *Run: 2; Start: ...; Result: goal; ...*, then the summary, without the buttons, outlining each
   part as it is said. Press it again, or Escape, to stop; Close, a new run and hiding the panel stop it too. On a
   computer with no built-in voice for English the button says *No voice on this device*, a line under it names the
   device's own routes, and the button tries again when pressed. The lesson check's card has the same button.
5. A PASS is kept in your progress (*My progress*, on this computer): the level, when you first and last passed it, and
   your best score with its runs. **Practice** runs your program again from the same starts: its line says *PRACTICE*, and
   a practice run is never saved as a submission and never recorded. A FAIL or a NOT YET records nothing.

A run ends as soon as the whole robot is inside the goal (your program is stopped there with a `KeyboardInterrupt`),
when the program ends, at the level's time limit (60 s; Level 3, 90 s), or with an error. When a program ends, every
motor coasts and every servo stops, as on a board when main.py returns; on a level whose run goes on after the program
(until the robot stands still, or to the limit), the robot coasts to rest there. A program that catches the
`KeyboardInterrupt` (a bare `except:`) has 2 s of simulated time for its `finally:` and is then ended for good; the
run's result was settled when it ended (what the robot touches after it does not count). One that still goes on past
the time limit + 3 s stops the challenge, and it does not count. A program in a loop that never waits (no `wait()`, no board call) stops the
simulated clock; when the clock has not moved for 60 s of your computer's time the challenge is stopped, and it does
not count.

**Points.** A run that does not reach the goal scores 0. One that does scores 50, plus up to 40 for speed (all 40 at or
under par, `40 x par / time` above it), plus 10 if it touched nothing. The challenge's **score** is the mean over the
runs, so reliability counts as much as speed: a fast program that misses one run in five loses a fifth of its score.

Every run is the same each time it is run: the same program, robot and start give the same result to the millisecond,
on the desktop and in Chrome or Edge (Firefox and Safari may differ in a last digit). Python's randomness is seeded per
run: `random`, `random.seed()` with no seed, `random.Random()`, `random.SystemRandom`, `os.urandom` and `secrets` all
draw from the run's seed. A program that reads the computer's clock (`datetime.now()`) or reaches into the browser
(`import js`) can differ from run to run, and then does not verify: use `StopWatch` or `time.ticks_ms()`, which follow
simulated time.

**Levels in rounds** (P0c-2r; *Neighbourhood delivery* level 3 and *Perfect parking* level 3 use them). Such a level runs in rounds: in each, the panel shows
the round's value (a house's number; on a level that shows it only on the field, no number), and the time left as a
disc that drains. Change your program in that time, then press **Ready** (or let the time run out): the round's runs
use the program in the editor at that moment, and the practice board is drawn with the round's value. **Next round**
starts the next one; **End this level** ends it with nothing recorded. While a level runs, Run challenge, Check and the
Course list are off. **Try a round** runs one round for practice (never recorded or sealed). Try on a run of a round
runs that round's program (shown read-only beside the editor), not the editor's. The program must be a Python file
open in the editor: a blocks file cannot be a level's source yet. Two settings belong to the teacher's arrangement on
this computer and are never sealed: `evn.challenge.roundTimeFactor` (1, 1.5 or 2 times the window) and
`evn.challenge.teacherCalls` (on a level that allows it, a button per value to call the round's value; the report
says "called (not drawn)").

**Levels run with your PC.** Some levels close their loop through a program on your PC, as a robot's Raspberry Pi
would. The robot's camera stream and serial bridge (*Cameras* and *The serial bridge*, below) carry its frames and
messages. Start your PC program, then press **Run challenge** (desktop VS Code only). Each run is paced at 1x on your
computer's clock. A run whose real-time factor is outside 0.9-1.1x is not counted and is run again once; a second miss
ends the challenge.

On such a level, **Run challenge** first asks for your PC program's folder: the last one you used, another folder, or
*no PC folder* (that run cannot be handed in). It keeps a copy of the folder as it is then, before the job starts.
**Save submission…** seals that copy, never the folder as it is when you press Save, so a change you make while the
job runs, or after it, never reaches the file. It seals it with a record of the bytes your PC sent in each run. Your teacher can replay every run exactly. A replay shows what your board program did with
those bytes, not where they came from, so such a level is credited from a re-test that runs your sealed PC program
again.

### Handing it in

**Save submission…** on the results card seals the last challenge you ran: your program, the robot as you configured
it, the level, the runs and their starts, every result. It asks once for your **teacher code** (it starts with
`EVNTCH1.`; your teacher gives it to you, `evn.challenge.teacherCode` keeps it) and for your name, and saves a
`.evnsub` file in *EVN Projects/Submissions*. Hand that file in. Only your teacher and EVN can open it, and your
teacher re-runs it: a file changed after it was saved, or made some other way than by Save submission, does not
verify. It also holds your simulator licence's id, when you entered a key. The command palette has it too: **EVN: Save a
challenge submission**. Your progress notes that you saved one, by the file's fingerprint (its hash) and its place in your
projects folder, with your name taken out of the file name: the file itself stays where you saved it.

### For teachers

1. **EVN: Make a teacher key (for challenge submissions)**, once. It asks for your name and saves your key file
   (`.evnkey`): keep it safe and to yourself, it opens your students' submissions. Your **teacher code** goes on the
   clipboard: give it to your class (a board, a message, a worksheet). The code holds no secret.
2. **EVN: Open a challenge submission** (or right-click a `.evnsub` file in the Explorer) asks for your key file the
   first time, opens the submission and **re-runs it**: the same program, robot, level and starts, in the simulator. The
   results the report shows are the re-run's, never the file's. It says **VERIFIED** when every run came out as the
   submission says, the file's claims add up, and it was sealed for you and for EVN (as Save submission seals it);
   otherwise **NOT VERIFIED** and why. It names the robot, and what differs from the standard robot if the student
   changed it (bigger wheels drive faster). **Open the program** puts the program in an editor.
3. Then it runs the program again **from new starts**, as many as the student's runs, starts the student never saw. A
   student may have run the challenge many times and handed in the luckiest set of starts, or written a program that only
   works from those: the score from new starts shows how reliable the program really is. Grade on it, or on both.

Verification needs the Simulator (it opens it), the version of the level the student ran (the report says when a newer
extension changed the level), and a simulator whose engine is the one the file was made on: a release can change how the
robot moves, as the one that brought a drive base's speed down to what its wheels can do at the pack did, and a file is
sure to verify only on the engine that made it. On another it may not: a run that comes out differently reads **NOT
VERIFIED**, another version of the extension among the causes the report gives. The re-run and the new starts still run.
The program runs walled off from the judge: it cannot send the panel results of its own, nor change how the simulator
computes (JavaScript's own objects are frozen before it runs), and every run runs in
a worker of its own, so nothing a program does in one run reaches the next; the score is summed up by the extension,
not the panel.

### On a real table

The courses are meant to be built too: the dimensions above, white floor, walls 100 mm high, obstacles as fixed boxes at
least 150 mm high (the blocks' sizes are in `src/sim/engine/challenges.ts`). The same scoring works with a stopwatch,
but a real run differs from the simulator's:

- **Start.** Put the robot in the start box by hand, a little off each time, as the simulator does; start it with the
  user button (a program that waits for a press). Time from the press.
- **Wheels and floor.** Real tyres slip, a floor is not perfectly flat, and two motors are never quite the same: a
  program tuned in the simulator usually needs its distances and turns trimmed on the table. Programs that measure (the
  distance sensor, an IMU, the lines on the floor) carry over best.
- **Battery.** A fuller battery drives a little faster; time the runs on a charged battery.
- **Judging.** "The whole robot inside the goal" and "a touch" are the judge's call; agree how before the runs. The
  simulator counts each touch once, however long it lasts.
- **Reliability.** Run the program the same number of times as the simulator would (5 is a good start) and score the
  mean: a table shows how reliable a program really is better than any simulator.

## WRO RoboMission

The Course list shows all three WRO courses, Junior, Elementary and Senior, to everyone: no setting is needed (0.2.72
to 0.2.74 listed Junior only in developer mode).

**WRO RoboMission Junior 2026** in the Course list is the World Robot Olympiad's RoboMission Junior game of the 2026
season, "Heritage Heroes", as the rules of its International Final give it (*RoboMission Junior Game Rules, Season
2026*, version of 15 January 2026, and the *RoboMission General Rules 2026*, chapters 5, 7 and 10): the table, the 27
game objects at their start places, and a WRO referee that times the 2-minute run and scores it by the Junior scoring
sheet. The simulator is not affiliated with or endorsed by the World Robot Olympiad Association; World Robot Olympiad,
WRO and RoboMission are its names and trademarks, and WRO's mat and rules are WRO's.

![The WRO RoboMission Junior 2026 table from above on the simulator's schematic floor (no mat loaded): the roads and black lines, the coloured scoring areas, the printed marks that score nothing (grey squares, sponsor panels, symbols), the museum's facade, and the 27 game objects at their start places](images/simulator-wro-2d.png)

| What | WRO RoboMission Junior 2026 |
| :-- | :-- |
| Table | 2362 x 1143 mm, the mat filling it; walls 50 mm high outside its four edges (General Rules 7.2) |
| Start | the white 250 x 250 mm square of the start area (7.8): the robot facing right, the middle of its whole outline - body, wheels, sensors and mechanisms, every servo at the middle of its travel - on the square's centre |
| Floor | the mat you load (below), else a schematic drawn from EVN's own measurement of it: every printed area and mark in its colour - the unscored grey squares, sponsor panels and symbols, the cards under the tower starts, the museum's facade, the targets' grey stone ground and the excavation site's dirt too - without the pictures (houses, walls, bricks, mounds, the street under the visitor marks) |
| Objects | 4 visitors, 2 red towers, 2 yellow towers (a base and a top each), 4 of the 5 artefacts, 10 dirt particles, 2 barriers, the parrot |
| Run | 2 minutes from the program's Run (10.1); the time in full seconds, truncated (10.8) |
| Score | the Junior scoring sheet, 230 points at most |
| Not here | the other categories (Elementary and Senior have their own sections: [Elementary](#wro-robomission-elementary-2026), [Senior](#wro-robomission-senior-2026)); the International Final's extra task; surprise rules; national organisers' versions |

- **The walls** stop the robot's whole footprint from the floor up - a robot with more than 50 mm of clearance does not
  drive under them - and every game object: a pushed object stops at a wall (and, pushed further, stops the robot).
- **Back to start** puts the robot on the start and every object back at its start place, standing; **drag the robot**
  to put it anywhere, as on every course. Only the robot is dragged: the objects move when something pushes them. A
  robot put down on an object stays where you put it, and the object is slid out of it to the nearest clear spot on the
  table (its height and its tilt kept); one with no clear spot near is left to the physics to push out.

### The mat

The extension ships the game - its areas, objects and scoring - but not WRO's artwork. Download the printing file of
the Junior 2026 mat (a PDF) from <https://wro-association.org> and, on this course, click **Load WRO mat...** in the
panel's header. The panel renders it (*Rendering the mat...*: a few seconds) and checks it before it goes on the
floor:

- one page whose trim box (else its page box) is 2362 x 1143 mm, within 1 mm; a file over 64 MB, an image in it over
  10^8 pixels or a render over 60 s is refused;
- **it is this mat**: the colour on both sides of the edges of a set of scoring areas is compared with the mat's own
  colours. A mat whose areas moved fails: the panel names the first area that failed and keeps the schematic. A file
  that is not WRO's exact file but passes (a re-export, a revision) is taken, with *(not the traced file)* on the
  header's chip.

Once taken, the header shows **Mat: WRO Junior 2026** and **Forget**. The colour sensors read its print, and the 3D
view and the cameras show it. The file is kept in the extension's own storage - on your computer, or under Remote-SSH,
WSL or Codespaces on that remote host - and is rendered again the next time the panel shows this course; it is never
uploaded. **Forget** deletes it and puts the schematic back. A mat is not loaded or forgotten while a program runs (both
buttons are greyed out then).

Until a mat is loaded the floor is the **schematic**: the roads, the black lines and the scoring areas in the mat's
colours, with no artwork, the same on every computer. Where the mat is a flat colour the two read the same; where it
has pictures they differ, so check a program tuned on the schematic on the mat. Both are an approximation: a printed
mat under a sensor's light is not a picture on a screen, real mats differ from table to table (General Rules 7.10), and
the clear channel here is the mean of red, green and blue (the TCS34725's own weighting is not modelled yet).

### The game objects

Each object is EVN's LEGO model of WRO's building instructions, brick by brick: its size from the bricks,
its mass and its centre of mass from the parts' weights (about +/-10 %). The visitors (red, green, blue and black, about
35 g each), the red towers (126.5 mm tall, about 125 g), the yellow towers - a base, and a top that rests on it by
friction (it plugs into nothing) - the artefacts (blue, red, green, black and yellow, about 31 g), the dirt particles (a
2x4 brick, 2.3 g), the red and the white barrier and the parrot. The 2D view draws each part's outline in its top
colour; the 3D view and the cameras show the models, studs included.

**Randomisation (Junior chapter 3).** The field is laid from a **seed** (1 to start with): the five artefact colours
are shuffled and the first four go on the excavation site's four black squares, left to right (one artefact is not
used); the ten dirt particles go anywhere inside the dirt area at any angle, at least 1 mm inside its edge, never on one
another. The same seed gives the same field on every computer. **Randomise** in the header draws the next seed, the
header's chip shows it (*seed 1 (next seed 2)*), and the field is laid from it at the next **Back to start** - never
under a run.

**Physics** (the card says *physics engine*). On this course the robot, its mechanisms, the walls and the objects are
bodies of a physics engine (Jolt Physics), stepped with the robot every 1 ms. The objects are solid, with their own mass
and friction: they slide, tip over, fall and rest on one another, as their models' shapes and weights make them. The
panel loads the engine the first time you pick this course (a note says so if it cannot); the other courses never load
it. In plain terms:

- **Pushing.** The robot's body, wheels and mechanism parts push the objects, and an object pushes the ones it meets.
  An object held by a wall (or by a row of objects against a wall) stops the robot. A tall object pushed high up, or
  hit hard, tips over and lies where it falls.
- **Stacking.** An object can rest on another (a yellow top on its base) and moves with it while friction holds it;
  pushed or tilted too far, it slides or falls off.
- **Claws.** A claw grips an object its two jaws close on from opposite sides: the squeeze is the force the servo's (or
  motor's) stall torque gives each jaw, and the jaws' friction holds the object. A held object lifts, turns and drives
  with the claw, its weight on the arm. **When the claw opens** (a servo commanded open again, a motor claw's jaws
  opened) the object drops onto what is under it. **When Apply** in the configurator rebuilds the robot, every object
  stays where it lies (one the engine tipped stays tipped); one the old robot touched is woken, so an object a removed
  or rebuilt claw held falls at once.
- **Mechanisms meet the table.** On this course a mechanism's parts are bodies too: they meet the mat, the walls and the
  objects (on the other courses only the balls). An arm lowered onto the mat, or a jaw closing on a wall, stops there
  as at an end stop (a servo stalls, a motor is held), and an object can rest on a part as on any surface.
- **Fixtures.** A fixed part of a game's field - [Senior](#wro-robomission-senior-2026)'s mosaic frame - is solid and never
  moves: objects slide, rest and tip on it, and the sensors read it. The robot's wheels and caster do not climb it: a
  robot driven at it stops at its edge on a tyre or the caster (its body passes over it when the clearance is more than 6 mm,
  else the body stops there), where a real wheel would climb the frame's 6 mm.
- **The pattern paper.** Senior's mosaic pattern is a paper under the frame: each opening shows its
  cell's colour, drawn from the field's seed with the rest of the field (a new paper after *Randomise* and *Back to
  start*). A colour sensor looking down through an opening reads the paper's colour (on the same fixed scale as the
  objects); over the frame's bars it reads the frame. The paper has no thickness: a tile dropped in rests on the floor.
- **Sensing.** The sensors read each object where the engine has it, tipped or lying included. A colour sensor looking
  down reads the top of an object under it (each colour on one fixed scale, whatever mat is loaded: a white brick
  reads the same on the schematic and on the mat); one with **facing** `forward` reads an object's side brick by brick
  (a tower's black window, the parrot's blue wing) within 30 mm (see [Configuring the robot](#configuring-the-robot)).
  The distance sensors' beams and a switch's feeler meet the objects too.

### The WRO referee

Its card is under the figures in the top left: the **score** (live while a run is on, then the run's result, kept until
the next Run), the **run**'s time left (or how it ended, and its time), the points of each mission, and its marks.
**referee** on the card turns it off (nothing is scored) and on again: the field laid from the seed, the robot put on
the start and the card cleared - so it is not turned on while a program runs. **End run** in the header is the team's
STOP.

- **The run starts at Run**: Run (Ctrl+F5, the Run button), Upload as main.py, or the Button starting `main.py` - the
  judge's signal and the robot's start button in one (10.1, 10.5). The program's imports and waits are inside the 2
  minutes, and so is a wait for its own start button: a program written for a real table that waits for its button
  has that wait in its time. A line run from the REPL, the Board view's command line or `mpremote exec` starts nothing.
- **The start checks** at Run: the robot's whole outline not inside the start area's white square (10.2), larger than
  250 x 250 x 250 mm (5.1), the configured mass over 1.5 kg (5.2.1), more than 5 motors, servos counted (5.2.8). Each
  that fails shows as *illegal start* with its reason; the run still runs and scores.
- **It ends** at 2 minutes (10.7.1); when the robot is moved by hand - a drag, **Back to start**, Apply in the
  configurator (10.7.2), scored at once, before anything moves; with **End run** or the panel's
  **Stop** (10.7.5), once the robot stands still; and when the program has ended and the robot stands still - every
  motor and servo under 1 degree/s and the robot under 1 mm/s for 0.5 s; the run's time is then the start of those 0.5
  s (the robot was done then). The robot can be dragged or put back only when no program runs, so a drag or Back to
  start ends a run whose program has ended while the robot is still settling.
- **Run again** during a run ends that run where it is, scored (*a new Run*), and starts a new one; the card keeps the
  ended one as *the run before*. A Run after a run ended starts a new run from the field as it is: only Back to start,
  the referee turned on or picking the course lays the field again.
- **The time** is recorded in full seconds, truncated (10.8). A run that scored nothing in missions 3.1-3.4 is given
  120 s (10.12; the bonus alone is not a task).
- **Marks.** *not from the start field*: the run started on a field something had moved since it was laid (its score
  includes what an earlier run left). *driven from outside the program*: a motor run from the Board view, or a command
  from the console that drove a motor or a servo, during the run (it still scores). *not yet verifiable (no run
  record)*: the simulator has no run record yet to check a result against.

**Scoring** is of the field when the run ends (10.8), by the Junior scoring sheet:

| Mission | Condition | Each | Max |
| :-- | :-- | --: | --: |
| 3.1 Visitors | completely in its colour's area | 10 | 40 |
| | partly in its colour's area | 5 | |
| 3.2 Red towers | completely in a red target (its orange border included) | 15 | 30 |
| | partly in a red target | 10 | |
| 3.2 Yellow towers | the top on a base, the base completely in a yellow target | 25 | 50 |
| | the top on a base, the base partly in a yellow target | 15 | |
| 3.3 Artefacts | completely in the exhibition spot of its colour | 15 | 60 |
| | partly in it | 5 | |
| 3.4 Dirt | not touching the cobblestone area | 2 | 20 |
| 3.5 Bonus | a barrier not moved (each of two) | 10 | 20 |
| | the parrot not moved | 10 | 10 |
| | | | **230** |

How the referee reads the rules where they leave a choice (in the team's favour, General Rules 10.6):

- An object's **footprint** is what of it touches the mat, up to 1 mm above it, whatever else it rests on (the reading
  Elementary and Senior have). **Completely in** is the footprint inside the area; **partly in** is it meeting the area
  without being inside. An area's own boundary line is part of it, and so are the
  exhibition spots inside the museum and the black squares inside the excavation site. A visitor's area is its
  colour's: green the excavation site, red the museum, black and blue their visitor areas.
- **0.5 mm at every edge goes to the team**: an object up to 0.5 mm over an area's edge is still inside it, and one up to
  0.5 mm into an area it must not touch does not touch it.
- **To score in missions 3.1-3.3, an object must touch the mat**: one lifted clear of it by the claw (more than 1 mm), or
  lying wholly on another object, scores nothing (a yellow top scores on its base), and one in an area of another colour
  scores nothing. One touching its area while resting partly on another object or on the robot is judged by the part on
  the mat: a visitor with one side up on a dirt particle and its other edge in its area scores 5 (not upright). One
  carried flat on a robot part within 1 mm of the mat counts as touching it and scores.
- **The negative conditions are read as written** (3.4, 3.5): only what touches the mat can touch an area. **Dirt**
  scores when it does not touch the cobblestone area, held or lying wholly on another object included; dirt resting
  partly on something with a part on the cobblestone touches it and scores nothing. **A barrier or the parrot** held by
  the claw, lifted, or lying wholly on another object touches no mat outside the grey areas, so it is not moved and scores
  its 10 points; one resting partly on something with a part on the mat outside the grey areas is moved.
- **A yellow tower** is a top resting on a base with its centre over the base's top pad, at any turn (the top plugs
  into nothing); it scores by where the base is, and the base must stand on the mat and on nothing else. A base alone
  scores nothing.
- **Moved** (3.5) is a part of a barrier or the parrot touching the mat outside every grey area: one pushed wholly
  into another grey area is not moved. A barrier or the parrot that tips over is whole, so not damaged: it is moved
  only by where it then touches the mat.
- **Upright** is an object standing on its base: its top side up and its centre of mass over the outline of the bricks
  it stands on. A visitor, an artefact and a red tower must also tilt no more than a corner of the base lifted 1 mm along
  its diagonal: 0.80 degrees for a visitor, 1.27 for an artefact, 0.85 for a red tower (Elementary's meaning: WRO's answer of
  2026-06-30, a microphone partly lifted is not upright). What you can rely on: an object standing flat is upright,
  and one tilted by a whole edge lifted 1 mm (1.2 degrees for a red tower, 1.8 for an artefact) is not. So a tower leaning
  on a robot part when the run ends can lose its points with its raised edge under 1 mm: back the robot off. A yellow
  tower's top and base take the first two tests only. A visitor or an artefact completely in its area but not upright scores as partly in (5); a red tower
  not upright, or a yellow tower whose top or base is not upright, scores nothing.

### Restarting

When Stop ends the simulated board and starts it again (neither shared memory nor JS Promise Integration, or a program
that does not take the Stop within 3 s: [Good to know](#good-to-know)), the table comes back as the panel's last
picture showed it: the robot, the servos' angles, every object (one in a claw still held, the claw still closed on it),
the seed and the card. A run that was on is ended there and scored from that picture, marked *scored from the last
frame before the board was stopped*; a run that had already ended keeps its result. Where Stop reaches the program
without a restart, the run ends as with End run, once the robot stands still.

### Not modelled

- Breaking: an object never loses a brick and the robot never loses a part (10.4), so on Junior "not damaged" is always
  met (Elementary's amplifier knob and Senior's barrier balls can come off: their sections).
- A mechanism's parts pass through the robot's own body: they meet the mat, the walls and the objects only.
- The run record and verifying a result: no WRO result is verifiable yet.
- The International Final's extra task and surprise rules.

![The same table in the 3D view: the game objects brick by brick on the schematic floor, and the WRO referee's card in the top left (the score of the field before a run, Run starts the 2 minutes)](images/simulator-wro-3d.png)

### WRO RoboMission Elementary 2026

**WRO RoboMission Elementary 2026** is the World Robot Olympiad's RoboMission Elementary game of the 2026 season,
"Robot Rockstars", as the rules of its International Final give it (*RoboMission Elementary Game Rules, Season 2026*,
version of 15 January 2026, and the *RoboMission General Rules 2026*): the same table, its own mat, the 16 game objects
at their start places, and the WRO referee scoring the 2-minute run by the Elementary scoring sheet. Pick **WRO
RoboMission Elementary 2026** in the Course list. Everything above
holds on it as on Junior - the walls, Back to start and dragging the robot, loading the mat, the physics, the referee's
run, start, end, time and marks, and restarting; what differs is here. The same not-affiliated note applies: WRO's mat
and rules are WRO's.

![The WRO RoboMission Elementary 2026 table from above on the simulator's schematic floor (no mat loaded): the stage at the left end with the amplifier, the two speakers, the cable areas and the light-green microphone area, the backstage in the bottom left corner, the two cables near the stage, the note start squares with the notes along the top edge, the six coloured note targets across the middle, the clef on its mark left of them, the truck's instrument marks with the instruments and the microphone at the bottom, the unscored grey squares and white sponsor panels, and the robot on the white start area inside its blue border at the right, facing left](images/simulator-wro-elementary-2d.png)

| What | WRO RoboMission Elementary 2026 |
| :-- | :-- |
| Table | as Junior's: 2362 x 1143 mm, the mat filling it, walls 50 mm high |
| Start | the white 250 x 250 mm square inside the blue start area at the table's right end (7.8): the robot facing **left**, towards the field, the middle of its whole outline on the square's centre |
| Floor | the Elementary mat you load (**Load WRO mat...** on this course: the printing file of the Elementary 2026 mat from <https://wro-association.org>, checked as Junior's is and kept apart from it), else a schematic of it: every printed area and mark in its colour - the unscored grey squares and sponsor panels too (markings for surprise rules, scoring nothing) - without the artwork |
| Objects | 2 cables; the guitar, the keyboard and the congas (the instruments); the microphone; 6 notes (red, green, black, white, yellow, blue); the clef; the amplifier, with its knob; 2 speakers |
| Run | 2 minutes from the program's Run (10.1); the time in full seconds, truncated (10.8) |
| Score | the Elementary scoring sheet, 255 points at most |
| Start checks | Junior's, with at most **4** motors (servos counted, 5.2.8) and **no camera** (5.2.7: cameras are for Junior and Senior): a camera in the configuration marks *illegal start: the robot has a camera: cameras are not allowed in this category (5.2.7)*. The run still runs and scores |
| Not here | the International Final's extra task; surprise rules; national organisers' versions |

**The game objects** are EVN's LEGO models of WRO's building instructions, brick by brick, as on Junior: their
size from the bricks, their mass and centre of mass from the parts' weights (about +/-10 %). The notes (27 to 56 g; the
black and the yellow one about 70 mm tall, the others about 80 mm), the cables (a long beam on two feet, 25 g), the
guitar (41 g) and the microphone (80 g), both about 128 mm tall, the keyboard (49 g), the congas (66 g), the clef (65 g,
about 125 mm), the amplifier (110 g) and the speakers (57 g each). Each stands on its mark the way the rules' photos of
the field show it: the amplifier's front, with its knob, towards the field, the instruments and the microphone with
their long side along the truck, the speakers' fronts into the field, the white note turned the other way to the rest.
The sideways studs (the congas', the keyboard's, the speakers', the knob's), the pins and the hose pieces are drawn as
they are on the models.

**Randomisation (Elementary chapter 3).** The red and the green note always start on their own squares; from the seed,
the black, white, yellow and blue notes are shuffled onto the four light-green squares, left to right (all four used).
Nothing else is drawn. **Randomise** and the seed chip work as on Junior.

**Scoring**, of the field when the run ends, by the Elementary scoring sheet:

| Mission | Condition | Each | Max |
| :-- | :-- | --: | --: |
| 3.1 Connect the amplifier with the speakers | a cable completely in a grey cable area and upright (one cable an area scores) | 15 | 30 |
| | partly in it, or not upright | 5 | |
| 3.2 Prepare the show | the microphone completely in its light-green area on the stage and upright | 20 | 20 |
| | partly in it, or not upright | 10 | |
| | an instrument (guitar, keyboard, congas) completely in the backstage area | 15 | 45 |
| 3.3 Play the song | a note completely in the target of its colour (its grey border included) and upright | 20 | 120 |
| | partly in it, or not upright | 10 | |
| 3.4 Bonus | the clef, the amplifier and each speaker not moved and not damaged (each) | 10 | 40 |
| | | | **255** |

How the referee reads the Elementary rules where they leave a choice (the rest as on Junior: 0.5 mm at every edge to
the team, an area's boundary line part of it, an object held by the claw scoring nothing):

- **Touching is what touches the mat.** An object is judged by the part of it that touches the mat - *completely in* is
  that part inside the area and no other - whatever else it rests on: a cable with one foot on a speaker's top is judged
  by its other foot, and a note whose base rests partly on a cable's foot by the part of its base on the mat (not upright
  there, so 10).
- **Upright** is standing on its base: the base fully on the mat (no point of it more than 1 mm up, the engine's touching distance). A microphone
  lifted partly by the claw, one edge still on the mat, is not upright and scores 10 (WRO's Q&A, 2026-06-30); the same
  holds for a cable and a note. **An instrument scores 15 completely in backstage however it lies**, turned over on its
  side included (the rules' photo).
- **The right colour.** A note completely in another colour's target scores 0 (*wrong colour*), standing or lying.
- **One cable an area**: with both cables in one grey area, the better one scores there; one in each area scores both.
- **The bonus.** An object is *moved* when it no longer touches its printed start mark **or** is no longer upright
  (the rules' photos: either alone is moved), so one carried off its mark - lifted more than 1 mm, the engine's touching distance - scores 0. The
  amplifier is **damaged** when its knob is off its seat (the rules' photo: the knob on the mat beside it, 0).
- **The bonus without a task.** A run where the robot never leaves the start area still scores the bonus (40; WRO's
  Q&A, 2026-06-17), and its time is 120 s: the bonus alone is not a task (10.12).

**Not modelled on Elementary** (the card's *physics engine* note says it too), besides the list above:

- **A wheel climbing a game object.** The robot's wheels and caster never ride up onto an object: driven at a cable's
  foot or a note they push it, or stop at it when it is held, where a real wheel might climb a low one.
- **Studs and pins hold by friction only.** A model's studs and pins are rigid parts of its body: where one object sits
  on another it rests there by contact and friction, never plugged in (no clutch). The amplifier's knob is the one
  separate part: it sits on its pin held by friction alone, so a blow along the pin (a sweep at about 0.5 m/s) slides it
  off and the amplifier is damaged, where a real knob's clutch may hold.
- **Breaking**: no object loses a brick; only the knob comes off.

![The same table in the 3D view: the game objects brick by brick on the schematic floor, and the referee's card in the top left with the field's score before a run, 40 of 255 (the bonus: the clef, the amplifier and the speakers on their marks)](images/simulator-wro-elementary-3d.png)

### WRO RoboMission Senior 2026

**WRO RoboMission Senior 2026** is the World Robot Olympiad's RoboMission Senior game of the 2026 season, "Mosaic
Masters", as the rules of its International Final give it (*RoboMission Senior Game Rules, Season 2026*, version of 15
January 2026, and the *RoboMission General Rules 2026*): the same table, its own mat, WRO's mosaic frame fixed in the
middle of it with a pattern paper under it, the 71 game objects at their start places, and the WRO referee scoring the
2-minute run by the Senior scoring sheet. Pick **WRO RoboMission Senior 2026** in the Course list. Everything in the
WRO RoboMission section holds on it as on Junior - the walls, Back to start and dragging the robot, loading the mat, the
physics (its fixtures and the pattern paper are Senior's), the referee's run, start, end, time and marks, and
restarting; what differs is here. The same not-affiliated note applies: WRO's mat, frame and rules are WRO's.

![The WRO RoboMission Senior 2026 table from above on the simulator's schematic floor (no mat loaded): the robot on the white start area inside its blue border in the bottom left corner, facing right; the 24 mosaic tiles on their squares at the left end, six of each colour; the mosaic frame in the middle, its top black and its twelve openings showing the pattern paper of seed 1, its notch towards the bottom edge, among the blue, yellow, green and white cement targets; the four barriers with their balls on their L-shaped marks around them; the brown parking space; the cement elements at random in piles, some lying across others, in their four storage areas at the right end; the white sponsor area beside the start and the three tools on their grey areas along the bottom edge; the roads and the black lines](images/simulator-wro-senior-2d.png)

| What | WRO RoboMission Senior 2026 |
| :-- | :-- |
| Table | as Junior's: 2362 x 1143 mm, the mat filling it, walls 50 mm high |
| Start | the white 250 x 250 mm square inside the blue start area in the table's bottom left corner (7.8): the robot facing **right**, along the table, the middle of its whole outline on the square's centre |
| Floor | the Senior mat you load (**Load WRO mat...** on this course: the printing file of the Senior 2026 mat from <https://wro-association.org>, checked as Junior's is and kept apart from it), else a schematic of it: the roads, the black lines and the printed areas and marks in their colours, without the artwork (the city's buildings, cars, pool and palm trees) |
| Frame | WRO's 3D-printed mosaic frame (the engine's pieces baked from WRO's own 3D file), fixed on its white marking in the middle of the field, the notch towards the bottom edge, with the pattern paper under it (below) |
| Objects | 3 tools (the rectangular trowel, the cement bowl, the masonry trowel); 24 mosaic tiles (6 each of yellow, blue, green and white); 40 cement elements (10 of each colour); 4 barriers (2 red with a blue ball, 2 black with a red ball) |
| Run | 2 minutes from the program's Run (10.1); the time in full seconds, truncated (10.8) |
| Score | the Senior scoring sheet, 233 points at most |
| Start checks | Junior's, with at most **6** motors (servos counted, 5.2.8); cameras are allowed (5.2.7: in Junior and Senior). Each that fails marks an *illegal start*; the run still runs and scores |
| Not here | the International Final's extra task; surprise rules; national organisers' versions (the task without the frame included) |

**The game objects** are EVN's LEGO models of WRO's building instructions, brick by brick, as on Junior: their
size from the bricks, their mass and centre of mass from the parts' weights (about +/-10 %). The rectangular trowel
(27 g), the cement bowl (39 g, standing on a 32 mm foot under its 80 mm ring) and the masonry trowel (52 g, lying on its
blade as in the rules' photo) start on their grey areas along the bottom edge; the mosaic tiles (a block of six 2 x 4
bricks, 32 x 32 mm and 30.5 mm tall with its studs, 14 g) on their squares at the left end, six of a colour; the cement
elements (a 1 x 6 brick, 1.8 g) in their colour's storage area at the right end; the barriers (about 77 g, and a
52 mm ball of 14 g seated on the studs round the hole in the top) on their L-shaped marks around the mosaic area and the
cement targets. A cement element is very light, as Junior's dirt: a touch of the robot pushes it
aside.

**The mosaic frame** is a fixture: a solid part of the field that never moves (WRO tapes it down). It is 216 x 166 mm
and 6 mm high - a plate standing 2 mm off the mat on a rim along three of its sides - with 4 x 3 openings at a 50 mm
pitch, each a funnel 38 mm wide at the top narrowing to 34 mm at the plate's underside, so a tile set over an opening
slides down into it. Objects slide, rest and tip on it, and the sensors read it (its top is black). The robot's wheels
and caster do not climb it: a robot driven at it stops at its edge on a tyre or the caster - its body passes over it when
its clearance is more than 6 mm, else the body stops there - where a real wheel would climb the frame's 6 mm.

**The pattern paper** is under the frame: each opening shows its cell's colour - yellow, blue, green or white, the
colours of the mat's cement targets - and the mosaic to build is that pattern. A colour sensor looking down through an
opening reads the paper (on the same fixed scale as the objects); over the bars it reads the frame. The paper has no
thickness: a tile dropped into an opening rests on the floor.

**Randomisation (Senior chapter 3).** From the seed, first the cement: each colour's ten elements are laid one by one at
a random place and turn wholly inside their storage area, at least 1 mm in from its edge; one that lands on others lies on them, as the rules allow (Senior 3, p. 6: "can even be
stacked on each other") - one on one or across two or more, never more than two high, and only where it rests (one that
would tip is placed again); about five piles a field; then the paper: each of the 12 openings gets one of the four colours, drawn again until no colour
is used more than 6 times (there are six tiles of each). The tools, the tiles and the barriers always start on their
marks. **Randomise** and the seed chip work as on Junior: a new seed gives a new paper and new cement places.

**Scoring**, of the field when the run ends, by the Senior scoring sheet:

| Mission | Condition | Each | Max |
| :-- | :-- | --: | --: |
| 3.1 Provide the tools | the rectangular trowel completely in the sponsor area (the white area with the logos next to the start area) | 15 | 15 |
| | partly in it | 5 | |
| | the cement bowl completely in the parking space (the whole brown area) | 15 | 15 |
| | partly in it | 5 | |
| | the masonry trowel completely in the start area (the white square, without the blue border) | 15 | 15 |
| | partly in it | 5 | |
| 3.2 Put the mosaic in place | a mosaic tile correctly placed: in an opening, only on the paper of the cell of its colour, standing evenly | 10 | 120 |
| | incorrectly placed: the wrong colour, or not standing evenly, but touching the paper | 5 | |
| 3.3 Deliver the cement | a cement element completely in the cement target of its colour | 1 | 40 |
| 3.4 Bonus for barriers | a barrier not damaged and not moved (each of four) | 7 | 28 |
| | | | **233** |

How the referee reads the Senior rules where they leave a choice (the rest as on Junior: 0.5 mm at every edge to the
team, an area's boundary line part of it, an object held by the claw scoring nothing):

- **Touching is what touches the mat**, as on Elementary: an object is judged by the part of it that touches the mat -
  *completely in* is that part inside the area and no other - whatever else it rests on. A trowel with one edge on a
  cement element and the other on the sponsor area is completely in (15); the cement bowl touches the mat with its foot
  only, so a bowl whose ring hangs over the parking space's edge, its foot inside, is completely in (15).
- **A mosaic tile** scores in the opening whose paper it touches, one tile an opening (the best one). **Standing
  evenly** is a face of it flat, within 3 degrees: upright, on its side or upside down on its studs, it scores 10 on its
  colour's cell and 5 on another. Tipped into an opening with one edge up on a bar or a slope, or leaning on another
  object with its low edge on the paper, it scores 5. A tile lying level on a bar or on another tile touches no paper and
  scores nothing.
- **A stacked cement element** scores when it touches no mat outside its target and every element it lies on, directly
  or through others, is completely in that target too (S p. 12): one lying across two elements that are in scores, even
  where its end overhangs the target's edge; one partly stacked whose low end touches the mat outside does not. Any
  object it lies on counts the same way (a tile, a tool), colour aside. **An element on the frame scores nothing**: one
  whose outline in plan meets the frame's printed marking, and any element lying on it, is not in its target.
- **The barriers' bonus.** A barrier is *moved* when a part of it touches the mat outside every grey area (one pushed
  wholly into another barrier's grey L is not moved, the plural read as written), and *damaged* when its ball is no
  longer on its seat on the top (the rules' photo: "ball is not on top anymore"). The ball is a separate body: a knock
  can unseat it, and it then rolls where the physics takes it.
- **The bonus without a task.** A run where the robot never leaves the start area still scores the bonus (28; WRO's
  Q&A, 2026-06-17), and its time is 120 s: the bonus alone is not a task (10.12).

**Not modelled on Senior** (the card's *physics engine* note says it too), besides the list above:

- **A wheel climbing the frame or a game object.** The robot's wheels and caster never ride up onto the frame (they stop
  at its edge, above) or onto an object: driven at a cement element or a tile they push it, or stop at it when it is
  held, where a real wheel might climb a low one.
- **Studs hold by friction only.** A model's studs are rigid parts of its body: a cement element set on another rests
  there by contact and friction, never plugged in (no clutch), and so does a barrier's ball on its seat.
- **Breaking**: no object loses a brick and no tool breaks (the rules' *tool broken*, 0, never happens); only a barrier's
  ball comes off its seat. The frame never moves or bends.
- **Taller or leaning piles at the start.** A starting pile here is at most two high and every top lies flat, studs up;
  a real referee may build a taller pile, lean one element on another, or lay one on its side or upside down.
- **The paper**: it has no thickness and is exactly the openings (34 mm squares: WRO's PowerPoint for printing
  patterns is not used); the frame is always present (the national organisers' variant without it is not offered).

![The same table in the 3D view: the frame, the tiles, the cement elements, the barriers with their balls and the tools brick by brick on the schematic floor, and the referee's card in the top left with the field's score before a run, 28 of 233 (the bonus: the four barriers not moved)](images/simulator-wro-senior-3d.png)

## Configuring the robot

**Configure robot** in the panel (or **EVN: Configure the simulated robot**, or the gear on the Board view's
*Simulator* row) opens the hardware configurator:

- **Drive base**: the motor model of the two wheels (any motor of the library: EV3 Large, EV3 Medium, NXT, JGA25-370,
  Pololu 25D, CHR-GM16, CM22-2230), the motor port of each wheel, whether each motor is **mounted mirrored**, the
  **wheel diameter** and the **axle track** (mm). A mirrored motor turns its wheel backwards for a positive
  (clockwise) turn of its shaft, as one motor of a usual robot is mounted: the program needs
  `Direction.COUNTERCLOCKWISE` on that motor, exactly as on the real robot (forget it, and the robot spins on the
  spot when it should drive straight).
- **Chassis**: the robot's **mass** (g), its body's **front** and **rear** (mm ahead of the axle and behind it) and
  **width**, its **height** over the floor (what passes under a bridge), the **clearance** under the body and where the
  **caster** is (mm ahead of the axle, negative behind). Front, rear, width and caster left empty are worked out from
  the wheels and the sensors.
- **Colour sensors**: up to four TCS34725 colour sensors looking down, each on an I2C port, placed from the middle of
  the axle: **forward** and to the **left** (negative: to the right), in mm. The **height** above the floor sets
  how big a patch of floor the sensor sees (half of its light comes from within about half the height).
  **Facing** `forward` turns one to look ahead at its height: it reads walls, obstacles and game objects within 30 mm
  (fading to dark at 30 mm), white at its **cal** distance (mm, default 8) reading white. A downward sensor mounted
  high to read an object's top (up to 80 mm) sets **cal** near the object's distance (empty: its height).
- **Distance sensors**: up to four VL53L0X time-of-flight sensors, each on an I2C port: where it sits (forward, left,
  its height over the floor) and the way it looks (degrees from straight ahead, to the left).
  - **On a servo's horn** (*pan servo*, *arm*, *reverse*; `"pan": { "servo": 1, "arm": 15 }` in the robot file): the
    sensor turns with a positional servo the robot has, so one sensor scans like a small lidar. Forward, left and height
    are then the **servo axis'** place, *angle* the look when the shaft is at its start (half its range: 135 on a
    `geekservo_270`, where a fresh `Servo(n, profile)` holds it and where you press the horn on), and *arm* the mm from
    the axis to the sensor along its look. The look is *angle* + (shaft - range / 2), to the left as the shaft angle grows
    (*reverse*: to the right; which way your own servo turns is yours to check on the bench). The sensor reads exactly
    what a fixed sensor at that place and look would. A pan servo drives no mechanism and can't be a `geekservo_cr`;
    two sensors on one servo (a front and a back look) are fine. The body grows to hold the sensor at every pan (front
    at least forward + arm + 10, rear and width likewise), so a robot nosed against a wall reads `min range fail`
    rather than through it; a pan behind the axle moves the automatic caster back with the rear. The grown body is the
    robot's body everywhere: a long arm also turns the robot with more yaw inertia (the inertia is the body's length and
    width) and, on a map's or a WRO table's start, puts it down further back in its start box, as a switch's feeler
    does. The 2D and 3D views
    draw the sensor on the horn, *arm* out from the axis and turned with the pan: at the look of its last sample, the
    one its drawn beam was measured from, so the box and the beam always agree (while the horn sweeps, the box trails
    it by up to one sample period - 33 ms at the sensor's default timing budget - and a tick; a cone's faint rays are
    cast over the sample's last 23 ms at that budget, so mid-sweep they trail the box's look a little). Before a run they draw it at its start, looking along *angle*. Its sweep is not
    checked against other modules.

    The scan recipe: `servo.move(a)` (it waits), `wait(SETTLE)`, then `d = sensor.read()` - `read()` waits for a sample
    taken after the call, while `distance()` straight after a move returns the previous step's. In the simulator the
    horn stops exactly where it is sent, so SETTLE 0 works; on a board give it at least the horn's start latency and its
    settling (about 150 ms for a 10-degree step on a Geekservo; not yet measured with a sensor on the horn). Each sample
    is taken at one instant with the horn where the last tick left it; a real VL53L0X ranges over its 33 ms budget while
    the horn turns, so a continuous sweep reads crisper here than on a board, and a move-settle-read scan reads the
    same. In the `Pose` frame (x East, y North, the heading clockwise from north) a reading's bearing is
    `b = heading - (angle + s (shaft - range / 2))`, s = 1 (-1 with *reverse*), and the hit is at
    `(X + r sin b, Y + r cos b)`: r the range plus *arm*, (X, Y) the servo axis,
    `X = x + forward sin h - left cos h`, `Y = y + forward cos h + left sin h` (h the heading; in a program b and h go
    through `math.radians` first). The three rays give a
    sharper map than a board would: `beam: "cone"` is the real sensor's 25-degree field. Scan in one direction (a real
    servo's 7-13 degrees of hysteresis), and find a real horn's zero by pointing it at a square wall and taking the shaft
    angle of the shortest reading. When the panel has to end the simulated board and start a new one (a program
    that would not stop), the horn stays where it was.
  - **Riding a mechanism** (`"on": 0` in the robot file: the mechanism's index, 0-based as a mechanism's own `on`; the
    panel and its messages call it mechanism 1; in Configure robot the distance card's *rides on*: "chassis", or each arm
    and turntable the robot has, "mechanism 2 - arm on motor 3"; choosing one rebuilds the card, its offsets then "from
    its tip"; a carrier changed to another type stays chosen, marked "now a claw", and Apply's refusal names it): the sensor sits on an arm's tip
    or on a turntable's top and moves with it - a claw, a scoop, a bin or a door does not carry one yet. Forward, left
    and height are then mm in that mechanism's own frame from its tip (forward along the arm, left across it, height up
    from it, -100 to 100: a sensor can hang under a tip), and *angle* turns the look about the mechanism's up. On an arm
    with a parallel linkage (`level`, the arm's default) the sensor rides level, as anything on its tip does; on an arm
    without one it tips with the arm. A pan (above) can sit on the mechanism too: the servo's axis at the mount, turning
    the sensor about the mechanism's up. The sensor reads what a fixed sensor at that place and look would, with the
    mechanism where it is this tick (a cone over its 23 ms as the mechanism moves), and its rays meet the robot's own
    wheels and mechanisms (an arm riding the same turntable is in a turntable sensor's look whenever it rises into it).
    Where it can sit on the course robots: on `arm-fixed-two-link` / the turntable preset the top is 70 mm up and the
    arm rides it too, so a turntable sensor low on the top (85 mm) looking ahead looks along the arm - it reads the arm
    whenever any part of it rises into its look (the shoulder at +10 reads it at about 66 mm, past about +40 `None`),
    and sees past it only while the whole arm in its look stays below 85 mm (shoulder -30, elbow +30); pan it or set
    *angle* to look off the arm's line. A sensor whose origin is inside something solid - under the floor, in a block,
    a ball, a game object, a wheel or a mechanism's part (its own carrier's included) - reads `min range fail`
    (`distance()` and `read()` return `None`; `status()` tells `phase fail`, no target, from `min range fail`, too
    near); the chassis outline is not solid to it. Mount it looking away from the part it sits on: on a part's face it
    may read past that part or `None`, by the rounding. The robot's body does not grow for it (its mass is in the
    chassis' `mass` - add its grams to the carrier's `mass` when they matter), it has no module box (no overlap
    warning), and its cable must survive the carrier's travel (a full turn on a `geekservo_360` turntable). The setup
    code names the carrier on the sensor's line. A turntable scan: LIDAR-1's recipe with the turntable's servo
    (`move(zero + d)`, `zero` from its travel: 180 on a `geekservo_360`); the bearing in the `Pose` frame is
    `b = heading - (yaw + ratio (shaft - zero) + angle + pan)` (yaw the turntable's own, pan the sensor's pan if any)
    and the hit is at `(X + r sin b, Y + r cos b)`, r the range (plus *arm* when it pans), (X, Y) the sensor's mount:
    LIDAR-1's formula with (forward, left) the turntable axis' place plus the mount's (forward, left) turned by the
    turntable's yaw. While a sensor rides a mechanism, that mechanism's × is off (its title: set the sensor's *rides on*
    to chassis, or remove the sensor, first) and every mechanism preset is off (a preset replaces the whole list, and would
    put whatever lands at that index under the sensor); removing another mechanism moves the sensors on later ones down
    with it. The 2D and 3D views draw a riding sensor where its last reading was taken (its place and turn on the
    mechanism then), and not at all before its first reading. A robot file with `on` needs this release or later: an older one drops `on` and reads the offsets
    as the chassis' (a height under 5 then refuses the robot and the default robot is loaded instead).
- **Cameras**: up to two cameras whose pictures your own program on this computer reads (below, "Cameras").
- **IMU**: an MPU-6500 lying flat on the robot, on an I2C port.
- **Servos, touch arrays and ADCs**: up to four servos on servo ports S1-S4 (the type fitted - `geekservo_270`,
  `geekservo_360`, `geekservo_cr` or `generic` - and its stall torque), up to two MPR121 touch arrays and two ADS1115
  ADCs, each on an I2C port, with their **switches** (below).

**Apply** checks the configuration and restarts the simulated board with it: a running program stops, the robot
stays where it is and the Board view reconnects. Sensors placed closer than their modules (a colour or distance sensor's
module is 24 x 24 mm across its face, 16 mm deep) are listed under the form as a warning, never refused: the 3D view and
the cameras draw the modules overlapping, and each sensor reads at its place as before. The
default robot's sensors, 24 mm apart, only touch. The wheels are the LEGO 32019 tyre's 20 mm wide: the footprint, the tyres' collision boxes and the drawing take it; the diameter is the wheel diameter set here. The robot is kept for you (in every window, and after a restart).
**Copy setup code** puts the lines that build this robot in a program on the clipboard, for example:

```python
from evn import Motor, Direction, DriveBase, ColorSensor, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
sensor1 = ColorSensor(1)
sensor2 = ColorSensor(2)
```

The default robot is the line-following robot the simulator was first built for: two EV3 Medium wheels (left on
port 1, mounted mirrored; right on port 2), 62.4 mm wheels 178 mm apart, 0.6 kg, two line sensors 24 mm ahead of the
axle and 32 mm apart (ports 1 and 2), two more 24 mm further ahead (ports 3 and 4), and a distance sensor looking
ahead on port 5, 40 mm up. No IMU: add one in the configurator. A robot configured before distance sensors were
offered keeps what it had (no distance sensor is added).

### The WRO drive base preset

**Preset: WRO drive base**, under the drive base's fields, writes EVN's competition drive base into the
form: two EV3 Medium wheels, the left on port 3 mounted mirrored and the right on port 2, 62.6 mm wheels 176.7 mm
apart, a body 47 mm ahead of the axle and 77 mm behind it, 216 mm wide (the wheels inside it), 62.6 mm high (the
wheels' tops) and 1.5 mm over the floor, its rollers 71.4 mm behind the axle, and 411 g (its parts added up, the
motors, the board and its cells estimated: weigh your robot and set its mass after the preset, which replaces the
mass with the rest of the drive base). Your sensors, IMU, servos, mechanisms and cameras stay as they are (the model
has no sensors; one further ahead than 47 mm sticks out of the body); **Apply** to use it, on any course. Its setup code:

```python
left = Motor(3, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.6, axle_track=176.7)
```

The numbers are measured from the robot's LDraw model (`tools/wro/extract_drivebase.py`; how and why each one:
`docs/SIMULATOR_WRO_DESIGN.md` §13). The 3D view draws it as any configured robot, from these numbers. On the real
robot, calibrate the axle track with one turn in place against a mark: a robot turns about its tyres' contact
patches, a little inside the 176.7 mm between their middles.

## Cameras

The simulator can expose virtual camera streams, with configurable hardware and software parameters, for you to
process with tools like OpenCV. A camera on the simulated robot is what a
Raspberry Pi camera on a team's robot would be: its picture goes to a program of yours on this computer (Python with
OpenCV, say), not to the EVN program - the EVN board has no camera input.

**Configure robot -> Cameras** (up to two, `"cameras"` in the robot's JSON):

| Field | Meaning | Default |
| :-- | :-- | :-- |
| model | Raspberry Pi Camera Module 2 (62.2°), Camera Module 3 (66°), Camera Module 3 Wide (102°), Global Shutter Camera (60°: the lens is yours), a USB webcam (60°), or Custom - a model fills the resolution, field of view and frame rate; editing one makes it Custom | Camera Module 3 |
| forward, left, height | the lens from the middle of the axle, mm | 60, 0, 120 |
| yaw, tilt down, roll | where it looks, degrees (yaw to the left, tilt down from level) | 0, 40, 0 |
| resolution | 160 x 120 to 1280 x 720 | 640 x 480 |
| field of view | horizontal, degrees (a pinhole: fx = fy = (width / 2) / tan(fov / 2), the centre at ((width - 1) / 2, (height - 1) / 2), OpenCV's convention) | the model's |
| fps | 1-60 | 30 |
| latency ms | from the end of the readout to the frame being available | 50 |
| format | JPEG (with its quality, 1-100) or PNG (lossless) | JPEG 80 |

The 3D view draws each camera's board and its field of view (four blue rays). The **Camera** button over the course
shows the first camera's newest frame at its release (as your program gets it from the stream), with its frame rate, the frames dropped and the time a frame takes to draw and
encode. A camera draws the same scene as the 3D view - the course, the obstacles, the victims, the robot's own body
and mechanisms (a claw in front of the lens hides the floor), and the robot's models: the board, the sensors' modules,
the wheels and the motors (always, whatever the 3D view's **Models** button says) - but never
the distance sensors' beams or the cameras' rays. A frame that shows the robot's models costs more to draw: 73 ms
against 18 ms for a 640 x 480 PNG of the default robot from above on the software renderer (SwiftShader), less on a
GPU. Cameras need WebGL in a Web Worker: a window without it (a blocklisted GPU, some remote desktops) refuses them
at **Apply**, with that reason.

**Timing is the simulation's.** Frame *k* is taken at *t_k* = *k* / fps of simulated time from the run's start (the
scene as it is at the first 1 ms tick at or after *t_k*), and is available at *t_k* + 0.8 / fps (a rolling sensor's
readout; 0 for a global shutter) + the latency. So frame numbers and times are the same at every Speed: at ¼x a 30 fps
camera gives 7.5 frames a second of wall time, at 4x 120 (as many as the computer draws). A paused world
takes no frames; with no program running the world idles in real time and the cameras keep streaming, so you can drag
the robot onto a marker and watch your OpenCV window. Each Run, Stop or Back to start (and a new course or robot)
starts a new **run**: frame numbers restart at 0.

**The stream** is an HTTP server on 127.0.0.1 (this computer only) in VS Code on the desktop, running while the panel
is open and the robot has a camera:

| URL | What |
| :-- | :-- |
| `http://127.0.0.1:47800/cam/<id>/stream.mjpg` | an MJPEG stream (JPEG cameras; a PNG camera answers 406): `cv2.VideoCapture(url)` opens it as it is |
| `http://127.0.0.1:47800/cam/<id>/frame.jpg` (or `frame.png`) | the newest frame; `?after=<k>&run=<r>&wait=<ms>` waits for one newer than frame *k* of run *r* (the `X-EVN-Run` of the frame you have: a later run's frames are newer, so the first frame of a new run comes at once; without `run`, *k* counts in the current run) |
| `http://127.0.0.1:47800/meta` | JSON: the port, the run, each camera's newest frame |

Every request needs your **token** (`?token=<token>` or the header `Authorization: Bearer <token>`): 32 hex digits made
once and kept in `~/.evn/sim-token`, readable by you only - on a shared school PC other users' programs can reach
127.0.0.1 too. While the panel is open, `~/.evn/sim-endpoints.json` holds the port and the token
(`{"http": 47800, "token": "...", "cameras": [{"id": 1, "format": "jpeg"}]}`, rewritten when you apply cameras); a second VS Code window's panel takes the next free block of ports and writes
`~/.evn/sim-endpoints-2.json`. A frame from `frame.jpg` / `frame.png` carries `X-EVN-Run`, `X-EVN-Frame` (*k*),
`X-EVN-Exposure-Us` (*t_k*, simulated µs since the run's start), `X-EVN-Exposure-Len-Us` (0 for now: the scene is one
instant), `X-EVN-Available-Us` and `X-EVN-Dropped` (frames you did not get since your last one). The MJPEG stream carries
no metadata (OpenCV drops it), and a reader slower than the camera gets frames that are up to about half a second
old there (the backlog is in OpenCV's own buffers); for the newest frame every time, read `frame.jpg`.

**Copy OpenCV code** (under Cameras) puts these lines on the clipboard, with this panel's endpoints file:

```python
import json, os
import cv2

with open(os.path.expanduser("~/.evn/sim-endpoints.json")) as f:
    ep = json.load(f)
cap = cv2.VideoCapture(f"http://127.0.0.1:{ep['http']}/cam/1/stream.mjpg?token={ep['token']}", cv2.CAP_FFMPEG)
while True:
    ok, frame = cap.read()
    if not ok:
        break
    cv2.imshow('EVN camera 1', frame)
    if cv2.waitKey(1) == 27:   # Esc
        break
```

The newest frame with its metadata, without the stream's backlog:

```python
import json, os, urllib.request
import numpy as np
import cv2

with open(os.path.expanduser('~/.evn/sim-endpoints.json')) as f:
    ep = json.load(f)
req = urllib.request.Request(f"http://127.0.0.1:{ep['http']}/cam/1/frame.jpg", headers={'Authorization': 'Bearer ' + ep['token']})
with urllib.request.urlopen(req) as r:
    frame = cv2.imdecode(np.frombuffer(r.read(), np.uint8), cv2.IMREAD_COLOR)
    print('frame', r.headers['X-EVN-Frame'], 'taken at', int(r.headers['X-EVN-Exposure-Us']) / 1e6, 's')
```

Settings: `evn.simulator.sbc.basePort` (47800), `evn.simulator.sbc.requireToken` (on),
`evn.simulator.sbc.endpointsFile` (on).

Measured (this design's lane, 2026-10-27): a 640 x 480 frame of the RCJ course draws and encodes in about 5 ms on a
laptop GPU (AMD Radeon 890M; JPEG q80 or PNG) and 7.5 ms on the software renderer, in the camera's own worker - off the
panel and the simulation; capturing a frame's scene and handing it to the panel (its snapshot, structured-cloned by
`postMessage`) costs the simulation about 0.3-0.5 µs a 1 ms tick averaged over the ticks at 30 fps (on `straight`,
where a tick costs about 4.3 µs; none without a camera). A pixel of the picture is where the pinhole above puts it: a floor marker lands within
0.3 px, a line's centre within 0.1 px; a line's edge is about 2.6 px wide (10-90 %) 150 mm away and 1.7 px a metre away.

A level's frames can carry a radial lens (k1 as `robot.set` / `robot.draw` `cameraK1`, lane camfx-1211c): the camera
worker remaps a frame as OpenCV's `undistortPoints` + `remap` would (docs/design/CHALLENGE_CAMERA.md §6.2). A robot's own
cameras have none. Not yet: a robot camera's lens distortion, noise, motion blur and the rolling shutter's skew (all to come);
raw frames (`frame.raw`); cameras in the browser IDE (a web page cannot open a port: a relay you run will carry them);
a camera draws whether or not anything reads it. Exposure and white balance vary only on a challenge level that declares
them (CAMFX-1: `dist.camera` on a `link: true` level whose fixed robot has a camera, `src/sim/course/load.ts`): drawn
per run at knots `knotS` s apart and linear between them (`src/sim/engine/dist.ts`), applied by `camWorker.ts`; a free
run's frames have none. A camera whose WebGL context the browser loses (a GPU reset) publishes
no frame from it, says so in the panel, and starts again on a new context.

## Lidar (LD06) on the PC side

A 2D scanning lidar on a team's robot is an LD06-class device (LDROBOT LD06: 360 degrees, 4500 points a second, about
10 turns a second, so about 450 points a turn) on the robot's SBC, read by a program of yours on this computer or the
SBC - like the cameras, not by the EVN program (docs/design/LIDAR_SCAN.md §8; OQ 7614, ruled 2026-12-04). The
simulator serves its lidar's turns from the camera stream's server, and the PC helper `evnsim.py` (in the extension,
`assets/sbc/evnsim.py`: one file, standard library only, pyserial for a real device) reads either the simulator or a
real LD06 on a serial port, so one program runs on both:

```python
import evnsim

lidar = evnsim.lidar(1, port="/dev/ttyUSB0")   # COM3 on Windows: the simulator's lidar 1 while it runs, else this LD06
while True:
    scan = lidar.scan()                         # the next whole turn (waits for it; scan(timeout=2) raises TimeoutError past 2 s)
    for angle, distance, intensity in scan.valid():
        pass                                    # degrees clockwise from the device's 0 mark, mm (0 = no return: left out by valid())
```

`evnsim.lidar(id=1, port=None, sim=None)`: with `sim=None` the simulator's lidar `id` when a running panel lists it - its
`~/.evn/sim-endpoints.json` names the lidar and its server answers (a file a closed or crashed VS Code left behind does
not count) - else the LD06 on `port`; two windows' panels that both list it are refused, naming their files: choose one
with `panel=2` or `EVN_SIM_PANEL=2`. `sim=True` the simulator only, `sim=False` the device only. Both give `scan()` (the
next turn after the last one it returned; it waits through a Stop, a pause or a slow Speed, or up to `timeout` seconds
if you give one; after a VS Code reload it carries on with the new runs) and `latest()` (the newest turn now, or `None`). A `Scan` has `points` (`(angle, distance, intensity)` in the order ranged, angles 0 <= a < 360
growing as the head turns), `valid()`, `turn` (1 = the first whole turn), `speed` (deg/s; `hz` = speed / 360), `gaps`
(lost packets inside the turn), `t_start_us` / `t_end_us` (its first and last points: simulated µs since the run's start
in the simulator, this computer's monotonic clock in µs on a device), `source` (`"sim"` / `"device"`) and `raw` (the
LD06 packets' bytes that carried it).

Both sources give the device's own data: the simulator writes real LD06 packets (47 bytes: speed, start and end angle in
0.01 degree, 12 points of distance mm and intensity, a timestamp, a CRC-8) and reads them back with the same parser and
turn assembly the helper uses on a serial port, which follow LDROBOT's own reference driver (ldlidar_stl_sdk): a point's
angle is interpolated between its packet's start and end angle (up to 0.1 degree from where it was ranged, as on the
device), a turn ends where the angle wraps past 360, and the first, partial turn is dropped. A packet with a bad CRC is
skipped (`lidar.parser.crc_errors` on a device) and shows as a gap in its turn. No filter is applied: on a real LD06
you see its stray points; the simulator has none.

**The endpoint** (the stream's server, its token and Host rules): `GET http://127.0.0.1:47800/lidar/<id>/scan.json` - the
newest whole turn; `?after=<k>&run=<r>&wait=<ms>` waits for one newer than turn *k* of run *r*, as `frame.jpg` does
(204 when none came). The body is `{"lidar", "model": "LD06", "run", "turn", "speed", "t_start_us", "t_end_us", "gaps",
"points": [[angle, distance, intensity], ...], "packets": "<base64 of the LD06 packets>"}`, with `X-EVN-Run`,
`X-EVN-Turn`, `X-EVN-Start-Us`, `X-EVN-End-Us`, `X-EVN-Dropped` (turns you did not get) and `X-EVN-Boot` (the server's
id, new each time VS Code starts it, when run numbers start again from 1: send it back as `&boot=<id>` and a wait from a
client of an earlier server is answered at once). The endpoints file lists the
lidars (`"lidars": [{"id": 1, "model": "LD06"}]`), and so does `/meta`.

**The robot's lidar** (the configurator's *Lidars* section, + Add a lidar, then Apply; `"lidars"` in the robot's JSON, up
to four): `id` 1-4, `forward` / `left` / `height` (the device's centre, mm; 0 / 0 / 100), `yaw` (where its 0 mark looks,
degrees left of ahead; 0) and `hz` (5-13; 10). Point *n* is ranged at *n* / 4500 s of simulated time as the head turns
(it sees the world of the first 1 ms tick at or after that instant), the head at its 0 mark when the run starts, and its
packet is sent once its 12th point is ranged and on the wire (230400 baud); a range under 20 mm or over 12 m, or nothing
hit, is a 0 / 0 point; a hit's intensity is 200 (the simulator does not model the surface). The device is fixed to the
chassis: on a slope its scan tips with the robot (and can meet the floor). Each Run, the end of its program and Back to start begin a
new run of the stream: turns count from 1 again and the head is back at its 0 mark. A robot with a lidar and no camera
starts the stream's server too (VS Code on the desktop; a browser page cannot open a port, and its Lidars section says so).

The 2D view draws each lidar as a purple disc with a tick to its 0 mark and its label (L1...). The 3D view draws its
turning head (a purple disc 38 mm across on the scan plane) on a dark base, with a white tick to its 0 mark; a camera
that looks at it sees it (LIDAR_SCAN.md §8.8). The LD06 manual's own figures (which way the angle grows - clockwise, as assumed here -,
the range limits, the accuracy, the timestamp's wrap) were not readable when this was built and are to be checked
against it (LIDAR_SCAN.md §8.6).

## What the simulated board has

The simulated board's `evn` module has what the simulated robot has, with the firmware's names, arguments, units
and errors:

- `Motor`: `run`, `dc`, `run_angle`, `run_target`, `run_time`, `run_until_stalled`, `track_target`, `stop`,
  `brake`, `hold`, `angle`, `reset_angle`, `speed`, `done`, `stalled`, `control.limits()` (its torque limit caps the
  voltage, as on the board), `control.target_tolerances()` / `stall_tolerances()`, `gears=`, `speed_unit=`,
  `full_speed()` (and `full_speed(deg_s)`), `settings()`; a second `Motor(port)` takes the port over, as on the board.
  A port without a wheel has a free motor of the default model on it (EV3 Large on 1-2, EV3 Medium on 3-4).
  `dc(0)` coasts the shaft, as the board's does (`hal_motor_set(id, 0)` leaves both bridge inputs low): it turns down as
  after `stop()`, and `battery.voltage()` reads no driven motor's sag for it (about 45 mV for each motor driven at any
  other duty, held or running); for the rest the motor stays in `dc()` as on the board (a move given next carries its
  measured speed on, and the flash refuses writes while it drives, below).
  `run_time(speed, time)` goes the distance the firmware gives it - the one a run from rest at that speed would cover in
  the time - from wherever the motor is, at whatever speed it turns (a motor already turning too fast to stop within
  that distance is braked as hard as the motor can and brought back), and is done at `time`; with `then=Stop.NONE` the
  distance is the one a run from rest reaches at full speed with no slowing down, and once there the motor runs on and
  goes on up to `speed` (from the lower speed it has reached when `time` was too short to reach it), as the board does;
  it is done (and a `wait=True` call returns) once `time` is up, and `run_angle()` / `run_target()` with
  `then=Stop.NONE` once they reach the target and run on. A `wait=True` move returns at the 1 ms tick it is done,
  never before its `time`. `run_time(0, t)`, and a `run_time` with a time of 0 (no distance), holds the motor where it
  is and is done when `t` is up, as on the board. A `run_angle()`, `run_target()` or `run_time()` given while the
  motor turns faster than 5 degrees/s carries its speed on only when the motor is held by a command (`run()`, a move,
  or `dc()`, whose measured speed it takes) and there is room to stop before the target; otherwise - coasting, braked,
  or the target too close or behind - it starts from rest where the shaft is and brakes, as the board does; slower
  than 5 degrees/s it always starts from rest on the shaft. A `run_angle()` or `run_time()` counts from the target of a
  finished move the motor still holds (so ten `run_angle(90)` make 900 degrees) while the shaft is within 45 degrees of
  it, and from the shaft otherwise - after `track_target()`, `run()`, a coast, or a hold pushed further off - as the
  board does; `hold()` holds where the shaft is, and `run()` starts from the shaft. The drive base's wheels keep their
  own rule: a maneuver given while the base moves carries each wheel's speed on when it has room to stop, and after
  `stop()` / `brake()` (wheels coasting or braked) both wheels start from rest, as on the board; a `drive()` after a
  coast starts from the speeds the wheels have. `run()` cruises at most at the board's speed budget, the motor's
  no-load speed per volt times 0.95 of the pack (or of `settings(max_voltage=)`) less its friction voltage, its ramp
  easing into it (an EV3 Large reaches about 870 degrees/s on a 7.9 V pack, a JGA25 about 603 on 8.2 V); when the
  acceleration alone would take more than half that budget, it cruises at half. A `run_angle()`, `run_target()` or
  `run_time()` is capped as the board caps a move: its cruise at most the no-load speed at the whole pack less the
  speed its acceleration takes in one time constant, and never over that budget (an EV3 Large's `run_target(2000, ...)`
  cruises at about 797 degrees/s on 7.9 V), half the budget when its acceleration alone would take more than half (the
  acceleration then capped too), and its deceleration at its own cap; `run_time()` is sized for the speed
  it will get, so it still takes `time`, and a `then=Stop.NONE` move runs on at the capped speed. The simulated motors
  read as
  calibrated, so a `Motor()` whose model's speed limit is under its measured no-load speed at the pack starts with that
  speed as its limit (a CHR-GM16 1122 degrees/s at 7.9 V, not 900), and `evn.calibration()` / `calibrate()` give the
  breakaway voltage the simulated motor has, its friction voltage (`v_break_mv` = `v_f_mv`); `calibrate(wait=False)`
  returns at once and changes `full_speed()` and the speed limit only when a later `calibrate()` collects it, or at the
  next `Motor(port)`, as on the board.
  `model.settings()` keeps and reads back what you set (the firmware's defaults for the motor's model until then),
  but the simulated motor's controller is the simulator's own and does not use it (`control.pid()`, `control.evn()`
  and `control.law()` are not there: the firmware has none); `control.state()` and `model.state()` read the measured angle and speed in deg/s (no observer estimates,
  current 0).
- `DriveBase`: `straight`, `turn`, `curve`, `arc`, `drive` (deg/s or `SpeedUnit.PERCENT` steering), `stop`,
  `brake`, `hold`, `distance`, `angle`, `state`, `reset`, `done`, `stalled`, `settings()`. `curve(0, angle)` turns
  on the spot, as on the board. A maneuver given while the robot still moves (a `turn()` during a `drive()`, a
  maneuver chained onto one in progress) starts as the board starts it, a move per wheel from where each wheel is: a
  wheel whose target is a stopping distance ahead carries its speed into its move, the other is braked as hard as its
  motor can and brought back. A `turn(90)` during `drive(400, 0)` runs on about 30 mm and comes back to where it was
  called, and the tyres slip while the inner wheel brakes (the robot turns about 86 degrees for `angle()`'s 90, as
  a real robot slips). `hold()` holds each wheel where its shaft is when it is called (during a `drive()` or a maneuver
  the robot brakes as hard as its motors can), and a robot already holding the end of a maneuver keeps that place, as
  on the board. The constructor refuses its wheels as the board does (`expected an evn.Motor`, `left_motor and
  right_motor must be different motors`, `wheel_diameter 1..1000 mm, axle_track 1..2000 mm`, both ends excluded). Two
  drive bases (on four motors) run at once, as the firmware allows.
- `ColorSensor`: `normalized`, `percent`, `raw`, `read`, `rgb`, `hsv`, `color`, `color_match`,
  `detectable_colors`, `ambient`, `lux`, `age`, `gain`, `integration_time`, `wait_time`, `ranges`,
  `calibrate_black`, `calibrate_white`, `clear_calibration`. Each port's stored calibration is the course's own black
  and white, so `normalized()` reads about 0 on the line and 100 on the floor.
- `DistanceSensor`: `distance`, `read`, `raw`, `status`, `timing_budget`, `signal_rate_limit`, `vcsel_periods`,
  `inter_measurement`, `profile`, `age`, `close`: a range (mm) once a timing budget (33 ms; `None` and
  `'phase fail'` with nothing within 1.2 m, 2 m in the long-range profile), with the VL53L0X's noise.
- `IMU`: `heading`, `reset_heading`, `tilt`, `euler`, `quaternion`, `up`, `acceleration`, `linear_acceleration`,
  `gravity`, `angular_velocity`, `raw`, `read`, `stationary`, `ready`, `heading_confidence`, `settings`, `dmp`,
  `sample_rate`, `ranges`, `filter`, `axes`, `age`, `temperature`, `close`, and `calibrate` / `calibration` /
  `clear_calibration` / `calibrate_gyro` (the simulated module is calibrated: they return at once): the chassis'
  motion at the module's rate (200 Hz under the DMP; after `dmp(False)` the raw `sample_rate()`, 1000 Hz until set,
  each mode keeping its own rate as the board's driver does, and `dmp(False, rate=5)` refused as on the board), with
  a little noise. Its acceleration is the mean over each sample's period,
  as the chip's filter gives it, so a crash into something solid shows: every reading made from the chip's counts
  (`acceleration()`, `linear_acceleration()`, `angular_velocity()`, `read()`, `raw()`) reads up to its range in
  `ranges()`: 2000 deg/s and +-2 g with the DMP on (the board's pin), 2000 deg/s and +-16 g after `dmp(False)` turns
  the DMP off, and what `ranges()` sets after that (a `dmp(False)` with the DMP already off keeps it), as on the
  board. `tap()` and `screen_orientation()` return `None`.
- `Servo`: `move`, `angle`, `done`, `duty`, `pulse`, `stop`, `profile`, `set_range`, `enable`, `disable`, `close`,
  every profile and keyword of the board (`Servo(port, profile=None, reverse=False, *, range=None, min_us=None,
  max_us=None, start=None, max_dps=None)`, `None` the Geekservo 270° profile), its checks and messages, and its
  take-over (a second `Servo(n)` replaces the first).
  As on the board, `angle()` reads the position the driver tracks (where the pulse sends the horn: a hobby servo has
  no encoder), `move()` sweeps it at `speed` (at most the profile's `max_dps`), and a `Servo(n)` with nothing fitted
  works and pulses into nothing. The **servo fitted** (the configurator's) turns its shaft toward the angle its pulse
  means in its own pulse window - a program's profile that does not match the servo moves it elsewhere, as on the
  board - at its no-load speed (0.12 s / 60 degrees, 500 deg/s; the 360's 560), slowed in proportion to a load
  against it and **stalled** at its stall torque (2 kg cm, 0.196 N m); a load beyond that drives it back. A
  continuous servo turns ~185 / 315 / 450 deg/s at duty 50 / 75 / 100 (the bench's figures), starting and stopping
  over ~0.1 s. `stop_all()` and Ctrl-C end sweeps and give continuous servos their stop pulse; a soft reset releases
  every servo and its pin goes quiet. The panel's bars show each fitted servo (`S1`..`S4`: its shaft, `stall`).
- `TouchArray` (MPR121): `touched`, `read`, `pressed`, `proximity`, `events`, `data`, `thresholds`, `debounce`,
  `electrodes`, `sampling`, `charge`, `autoconfig`, `out_of_range`, `overcurrent`, `clear_overcurrent`, `age`,
  `close`, with the driver's defaults (12 / 6 thresholds, a status every 4 ms, auto-configuration on: an electrode's
  baseline 728 counts) and the setters' checks; a setter returns with the first status under it (~50 ms) and the
  constructor after ~50 ms. A closed switch takes ~500 counts off its electrode (a bare finger's, on the board).
- `ADC` (ADS1115): `raw`, `voltage`, `read`, `inputs` (0..3 single-ended, 4..7 differential: AIN0-AIN1, AIN0-AIN3,
  AIN1-AIN3, AIN2-AIN3), `range`, `data_rate`, `continuous`, `age`, `close`, with the driver's defaults (input 0,
  +-4.096 V, 860 SPS: a conversion every 3 ms per scanned input, 151 ms at 8 SPS; in `continuous()` one every 2 ms at
  860 SPS, 125 ms at 8, as the board's 1 kHz poll reads them) and checks; a code clips at the
  range's full scale. No noise is added.
- `PID`, `StopWatch`, `wait`, `stop_all`, `battery`, `button`, `led` (the panel shows the board's LED), `Color`,
  `Port`, `Direction`, `Stop`, `SpeedUnit`, `Side`.

**Switches (limit switches, bumpers).** The board has no switch class: a switch is wired to an ADC input (to 3.3 V
over a pull-down: 3.3 V pressed, 0 V released; read it with `ADC(n).voltage(input) > 1.6`) or to a touch-array
electrode (a metal contact: `TouchArray(n).read(electrode)`), and the configurator models it that way. Each switch is
a short **feeler**: where it sits on the robot (forward, left, height in mm, as a distance sensor), the way it points
(degrees from straight ahead, to the left) and its **reach** (mm): it closes while a wall, a block, a ramp, a raised
tile, the seesaw, a speed bump or the floor is within the reach along that line (to 2 mm), and stays closed while it is
pressed against it. The feeler's origin is on the body's outline: a switch extends the body's front, rear or width
to its origin (auto or set: a switch on a bracket past the set front makes the bracket part of the body), so the robot
stops with the switch on the wall, and a new switch sits on the body's
front with its lever 10 mm out of it. The configurator warns when a feeler's tip stays inside the body (it would never
close). Feelers see the course only, not loose balls or victims (on the WRO table they meet the game objects): a mechanism's own sensing comes from the mechanism.
An ADC input without a switch reads its constant volts.
Mechanisms drive these readings from the world too (below).

**Mechanisms (claw, lift arm, scoop, bin, door, turntable).** The configurator's "Mechanisms" section puts the parts a robot
rescues victims with (rules 3.10) on the robot, each driven by a servo port (a servo the robot has) or a motor port
the wheels do not use, or fixed. No new class: the program moves them with `Servo(n)` / `Motor(n)` as on the real
robot, and the mechanism follows the shaft. Each has:

- a **type**: an `arm` (a bar pivoting on an axis across the robot; its joint is its pitch in degrees, 0 straight
  ahead, + up; "level": a parallel linkage keeps what rides on it level), a `claw` (two parallel jaws and a palm; its
  joint is the gap between the jaws in mm), a `scoop` (a tray with sides and a back, open at the front; its joint is
  its tilt about its back edge in degrees, + front up), a `bin` (the same with a front wall, unless a door rides on it),
  a `door` (a flap hinged at its foot; its joint is how far it is opened in degrees, 0 upright, + outward) or a
  `turntable` (a 60 x 60 x 10 mm plate turning about the vertical; its joint is its turn in degrees, + left, 0 = its
  mount's yaw - docs/design/ARM_FIXED_BASE.md). A turntable sits on the chassis, one a robot, on a positional servo (a fixed, motor
  or continuous-servo one is refused); its length is 0, and only an arm, a claw, a scoop or a bin rides on it, mounted
  on its top. Its **zero and limits come from its servo's travel**: zero = half the travel (the joint is 0 where the
  servo starts), the limits the travel's ends (a `geekservo_360`: zero 180, -180..180; a `geekservo_270`: zero 135,
  -135..135) - the configurator shows them read-only and never posts them, and a file giving others is refused with
  the derived values, so aim it with the mount's yaw. Its load is the moment about the vertical (the balls' and
  contacts': a weight has none). Program it with its profile, `Servo(1, "geekservo_360")` (the setup code says so);
  `Servo(n).angle()` reads back the commanded angle, not a measurement, so a turntable stalled against something still
  reads its target. It is not built on a rigid course yet (ARM-6) - refused there;
- the **joint mapping**: joint = ratio x (shaft angle - zero) - the ratio is the gear ratio (joint degrees, or a claw's
  mm, per shaft degree; negative: the other way), held at **min / max** (end stops: a servo pushed past one stalls, a
  motor stops against it and its stall detection sees it);
- the **mount**: forward / left / up (mm from the middle of the axle on the floor) and yaw (degrees to the left: a bin
  facing back is 180), or **on** an earlier arm / scoop / bin: then from its tip (a claw on an arm, a door at the
  front of a scoop), or on a turntable: then from its top (the card's label says "up (from the turntable's top)"); **sizes** (length, width, height, thickness, mm) and **mass** (g, added to the chassis' mass,
  which is the robot without its mechanisms).

**A bolted robot** (a robot file's `rig` with `"base": "bolted"`: an LB-3 bench, or the fixed base
`learn/content/robots/arm-fixed-two-link.json` - a turntable with G12.3's two-link arm and claw on it): the chassis
stays put and its wheels turn in the air. The Chassis section says so ("Bolted down (the robot file's rig) ...") and
Apply keeps the rig (before ARM-1 the configurator dropped it); with no shafts, the panel's note line says "Bolted down:
the chassis stays put; DriveBase turns its wheels in the air" once a Run when the wheels turn (after a start warning, not
over it). A bolted robot without shafts is refused on a rigid course in its own words ("a bolted robot is refused on a
rigid course ..."), an LB-3 bench in the LAB rig's. The preset "Turntable + two-link arm + claw" builds the same arm on
a turntable without the bolt.

Each tick the parts are posed from the shafts' angles as solid boxes the balls (victims) meet. A claw grips a ball that
both jaws touch with its middle between them (a ball pushed against the tips of closed jaws, or lying on top of them,
is no grip, and the jaws are never pushed open by one; between them is read in the robot's tilted frame, the one the
jaws are posed in, so a held ball stays held on a ramp - the robot's roll tilts neither). Jaws closing on a ball squeeze it (5 N per mm of overlap a jaw) and stop where that squeeze is the force the servo's (or motor's) stall
torque gives each jaw - about 4.3 N, 0.86 mm into the ball, for the preset's claw on a Geekservo - with the servo
stalled holding it, as a real one does (jaws that closed past that gap before the grip registered - a fast claw - are
put back on it, so the squeeze is never more than the stall force); friction on that squeeze holds the ball (MU 0.5: up to about 440 g for the
preset) or lets it slip. An arm lifts it; a tray carries what rolls onto it; a door holds balls in or lets them out.
Back on the shafts: the weight of a mechanism's parts and what the balls press on its parts and on those of what rides
on it (their weight, a push, the jaws' friction as they lift), as a torque about its hinge, averaged over 0.1 s (the
gear train's give; a load that comes at once - a heavy ball dropped into a scoop - reaches the shaft over 0.1-0.3 s,
so an overloaded servo moves near its free speed that long before it stalls; the parts' own weight is on the shaft from the first tick of a fresh world) - a servo slows under it and, beyond its stall torque, stalls and is driven back (a heavy victim in
a claw on a weak servo is never lifted: the jaws slide up it); a motor feels it as a load its controller holds. The
balls carried off the floor add to the robot's mass for driving (each once, a ball in a claw inside a bin too).

**Crates.** A claw also grips a loose block (an obstacle with a mass, such as G5.4's 50 mm crate; not an actor such as a
person, not one another claw grips) when both jaws meet it - more than 0.2 mm into its heights - with its middle between them, each jaw
at most 5 mm into a face (jaws closed through a crate's end are no grip), and the jaws closing or still. A ball between
the same jaws is gripped first. The jaws stop at the ball's hold gap with the crate's half-width across them as the
radius (48.29 mm on the 50 mm crate, the preset's claw on a Geekservo), the servo stalled holding it. The gripped crate
rides the jaws: it moves and turns with them, and adds its mass to the robot's once it is lifted 1 mm. It is let go when
the jaws open wider than it: set down on what is under its middle (the floor, or the top of a block it is over), and
pushed out of a block it was set down overlapping (3 mm a tick, the least way out). The claw's ball-held switch reads a
crate as it reads a ball: closed while one is gripped or has its middle between the jaws. Off the WRO tables, a Stop
that restarts the simulated board keeps a crate's grip (the crate stays in the claw where it was, the servos at their
angles); a gripped ball is not kept that way (it lies where the restarted board's course puts it, the claw empty).

**Against the course.** The course's obstacles, pillars and evacuation-zone walls stop a mechanism's parts at their own
heights, as they stop the body. A part driven into one stops the robot there (a loose obstacle is pushed, and the
referee's contact is the body's); a bar above an obstacle's top passes over it. A joint swung into one stops at the
last clear angle, its actuator stalled against it, as at an end stop (`stalled()` is True, `run_until_stalled`
returns there), and moves away freely. A gripped crate is part of what the joint carries: it stops on a shelf or any
other block it meets, and another mechanism's joint stops on it. A gripped ball or crate driven or turned into a block
stops the robot there, as a part does (the ball within a tick's travel of the jaws: 0.1 mm at 100 mm/s), and its
contact with the block is the robot's for the referee (`touches`, and `endOnTouch: true`; a named `endOnTouch: [names]` /
`touchesOf_<name>` reads the robot's outline and its parts, not a carried ball or crate). Not modelled:
a joint pushes nothing out of its way, a part's contact is no load on its actuator, a claw's own jaws close through a
block they do not grip, and ramps, raised tiles, seesaws and the floor stop no part
(a scoop's lip goes under the floor to take a ball off it). A robot put down with a part more than 5 mm into a block
stays there, the joint free. On the WRO tables the parts are bodies: see *Physics*.

**Presets:** "Arm + claw on servos 1 / 2" (an arm 110 mm long pivoting 70 mm up, 30 mm ahead of the axle: pitch =
servo 1's angle - 135; a claw on its tip: gap = 0.8 x (servo 2's angle - 60) mm, 60 mm open at 135; its gripper
contacts on touch-array electrode 0 and a ball-held switch on electrode 1) and "Scoop on motor 3 + door on servo 1"
(a 90 x 80 mm scoop 45 mm ahead, geared 5:1 - tilt = motor 3's angle / 5; a door at its front: opening = servo 1's
angle - 45, so 90 degrees open - lying flat as a lip - at the servo's middle; a ball-held switch on electrode 0).

**Telling live from dead (rules 3.10.3).** A live victim is silver and conducts; a dead one is black and does not. A
claw's **gripper contacts** (a touch-array electrode or an ADC input) close while the claw grips a ball whose
`conductive` flag is set: `TouchArray(n).read(electrode)` is True (an ADC input reads 3.3 V) on a live victim and False
(0 V) on a dead one. The contacts are modelled as a plate on each jaw that only the ball connects: a claw closed on
nothing reads them open (real plates that touch when the jaws meet would read closed then). A claw / scoop / bin's
**ball-held switch** closes while a ball is in it, whatever it is. An electrode or ADC input the robot already uses
(a switch, a fixed voltage) cannot be wired to a mechanism too. So:
close the claw, wait for the touch array's next sample (4 ms), then `held = touch.read(1)` and
`live = touch.read(0)`.

Not modelled: the parts do not collide with walls, tiles or the robot's own body (only with the balls; on the WRO
table they meet the mat, its walls and the game objects too: [WRO RoboMission](#wro-robomission)), a claw's
shaft feels no load from the balls (its grip is the stop at the squeeze its stall torque gives), mechanism inertia on
the actuators, and the robot's tilt is left out of the levers.

**Serial headers (`evn.UART`).** `UART(1)` (Serial1) and `UART(2)` (Serial2) are the board's: the same constructor,
`init()`, `read` / `readinto` / `readline` / `write` / `any` / `flush` / `txdone` / `sendbreak` / `flush_rx` /
`overflow` / `repl` / `deinit`, iteration by lines, the same ranges and every error with the board's message
(`micropython/modules/evn_periph.c`; the API reference's `evn.UART` row). The wire is timed in simulated time as the
board's PL011 runs it: a frame is 1 + data bits + parity + stop bits (1000 bytes at 9600 8N1 take 1.0417 s; 8E2 1.25
s), a `write()` queues every byte (a 1023-byte ring, then the 32-byte FIFO and the shift register: up to 1023 bytes
return at once, up to 1056 after the binding's 1 ms retry, more as the wire drains), read timeouts are simulated
milliseconds with rp2's rules (a short `read(n)` waits one more `timeout`), the 255-byte receive ring drops and counts
what it cannot take (`overflow()`, read-and-clear: 300 unread bytes keep 255 and count 45), and a byte at another baud,
width, parity or polarity is lost uncounted, as a framing error is on the board. `rxbuf=` is the board's from 0.2.75: 256 to
16384 is a receive ring of that size, shown by `print()`; a resize keeps the oldest bytes and counts the rest; `close()`
and a Stop go back to the 255-byte ring, the oldest 255 bytes kept and the rest counted. Above 16384 it raises `ValueError`; the
board's `MemoryError` for a ring the heap has no room for does not occur here, as the simulator has no MicroPython heap.
**Between runs, as the board:** a Stop
releases the object but the port runs on; the bytes received meanwhile (255 at most, then `overflow()`) and the port's
format are the next program's - a program that reads a packet stream should resync, as on the robot. A port receives
only once a program has opened it since power-on (the panel's start, Apply of a robot, the referee's restart). One
departure: bytes still queued for sending when Run is pressed (within a full ring's wire time of the last `write()`:
1.1 s at 9600 baud, 0.1 s at 115 200) go out at once, where the board's new program would queue behind them. A worker
the panel restarts (a program stuck in pure Python on a page without shared memory) keeps the ports from its last
snapshot, with two losses the board does not have: bytes still queued for sending are dropped (on the board they
leave), and bytes the program read since that snapshot (at most 33 ms of wall time before the restart) are read
again.

**The serial bridge (a Raspberry Pi on Serial1, played by a program on your PC).** In Configure robot -> Serial bridge,
tick Serial1 and / or Serial2 and Apply (desktop VS Code only: a browser page cannot open a port). Each ticked header
is a TCP port on 127.0.0.1 - Serial1 on the camera stream's port + 1 (47801), Serial2 on + 2 (47802); the panel shows
the port, and `~/.evn/sim-endpoints.json` lists them under `"serial"` - that a Python program opens with pyserial:

```python
import serial
link = serial.serial_for_url("socket://127.0.0.1:47801", timeout=0.1)   # on a Pi: serial.Serial("/dev/serial0", 115200)
link.write(b"D 250 -12.5\n")
reply = link.readline()
```

- What the board's `UART.write()` puts on the wire reaches your program as its stop bits end, at the baud the board's
  `UART()` set (pyserial's `socket://` ignores its own settings), and what your program writes reaches `evn.UART` back to
  back at that baud. A header that is not ticked is a header with nothing on it: its bytes go nowhere.
- Bytes are timed by the simulation's clock and your program by the wall clock, so keep **Speed at 1x**: at 0.25x your
  program is four times faster relative to the robot than it would be on a robot. While a program runs and your program
  is connected, the panel measures how fast the robot runs against the wall clock and says so when it stays outside
  0.9-1.1x for 2 s (a slow PC can hold the robot below 1x even at Speed 1x); the factor is in Configure's Serial bridge line.
- One program at a time per header (a second connection is closed). If the first has stopped while it was sending far
  faster than the wire, the second is let in once the extension sees that the first has gone; after a flood of more
  than a megabyte it cannot see that until the board has read that much, so the second is closed meanwhile: run it
  again later. A connection whose first bytes are a web request (a
  page aiming `fetch()` at the port) is closed before anything reaches the board; a first `G`, `P` (any HTTP verb's
  first letters) is held about 2 ms to tell.
- **Read faster than the board writes.** The extension holds at most 4 KB for a program that reads too slowly and drops
  the newest bytes past that (counted in the panel), as a Pi's tty does, but your operating system's own socket buffers
  sit in front of it and are far larger: on Linux they held about 3.8 MB before anything was dropped (5.7 minutes of a
  115 200-baud wire), so a slow reader sees old bytes, not dropped ones (Windows and macOS not measured yet).
  Towards the board the extension takes at most 4 KB ahead of the wire and then stops reading your socket, but a writer
  much faster than the wire still fills the operating system's buffers: pace your writes to the baud.
- `sendbreak()` reaches your program as one `0x00` byte (what a Pi's raw tty reads for a break). A TX inverted with
  `invert=UART.INV_TX` forwards nothing (a PC that does not invert reads noise): the panel says so.
- Your program connecting late misses what was sent before, as on a wire; a program that ends and reconnects keeps the
  board side as it was. Bytes it sent beyond the 4 KB in flight when it stops are dropped, as its tty would have held
  its writer there.
- In a window without JS Promise Integration (the panel's log says which) bytes from your PC reach a running program
  only once it ends; most VS Code windows have it.
- `UART.repl(True)` carries the program's side of the REPL over the header, as on the board: what the program prints,
  and the traceback it ends with, go out on the header's TX at the wire's rate with each `\n` as `\r\n` (a long `print()`
  waits while the port's 1023-byte ring is full), and a `0x03` (Ctrl-C) your PC sends stops the program: every motor
  coasts and it raises `KeyboardInterrupt`, within about 1.5 ms of the byte at 115 200 baud. The board reads at most 64 of the header's
  bytes a millisecond into its input; the simulator does the same, so a program that also reads that port gets what the
  board's would. Your PC cannot type at the REPL's prompt: between runs the REPL takes the bytes and does nothing with
  them, a running program's `input()` does not read them, and the prompt and its echo are not sent. A loop that makes no
  board call (pure Python) takes the `0x03` at its next board call, or Stop.
- Not yet: the run record does not keep what your program sent, so a run with the bridge is not replayable; the helper
  `evnsim.serial()` (a true byte count and a write paced to the wire) is to come.

A colour sensor, distance sensor, IMU, touch array or ADC opened on a port the configurator has none on raises the
firmware's error (`OSError: no MPU-6500 on port 3 (I2C 0x68)`, `OSError: no MPR121 on port 9 (I2C 0x5a)`,
`OSError: no ADS1115 on port 9 (I2C 0x48)`). Hardware the simulator does not have is there by name, and says so when a
program opens it: `Compass(3)` raises `OSError: no compass on port 3: the simulated robot has a drive base, colour and
distance sensors, an IMU, servos, touch arrays and ADCs (the hardware configurator)`. So do the other I2C devices, `Bluetooth`
and `Pose` in this version; a `DriveBase` drives on its encoders (its `imu=`, `compass=` and `pose=`
are not simulated yet: read an `IMU()` for the heading).

**`evn.DataLog`** is the board's record core: `hal/hal_datalog_core.inc` (the sizing, "only new readings", the fold, the
halving, the rows), compiled to WebAssembly (`src/sim/engine/datalog.ts`; `docs/curriculum/SIMAPI_DESIGN.md` §3c, SA-3),
sampling after every world tick a `Motor`'s `angle` / `speed` / `load` / `stalled`, `evn.battery` and `evn.button`, and
the program's `log()` rows; `save()` writes the board's CSV to `/data` (the simulator's `/flash/data`), and a recording
log is stopped and autosaved at the soft reset. A sensor channel (an IMU, a colour or distance sensor, a touch array, an
ADC) raises `OSError` in this version.

**`evn.ADRC` and `evn.PID`** are the board's own: the firmware's `motion/user_ctrl.c`, compiled to WebAssembly and run by
the simulator (`src/sim/engine/ctrl.ts`; `docs/curriculum/SIMAPI_DESIGN.md` SA-1, SA-2), with the board's arguments,
errors, read-only attributes and `settings()`. Their arithmetic is single precision as on the board, so their outputs are
float32 values (`print()` shows them with a double's digits, as every float in the simulator). A measured `dt` is the
simulated clock's. A `PID` has the board's attributes only (`p`, `i`, `d`, `output`, `error`, `saturated`, `restarted`):
its gains and settings are read with `settings()`, as on the board.

`pose.noise()` and `pose.settings()`'s noise keywords come with the real `Pose`, the curriculum's SIMAPI item.
**`robot.use_gyro()`** takes the board's arguments (`wait=`, `timeout=`) with
its refusals; a simulated base never holds a pose, so `use_gyro()` reads `False` and `use_gyro(True)` raises the board's
`ValueError` for a base with no pose. Nothing waits for `IMU.ready()`.

**The electrothermal limit.** `m.control.thermal()` reads as the board's, with each model's figures: all zero on a
model without promoted figures, `thermal(True)` a `ValueError` there; on the CM22-2230 and the Pololu 25D the switch
works and starts off at every `Motor(port)`. Switched on, the board's count runs: a motor driven (a move, `run()`,
`dc()`, a drive base) and stalled at a cap looser than `hold_mv` heats, and after `limit_ms` at the cap (2 s on both)
it is derated - every cap reads `hold_mv` (the drive, the stall test, the speeds), so an arm the motor held can sag - until
it has cooled one count a millisecond (`heat_ms` going back down; up to `limit_ms` x `cool_ratio`: 56 s on a CM22-2230).
A stall at the hold keeps the count; `thermal(False)` gives the program's own cap back at once. The count, like the
board's, is the stall test's, not a temperature: a motor that turns while it pushes does not heat. It cools on the simulator's
clock, while a program runs; between runs it does not cool (a rebuilt world starts cold), where the board's cools by the
wall clock.

`Motor.calibrate()` returns at once (the simulated motor
is known exactly); `evn.configure_motor()` is the configurator's job. `read()` returns at the sensor's next sample,
as on the board, to the simulator's 1 ms step (a colour cycle of 4.8 ms reads every 5 ms). Arguments the firmware
takes by position only are positional-only here too (`m.run(speed=100)` is a `TypeError`).

**Files.** A program's files are the board's: what it writes at the top of the flash stays on the simulated board at
the next Run (the board keeps its flash), as a file uploaded from the Board view does, and the Board view lists it once
the program ends: its download gives the program's version, its delete removes it, and an upload of the same name
replaces it. A Stop that restarts the simulated board, and closing and opening the panel again, keep them too; what a
program wrote before a Stop that restarted the board is lost (that run never ended). Kept are files whose names are
letters, digits, `_`, `.` and `-` only (`log_1.txt`, not `my log.txt`). A folder a program makes stays, with the files in it, until the simulated
board restarts (the Board view does not list it). A file a program leaves open is closed by the next Run's reset, as the
board's reset does, and keeps what was written to it. Each Run starts in the flash's top folder, as the board's does
after its reset.

While a motor drives (`run()`, `dc()` at any duty, `dc(0)` too, a move under way, a `then=Stop.NONE` move running on
after it reads done, a `track_target()` while its shaft turns at 1 deg/s or more or just given, a drive base's move, a
wheel run by itself, a motor the Board view's buttons turn) the flash refuses writes with `OSError: 16` (EBUSY), where the board's
LittleFS does (a `dc()` drives until another command or a coast: `stop_all()`, Stop, the next Run's reset, the coast
after a run):
- creating a file, at `open()`; and the `os` module's writes (remove, rename, mkdir, rmdir), at once;
- a `write()` that takes a file past 512 bytes (LittleFS keeps a smaller file in its directory, and a bigger one
  needs a block erased), or any write to a file already past that, at that `write()`;
- a smaller write waits in the file's cache until `flush()` or `close()`, and is refused there. A refused `close()`
  still closes the file, and what had not been committed is lost (an existing file keeps its old content).

Holding, braked and coasting motors do not block a write. An upload or a delete in the Board view is refused with
`OSError: [Errno 16] EBUSY` while a motor the Board view started still drives (a timed move until its time is up, a
move to a target until its time at the speed has turned it that far, a run, a calibration), as on the board. A motor
driven by a console line or a program does not refuse it here, and a stalled robot's move to a target counts as done
once that time is up. A file error carries MicroPython's number and type
(`OSError: [Errno 2] ENOENT`, `errno.ENOENT` is 2).

**The Python is CPython 3.13, made to look like the board's MicroPython.** The simulator runs your program in Pyodide
(CPython compiled to WebAssembly), with the board's `time` / `utime` on the simulated clock (`sleep`, `sleep_ms`,
`sleep_us`, `ticks_ms`, `ticks_us`, `ticks_cpu`, `ticks_diff`, `ticks_add` - and, as on the board, no `time()`,
`time_ns()`, `localtime()`, `gmtime()` or `mktime()`), MicroPython's `errno`, `sys.print_exception()`, `help()` with
the board's text, `micropython.const`, `gc.mem_free()` and the `u`-names (`ujson`, `ustruct`, ...), and tracebacks in
MicroPython's layout with the program's frames only. A program written for the board runs unchanged; what differs is
what differs between the two Pythons - the wording of some error messages, CPython's syntax (a `match` statement runs
here and is a `SyntaxError` on the board; so is anything newer than MicroPython's grammar), and the standard library,
which is CPython's (a program that only runs in the simulator because it uses a CPython module, or a name such as
`FileNotFoundError` the board does not have, will not run on the board). MicroPython's own WebAssembly build is not used because it cannot free memory while a program runs, and a
robot's loop runs for minutes.

## How close to the real robot it is

The simulator is a model, built from the firmware's own numbers (the motor library's no-load speeds, rated voltages,
default limits and calibration results) and from the line-following simulation of the firmware repository
(`tools/linefollow`, `docs/LINE_FOLLOWING_SIM.md`), whose optics and courses it uses. What it gets right is what a
line follower's design depends on: the robot's geometry, the sensors' positions and the size of the patch they see,
a sensor cycle of 4.8 ms with its age, the motors' top speeds and accelerations at the pack's voltage, `drive()`'s
ramps and the profiled moves, a mirrored motor's sign. What it leaves out:

- the motors run a simpler control law than the board's ADRC (the same references and limits, a different
  transient; like the ADRC it takes up a steady load, so a move ends on a ramp), with no gear backlash and no encoder
  steps; a wheel's law is tuned for the inertia it carries, its motor's plus half the robot's mass at the wheel's
  radius (the configured mass and wheel), so a heavy robot or a large wheel settles too;
- the tyres grip and slip as tools/linefollow's model has them (a creep force and the tread's stretch, up to the
  grip, 0.7 of the weight on the wheels), with no sideways slip; the caster drags a little;
- the 3D elements are worked out in height tick by tick (the robot lands at once off an edge, does not bounce over a
  bump or fly off a crest), a body scraping the floor drags a little but does not wedge, and a pushed obstacle slides
  without tipping;
- a call into the board takes a fixed small time (tens of µs, as the board's do), but Python itself runs at your
  computer's speed, not the board's (unless **Board time** is ticked: then each line and `print()` take about the board's
  time, an approximation);
- the sensors read a perfect floor through their calibration (no room light, no shadows, no mains flicker), with
  0.8 % noise, one draw shared by a colour sample's four channels: an assumption, not a measurement, so a dark reading
  may hold its hue better here than on a real chip;
- each **Run** starts every sensor's noise again from the same place (run 0 of seed 0), so pressing Run again draws no
  new noise. Each sensor still samples on its own cycle while the robot stands, so what a program reads can depend on how
  long the robot stood after **Back to start** before you pressed Run. O3.1's first program printed *seen 753 mm, gap
  47 mm* when Run came 0.5 to 1.003 s, 3.7 s or 10 s after Back to start. It printed *seen 688 mm, gap 112 mm* when
  Run came 1.01 to 2 s after. A run of **Run challenge** draws its own noise from the job's seed and the run's number;
- the battery stays near 7.9 V.

So a program that works in the simulator is the right program; its constants (speeds, gains) may still need a
little tuning on the real robot.

## Good to know

- **Stopping a program, and the panel while one runs.** Stop (Ctrl-C) raises one `KeyboardInterrupt` in the program, as
  on the board: every motor coasts as the program takes the press (a press that lands inside a motor command coasts
  that motor too, just after the command), its `finally:` and `except KeyboardInterrupt:` run to their end (board
  calls in them included), and the run ends after them. One exception, with shared memory: a press in a
  `while <condition>:` loop inside a `try:` can skip that `try`'s `except` and `finally` - nearly always when the loop's
  body calls nothing, about half the time when it calls a function, rarely when it calls the board. CPython 3.13 repeats
  the condition at the loop's end, and the jump back there, where the press can be raised, lies outside the `try`. A
  `while True:` or `for` loop is caught. `import signal` fails as on the board; a program that reaches the module
  another way (`__import__("signal")`, `exec(..., {})`, `importlib`) can turn Stop off for that run only - the next run
  gets the simulator's handler back. The Button, the Speed and the Course reach a running program too. How depends on
  the page the panel is in, and a window can have both of the first two:
  - **Shared memory** (a page that is cross-origin isolated): the Button and the Speed reach the program at its
    next board call, Stop even in a loop that never calls the board. Without JS Promise Integration as well, the
    Course list waits until no program runs.
  - **JS Promise Integration** (WebAssembly stack switching, in the editor's JavaScript engine; most VS Code windows
    have no shared memory): the program hands the simulator a turn at its board calls and in its waits, every few
    milliseconds at most, so the Button, the Speed, the Course and Stop reach it there. A loop that never calls the
    board takes no turn: without shared memory, Stop then waits 3 s and ends the simulated board as below.

  Either way the turns do not stretch the program's clock: a wait ends where it asked, whatever the computer's timers do (a
  late timer makes the run slower on the wall, not longer on the program's clock), and the turns cost about 0.1 µs
  of the computer's time per board call.
  - **Neither:** the Button and the Speed wait for the program's end, the Course list waits until no program runs,
    and Stop ends the simulated board and starts it again from where the robot is: the program's `finally:` does not
    run, and its variables are gone afterwards, as after a reset.

  The Output channel's "simulator: the board is up (...)" line says which one this window has. Closing the panel
  stops everything.
- **A map is a file you can share.** It is plain JSON: `{"version": 1, "name": ..., "tiles": [{"id": "10", "col": 0,
  "row": 0, "rot": 0, "green": [3], "z": 275, "seesaw": true}, ...], "start": {"col": 0, "row": 0, "side": "S"},
  "objects": [...]}` - each tile's number in the set, its grid cell (300 mm, x to the right, y up), its quarter turns
  counter-clockwise, its green markers (the places in its library tile's `markers` list), its height (mm, absent: 0)
  whether it is a seesaw and whether it is a checkpoint (`"checkpoint": true`), and for a ramp or a seesaw its
  `"incline"` (degrees, over 0 to 45; absent: 24.6 for a ramp, 15 for a seesaw); the start's side is S, E, N, W of its cell, or C for a Start tile's own start. Each
  object is `{"type": "obstacle", "x", "y", "rot", "shape": "box" or "cylinder", "w", "d", "h", "mass"}`,
  `{"type": "bump", "x", "y", "rot", "length", "width", "height"}`, `{"type": "debris", "x", "y", "rot", "length",
  "diameter"}` or `{"type": "ball", "x", "y", "rot", "radius", "mass", "color": "#rrggbb", "com"}` (a ball's `color`
  and `com` optional: its centre of mass `com` mm, at most 0.8 of its radius, off its middle toward `rot`), `{"type":
  "victim", "kind": "live" or "dead", "x", "y", "rot", "radius", "mass", "com"}` (radius 18-27.5, mass up to 88, com
  0.5 or more: each optional, 22.5 / 70 / 5 when absent) or `{"type": "fakeVictim", "form": "ball" or "image", "look":
  "live" or "dead", "x", "y", "rot", "radius", "mass"}` (victims and fakes only in the evacuation zone, on its floor,
  off its evacuation points, no two balls in one place) (mm, g, degrees; `z`, the height of the tile it was put on, optional). The evacuation zone, when there
  is one, is `"zone": {"col", "row", "cols": 4, "rows": 3, "entrance": {"side": "S", "k": 1}, "exit": {"side": "N",
  "k": 2}, "red": "NW", "green": "SE"}` - its bottom-left cell, 4 x 3 or 3 x 4 cells, each doorway's side and cell
  along it (S and N counted from the left, E and W from the bottom, from 0), the evacuation points' corners (SW, SE,
  NE, NW), and optionally `"z"` (mm), `"wallH"` (mm, 90 to 300; under 100 warned) and `"wall"` (white, grey, blue, yellow or wood).
- **The simulated board runs the extension's own firmware version**, so the Board view never offers a flash for it,
  and **EVN: Flash MicroPython firmware** explains that there is nothing to flash.
- **The developer mode's simulated board** (the hidden setting `evn.developer.simulatedBoard`, docs/WEB.md) is a
  different, older thing: a wire-level stand-in for testing the extension, which runs no Python. While it is on, it
  is "EVN simulator" until the Simulator panel opens; while the panel is open the name is the panel's robot, as without
  the developer mode (the Console and the Board view move to it), and the stand-in comes back when the panel closes.
