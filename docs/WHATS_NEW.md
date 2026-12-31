# What's new

The main changes of each release, in a few lines. The [full changelog](../CHANGELOG.md) lists every change, including
the tools and the measurements behind each release. What is not tested yet is on
[Known limitations and help us test](KNOWN_LIMITATIONS.md).

## 0.2.85 (2026-12-31)

Most of this version is on the board itself: step 3 below puts it there. Your programs, files and
calibrations on the board are kept. The user button, stopping the motors,
and the colour, distance and compass sensors were tried on a board. The other sensors were not all tried on this version, and a robot that
measures itself, lines and walls have not been tried on a floor yet.

**Before you update**

- **Keep this order.** (1) Update EVN ALPHA on the teacher's computer: click **Update to 0.2.85** in the last row of *Start* in the EVN ALPHA side bar
  ([Updates](COMMANDS.md#updates)). If that row says **Up to date** or **Check for updates**, click it once first: it looks again. Then click **Reload to start 0.2.85**.
  Does EVN offer to flash the board now? Choose **Not now**. (2) Update every other computer in the same way, also those with 0.2.84.
  (3) Then lift each robot's wheels off the table, keep hands away from its arm, and run *EVN: Flash MicroPython firmware* for its board. A program that starts by itself
  (`evn.autostart(True)` in `boot.py`) moves the motors as soon as the new firmware is on. The button on the board stops it.
- **Why this order?** A computer without the update puts the old firmware back when it flashes a board. While its live console (the first row of the *Board* view) is off,
  it may copy only a part of a file from an updated board, and does not say so. Its blocks editor does not open a program with the block
  **use the stored robot**, and its Junior page writes over such a file at the next edit: update every computer that shares the programs before you use that block.
- **One computer cannot be updated?** Connect the live console there before you download a file. Check that the copy is as big as the file on the board
  before you delete the file on the board.
- **Coming from 0.2.83 or before?** Read the parts below for the versions you skipped too. Four things there ask something of you: a key from the
  shop opens the simulator only from 0.2.84 on; `evn.pythonPath` counts only in your User settings; the set-up wizard's lines for a robot
  with an IMU must be copied again; on a Mac, Run is Ctrl+Cmd+R.
- **Hand-ins from before the update:** check them first. The simulated robot moves a hair differently now, so a few honest ones can read **NOT VERIFIED**
  afterwards ([Simulator](SIMULATOR.md)).
- **A computer that still has 0.2.83 or before** cannot check six new levels, and does not open a track, a program with *colour sensor how sure*, or all parts
  of a new robot.
- **The lessons or the browser IDE open in a tab?** Reload the page once: that updates the page. The boards still need step 3. Your programs, your settings, your simulated
  robot and your progress are kept.

**Safer robots, and work that stays yours.** All of this could go wrong before:

- **`run_time()` lets go of a shaft that something holds,** such as a gripper at its end stop, when its time is up. Write `then=Stop.COAST` or
  `then=Stop.BRAKE`. Before, the motor kept pushing at full power. Without `then=` it still does.
  A motor that a load only slows down stops at its time too: it gets less far than before, and may still be turning.
- **A motor that you stop during its calibration stays stopped.** It could turn again, for up to about 12 seconds.
- **A `main.py` that ends with `sys.exit()` waits for the button** after *Upload and run now* or *Start main.py*. It could start again by itself, and the
  robot drove off with nobody at the button. With `evn.autostart(True)` it still does: do not use `sys.exit()` there.
- **When the firmware crashes, the motors get no more power, at once, in nearly every case.** They could keep it for up to 3 seconds. The board usually restarts by itself, but
  the button does not start `main.py` then: switch the board off and on first.
- **In the browser IDE, some errors in a program left the motors running.** Now they stop after every error in a program. When you pull the cable or
  close the tab during a run, the robot still drives on: press its button.
- **Stop says that the motors coasted only when the robot has answered.** A program that catches every error (`except:`) also catches Stop, and the robot
  drives on. Before, Stop said that it had stopped. Now it says that the robot did not answer: press the user button on it, or switch it off.
- **"Start a new program" in a lesson no longer empties a program you have.** It could when the same lesson was open in two tabs.
- **Two data logs saved within one second are two files.** The second one was written over the first.
- **A robot keeps its heading and its position** after a new `imu.ranges()` with `imu.dmp(False)`, and with a compass and no IMU. It could turn away, or be
  metres off.

**New**

- **Your robot measures itself, and the board remembers it.** *Set up drive base* finds the axle track and the difference between the
  two wheels with the IMU, on about 1 m of floor. Press **Store on the board** to keep them. A program then starts with `robot = DriveBase.stored()`, or the block **use the stored robot**.
- **Lines and walls put the robot's position right:** stop after a line, square up to a wall, and correct the `Pose` (where the robot thinks it is)
  from either. At full speed the robot needs 10 to 20 cm to stop after the line: drive slower for a short stop. For a line, calibrate the colour sensor
  once with `calibrate_black()` and `calibrate_white()` ([Lines and walls](API_ROBOT.md#lines-and-walls)).
- **`main.py` away from the computer:** when it stops with an error, the light shows one long and one short flash. Leave the board on
  and do not press its button. Connect the cable: the console then shows the error.
- **Locked out by your own `boot.py`?** Hold the user button while you switch on, until the LED blinks: `boot.py` and `main.py` are both
  skipped. Then connect the USB cable, and delete or mend `boot.py` before you restart the board.
- **When a program waits for a motor that is not plugged in,** it usually stops with an error that names the port.
- **One press of the button reads as one press** in `evn.button.pressed()`. Before, a program could take it for two.
- **A second data log in one program** works after `log.stop()`, without a `save()`, when it takes the place of the first one, as with `log = DataLog(...)` written twice.
  Before, a large one could stop with `MemoryError`. Stop the motors before the second one starts, or you lose the first one. Two logs that you keep,
  such as `log1` and `log2`, need memory for both.
- **Long runs:** Bluetooth, lights, sensors and data logs go on working in a program that runs for more than 35 minutes. Before, a part that was not used
  for that long could stop for up to 35 minutes more.
- **A program that needs newer firmware than your board has** gets a hint that says which. *Flash MicroPython firmware* warns you when the board already
  has newer firmware, if the Board view has read that board.
- **Ctrl+F5 runs your program wherever you clicked last** (on a Mac, Ctrl+Cmd+R). Before, it could open *Run and Debug* after you chose the simulator.
- **Run works on an iPhone and an iPad with iOS 27 or iPadOS 27** again. Not tried on a real one yet.
- **The live console connects sooner** and updates more often when the board has time.
- **The extension is about 1 MB smaller:** EVN's own design notes are no longer packed with it. No page of the documentation is gone.

**Check your programs: these behave differently now**

- **Give each motor a name in your program**, such as `left = Motor(1)`. A motor without a name, as in `Motor(1).run(500)`, can now stop too early,
  during a `wait()`.
- **`ColorSensor.lux()`** no longer changes with the sensor's `gain()` and `integration_time()`. A limit you tuned on the old numbers needs a new value.
  It is `inf` when the light is too bright for these two.
- **When you start `main.py` again with the button, the lists of its last run are gone**, and its dictionaries, texts and logs. So a program with a long log
  can start again. A very large log can still run out of memory when the program also uses a display: make it smaller. Log files stay. Save to a file what the next run needs. Numbers stay from one press to the next, and so does a list that
  holds a motor or a sensor.
- **In a pushing match,** a stronger robot that pushes yours back for a second can stop your program during a move that waits, with the error of a motor that is
  not plugged in. `run()` and moves with `wait=False` do not do that ([Motor](API_ROBOT.md#motor)).
- **A data log with several runs in one file** has `#` lines before each run. A program of your own that reads it must skip every
  line that starts with `#`.
- **A printed line is dropped** after half a second when the computer does not read. In the live console that happens only when the computer is very busy,
  and the board then prints how many. Your own program on the computer must read without a pause, or the robot must save on the board.
- **A sensor worked before, and now the program says there is none on its port?** Check its plug first. The board now checks more of the chip in a compass,
  a colour sensor, an environment sensor, a touch array, an ADC and an IMU. We know of no module that fails, but a copy of the original chip could. Tell us which
  module it is ([Reporting problems](KNOWN_LIMITATIONS.md#reporting-problems)).
- **A `DriveBase` with two wheel sizes** needs a `Pose` with the same two sizes, or none of your own. A program that makes no `Pose` need not change.

**The simulator's free days:** the last of the 14 free days now counts whole. It opens until midnight.

## 0.2.84 (2026-12-28)

- **EVN Learn is on sale** at https://evn.coresg.tech/buy/, for a learner, a class or a school. From 1 January 2027 the
  simulator is free for 14 days from its first opening. A key bought there needs this version or later.
- **Change a number while the simulator runs:** in Tools, a slider moves one of your program's numbers, and the robot drives on with it.
- **Race your own map.** A map you build can become a track with a par of its own, and a classmate can race it. *Configure robot* adds lights,
  a wider line sensor and an arm with a claw, and **Studio** is a new floor for a story or a picture.
- **The editor warns, before a run, of Python that works in the simulator and stops on the robot**, and says what to write instead.
- **A new blocks program and the set-up wizard start with the lessons' robot:** left motor on port 1, right motor on port 2, wheels 178 mm
  apart (they were 4, 3 and 170 mm). Your saved programs keep their robot. If you build a new program for a robot wired to 4 and 3, change
  those numbers in **set up robot**, and the 1 in **set up motor** to 4.
- **Paste the whole key file or mail** where EVN asks for your licence key: it finds the key in it.
- The board's firmware is 0.2.83's with a new number: with 0.2.83 on your board there is no need to flash it.

## 0.2.83 (2026-12-25)

- The lessons and the simulator together are now called **EVN Learn**. Your licence key, your saved work and every address stay as they are.
- Three commands have shorter names: **EVN: Enter a licence key**, **EVN: Show the licence** and **EVN: Remove the licence key**: the word
  "simulator" is gone from them.
- **The [Simulator](SIMULATOR.md) starts sooner and tells you more.** It has its own **Run**, and the robot stops when your program ends.
  The Plot keeps your last Runs, and the trail shows the time and each turn.
- **A failed run and a failed check say what to look at.** The last red line is your own error, with its file and line. A check shows a
  picture of what the robot did.
- **Lessons:** wrong sentences and figures are put right in every grade, every page from Grade 5 up has a picture or a plot, and a step that
  asks why starts your answer.
- **Teachers** get marked examples, certificates, more sheets to print, and a way to teach each lesson of the grades with one computer.
- **Programs in more than one file work on the board**, and two VS Code windows share one board: the other offers **Take over**.
- **On the board, with this version's firmware** (*EVN: Flash MicroPython firmware*): the light flashes when the battery is low (not fully
  checked on a board yet).
- **Safer to open someone else's project:** its settings can no longer choose the Python the extension runs. Did you set `evn.pythonPath` in
  a folder? Set it in your User settings. `evn.port` takes a port name (`COM7`, `/dev/ttyACM0`) or a board's
  serial number, never a network path.
- **If you copied the set-up wizard's lines for a robot with an IMU**, copy them again: the old ones stop with an error.

## 0.2.82 (2026-12-17)

- **Save submission works.** A learner's hand-in is sealed, and the teacher opens it.
- **Teachers** can open a class's hand-ins as one table, reply to a hand-in, and set up the class's computers with a link.
- **Run PC programs in the browser IDE**, camera lessons included, and get those lessons ready to use offline.
- **The [Simulator](SIMULATOR.md) follows the board more closely:** `dc(0)` coasts the motor, a geared drive base keeps to
  its wheels' limits, and a ball resting on a tray is no load for the claw.
- **Junior mode** has a **Find my program** button.

## 0.2.81 (2026-12-15)

- **The console comes back by itself after a reset**, and a board that is plugged in but not answering is named as that, not
  as unplugged (not yet tried on a board). On a Mac, Run is now **Ctrl+Cmd+R**.
- **Colours you can check.** Point at the simulator's camera picture, or open a saved JPEG or PNG in the frame viewer, and read
  the pixel's R, G, B and H, S, V.
- **See more of a run:** how far a missed run got towards the goal, each wheel's trail, earlier runs kept on the floor, and the
  path your program believes it took ([Simulator](SIMULATOR.md)).
- **Junior mode** has a ruler and markers, and checks a pair's guess or reading on the page. A Junior program uploaded to a real
  robot stops by itself after 60 s.

## 0.2.80 (2026-12-07)

- **An arm that turns, and a sensor that scans.** The Simulator's robots can have a turntable under the arm and a
  distance sensor on a servo, an arm or the turntable, and **Workspace** draws where the arm's hand can reach
  ([Simulator](SIMULATOR.md)).
- **Fixed: the block "change [variable] by" works on the board.** It ran in the simulator only.
- **Test a motor in one step:** right-click it in the Board view and type a speed and an angle. The battery row now turns
  red when one cell is low, not only the pack ([Board view](BOARD_VIEW.md)).
- **Printing a huge whole number no longer reboots the board:** `print(3**100000)` takes about 13 s.
- **Challenges:** motors coast when the program ends, as on a board, and a level's pass is judged on the exact score, not
  the rounded one.

## 0.2.79 (2026-11-25)

- **Junior mode for G1 and G2 pairs.** A picture-block lesson in the offline lessons opens in a page of its own: the
  pair's program, the robot, and big Run and Stop buttons, with everything else behind the teacher's gear and PIN.
  Each pair taps its picture to get its own program, every block reads itself aloud on a tap, and captions are always
  on.
- **Ten new challenges in the Simulator:** *Ball rescue*, *Warehouse picker*, *Digital twin*, *See the unseen*,
  *Keep track* and *Sort by sight*, with the lessons' arm, balancing-robot and flywheel benches to practise on. The
  Balancer's levels are now scored, and many challenges gain a level ([Simulator](SIMULATOR.md#challenges)).
- **Run challenge has the camera:** a camera level's scored runs see through the robot's virtual camera, and a run
  starved of frames on a slow computer runs once more instead of counting.
- **A USB replug with the pack on should reconnect** instead of showing "busy" until Stop (not yet tried on a
  board), and the block colours are a little darker so their white words read at 4.5:1.

## 0.2.78 (2026-11-15)

- **Thirty-one new challenges in the Simulator**, from *Robot says hello*, *Zoo trip* and *Robot vacuum* for the
  youngest to *Rescue line open*'s 8-minute RCJ games, *Autonomous courier* and practice for the EVN Open. They bring
  ramps to climb, traffic lights that change on a clock and courses of rescue tiles. Lane keeper now has a pass rule,
  with two more levels, and four camera scenes are there to practise on ([Simulator](SIMULATOR.md#challenges)).
- **Engineer start on the lessons site:** twenty-two one-hour sessions in Python for newcomers who can already
  program, from measuring runs to modelling and controlling a motor and following a line at speed.
- **Simulated motors move as the board's do:** the board's speed limits and move caps, `hold()` where the shaft is, and
  a move after `stop()` or `brake()` starting from rest. A data log a simulated program saves now shows in the Board
  view, and the block editor has a Lists category ([Blocks](BLOCKS.md#lists-and-dictionaries)).
- **Board view.** After the user button stops a program, your next command in the Board view lets the motors go
  again (it took a new connect). The IMU's one-click Calibrate also finds the robot's front, **Set up drive base**
  writes your `DriveBase(...)` line, and **Start now** starts `main.py` from VS Code.

## 0.2.77 (2026-11-12)

- **A smoother Simulator.** On some computers the Simulator stopped drawing for a moment every few seconds while
  a program ran; it now draws smoothly ([Simulator](SIMULATOR.md)).

## 0.2.76 (2026-11-11)

- **Eight new challenges in the simulator.** Maze runner and Maze mapper, Precision stop, Slalom gates and Ball chaser,
  scored; the obstacle course now always 5 runs, with PASS, FAIL or NOT YET on the card; three more (a two-line loop, a
  balancing robot and a disturbance gauntlet) to practise on ([Simulator](SIMULATOR.md)).
- **Check this program.** A `# check:` line at the top of a program and the **Check** button tell you, line by line,
  whether it does what the lesson asks; the first checks are on G5.1, G5.2 and G6.1 ([Simulator](SIMULATOR.md#lesson-checks)).
- **The board's own `ADRC`, `PID` and `DataLog` in the simulator**, compiled from the firmware's code, and the
  **serial bridge**: Serial1 and Serial2 connected to a program on your PC, `UART.repl(True)` included ([Simulator](SIMULATOR.md)).
- **Accessibility:** *Say the robot's position* (Ctrl+Alt+P), **Read aloud** on the challenge and check cards, and the
  Simulator panel's contrast and labels pass. The blocks editor by keyboard, with spoken block names, came in 0.2.75.
- **Models in the 3D view:** the EVN board, its sensors, LEGO wheels and EV3 / NXT motors in place of boxes.
- **Bluetooth module:** `Bluetooth(n)` with nothing plugged into that serial header now raises
  `OSError("no Bluetooth module on serial port n")` instead of opening a port that goes nowhere. Holding the module's
  button while you switch on should now program it from `boot.py` as documented: after switching on, the board waits
  for the module to start (about 2 s). Still to be confirmed on a board.

## 0.2.75 (2026-11-08)

- **Calibrate with the wheels on.** `calibrate()` now keeps a steady load in the record and warns, and refuses only when
  the motor cannot be controlled at all ([Calibration](CALIBRATION.md)).
- **The JGA25-370 runs on the battery.** No default 6 V cap: on paper up to 40 % more speed and torque on a full pack
  (8.4 V against 6 V); measured at 8.2 V, 645 deg/s against 476, about 36 % faster.
  `settings(max_voltage=6000)` holds it to the seller's rating ([Motor](API_ROBOT.md)).
- **SciPy in the notebook.** `curve_fit`, filters and Bode plots, matrix exponentials and LQR gains, ODE solvers,
  distance maps and nearest-neighbour search: SciPy now comes with NumPy and Matplotlib (on the desktop, in the same
  one-click download, now 30.0 MB) ([The notebook](NOTEBOOK.md)).
- **Straights at the motors' full acceleration again.** A `DriveBase` accelerates and brakes on straights at the whole
  limit, not 75 % of it: short moves take up to about 13 % less time (host model). A robot whose tyres slip lowers it:
  `robot.settings(straight_acceleration=1230)`, the old value on two EV3 Mediums with 62.4 mm wheels ([DriveBase](API_ROBOT.md)).
- **A bigger receive buffer for `evn.UART` and `evn.Bluetooth`.** `rxbuf=` (256 to 16384 bytes, opt-in) keeps a stream
  that arrives while the program waits or moves from overflowing the 255-byte default ([UART](API_SYSTEM.md)).
- **WRO RoboMission Elementary and Senior 2026 in the simulator**, and Junior, Elementary and Senior in everyone's
  Course list, each with its game objects as physics bodies and a referee scoring its own sheet ([Simulator](SIMULATOR.md)).

## 0.2.74 (2026-11-04)

- **New: autocomplete in the browser IDE.** Typing `evn.` lists the module's names, `m1.` a motor's methods, and a
  call shows its parameters as you type them, with their types and defaults. On the desktop it fills in wherever
  Pylance does not run, such as an example opened from the *Examples* view; the setting is `evn.python.completion`
  ([Programs](PROGRAMS.md#autocomplete-and-help-while-you-type)).
- **New: Python notebooks.** **EVN: New notebook** makes a notebook whose first cell reads your newest data log, and
  **Open in notebook** (in the data viewer, on a CSV in the Explorer, after a Board-view download) reads one log. The
  notebook runs Python in the extension, with no network. The browser IDE has NumPy and Matplotlib; on the desktop
  they are a one-click download (14.8 MB) the first time a cell imports one, each file checked, then they work
  offline (**EVN: Install notebook packages** installs them ahead). Every chart has a description and a data table
  (**Show data table**), both saved with the notebook ([The notebook](NOTEBOOK.md)).

- **Faster: the first getter call after a pause is quick again.** 0.2.73 made such a call (`done()`, `angle()`,
  `db.distance()`, `pose.heading()` ...) 3 to 21 % slower than 0.2.72; every one measured is now faster than in
  0.2.73, by 3 to 14 us. Getters called in a loop are as fast as before.
- **Faster: an `IMU` mounted on its side is `ready()` in about 0.7 s instead of about 4 s.** On such a mount,
  `heading()`, a `Pose` and `DriveBase.use_gyro(True)` need `axes()` naming the face that is up; a vibrating surface
  (a running 3D printer on the same table) delays `ready()`
  ([Sensors](API_SENSORS.md#heading-and-motion-heading-reset_heading)).

## 0.2.73 (2026-10-31)

- **Faster: a Run from the editor keeps the slow-starting sensors ready.** An `IMU` no longer reloads and
  waits for `ready()` at every Run, and keeps the gyro calibration it has learnt; a `VL53L1X`, a `HuskyLens` and
  the colour sensors are kept ready too. Each still starts with its default settings and the port's stored
  calibration ([What a button run keeps](MAIN_PY.md#what-a-button-run-keeps)).
- **Changed: `control.pid()`, `control.evn()` and `control.law()` are gone.** Every motor runs the
  self-calibrated control law; a program that calls one of them gets `AttributeError`, so delete the line
  (`calibrate()`, `control.limits()` and `settings(max_voltage=...)` are what tune a motor). In Blocks, the
  "use ADRC / PID control" block does nothing and can be deleted.
- **Changed: in raw mode or with `dmp(True, gyro_cal=False)` the `IMU` learns its gyro bias only while the
  robot is still and no motor drives,** so a bump or a motor start no longer goes into it; `ready()` comes
  about 3 s after the motors stop ([Sensors](API_SENSORS.md#heading-and-motion-heading-reset_heading)).
- **Fixed: one huge integer calculation (such as `3**100000`) no longer reboots the board,** if it takes under
  about 30 s. Printing such a number still does: `print(3**100000)` (or `3**100000` typed at the REPL) takes far
  longer than 30 s to turn into text. Other single operations over 3 s without a wait still reboot it too
  ([Known limitations](TROUBLESHOOTING.md#known-limitations-of-this-build)).

## 0.2.72 (2026-10-30)

- **New in the simulator: challenges.** Three *Obstacle course* levels, each run many times from a start moved a
  little at random and scored on reaching the goal, speed and touching nothing; a run can be saved as a sealed
  submission for a teacher to check ([Challenges](SIMULATOR.md#challenges)).
- **New: EVN: Open lessons** opens the EVN lessons site in your browser, signed in if your licence key unlocks the
  lessons ([Lessons](SIMULATOR.md#lessons)).
- **New: `imu.find_front()`** finds the MPU-6500 `IMU`'s front axis from one nose-down tip after a level
  `calibrate()`, and stores it with the port's calibration; in Blocks, *calibrate IMU*'s *front: tip it nose-down*
  ([Sensors](API_SENSORS.md)).
- **Fixed: a `DistanceSensor` (VL53L0X) left mid-setup recovers without switching the board off and on** (it used to
  answer with the wrong ID, `lost`, until a power cycle).
- **The LSM6DSV comes in a later release:** `evn.LSM6DSV(port)` is not in this release's firmware, so programs on
  the MPU-6500 `IMU` keep their speed.
- **New on the OLED display:** the EVN mark when a `Display` opens, until your program draws; `ports(True)`, a live
  map of the 16 I2C ports that names each device or shows its reading; `set_font('small')` for `draw_text()` in a
  4x6 font ([Displays](API_DISPLAYS.md)).
- **Fixed: `Motor.calibrate()` returns once its result is in flash**, so switching the board off straight after it
  no longer loses the calibration (with another motor driving, it says so and stores the result once the motors stop).

## 0.2.71 (2026-10-26)

- **New: the robot simulator.** No board needed: the **EVN simulator** panel is a simulated EVN ALPHA robot on a
  line-following course (the Rescue Line tiles with ramps, a seesaw, bumps and obstacles, an oval, or a map you build),
  with a 3D view. While the panel is open the simulated board is the port **EVN simulator**: Run, Upload as main.py, the
  REPL, Stop, the Board view and the Console all reach it, on the desktop and in the browser IDE. Your program runs in
  Python that ships inside the extension (Pyodide), so nothing else needs installing. Open it from *Start*, the Board
  view's **Simulator** row, **EVN: Open the simulator** or the port picker ([The robot simulator](SIMULATOR.md)).
- **New: the simulator's licence.** The simulator is free until 31 December 2026. From 1 January 2027 it is free for 14 days
  from the first time it opens, and after that it opens with a licence key, checked with no internet connection. The
  panel's header and the Board view's *Simulator* row say until when it is free, or the trial's days left. Schools in
  Singapore can buy licences through Vendors@Gov; anyone else: [kenneth@coresg.tech](mailto:kenneth@coresg.tech)
  ([Licence](SIMULATOR.md#licence)).
- **Fixed: a file write while a motor drives no longer damages the file.** The write is still refused with
  `OSError: 16` (EBUSY), but nothing is written or lost: repeat it once the motors stop. A refused `close()` keeps its
  data and writes it when the motors stop. Close files or use `with`: a file left open still loses its unwritten
  bytes if it is freed while a motor drives.
- **Fixed: a rare file system error when moving a file between folders.** `os.rename()` of a folder's only file into
  another folder could fail with `OSError: 84` (about once in 1 600 renames) and, from the second time on, damage the
  file system. The firmware carries a fix to LittleFS, the file system MicroPython uses.
- **Fixed: updating the extension from inside VS Code** ("No Servers"). Updating from 0.2.70 may still show it once:
  use the message's **Download** button and install the downloaded VSIX by hand.
  **Known issue:** single calls such as `motor.load()` or `db.done()` take a few tens of microseconds longer than on
  0.2.70; a program's loops as a whole run as fast or faster.

## 0.2.70 (2026-10-21)

- **New: the user button stops a program.** A press coasts every motor at once and ends the running program with
  `SystemExit`, as on Pybricks hubs. A program that uses the button as an input calls `evn.set_stop_button(None)`
  first, or the press ends it; the button blocks do this for you.
- **Fixed: the drive-base and motor bugs #2-#17.** Among them, `use_gyro(True)` corrects a `drive()` loop again,
  `done()` no longer turns True during a gyro `drive()`, `run_until_stalled()` returns in reverse on the PID law, a
  new `Motor` starts from the defaults after a soft reset, and maneuvers use the full acceleration you set. Your
  program also gets more time than on 0.2.69: a drive program's polling loop takes about 40 % less time a pass.
- **Changed: `main.py` and the user button with VS Code connected.** While `main.py` waits for the button the LED
  double-blinks, VS Code no longer ends the wait, and a press runs `main.py` with its prints in the Console view.
  **Pause** keeps listening to the board, and **Disconnect** frees the port. New blocks programs drive one standard
  robot (motors 4 and 3); programs saved earlier keep the robot they drove.
  The colour calibration panel keeps up with many sensors: only the cards on screen are read, and only changes
  are sent.
  The editor's **Run** button now runs a Python file on the board (it ran it on your computer first; in a workspace where
  you picked the computer's Run before, pick **Run on the board** once from its menu).
- **Docs:** the BOOTSEL steps are corrected: the USB replug way works only with the board switched on (or hold
  BOOTSEL and press RESET).
- **Known issue:** one calculation that runs 3 s without a wait (such as `3**100000`) reboots the board, and
  `evn.reset_cause()` then says `"watchdog"`. The CHR-GM16-030PA motor settles about 1.3 ms later than on 0.2.69,
  and the `DriveBase` default speeds ask more than wheels under a robot's load can give.

## 0.2.69 (2026-10-18)

- **Firmware:** the motor-control tick does the same work with fewer instructions (issues #106-#108). Motors behave
  as on 0.2.68, and the `Pose` filter step is lighter too (#117, #119). The drive-base and motor fixes (#2-#17)
  are still held back for a later release.
- **Faster: Run and Upload as main.py** (#123, #125). Run opens the board once and keeps it for the program and the
  REPL; Upload as main.py sends checked chunks and keeps the old `main.py` if anything goes wrong. These have been
  checked on the host and on a board.

## 0.2.68 (2026-10-18)

- **Firmware:** the same as 0.2.67, with the new version number. The fixes for the drive-base and motor issues found
  on 2026-10-17 (#2-#17) are held back for a later release, because a firmware with them left your program less time
  than 0.2.67 does.
- **Fixed: 42 extension bugs.** Among them, leaving VS Code should stop a running program, Run and Upload should work
  on an unsaved file, and the console and other commands should no longer fight over the board's port. These have been
  checked without a board.
- **Changed: calibration and the Board view.** One page shows every calibration with a one-click and an Advanced
  path, the colour panel guides you from white to black, the Board view puts live values first, and a motor row has
  a one-click ±90° jog. These should work as described: they have been tried on the simulated board only.
- **Changed: the website** has a step-by-step Getting started, a search, and pages for each task. Closing a browser
  IDE tab still does not stop the motors: press **Stop** first.

## 0.2.67 (2026-10-17)

- **New: `DriveBase.hold()`.** Stops the robot and holds it where it is, both wheels at once, until the next
  command, as in Pybricks. With `use_gyro(True)` the heading is held too. The *stop the robot* block has a third
  choice, *hold* ([DriveBase](API_ROBOT.md#drivebase--two-motors-as-a-robot)).
- **Changed:** `DriveBase.reset()` takes its arguments by keyword too (`reset(angle=90)`). `HiTechnicCompass.age()`
  answers while the compass calibrates. `integration_time()` of the `TCS3430` and the `GestureSensor` takes 2.78 to
  711.7 ms and refuses anything else.
- **Changed:** an `RGBLED` strip and a `Display` take their memory from the Python heap only while they are open. A
  program whose heap is full gets a `MemoryError` when it opens one.
- **Known issue:** a held wheel can keep a small back-and-forth of 3-5° in up to about 1 hold in 9 on some motors, as
  `Motor.hold()` can.

## 0.2.66 (2026-10-17)

- **New: the colour calibration panel.** **Calibrate colour sensors...** in the *Board* view opens a live card for
  every colour sensor: bars for each channel, **Take white** (which picks an exposure so a white sheet close under the
  sensor's light no longer saturates), **Take black**, and a colour check
  ([Calibrating your robot](CALIBRATION.md#quick-calibration-the-colour-calibration-panel)).
- **New in Python and blocks:** `calibrate_white(auto=...)`, `exposure()`, `auto_exposure()` and `store_exposure()` on
  the colour sensors; an *auto exposure* tick on the colour calibration blocks.
- **Faster:** a program that drives a `DriveBase` with a gyro has about half again as much processor time for its own
  code.
- **Changed:** a deeply recursive Python function raises `RuntimeError: maximum recursion depth exceeded` a few levels
  earlier.
- **Known issue:** auto exposure has been tried on hardware with the `ColorSensor` only
  ([help us test](KNOWN_LIMITATIONS.md#help-us-test)).

## 0.2.65 (2026-10-16)

- **Changed:** a held motor that keeps up a small back-and-forth against friction at the end of a move should now
  settle, on every library motor except the EV3 Large. This is not yet shown on a board: [help us test](KNOWN_LIMITATIONS.md#help-us-test).
- **Docs:** `PID` and `ADRC` each have their own section in the API reference.
- **Known issue:** the EV3 Large can still keep that back-and-forth after `hold()`.

## 0.2.64 (2026-10-10)

- **New: speeds in percent on a `DriveBase`.** `DriveBase(..., speed_unit=SpeedUnit.PERCENT)` drives with speed and
  steering in %, like LEGO's move steering. The *set up robot* block has a *speeds in* choice.
- **New: `PID` and `ADRC`**, controllers for your own loops: build one, call `update(setpoint, measurement)` each time
  round the loop, and send the output where you like. A *Controllers* block category, and `examples/23_controllers/`
  ([PID](API_ROBOT.md#pid--a-controller-for-your-own-loops), [ADRC](API_ROBOT.md#adrc--disturbance-rejection-for-your-own-loops)).

## 0.2.63 (2026-10-09)

- **Faster:** the robot's position estimate (`Pose`) runs on the motor core, so a busy program no longer slows it.
- **New:** `IMU.heading_confidence()` says when the heading can still creep after `ready()`; a block *has calibrated
  its gyro* goes with it.
- **Changed:** a program run again from the user button starts a kept `DriveBase` and `Pose` afresh, as Pybricks
  does. A second `IMU(port)` or `Pose(...)` on the same sources takes the running one over instead of starting again.
- **Changed:** the Python heap is 128 KB (139 KB before): a program close to the old limit may now raise
  `MemoryError`.

## 0.2.62 (2026-10-03)

- **New:** the CM22-2230 12V 1:49 gearmotor joins the motor library (`Motor(port, model="cm22_49")`, or the gear on
  the *Board* view's motor row).
- **Faster:** a drive base with an IMU and a compass is back to the speed of 0.2.59.
- **Known issue:** a Pololu 25D overshoots its target by about 1° at the end of a move, as on 0.2.61.

## 0.2.61 (2026-10-03)

- **Changed:** a motor holding a load (an arm's weight) should keep holding it when the next command comes, instead
  of sagging first. So far this is shown in a model of the EV3 Medium and Large, not with a real arm: [help us test](KNOWN_LIMITATIONS.md#help-us-test).
- **Fixed:** a `Pose` with a compass takes the compass's heading as soon as the compass joins, and with the IMU and
  the wheels it stops following a compass that disagrees by more than about 5° (a steel table leg, a motor's field).
- **Fixed:** most of 0.2.60's slowdown of programs that read the IMU and the compass.
- **Known issue:** a holding motor cannot feel a load taken away.

## 0.2.60 (2026-09-29)

- **New:** `evn.UART` is MicroPython's `machine.UART`, and `evn.I2C` has `machine.I2C`'s methods and a `timeout`.
  New block categories: *Pose*, *Serial and I2C*, *Files*.
- **Changed:** `UART.readline()` keeps the line's `b"\n"` and waits only as long as the object's `timeout` (0 unless
  you set one) instead of 5 s: `.strip()` the line, and give the wait to the constructor.
- **Improved:** `calibrate()` refuses a result that is not plausible instead of storing it. Gear play should no
  longer spoil a calibration, a `DriveBase` should keep both wheels on one clock when one is held back, and a still
  IMU should keep its heading: each of these is shown in a model so far.
- **Known issue (mostly fixed in 0.2.61):** programs that read the IMU and the compass ran slower than on 0.2.59.

## 0.2.59 (2026-09-28)

- **Changed:** a second `Motor(port)` or `Servo(n)` takes the port over instead of raising `OSError`, so running a
  cell again works. `stop()`, `brake()` and `close()` return once the motor has taken the command.
- **Improved:** the IMU starts right side up and rides through busy moments; `wait()` is never shorter than asked.
- **New:** the TCS3430, the HiTechnic sensors and the VL53L1X have their full set of settings, the VL53L1X an offset
  and crosstalk calibration, and `evn.DataLog` records all of them.
- **Known issue (improved in 0.2.61):** reading a motor (`angle()`, `speed()`) from Python took longer than on 0.2.58.

## Earlier releases

See the [full changelog](../CHANGELOG.md).
