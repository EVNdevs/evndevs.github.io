# Programs: run, stop, ports and units

How to run, stop and organise your programs, in Python or in blocks, and how the motor and sensor ports are named. New to the board? Start with [Getting started](GETTING_STARTED.md).

## The EVN ALPHA side bar

Open the **EVN ALPHA** tab in the activity bar (the ℕ icon). It has three sections:

- **Start**: **New Python program**, **New blocks program**, **Board view**, **Simulator**, **Lessons**, **Documentation** and **Getting started**, then the [update row](COMMANDS.md#updates). The extension's version is beside the title; quote it in a bug report.
- **My projects**: your own programs.
- **Examples**: one row for every part of the API (only the *Extended Peripherals* group is a folder to open). Click a row to choose its minimal or complete example, in Python or in blocks.

Two more views, *Board* and *Console*, are in the secondary side bar on the other side of the window ([The Board view](BOARD_VIEW.md)).

## Running a program

Open a program and press **Ctrl+F5** (on a Mac, **Ctrl+Cmd+R**; *EVN: Run current file on the board*). Your own files also have a **Run on the board** button next to their name, and examples a **Run example on the board** button. Pressing Run twice within a second is one Run. A later press starts the program again. The key also works from a side bar, the status bar or the terminal (*EVN: Run the program last in front* in the list of keyboard shortcuts).

The output appears in the *EVN ALPHA* terminal. (In the [simulator](SIMULATOR.md#running-a-program) the last printed line stands under the robot, and the terminal opens by itself when there is more to read.) While the program runs, the status bar reads `Running motor_minimal.py`; click it to bring the terminal back. Afterwards it reads `motor_minimal.py finished`, `stopped`, or where and how it failed: `motor_minimal.py, line 12: NameError`.

If the program raises an error, the traceback is clickable: `File "square.py", line 12` opens your program at line 12.
The last red line names the file and the line again, next to the prompt (`EVN ALPHA: square.py, line 12: NameError: ...`),
and is clickable too.

In the editor that line is marked until you next edit the file: a red squiggle, the error at the
line's end, the whole traceback when you hover over it, and an entry in *Problems* (F8 goes to it). An error inside a
file of yours that the program imports (`mylib.py` next to it) is marked there (if you edit that file while the
program runs, the mark may land on a line that has moved). Stopping a program marks nothing, and
so does a file you edited while it ran (its line numbers have moved).

The setting `evn.python.errorLine` (`on` or `off`) turns the mark off.

**The last robot call.** While a program runs in the simulator, the editor marks the line where it last called the
robot (a motor, a sensor, a `wait` or a stopwatch), with the words `last robot call` at its end. The mark moves at most
ten times a second (once a second with reduced motion), and the editor is never scrolled to follow it.

If the mark stays on one line while the robot does nothing, the program may be stuck in a loop that never calls the
robot, such as `while x < 10:` with no `x = x + 1` in it. Look at the lines after the marked one, or press Stop.

*EVN: Say where the program is* says that line in a notification, for a screen reader, or that a program is running
on the board, or with the mark off. If you edit the file while the program runs, the mark goes. The setting
`evn.python.runningLine` (`on` or `off`) turns it off. On or off, the program runs the same: the line is read from
the program about 30 times a second while it calls the robot, and nothing is added to each line. So its clock, its
results and a practice run's score do not change.

When a program stops with an error, what is red in the terminal is the error itself: the lines the board prints, with your file's name in them. One more red line under them gives the file, the line and the error (`square.py, line 12: NameError: name 'prnt' isn't defined`). Click that line to go there. The status bar shows the short form, `square.py, line 12: NameError`; hover over it for the whole error.

Under the commonest errors one more line starts `Hint:`. It names the line and where to look (`Hint: Line 12: look at 'prnt' here, at the first lines of the program, and at each line above with = or def.`), and never says what the error means. An error inside a library gets no hint.

In the simulator, a line under it says what the names on that line held (`Values on line 7: total = 12, robots = 0`): up to six, numbers, short text and short lists. They are the values of the moment the line failed. A real board's error has no such line. The setting `evn.python.errorHints` is `on` or `off`.

The next run starts with one line on how the last one ended (`last run: square.py finished`).

When a program ends, finished or stopped by an error, every motor coasts. The terminal says `program finished; the motors are coasting`, as a Pybricks program ends stopped. A program stopped by the simulator panel's **Stop** is not an error: the terminal says `program stopped at line 12; the motors are coasting` in yellow, with no traceback, and the status bar says `stopped`.

### The prompt after a run

The terminal then stays at the board's prompt (the REPL), with the program's variables. Type `motor_1.angle()` and press Enter, for example.

**Ctrl+]** leaves the prompt and coasts every motor. A `m.run(300)` typed there does not keep driving, and a line you had half typed is cleared, never run. Every other way the terminal ends coasts the motors too: closing its tab, pressing Run or another board command, closing or reloading the VS Code window.

If the board cannot be reached when you leave, the terminal says so in red. **Enter** tries the coast again.

## Stopping a program

- **Ctrl+C** in the terminal, **Ctrl+Shift+F5** (on a Mac, **Cmd+Shift+F5**; *EVN: Stop all motors*) or the red **Stop** button in the status bar. Each stops the program and coasts every motor. The terminal stays open with everything the program printed; it closes only when it cannot stop the board itself and VS Code has to do it from outside.
- **A program whose loop catches every error (`except:` with no error name) also catches Ctrl+C and Stop, and the robot drives on.** Write `except Exception:` instead. For such a program use the user button, or switch the robot off.
- The board's **user button** coasts every motor and ends the program (`SystemExit`), with no computer at all; no motor moves again until the next program starts. A program that reads the button calls `evn.set_stop_button(None)` first, and then the button stops nothing until it ends: stop it with Ctrl+C or **Stop motors**.
- Closing the program's terminal stops the program on the board that terminal was using, even with a second VS Code window on another board.
- Connecting a tool to the board also coasts the motors.

The stop goes straight to the board's port. If the port cannot be reached, the terminal says so in red and a message names the port: a stop that did not happen is never reported as done. Then use the user button.

> **Warning: in the browser IDE, press Stop before you close or reload the tab.** The browser closes the page at once, with no time to reach the board. A running program, or a motor started at the prompt, keeps driving. If you forgot, press the user button or switch the board off.

## Your own programs

**New Python program** (under *Start*, or in the *My projects* header) asks for a name and creates the file in your projects folder. That is `EVN Projects` in your Documents folder; the setting `evn.projectsFolder` moves it.

*My projects* lists everything in that folder: Python programs in its **Python** folder, blocks programs in its **Blocks** folder. Each file has **Run on the board** and **Upload as main.py** next to it. Its right-click menu has Rename, Duplicate, Delete and **Show in the file explorer**.

![My projects with one program, my_motor_minimal.py, in its Python folder: the Run on the board and Upload as main.py buttons beside it, and the New Python program, New blocks program, refresh and collapse buttons in the header](images/programs-my-projects.png)

**Your progress and backups.** Your progress (micro-lessons done, checks passed, challenge levels) is saved in the hidden folder `.evn` inside your projects folder, beside your programs. *My projects* does not show it. If your Documents folder is synced (OneDrive, Google Drive), `.evn` is synced with your programs.

- **EVN: Back up my work** saves your programs and your progress as one `.zip` file where you choose (Documents by default). The simulator's own maps and robot are **not** in it: in the *Map builder*, **Export…** each map to *My projects* first, and note your robot's numbers from *Configure robot*. Keep it on a school drive or a USB stick.
- **EVN: Restore from a backup** reads one back: it adds programs that are missing and never writes over a program you have. Is a different program of the same name there? Choose **All programs**, and yours comes in beside it.
- The lessons site's **Back up my progress** makes another file, `EVN backup my progress …`: it holds the ticks and no program. Keep both.
- **EVN: My progress** shows what is saved and offers backup, restore, *Undo the last restore*, the progress page, and **Delete my progress here** (your programs are kept). The lessons site keeps its own record: a level you passed here shows there after **Copy my ticks** here and *Bring my progress* there, and **Paste my ticks** brings that site's ticks here.
- *Errors I have met*, in the list that **EVN: My progress** opens, counts the kinds of error that ended the runs on this computer, such as `NameError`. The counts are sent nowhere, and its last line clears them. On a shared computer they count everyone's runs, so clear them before you start.

**From the browser to VS Code, and back.** In the browser IDE, run **EVN: Back up my work** and keep the `.zip` file. In VS Code, run **EVN: Restore from a backup** and choose that file: your programs and blocks are in *My projects*, under the same names, and your progress is there. The same two commands take them back to the browser. A map you exported opens with **Import…** in the *Map builder*.

**A program in more than one file.** Put a module of your own (say `drive.py`, with your driving functions) in the same folder as the program that imports it (`import drive`). **Run** and **Upload as main.py** copy it to the board with the program, and any `.py` file beside it that it imports in turn; the notification names each file. A module in a sub-folder, `main.py`, `boot.py`, or one named like a module the board has (`evn.py`, `time.py`, `random.py` ...) is not copied ([what goes to the board](MAIN_PY.md#a-program-in-more-than-one-file)).

**A copy of another pair's program.** *EVN: Open a copy of another pair's program or map (credited)* asks for the file (`.py`, `.evnblocks` or a simulator map) and who made it. The copy opens from the folder you have open (your projects folder when none is open) with their names in it, and their file is not changed.

A Python program cannot be named `something.evnblocks` (or `.evnblocks.py`). That name belongs to the file a blocks program writes when it runs, so the name box refuses it and says why.

## Examples

*Examples* has one row per part of the API (one folder on disk). They cover the board, the motor, the robot, the pose, the serial and I2C ports, files, the data log, the controllers (`PID`, `ADRC`) and every standard peripheral. The *Extended Peripherals* group has one folder per device.

Each has a `…_minimal` program (the few lines you need) and a `…_complete` one (every call of that object), in Python and in blocks. Each is one row: click it and choose *Minimal* or *Complete*, in *Python* or *Blocks*. The language you picked last comes first. **Run** and **Save as my program** on the row ask the same.

Every example says what hardware it needs, next to its name and in its tooltip: `Needs: one motor on port 1, wheels off the ground`.

An example can be edited but is never overwritten. Saving asks for a name and makes it a new program of yours under *My projects*. **Save a copy to my projects** in its right-click menu does the same without editing first. Running an example saves nothing.

On disk the folders are `examples/01_board/` to `examples/23_controllers/` and `examples/extended_peripherals/`.

## Autocomplete and help while you type

Autocomplete for `evn` works inside the projects folder once it is the workspace: choose **Open my projects folder as the workspace** in the *My projects* `...` menu. The folder already has the stubs and settings it needs.

Hover over an `evn` name (`Motor`, `run_angle`, `imu.heading`) to see its signature and documentation. Where Pylance does not show it (the browser IDE, an example opened from *Examples*), the extension shows the same text itself. The setting `evn.python.hover` is `auto`, `always` or `off`.

![The suggest list after "m." in my_program.py, where m is a Motor: angle, brake, calibrate, close, control, dc, done and more, the selected one with its signature beside it](images/programs-autocomplete.png)

In the same places the extension also completes as you type:

- after `evn.`, every name of the module;
- after `m1.` (with `m1 = Motor(1)`), the motor's methods and properties;
- the names a `from evn import` brings in.

Inside a call (`m1.run_angle(`) it shows the parameters with their types and defaults, the one you are typing highlighted, and the first paragraph of the documentation. Nothing is offered inside a string or a comment. The suggest list and the parameter hints are read out by a screen reader.

The setting `evn.python.completion` is `auto` (only where Pylance does not complete), `always` or `off`.

A number in a call shows its unit: `robot.straight(200 mm)`. The editor draws the unit; it is not in your program, so do not type it. A speed shows none when the program names `SpeedUnit`, because it can be a % there. The parameter hint starts with the unit too. The setting `evn.python.units` is `on` or `off`.

### Warnings before a run

The extension underlines three things that will stop a run:

- a name with no value in the program: `prnt("hi")`;
- a name that `evn`, a `Motor` or another evn object does not have: `left.runn(100)`;
- a name that runs in the simulator and stops on the robot, because the EVN ALPHA's Python is smaller: `math.hypot(3, 4)`, `import statistics`, `print(1, flush=True)`. [The list](SIMULATOR.md#what-the-robots-python-has-not) says what to write instead.

The first two show where Pylance does not check the file; the third shows beside Pylance too. It is only for a program that imports `evn`. It leaves alone the lines below `# ---- the PC's part`, a program that uses a computer's library, and a module of your own beside the program.

Each is a warning in *Problems* and never stops a run. The word you are typing is left alone until the cursor leaves it. A name the extension cannot be sure of gets no warning, so no warning does not mean no mistake. The setting `evn.python.warnings` is `auto`, `always` or `off`.

**Ctrl+F1** (on a Mac, **Cmd+F1**) on a word (`Motor`, `run_angle`, `battery`, `StopWatch`) opens the online API reference at that word's section. It is also *Open online documentation for the symbol under the cursor* in the right-click menu. The setting `evn.docsUrl` names the site it opens.

`evn` underlined in red? See [Troubleshooting](TROUBLESHOOTING.md#if-evn-is-not-found).

## Blocks instead of Python

Click **Motor** under *Examples* and choose *Minimal · Blocks*, or press **New blocks program** for an empty one.

The block editor shows Scratch-style blocks on the left and the MicroPython they make on the right. Drag blocks from the toolbox, then press **Run on board** in the editor's toolbar (or **Ctrl+F5**, on a Mac **Ctrl+Cmd+R**). **Stop motors** stops it.

- **Upload as main.py** puts it on the board as the program the [user button starts](MAIN_PY.md).
- **Export Python** turns it into a `.py` file you can go on editing as text.
- A blocks example saves the way a Python one does: under a new name, into your projects folder.

Every block and the Python it makes: **EVN: Open blocks reference**, or the [Blocks reference](BLOCKS.md).

## Junior mode (Grades 1 and 2)

Junior mode is the page for the youngest learners: picture blocks, a simulated robot, and two big buttons, **Run** and **Stop**. It comes with the Grade 1 and 2 lessons.

- **To open it**, sign in to the [lessons site](https://learn.coresg.tech), go to a Grade 1 or 2 lesson and press **Open in Junior mode**. There is nothing to install.
- **The gear is the teacher's.** Hold it down for three seconds, then type the PIN. The first time on a computer, you choose a PIN of four digits. Five wrong PINs lock it for a minute. **Forgot the PIN?** resets it with a licence key, and the children's work stays.
- **Behind the gear** you add the pairs (a picture and the children's names), put a pair's programs away with *Start fresh* (*Undo start fresh* brings them back), and turn *Read aloud by itself* and *Sounds* on or off. **Close Junior mode** leaves the page.
- **For hand-ins**, paste your teacher code (it starts with `EVNTCH1.`) into *Class key* behind the gear and press **Keep the class key**. Until then, *Save submission* asks the children to ask you. **Download**, under *Hand-ins* there, saves one pair's hand-ins, one challenge's or all of them. [How to collect a class's](SIMULATOR.md#for-teachers).
- **To show a pair's program to the class**, open it, then press **Save this program as a card** behind the gear. You get one web page with their blocks, the lesson's title and the pair's picture, never the children's names. Open it in a web browser and print it, A4 on its side. A long program prints smaller, so that it stays on one page. Ask the pair before the class sees it.
- **A level with rounds** gives the pair a short time to change the program before each round. They press **Ready**, watch the robot, then press **Next round**.
- **After a Run** in a lesson with a check, the child reads *It worked!* or *Not yet. That is all right.* A ring on the floor can show where the robot stopped. **Run challenge** runs the program from several starts, with a happy or a sad face for each run.
- **Programs are kept in that browser, on that computer.** On the lessons site, *My progress* has **Clear the Junior work on this browser**. Download the hand-ins first: it deletes the names, programs, recordings, hand-ins, PIN and class key of everyone who used Junior mode there, and nothing brings them back.
- **A real robot:** the Junior page of the lessons site runs the simulated robot only. For a real one, build the program in the block editor above.

## Ports and units

Motor ports are the numbers printed on the board, **1 to 4**: `Motor(1)`. `Port.A` to `Port.D` exist as the same numbers.

Angles are degrees, speeds deg/s, accelerations deg/s², times ms, duty %, torque mNm and voltage mV. Positive is clockwise looking at the shaft; `Direction.COUNTERCLOCKWISE` flips a motor.

```python
from evn import Motor, Stop, wait

m = Motor(1)
m.run_angle(500, 360)                     # 500 deg/s, one turn, then hold
m.run_target(500, 0, then=Stop.COAST)     # back to 0, then release
m.run(300); wait(1000); m.stop()          # 1 s at 300 deg/s
print(m.angle(), m.speed(), m.load())
```

Speeds can also be in **percent** of the motor's full speed:

```python
from evn import Motor, SpeedUnit

m = Motor(1, speed_unit=SpeedUnit.PERCENT)
m.run(50)                                 # half of full speed
```

100 % is the motor's no-load speed at the present battery voltage. It is an estimate until `m.calibrate()` measures your motor: about 12–13 s per port, shaft free to turn ([Calibrating your robot](CALIBRATION.md)). See `examples/02_motor/motor_complete.py`.

## Sensors, displays and servos

A standard peripheral is plug-and-play. Put it on an I2C port (any of 1 to 16; only SDA and SCL are used), name the port, read.

```python
from evn import ColorSensor, Display, Color

cs = ColorSensor(5)                       # OSError if nothing answers on port 5
d = Display(11)
if cs.color() == Color.RED:
    d.write(0, "red!")
```

The RGB LED module and the servos go on the servo ports 1 to 4; the Bluetooth module on Serial 1 or 2. [The board](BOARD.md) shows where each port is.

Each device has a folder of examples, `examples/05_colour_sensor/` to `examples/18_bluetooth/`, with a minimal and a complete program. Every call is in the [API reference](API.md) (**EVN: Open API reference**).

### Extended peripherals

Kit you may already own works too:

| Device | In your program |
| :--- | :--- |
| HiTechnic NXT Color Sensor (V1 or V2), through an NXT cable adapter | `HiTechnicColorSensor(port)` |
| HiTechnic NXT Compass Sensor, through an NXT cable adapter | `HiTechnicCompass(port)` |
| DFRobot HuskyLens camera, its Protocol Type set to I2C | `HuskyLens(port)` |
| ST VL53L1X distance sensor (up to 4 m) | `VL53L1X(port)` |
| ams-OSRAM TCS3430 XYZ colour sensor | `TCS3430(port)` |

The board runs a HiTechnic sensor's port at 100 kHz by itself. The *Board* view names these devices, the block editor has an *Extended* category, and the data logger records them. The colour sensors keep a black / white calibration for their port, and the VL53L1X an offset calibration ([Calibrating your robot](CALIBRATION.md#vl53l1x-distance-sensor)).

```python
from evn import HuskyLens

cam = HuskyLens(11)
cam.algorithm(HuskyLens.OBJECT_TRACKING)
print(cam.blocks())                       # [(x, y, width, height, id), ...]
```

The calls are in the API reference, [Extended peripherals](API_EXTENDED.md).
