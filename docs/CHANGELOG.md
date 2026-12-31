# Changelog

## 0.2.85 (2026-12-31)

Most of this version is on the board itself. [What's new](docs/WHATS_NEW.md), "Before you update", says in which order to update and to flash:
**every computer first, then lift the robot's wheels, then flash.** The user button, stopping the motors,
and the colour, distance and compass sensors were tried on a board. The other sensors were not all tried on this version, and a robot that
measures itself, lines and walls have not been tried on a floor yet.
The stored robot, lines and walls work in the simulator too; `robot.use_gyro(True)` does not run there yet.

### Your robot measures itself, and the board remembers it
- **Set up drive base: Measure.** With an IMU, the robot turns on the spot, drives out and back, and finds its axle track and the
  difference between its two wheels. It needs about 1 m of clear floor (#390).
- **Store on the board** keeps the robot in the board's memory. A program is then one line, `robot = DriveBase.stored()`, or the block **use
  the stored robot**. The Board view shows the stored robot (#64).
- **The same from a program:** `robot.calibrate()` measures and stores, `robot.calibrate_distance(mm)` corrects the length from one
  tape reading, and `robot.store()` keeps a robot whose sizes you typed. `DriveBase(left, right)` then needs no sizes. A size
  you type still wins. `calibration()` shows what is stored and `clear_calibration()` forgets it
  ([The drive base](docs/API_ROBOT.md#let-the-robot-measure-itself-calibrate)).
- **Read from my board**, in the simulator's Configure robot, also fills in the wheel ports and the axle track of the stored robot, and the
  wheel size when both wheels have the same one.
- **The simulator takes each wheel's own diameter too:** `wheel_diameter=(62.4, 62.1)`, left then right.
- **With an IMU, the wizard also says which way the gyro saw the robot turn.**

### Lines and walls put the robot's position right
- **`robot.straight(900, until=(eye, 50))`** stops after a line that a `ColorSensor` sees. It gives `True` when it saw the line, and `False` when it did not. Calibrate the sensor
  once first, with `eye.calibrate_black()` and `eye.calibrate_white()`. At full
  speed it stops 10 to 20 cm past it: drive slower for a short stop (#394).
- **`pose.correct_line()` and `pose.correct_wall()`** correct the position from a line or a wall whose place you know.
- **`robot.square_up()`** drives into a wall until the robot is square to it.
- **`pose.correct(x, y, heading, at=...)`** takes a position from anything else that knows where the robot is, a camera for example. Leave
  out what was not measured. `sample_time()` of a `ColorSensor` or a `DistanceSensor` gives the time of the reading that you read last: use it as `at=`.
  `point=(60, 20)` says that the sensor is 60 mm ahead of the middle of the axle and 20 mm to the left. **Do not call `correct()` while the IMU is
  unplugged:** when its plug is back, the position can drift away by metres. Then start the program again.
- **`Pose(wheel_diameter=(left, right))`** takes two wheel sizes. **Changed:** a `DriveBase` with two sizes needs a Pose with the same two
  sizes, or none of your own ([Lines and walls](docs/API_ROBOT.md#lines-and-walls)).
- **A `Pose` with a compass and no IMU stays with the robot.** After 5 to 30 minutes of turns it could jump metres away, and a `DriveBase`
  with `use_gyro(True)` then drove off its path.

### Switching on, and `main.py`
- **Locked out by your own `boot.py`?** Hold the user button while you switch on, until the LED blinks: `boot.py` is now skipped too, not
  only `main.py`. The restart after a 2 s hold of that button mostly skips both too. `boot.py` stays off until the board restarts (Ctrl-D
  does not count): delete or mend it before that. A Bluetooth console that `boot.py` starts is off for that time, so use the USB cable
  ([main.py](docs/MAIN_PY.md#if-the-program-misbehaves)).
- **When `main.py` stops with an error away from the computer,** the user LED shows one long and one short flash, and the console shows the
  error when you connect the cable. Leave the board switched on until then, and do not press its button: that starts the program again, and
  the error is gone (#508).
- **You can start a program with a long log again and again with the button.** Before, the second press could end in `MemoryError`, because the
  last run's log was still there. Lists, tuples, dictionaries, arrays, texts and `DataLog`s under your `main.py`'s own names are now let go
  before the next run; numbers, motors and sensors stay, and so does a list that holds a motor or a sensor. **Changed:** a program that kept such a list for its next run must save it to a file
  ([main.py](docs/MAIN_PY.md)) (#509). A very large log can still end in `MemoryError` at the second press, for example when the program also
  uses a display: then make the log smaller.
- **While the board waits for its button, it says so every 2 seconds**, so a terminal on a Bluetooth or serial link shows it too. The live
  console over Bluetooth can still miss it, and then connecting ends the wait (#65). An extension of 0.2.84 or before repeats the line in
  a paused console. A low battery shows during that wait
  too, with its three short flashes (#460).
- **After *Upload and run now* you can pull the cable** and start the program again with the button.
- **A `main.py` that ends with `sys.exit()` no longer starts again by itself** after *Upload and run now*, *Start main.py* or
  `evn.reset(start=True)`: a robot could drive off with nobody at the button. The board now waits for the button. With
  `evn.autostart(True)` such a program still starts again (*Not mended yet*, below), but no longer after you stopped it with the button or
  Ctrl-C.
- **One press of the button reads as one press.** `evn.button.pressed()` read the bare contact, which bounces, so a program could take one
  press for two and skip a step. It now changes once the button has been down, or up, for 20 ms (#515).

### Safer when something goes wrong
- **Stop says what the board answered.** With a program that catches every error, the editor could say that the motors had coasted while the
  robot drove on. Now **Stop** says so only when the board has answered. If not, a box says so: press the user button on the robot, or switch it off.
  Such a robot still drives on after Stop, as before.
- **A motor stopped during its calibration stays stopped.** Before, `stop()` after `calibrate(wait=False)`, or **Stop** in the Board view, let
  the calibration go on and turn the motor again, for up to about 12 seconds. A command that moves or holds the motor ends the calibration too.
- **In the Board view *Stop* on a port's row stops that port's motor.** After `m1 = evn.Motor(2)` typed at the prompt, it stopped port 2 and port 1 drove on. *Run* and
  a servo's angle went to the wrong port the same way.
- **In the browser IDE, the motors could go on after an error whose text has a bracket in a name,** as `getattr(robot, 'go(')` gives. Now
  they coast, as after every other error.
- **A motor command that comes just after Stop no longer starts the motor.** Before, `print(x)` and then `motor.run(500)` could start it again,
  if you pressed **Stop** (or Ctrl-C) while `print()` was waiting for the computer. A servo command had the same fault.
- **The errors of the new functions say what to do next:** a `calibrate()` number out of range or a calibration to repeat, a
  `pose.correct(at=)` in milliseconds or too old, a word where `until=` wants a level, and `DriveBase.stored()` of a robot with `gears=`.
- **When the motor core does not answer a `Pose`, the error says what to do:** call `evn.reset()`, or switch the board off and on. It no
  longer says `[Errno 5] EIO` alone.
- **When a program waits for a move on a port with no motor, it usually stops with an error that names the port.** Before, it could wait for
  ever. **Changed:** a stronger robot that pushes yours back for a second can end your program too, though the motor is plugged in. Your own loops, such as `while not robot.done()`, do not look for it ([Known limitations](docs/KNOWN_LIMITATIONS.md)).
- **When the firmware itself crashes, the motors coast at once and the board restarts by itself, in nearly every case.** `main.py` stays off
  then, also when you press the button, until you switch the board off and on. Before, the motors kept their last power for up to 3 seconds; a board that freezes
  without a crash still can: then switch it off.
  If only the part that runs the motors crashes, the motors coast too, as before, and the error tells you to call `evn.reset()`. An error in your program is not this: it ends the
  program as it always did (#133).
- **A board that cannot open its storage at the first try now tries again** before it sets the storage up new. Before, one failed try was enough, and that
  erases every file on the board. We found this in the code; nobody has told us that it happened.
- **A program that logs while it drives runs out of memory far less often:** `wait()` and `time.sleep()` tidy the memory when the wait is
  long enough, about 10 ms. A `Motor` or `DriveBase` that no name holds any more now stops sooner: keep it in a variable (#506).
- **When the computer stops reading, the board now says how many printed lines it dropped.** A program still waits half a second, then drops
  the lines, and later prints how many: `[evn: 12 lines not shown - the computer was not reading]`. **Changed:** a program of your own on the
  computer that reads what the board prints must read without a pause, or save on the board (#381).
- **A program that runs for more than 35 minutes no longer finds a part standing still.** Before, what had rested that long could stop for up to another 35
  minutes: Bluetooth's `write()`, a light's next colour, a HiTechnic or gesture sensor, a sensor or display plugged in again. The heading of an
  IMU that had waited that long between two programs could drift. A `DataLog` of more than 71 minutes could have wrong times. Now its times are
  correct when less than an hour lies between two rows, and between `start()` and the first (#530). `info()["seconds"]` still starts again
  at 0 after 71 minutes.

### Sensors, servos and the light
- **`ColorSensor.lux()` gives one number at every `gain()` and `integration_time()`.** **The numbers change:** a limit you tuned on the
  old ones needs a new value. `lux()` is `inf` when the light is too bright for the setting (at the defaults, a lit white sheet close
  up): use a lower `gain()` and an `integration_time()` of 150 ms or less. A data log leaves that cell empty (#473).
- **`color_temperature()` is 0** when red, green or blue is at its limit, where it gave a wrong number.
- **`adc.continuous(input)` no longer gives a reading twice.** Each `read()` is a new measurement. At slow and middle rates they come up to
  20 % less often than before (#481).
- **A touch array with a loose cable comes back.** When its power dipped for an instant, `touched()` read "no touch" for the rest of the
  program, with no error. Now the board notices, in about 50 ms, and sets the module up again (#518).
- **So do the compass, the colour sensor and the environment sensor.** After such a dip the compass and the colour sensor kept their last
  reading, and the environment sensor gave `None`, for the rest of the program (#518).
- **The IMU, the TCS3430 colour sensor and the ADC too.** With `imu.dmp(False)`, up to 50 ms of readings are wrong before the IMU says so.
  With `adc.continuous(input)`, such a dip gave 0 V for the rest of the program (#518).
- **The OLED display too:** a panel that lost its power for a moment stayed dark while the program drew more than ten times a
  second. Now its picture comes back (#518).
- **A `DistanceSensor` (VL53L0X) that is plugged in again keeps its `vcsel_periods()`,** and so `profile('long_range')`. Before, the
  periods went back to 14 and 10 without a word.
- **An IMU that loses power for a moment during `calibrate_gyro()` no longer leaves a wrong bias.**
- **After `imu.ranges(gyro=...)` with `imu.dmp(False)`, a robot that stands still keeps its heading.** Before, `heading()` could turn by itself for the
  rest of the program while `ready()` was `True`.
- **A ° takes one cell on the OLED and the LED matrix.** On the OLED it took two, so a full row lost its last character, and
  `matrix.char("°")` raised. The cell is blank: the font has no ° (#523).
- **Every row of the OLED gets its turn.** While a program changed the top row all the time, a row drawn once below it could stay old.
- **A dimmed RGB LED keeps its colour.** At `brightness(2)`, `Color.ORANGE` was red and `Color.GRAY` was off (#489).
- **`servo.angle(deg, True)` no longer makes the next `move()` jump.** `angle()` reports where the servo stands, `move()` sweeps from
  there at the speed you ask, and `set_range()` keeps the servo at the same angle, measured with the new range (#457).
- **Not-a-number and infinity are refused.** A sensor setting, a heading or a calibration that is not a finite number raises a `ValueError`
  that names the argument, and changes nothing. So do `Color * x` and `Color / x`; `Color / 0` raises `ZeroDivisionError`. A setting that takes
  a whole number raises a `TypeError` instead (#406).

### Bluetooth and serial
- **`bt.read(n)` works for more than 255 bytes.** `bt.read(1000, timeout=None)` never returned. Ctrl-C during the wait loses the bytes
  taken so far (#470).
- **`UART.read()` now gives a byte that came with a framing or parity error,** as MicroPython does. A device that sends with parity to a
  port without it used to lose about half its bytes. Set `parity=` to the device's format all the same: without it a zero byte from an
  even-parity device is still lost. `UART.repl(True)` now throws away the bytes not read yet (#512).

### Motors and data logs
- **`run_time()` lets go of a shaft that something holds.** With `then=Stop.COAST` or `Stop.BRAKE` it now stops the motor when its time is up, also when a
  gripper or a door has reached its end stop. Before, the motor kept pushing at full power until the next command. `then=Stop.HOLD`, the
  default, still pushes on. A motor that a load only slows down stops at its time too, short of its way and perhaps still turning; before, it
  finished its way late and came to rest. The simulator does not do this yet (#546).
- **A `reset_angle()` during a `DataLog` recording now moves the logged angle with it.** Before, the log kept the angle from before the reset
  to its end (#492).
- **A log file that holds several runs** (`DataLog(append=True)`): each save now begins with its own `#` lines, so you can see where
  each run begins. A program of your own that reads such a file must skip every line that starts with `#` (#505).
- **`control.state(measured=True)`** adds the angle that the encoder measured, to a thousandth of a degree and from the same instant as the
  other values. Without it `state()` gives its seven values, as before (#384).
- **A motor's `calibrate()` borrows 5,600 bytes of the program's memory while it runs**, and gives them back. A program with less than that free in one
  piece gets a `MemoryError` before the motor moves: `del` a large list, call `gc.collect()`, and calibrate again.
- **A second large `DataLog` kept in the same variable now starts.** After `log.stop()` without a save, a new `log = DataLog(...)` could end the program with
  `MemoryError` at its `start()`: the board still held the first log's memory.
- **Two data logs saved within one second are two files.** Before, the second one overwrote the first when the board knew the time. Now it gets `_1` after its name.
- **Changed: the board may not count a motor that turns while no program uses it:** before `Motor(port)`, and after `motor.close()`. You see it only with
  `Motor(port, reset_angle=False)`, which goes on from the old angle (#396).

### The live console
- **It connects sooner.** The board keeps a copy of the console's helper in a hidden folder, `/.evn` (about 43 KB, written again
  only when a new version of the extension changes it, or when you deleted it) (#382).
- **After a reset, a replug or Start now** the console opens the same board as soon as it is back; in the browser, about a second later (#382).
- **Over USB the live view updates up to 10 times a second** when the board has time for it, and less often when many sensors are
  watched, so that the sensors come first. It was always 4 (#383).
- **An error that arrives while the console is still connecting is shown too.**
- **The data logger says when samples were lost** on the way to the computer, in a message and in the file.

### The simulator
- **The last of the simulator's 14 free days now counts whole:** it opens until midnight by the computer's clock.
- **Run works on an iPhone and an iPad with iOS 27 or iPadOS 27.** Every Run stopped at once with `SuspendError: trying to suspend JS frames`. A notebook's cells
  run there too. Not tried on a real iPhone or iPad yet.
- **It stops where the board stops.** `evn.wait = 500` or `motor.run = 500` (meant: `evn.wait(500)`) is an `AttributeError` in the
  simulator too; it passed without a word, and the robot stood still. `math.exp(1000)` is the board's `ValueError`. Errors have the
  names that the board has ([What differs](docs/SIMULATOR.md#what-the-simulated-board-has)).
- **The Simulator panel remembers how you set it out:** Say events, Dock readouts, More, the end line's box and which readouts are folded,
  when you close it and open it again (#513).
- **An older EVN ALPHA no longer damages your own maps that a newer one saved,** for example in a browser tab that was not reloaded. It works when the older one
  is 0.2.85 or later.
- **`matrix.text()` and `matrix.char()` count an é, a ° or an emoji as one character,** as the board does (#523).

### The editor
- **Ctrl+F5 (on a Mac, Ctrl+Cmd+R) runs your program wherever you clicked last:** in the status bar, a side bar or the terminal too. It no longer opens
  Run and Debug after you choose the simulator.
- **More than one computer? Keep this order.** (1) Update EVN ALPHA on the teacher's computer. (2) Update every other computer, those with 0.2.84 too. (3) Then
  lift each robot's wheels off the table and put this firmware on its board: a program that starts by itself moves the motors at once. An extension of 0.2.84 or before can save only a part of a file from such a board while the live console is off, and it says
  nothing. If you flash a board from there, the old firmware comes back. Such an extension does not know the block **use the stored robot**. On a computer that is not
  updated, connect the live console before you download, and check that the copy is as big as the file on the board before you delete that one. This version
  saves the whole file or says that it could not.
- **A board with a newer firmware than your extension** is told in the Board view: update the extension (in the browser IDE: reload the page).
- **A program that asks for something newer than the board's firmware gets a hint that says so:** `DriveBase.stored()`, `robot.square_up()` or
  `until=` on older firmware names the firmware it needs. For another name that the board does not know, and the editor lists, the hint also says to
  update the board's firmware. A named value that a function does not take has a hint too.
- ***Check my program* can judge a program whose error has a bracket in a name.** Before, it could not.
- **In the browser a program is not sent when you close its terminal before the sending has begun.** It could run on, the motors too, with no terminal left
  to stop it. Closed a moment later, it can still run on: choose *Stop all motors*. Not tried on a board yet.
- **Flash MicroPython firmware says when the board has a newer firmware** than the one it would write. The Board view must have read that board.
- **Download all data logs goes on after a log that comes short,** and says at the end which ones to download again.
- **A projects folder that two versions of EVN ALPHA share keeps the newer one's help for `evn`.** An older version (0.2.84 and before) writes its own over it
  each time it starts, and the editor then marked newer names as wrong. This version puts its own back.
- **An update renews the help for `simtrail` too,** and the `.pylintrc` that EVN put into the folder: a folder made before 0.2.83 did not know
  `simtrail.believed()`. **A file in `typings/` that you changed yourself stays as you left it.** EVN tells you once
  for each version that it kept your file, and can take the new one and keep yours beside it. *EVN: Check Python setup* names an older copy in a folder you
  set up yourself, and renews it (#528).
- **The help over an `evn` name is in plain words,** for all 684 names, with a short program that runs for each but the plain
  constants. The snippets use the lessons' names and ports (#436).

### Notebooks
- **The number beside a notebook cell counts that notebook's own cells** and starts at 1 again when its Python starts again, as in Jupyter. It
  used to run on across every open notebook and every restart (#516).

### Lessons
- **"Start a new program" no longer empties a program you have.** It could when the same lesson was open in two tabs and both asked.
- **A right answer printed with an f-string counts.** The check of a program could refuse `print(f"{math.pi * D} mm")` where it took `print(math.pi * D)`.
- **A Junior program that does not open is never written over.** When its file was damaged, or saved by a newer EVN, the next edit replaced it.
  Now the page is empty, says so, and saves nothing until a program is open.
- **Grade 8, dead reckoning, lesson 2:** the replayable square runs on every press of the robot's button.

### Documents
- **The download is about 1 MB smaller:** fourteen of EVN's own design notes are no longer packed with it. No page of the documentation is gone.
- **`help()` on the board shows the class robot:** left motor on port 1, right motor on port 2, wheels 62.4 mm, 178 mm apart (#421).
- **The list of other people's work in EVN ALPHA is longer:** `THIRD_PARTY_NOTICES.md` names eleven parts that it left out before.

### Not mended yet, and older than this version
- **With `evn.autostart(True)`, a `main.py` that ends with `sys.exit()` starts again by itself, over and over,** with nobody at the button. Leave
  the `sys.exit()` out: a program that just ends waits for the button.
- **A `main.py` that makes a `UART`, a `Bluetooth` or an `RGBLED` can stop at the second press of the button,** with `serial port 1 is already
  open` or `servo port 1 already has an RGBLED strip`. Close it in a `finally:` at the end of the program, so that it also runs after a stop or an
  error: `uart.deinit()`, `bt.close()` or `leds.close()`. Or switch the board off and on.
- **Stop the motors before a second `DataLog` starts.** While a motor drives, the first log is not saved.
- **Two large `DataLog`s in two variables, such as `log1` and `log2`, need memory for both.** Stop the motors, then call `log1.stop()`,
  `log1.save()` and `log1.close()` before the second one starts.
- **A program whose loop catches every error (`except:` with no error name) also catches Stop, and the robot drives on.** Write `except Exception:` or the error's
  name. **Stop** says then that the robot did not answer: press the user button on it, or switch it off.
- **Two robots on one computer: Stop stops only the one that the editor is using.** Another one drives on, with its cable in or out: press the
  user button on it, or switch it off.
- **A move of ten minutes or more on a motor that is not LEGO's can stop more than a degree off its target,** and then a move that waits never ends.
  Make shorter moves.
- **`run_until_stalled()` may never return when a callback stops or moves the same motor.** Do not command that motor from a callback.
- **A very wide line that ends thousands of points off the display can restart the board:** `draw_line()` with a width near 64. Keep both ends
  near the display.
- **A display can keep the `zoom()` or the `fade()` of the program before.** Call `oled.zoom(False)` and `oled.fade('off')` at the start of your program.

[Known limitations](docs/KNOWN_LIMITATIONS.md) has the whole list.

### Already in 0.2.84, and missing from its list below
- **A new blocks program and the set-up wizard start with the lessons' robot:** left motor on port 1, right motor on port 2, wheels 178 mm
  apart (they were 4, 3 and 170 mm). Your saved programs keep their robot. Is your robot wired to 4 and 3? In a new program, change
  those numbers in *set up robot*, and change the 1 in *set up motor* to 4.
- **A computer that still has 0.2.83** cannot check six
  new levels, and does not open a track, a program with *colour sensor how sure*, or all parts of a new robot.

## 0.2.84 (2026-12-28)

### EVN Learn is on sale
- **A learner, a class or a school licence for a year** can be bought at https://evn.coresg.tech/buy/. The simulator stays free until 31 December 2026, and then
  for 14 days from the first time it opens. A key bought there needs this version of the extension or later; the browser IDE has it
  already. A key you already have works as before ([Licence](docs/SIMULATOR.md#licence)).

The firmware of this release is 0.2.83's with a new number. If your board has 0.2.83, nothing on it changes, and you may leave it as it is.

### The simulator
- **What the simulator says of its free days is true** when a computer's clock ran ahead, and in a panel left open past the last free day.
- **A Run that does not begin at the start says so**, once.
- **A passed check says where the program would stop on a robot**, and what to write there, when it uses a name that the robot's Python does not have.
- **A level that is not scored from a `report.json` says so** in a plain sentence.
- **The Check card says first what is wrong, then what to do**, then how many checks passed. For a blocks program that stops with an error
  the editor marks the block. It says when blocks lie loose, or when none is joined under *program*.
- **The blocks stay in view beside the simulator** on a small laptop: the Python pane folds away, and comes back when there is room.
- **Change a number while it runs:** in Tools, a slider moves one of your program's numbers (`SPEED = 180`) and the robot drives on with it (#422).
- **The simulator's Button works from the keyboard:** hold Space or Enter (#423).
- **The task**, a button beside *Run challenge*, shows what the level asks. What the panel shows as a note is also said to a screen reader, and the start of
  the runs too. On the site a link to a section takes the keyboard there, and your licence keys are no longer read out.
- **Paste the whole key file or mail** where EVN asks for your licence key: it finds the key and keeps the key alone. With two keys in it, EVN names them.
- **No word of a trial once you have a key**: signed in on the lessons site, or with a key that has ended, the simulator asks for your key and says how many days are left without it.
- **The camera stream no longer slows your computer:** a program that reads `stream.mjpg` gets each picture once, not the same one again and again.
- **Four driven wheels and a tyre grip** in Configure robot, both off by default: a robot that must climb a bump on a ramp can be tried in
  practice. A scored run refuses them for now (#493, #497).
- **A preset that carries three victims** in Configure robot: an arm with a claw, a sloping bin and a door on servos 1 to 3. Grade 8's evacuation
  zone lesson compares one trip with three (#493).
- **A wider line sensor:** an ADC input can hold an eye that looks at the floor, up to eight in a row, for free driving (#493).
- **The terminal no longer covers the simulator at each Run:** the last printed line stands under the robot, and the terminal opens for an error
  or when there is more to read. **Ctrl+F5 runs your program from the panel.** In the map builder a tile is placed by its column and row,
  without a mouse.
- **The simulator's panel** takes the empty column after a reload, and a low panel shows its field first.
- **The simulator says why:** a drive motor on a port with no wheel is named, Run without a network says that the network is the reason, and a
  level judged at the program's end says "program ended". Stop goes plain when the program has ended.
- **The course is drawn clear of the readouts** where there is room, and the words of many turns in one place can be read.
- **The simulator comes back after a reload** of the window, with its robot and its course.
- **Behind a school's web filter the simulator says so.** Before, its tab stayed white. The message names the address to let through, and its
  button opens what to ask the school for ([Troubleshooting](docs/TROUBLESHOOTING.md)).
- **Run in the Simulator panel takes the program you had last in front**, also behind the panel, and a blocks program too.
- **A new program opens beside the simulator, not over the robot,** where the window has room for both. A padlock over the panel shows that its
  place is kept.
- **Two backups, two names:** the lessons site's file is now `EVN backup my progress …`, the editor's stays `EVN backup my work …`. The lessons
  site says when a backup holds programs, which only the editor can bring back. *Missing programs only* names the programs that differ and says
  how to add yours.
- **The name you type for a hand-in is not sent anywhere:** the question now says so. The submission is a file that you hand in.
- **The class view** shows a file's name in a few lines, also in a narrow window.
- **Without a network a blocks program no longer opens as an empty white pane with no word:** a message says that the blocks are kept, and
  **Open again** brings them back when the network is there.
- **The results of a run no longer cover the next course;** a button brings them back. The names on the floor have a light rim.

### Your own map on paper, and your own robot in the simulator
- **Race your own map:** in the map builder, *Race this map…* makes your map a track that *Run challenge* scores. When all five runs reach the
  Goal, *Keep … s as par…* saves it with the par your own robot made. Share the file, and race a classmate's with *Open a track…* (#422).
- **Lights on the robot, and a Studio.** *Configure robot* adds LED matrices and RGB LED strips; the simulator shows them in 2D and 3D and says them in words. The Studio is a new practice floor for a story, a picture or a robot for someone: things and pictures, no line and no score (#422).

### Your program: writing it, running it, reading its error
- **Point at one of evn's names:** plain words, the unit, and a short program that runs (#436).
- **More mistakes get a hint:** a number in quote marks, a method without its ( ), a value too many, a motor made twice. A module that the
  robot's Python does not have is said to be missing.
- **The editor now warns, before a run, of Python that works in the simulator and stops on the robot**, such as `math.hypot`, and says
  what to write instead where there is a short answer (#503).
- **A program saved by Windows Notepad as "UTF-8 with BOM" runs on the robot.** It ran in the simulator and stopped on the robot at line 1. A
  file saved as UTF-16 ("Unicode" in old Notepad) is not sent: a message says how to save it again (#510).
- **EVN says when a program has letters that the robot cannot print right.** A file saved as "ANSI" in Notepad runs, and its accents came out
  broken with no reason given. A message now names the file and the line, and says how to mend it (#510).
- **Enter gives you a new line** after what you typed. Before, the list of words often took it; pick from the list with an arrow key first, or after a dot.
- **A name that differs only in its capitals, and a comma typed for a decimal point, have a hint of their own.** A run that an error stopped gives
  no closing error.
- **A Run keeps line 1 of your program** on a level that fills that line in, unless it is the level's own line.
- **Copy my ticks, Paste my ticks** in *EVN: My progress*: a level passed in the simulator can be shown on the lessons site.
- **EVN: My progress: delete it here** is the new name of *Delete my progress here*, so *My progress* comes first in the list; its question offers the
  backup first.
- **New program** writes `first_square.py`, so a lesson's own `square.py` stays yours to make.
- **The snippet for two motors drives the lessons' robot forwards.** It turned the wrong motor round, so the robot drove backwards. In a program made from
  the old one, take `Direction.COUNTERCLOCKWISE` off the right motor and give it to the left one (#421).

### Lessons
- **Python start:** each session now leaves a line for you to write, with "One way to write it" under the task (#443).
- **Grades 1 and 2:** each "why" question has its first words to say, and each module a Play part with no marks (#477, #424).
- **In 37 modules of Grades 3 to 12 the question of lesson 1 comes back half-way** (#425).
- **The last lesson of 32 modules ends on a question with more than one good answer** (#485).
- **A lesson's picture that failed to load comes back** when the network does.
- **The robot face that children draw in Grades 1 and 2 comes back as code:** a function in Grade 5, the robot's state in Grade 8 and an array of
  pixels in Grade 10 (#429).
- **Grades 3 to 6 each open with a short picture story** of machines that people built to obey, with its sources for the teacher (#434).
- **Grade 6: a team can turn its own problem statement into a level**, race it and keep its par (*Robots for people*, #424).
- **Who is it for?** In every module of Grades 3 and 4 learners say who their robot works for, what that person or animal would want, and change one thing for them (#425).
- **"Say it without the word":** lesson 10 of every module from Grade 3 up, but the capstone, asks the learner to tell someone at home the module's idea without its own words (#485).
- **Grade 7: choose your robot's parts from a test.** A level can name the parts a robot may use (*EVN Cup mission · Level 4*, #439).
- **On a level with a kit of parts, Configure robot says what of your robot is outside the kit**, and *Defaults* gives the level's own robot (#439).
- **Configure robot tells you when a level's own robot stays on** for your next course.
- **Grade 12's arm lesson keeps poses you show the arm and plays them back**; Grade 1 has a teacher demo of the same idea (#423).
- **Programs that go through a table in order do it on a real board too.** They used a dictionary, which keeps its order only in the simulator (#501).
- **Grade 12's replanning lesson times a replan in the simulator, with *Board time* on**: the program is too big for the robot, and the page says so (#511).
- **In Grades 3 to 5, 43 explanations open with what you just did** (#410).
- **In Grades 9 to 12, 44 more explanations start from what you just did** (#410).
- **In Grades 6 to 8, 35 explanations start from what you just did** (#410).
- **Five lessons tune a number while the robot drives** (Grades 7 and 9): predict, move the slider, then type the number in and run it. After
  such a Run, a line typed at the prompt has the program's own number again (#422).
- **Lesson programs that ran out of memory on a board now fit:** G8.2, G9.2 to G9.4, G10.1, G11.1, G12.1 and integral windup.
- **Grade 11's digital twin programs no longer stop on a real robot** when the log is read (#504).
- **"Who will use it?" changes the program**, not only a card or a label, in Grades 5 to 12 (#425).
- **A Do now question you missed comes back once on a page**, and not after you got it right on another page (#500).
- **Grade 8's rescue lesson 6 asks how to tell a speed bump from a crossing** (#493).
- **Grade 8's maze and rescue lessons have seven new optional parts:** a count and a map that survive a restart, choosing a side at an obstacle,
  green markers on a ramp, tyres that climb, a robot's own price for a turn, and a five-second stop (#493, #497).
- **Three camera lessons of Grades 11 and 12 show a picture that the simulator's camera took** (#416).
- **A lesson with no idea to mark is done when you reach its end**, not when you open it. Go on leads to the next lesson, and a tapped picture
  opens over the lesson.
- **Fewer new words at once** in 16 lessons, most of Grades 1 to 6: each word is on the card of the lesson that first needs it (#400).
- **75 more "why" questions have a model answer to open**, 61 lessons ask one question from a year back, and Grades 1 to 6 have 26 more "Which
  tool?" questions (#410, #447).
- **Lesson programs that use very small steps now work on a robot as in the simulator:** G9.1, G10.3, G11.2 to G11.4 and G12.2 (#438).
- **The pages say more plainly** what to do at home, without a starter file and without the floor's blue lines, and how to open the terminal.
- **New block: *colour sensor how sure*** (0 to 100), so a program can say "not sure" (#456).
- **No lesson brings more than six new words at once**, and more pages of Grades 1 to 6 say in plain words what the simulator does not show.
- **Grades 1 to 4: photographs and small drawings show a real thing** beside your own robot on 41 pages (#407).
- **21 more "why" questions**, most in Grades 7 to 12, have an answer to open, and the last lessons of Grades 1 and 2 ask which of two blocks or
  tools fits (#410, #447).
- **Six more modules of Grades 3 to 6 have a fault to find** on the learner's page. More sessions of *Python start* ask for a line of code from memory.
- **Grade 5's first line follower explains each new word of Python before it is used** (#443). Practice cards explain each new piece of Python
  before they use it.
- **Every module from Grade 3 up links the browser IDE**, and the Help page answers whoever bought the licence.
- **Copying a lesson's program by hand takes its folded set-up lines too.**
- **Grade 8's rescue lesson 10 has an optional camera part:** a robot finds a victim that nobody told it about. It needs VS Code on a computer
  with Python (#493).
- **The lesson pages on a phone:** folds and links are tall enough for a finger (#449).
- **The free preview is a new page:** draw a road and a robot drives it, eight things to try from age 6 to 17, a teacher's pages, and the prices. It wears EVN's own colours, with fewer words.
- **New to robots at 12 or older?** The first step of the lessons' home names your on-ramp.
- **My progress** says "Started. Some lessons are done." for a Grade 1 or 2 module with a lesson done.
- The link beside a program says what it opens: "Open this program as text". Each has a name of its own for a screen reader, its file's, where a page
  has several (#517).
- **After a module's last lesson there is a link to the next module**, by its name, on the front page and on *My progress* (#514).
- **A link to the free preview, shared in a chat, shows a card** with the page's picture, title and words (#520).

### Checks and challenges
- **Grades 3 and 4: 29 more lessons have a check**, for programs built from blocks, and so has the first lesson of Python start (#410).
- ***EVN: Open an own floor or track file...*** opens a classmate's track too. It takes the place of the command for floor files alone (#422).
- **A score to beat beside Run challenge** on 24 levels that are not about time (#432). A score of 0 shows what the level asks.
- **Rescue line open 1 to 3 have new versions by the 2027 rules:** 30 points for leaving the evacuation zone, an exit bonus of at least 10, and
  a speed bump that scores each time. Level 2 passes at 50, and Level 3 at 50 with a multiplier of 1.15; the pars are 86, 66 and 64. Older
  versions keep their scores (#493).
- **With two programs side by side, Check and Run challenge judge the one you were in last.**
- **The practice card says goal** for a robot that stands still in the goal, and the next step of a check that two courses share leads back to your
  own course.
- **A closing check says when the robot did not move:** after an error before the first move it adds "the robot did not move".

### Junior mode (Grades 1 and 2)
- **A lesson made for a newer extension** opens in Junior mode without the part that this one lacks, or says to update.
- **Junior mode:** Undo takes back every step.
- **Junior on a phone or a tablet:** turn it, or hold it sideways, and your program stays beside the block list, with the block in your hand.
- **The house button brings the view back to the robot**, and a note no longer lies over the robot's buttons.
- **The parking lessons of Grade 2 draw a line every 10 cm** on the floor, in the 3D view too.
- **The program strip is as wide as the blocks it holds,** and on a phone the robot's drawer leaves the block list in view.

### For teachers
- **A class that is two lessons behind:** each module's teacher page names the two lessons to leave out, and what to do for each in about
  five minutes.
- **Teacher pages of Grades 3 to 12 and of Python start:** the text is in short sentences, steps are numbered lists, and the lesson's goals stand a line
  each (#449).
- **The class view shows PASS, FAIL or NOT YET for each hand-in**; its CSV has a new last column, "Result (sealed)".
- **A printed teacher page has its closed parts open**, and teacher pages have no makers' codes.
- **The top mark of 162 rubric rows can be earned** by what the core lesson teaches (#441).
- **Printed lessons take less paper:** pictures at a size that fits, and the credit line at the top of the first sheet.
- **The teacher pack is on the page:** the blocks files that a teacher page names are links, and a click saves one. Grade 3 and 4 starters and
  bug programs are ready files, not programs to build first.

### The board in VS Code
- **A data log you saved again from a spreadsheet still opens** in the viewer and in the notebook, also with `;` or decimal commas, and they
  say what the spreadsheet lost. Capture point adds to such a file without a second heading or a new clock; when it cannot, it starts a
  file beside yours and says so (#502).
- **A log file that holds several runs** (`DataLog(append=True)`) comes apart run by run in the notebook, each run with its own results, and
  the viewer says when a file holds more than one (#505).
- **In a narrow or low Simulator panel, a pane you open is in view.**
- **On VS Code 1.106 and 1.107** the data logger's and the simulator's tabs show the EVN icon (they showed a plain file icon) (#496).
- **Compare board and simulator:** run one program on both, download the two logs, right-click one under *Data logs*. One page says where they
  differ, beside how much the board differs from itself (#423).
- **On Windows, EVN Projects is made in the Documents folder that Explorer shows** when its path has letters outside English, such as a school's name with
  an accent. Programs already in an EVN Projects folder stay where they are; the setting `evn.projectsFolder` chooses another folder (#519).

### The browser IDE
- **The browser IDE says when its site was updated** while your tab was open, and reloads with your programs kept. The Reload waits while a
  program holds the board, and stops motors that you started from the Board view.
- **On a slow line** the browser IDE says why its first start takes so long. The Junior page shows the robot at once, waits for its files, and opens.
- **When the internet goes while you work:** a new program keeps its colours and its word list, and the open simulator still brings up a
  challenge you have not opened before (**Run challenge** needs the internet the first time). A guide or a notebook opens again as soon as the internet is back, without loading the page anew.

## 0.2.83 (2026-12-25)

A change under *The board itself* needs this version's firmware on the board: **EVN: Flash MicroPython firmware** puts it there. Everything
else comes with the extension, the browser IDE or the lessons site, unless its line says otherwise.

### The name
- The lessons and the simulator together are now called **EVN Learn**. Your licence key, your saved work and every address stay as they are.
- Three commands have shorter names: **EVN: Enter a licence key**, **EVN: Show the licence** and **EVN: Remove the licence key**: the word
  "simulator" is gone from them.

### The simulator
- **It starts sooner in the browser**, says what it is loading, and brings the challenges in a second or so after the board (about ten on a
  slow computer), so you can run a first program before they are there.
- **Run is in the panel's header, beside Stop.** It runs the Python program in the editor on the simulated robot, never on a real one
  (#431).
- **The robot stops when your program ends**, as a real board does. To keep it driving, end the program with a wait or a loop.
- **The readouts keep your best** on a course with a line: the most of it that one Run from the start has done since you opened the
  simulator (#432).
- **Stop is a stop, not an error.** The run ends in yellow, with the line your program was at (#422, #424).
- **Run from start**, under **More**, puts the robot back and runs your program again in one press: Ctrl+Alt+R in the panel, on a Mac
  Cmd+Alt+R (#436).
- **The Plot stops with the program and keeps your last Runs**, faint, each named by the numbers its program sets (`SPEED = 300`), so you
  can change one number and compare. **Each trace in its own strip** sets the lines apart (#426, #436).
- **The Plot, the floor and the program go together.** A cursor in the Plot shows where the robot was and which line ran. Click the trail to
  go to that time.
- **The trail keeps time:** a dot for each half second, a ring where the robot stood still, and an arc with its degrees for a turn on the
  spot (#420).
- **The errors at the end of a Run are printed**, how far each wheel travelled with them, and **Say position**, under **More**, says where
  the robot is in words (#402).
- **The panel first opens on the Empty floor** (a course you chose before is kept), **and *New program* writes a program for the course you
  chose.** The Course list is in groups, by age and module (#427, #431).
- **Fewer buttons in the header:** Board time, Dock readouts, Follow, 3D and Button are behind **More** (#431).
- **My program's numbers** draws up to six numbers of your own program in the Plot, with no `print`. **Plot** beside a result on the
  challenge card draws that run (#426, #436).
- **Hand path** draws the way an arm's hand moves, seen from the side (#400).
- **`evn.Pose` runs in the simulator** (#351). `robot.use_gyro(True)` does not yet.
- **Save CSV in the Plot says what the run was:** its start time, course, robot, program and seed.
- **`Compass` runs in the simulator:** fit one with Configure robot. It is the board's own driver, with its calibration, its settings and
  its errors. The simulated field has no iron in it, so calibrate again on the real robot.
- **`DataLog` records the simulated robot's sensors** (colour, distance, IMU, compass, touch and ADC), as on the board.
- **3D shows the lesson's own machine** on the arm bench, the balancer and the lab benches, each joint moving as it does in the run. It
  showed the class robot (#408).
- **3D shows a bumper or limit switch** where it is on the robot, and it turns yellow while it is pressed.
- **The Junior page starts in about half the time or less**, and the simulator in VS Code sooner too. A Junior lesson shows while the board
  is still starting, and Run can be pressed at once.
- **A lesson that waits for its challenge says that it is loading.**
- **Small panels:** beside a program, the readouts stand under the field and no longer cover it. With the terminal open too, Plot, Configure
  robot and Map builder are under **More**.
- **Turning on *require token* disconnects at once** a program that reads the camera stream without your token. Programs that send it go on
  (#490).
- **A wheel that is held back holds the robot back, as on the board:** the drive base's move waits for it, and so does a motor's own move.
  `dc()` is a share of the battery, cut at the voltage cap. `Stop.COAST_SMART` works, and `drive()` after a stall counts from where the
  wheels are. A challenge score can move a little where a robot touches something.

### Your own map on paper, and your own robot in the simulator
- **Print a map true to size:** Map builder makes a PDF on A4 or A3, with a ruler to check by and marks that show how the sheets join
  (#423).
- **Floor pictures:** Map builder has a second palette with 37 pictures, one to a square (#429).
- **Read from my board:** Configure robot fills in the motor model and the ports of the sensors that your board has, and says why the others
  stay. The wheel ports, wheel size and axle track come with a later firmware: type them in (#423).
- **Try several values:** one press runs your program once for each value of a number, and a table puts the runs side by side (#436).
- **Say events:** hear when the robot leaves or finds the line, touches something, passes a gate or reaches a place of the challenge, and
  how your program starts and ends (#440).

### Your program: writing it, running it, reading its error
- **The last red line of a run that failed is your own error:** the file, the line and what went wrong. The line is marked in the editor too
  (#437).
- **In the simulator, a failed line also says what its names held:** `Values on line 7: total = 12, robots = 0` (#436).
- **While a program runs in the simulator, the editor marks its last robot call.** *EVN: Say where the program is* says it for a screen
  reader. `evn.python.runningLine` turns the mark off (#436).
- **Before a run, a name with no value and a member that `evn` does not have are underlined** (`evn.python.warnings`), and the numbers of an
  `evn` call show their units (`evn.python.units`) (#421).
- **A program in more than one file works on the board.** Run and Upload also send the `.py` files beside your program that it imports, over
  a file of the same name on the board. A **Run** that imports your own `main.py` stops with a message: put what the files share in a file
  of its own ([main.py](docs/MAIN_PY.md#a-program-in-more-than-one-file)) (#461).
- **Two quick presses of Run are one Run**, and a Run pressed before Stop never starts after it.
- ***EVN: Stop all motors* keeps what the program printed.**
- **EVN: Open a copy of another pair's program or map** starts your own work from theirs; a Python program has the names you type at its
  top. The original stays as it is (#422).
- **The blocks editor shows the block that runs** and the block an error stopped at (#436).
- **Where it happened:** a red cross on the floor marks where the robot was when an error stopped your program, with the line's number
  (#436).

### Lessons
- **The lesson pages have one shape.** What to set up first is one line right above step 1, a step always opens with one of 29 words, and an
  answer is in a closed fold (#449). A micro-lesson, *Start 1* and *Start 2* keep their own form.
- **A picture or a plot on every lesson page from Grade 5 up**, and a figure on every page of Grades 3 and 4.
- **Nearly every word card in Grades 3 to 12 has a small picture**, and so do about 320 recall questions. Most modules start with their
  field as you see it in 3D. On most pages from Grade 5 on the figures are numbered, with links to them from the text (#407, #408, #416).
- **Grades 7 to 12 bring back what you learned before.** The first questions of nearly every lesson ask about an idea from about a year ago.
  Every lesson 8 asks which tool fits. Most second lessons start with lesson 1's program, from memory (#447).
- **Six lessons end on a second course**, Grades 5 and 6 ask *Which tool?* in lesson 8 too, and *Rescue line, open*, Level 1 has a program
  that passes (#447).
- **Names of buttons and courses stand in a box in the lessons**, and a lesson's question comes back at its end.
- **Wrong sentences, figures and programs are put right in every grade**, after a reading of the whole curriculum.
- **Two or three words to learn stand open on a page.** The rest are in a closed fold after the first steps, and a word in the text opens it
  there (#449).
- **A step that asks why has the start of an answer below it**, from Grade 4 up (#477).
- **A quiz says why an answer is right** and where the usual wrong one goes wrong, in lesson 10 of all modules but one. From Grade 5 on,
  most quizzes have a program to trace by hand (#443). The teacher page says what a wrong answer was thinking of, and in Grades 1 to 4
  mostly which screen to go back to.
- **Every claim about the real world in *Out in the world* has a source**, listed on the teacher page.
- **Start 1 starts with a robot that moves**, in the browser, before any board.
- **Every shortcut on a lesson page names its Mac key** (#469).
- **My progress** says of each of your guesses whether it was close, and its days are your computer's own.
- **Facts about the real world in the lessons' own text have a source that we opened**, or they went. The teacher's page names each source.
- **The questions at a lesson's start reach weeks back** in Grades 3 and 4 too, and nineteen lessons' own questions no longer give a quiz
  answer away (#447).
- **Each module's last lesson goes back to the question of its first.** Lesson 2 of nearly every module of Grades 3 to 6 starts with a short
  rebuild from memory, and lesson 1 of many modules from Grade 8 opens a record kept from an earlier grade (#425, #446, #447).
- **Grades 5 to 12: every step that needs a partner or a teacher says what to do alone.**
- **Grades 5 and 6: programs set up only the parts they use** (a few keep the parts that you add next), and in Grades 3 to 6 what to open
  stands above a screen's steps. Each Grade 5 and 6 module ends with a part for another team, and five lessons have a planted fault to find.
- **Five lessons on feedback, in Grades 5, 7, 9 and 11, say what feedback is good for and what a delay does to it** (#486).
- **An answer in a quiz can no longer be guessed from its length.** A quiz box takes `- 24` and `minus 24` (#410), and a big number written
  with spaces, as the lessons write it: `25 000` is 25000 (#491).
- **Every sheet that a lesson tells you to print is there:** maps, mats, cards and tables, true to size, with a 10 cm bar to check your
  printer.
- **Formulas read right on an older Chromebook** (Chrome 90 to 108) (#488).
- **The outside links were opened and read again**, all but about a hundred that did not answer us. The contest pathways send a team to this
  season's rules first.
- **On paper, a lesson says *open the box on the web page*** where the page itself prints no box.
- **Grades 1 and 2, and most pages of Grade 3, say who in a pair does what and when to swap.** Six lessons have a challenge for a user who
  must not be left out (#475).
- **After a prediction, the page asks why it missed**, and by how much where the guess was a number. On six pages the reason is there too,
  in a fold (#485).
- **Seven more things the robot can do are on the pages:** hold or coast after a move, a motor's force limit, reading whole lines with a
  checksum, a move by time, a stopwatch that pauses, a low battery, and what counts as arrived (#456).
- **Pictures show from where they are seen**, from above or from the side, and colours that a grey print makes one have a letter or a word.
  Grades 1 and 2 name the red side by its heart. The Grade 12 module *Learning to see* shows what its
  camera saw.
- **For a class with a real robot:** from Grade 5 most modules have one run with no cable, started with the board's button, and from Grade 3
  most have a step where the robot's own light shows what the program is doing. The teacher page says how long it takes, what it needs and
  what to expect (#438).
- **Every module from Grade 3 has a part that is only for play** (#422, #424).
- **Grades 5 to 12: more than 140 small drawings put a real thing beside your own robot**, on the screen where the idea first appears
  (#407).
- **Sixty lessons were read from top to bottom**, and what they said twice went (#449).
- ***EVN: My progress* has *Errors I have met*** (in VS Code and the browser IDE): how often each kind of error ended a run on this
  computer, with a button to clear it (#442).
- **Eight new practice cards** teach `break`, unpacking, `+=`, a list made in one line, a part of a list, `%d`, `try` / `except` and `a if c
  else b`, each before its first use in a lesson (#443).
- **Twelve practice pages for parts that only a real board has:** the Bluetooth module, the environment, gesture, VL53L1X and TCS3430
  sensors, the display, the number display, the RGB lights, the LED matrix, the HuskyLens, and the HiTechnic colour sensor and compass
  (#456).
- **New block: *set robot speed***, which leaves the turn rate as it was.
- **Each module of Grades 5 to 12 asks once who will use the learner's work** and what they will not know. In Grades 7 and 8 the class acts
  out a program (#425).
- **About thirty lessons say in plain words what the turn sensor on the screen leaves out.**
- **Programs of Grades 5 to 12 show which lines are new:** a bar beside the lines that the lesson's words point at (#398).
- **Another way to show it:** every goal, rubric and hand-in that asked a learner to say something names another way too. Where speaking is
  the goal, the page says what counts as a voice (#441).
- **The hour, in minutes:** Grades 5 to 12 state their minutes at the screen and away from it, and every teacher page says what to cut first
  when the hour is short (#399, #439).

### Checks and challenges
- **A failed check says what to do next, and shows a picture of what the robot did.** **Watch the run** plays it. It never names the mistake
  for you (#410, #431, #432).
- **Run challenge** and **Check** run the blocks program you have in front, as it is now. Before, they asked for a Python file and could
  score an older one.
- **After a check you pass, *Next step* opens your lesson at the next part** (#431, #432).
- **A check you pass is kept in your progress**, with the program that passed it, on your computer only.
- **Checks in Grades 9 to 12 go beyond one run.** Some judge a function by a rule, a picture, or five runs from fixed starts.
- **The results card says where the points came from**, what happened in a run that missed, and your best score, kept passed or not (#400,
  #410, #431, #432).
- **Fans** draws every run of your last two *Run challenge* batches on the floor, so you see how far apart they end (#400).
- **Several levels can now be passed as their pages say:** *Drag race* 2 and 3, *Precision stop* 3, *Colour sorter* 3 and the *Maze runner*
  levels.
- **A class can make its own floor:** *EVN: New own floor file...* writes one to change, and a second command opens it with
  Run challenge and Save submission ([Simulator](docs/SIMULATOR.md#for-teachers)).
- **Each module page says, in one sentence, what its scored level asks for a pass.**
- **A check started from the editor leaves the keyboard there**, and on a Mac the extension names the Mac's shortcuts.
- **Every case of a check has a hint**, and a check that finds a wrong number never points at a right one (#410).
- **About a hundred more lessons of Grades 5 to 12 have a check, and eight of Grades 3 and 4.** In the first lesson of many modules it says
  what your robot did on your own first try, with a hint. Nine more lessons ask for your guess first and show it beside the result (#410,
  #426).

### Junior mode (Grades 1 and 2)
- **Junior mode opens in the browser, with nothing to install:** press **Open in Junior mode** on the page of a Grade 1 or 2 lesson. It does
  not open in VS Code or the browser IDE yet.
- **Every word card has a picture**, the challenge days have step cards that read each step aloud, and a pair keeps one hand robot through
  the lessons.
- **When a robot stops in the wrong place, Check rings that place on the floor** and says *Not yet. That is all right.* with the lesson's
  hint (#434, #444).
- **Play:** when the lesson's work is done, an empty floor with the blocks learned so far and things to put on it. No check and no score. A
  teacher can turn it off (#399).
- **When a program repeats, a small number on the trail shows where each time round began** (#420).
- **A round waits for the pair to press *Ready*.** Behind the gear, the teacher sees the round's seconds; the child's page does not (#444).
- **Your first try** comes back in a module's last lesson, beside the pair's newest program (#425).
- **The robot's left side is a lighter blue**, so left and right stay apart on a black-and-white print (#417).
- **Hand-ins on the lessons site can be collected.** Behind the gear, **Hand-ins** lists them and downloads one pair's, one challenge's or
  all.
- **Open a floor file…** behind the gear opens a floor that a teacher made. The simulator's other buttons that open or save one file work on
  the lessons site now.
- **Save this program as a card**, behind the gear, makes one page to print: a pair's blocks and picture, never their names.
- **In module G2.4, when a run stops at a mistake, the Python pane marks the line**, and the block it came from (#436).
- **Forgot the PIN?** on the number pad resets the teacher's PIN with a licence key. The children's work stays.
- **Two lessons opened quickly show the one asked for last.**
- **Grade 2's robot vacuum check sees a robot that is stuck at a wall.** Printed Grade 1 and 2 sheets no longer say *version 0*.
- **In module G2.4 the Python pane lights the line that the robot runs.**
- **The block that wrote the line that runs lights with it** (#436).
- **In the Python pane, selected text stays selected** while the robot runs.
- **Junior mode has an Empty floor** with picture cards of things to try, open at any time (#434).
- **Junior on a phone:** hold it upright, and **Go**, **Stop**, **Undo** and the bin stay on the screen. Hold it sideways, and your program
  stays beside the block list.
- **A damaged or oversized backup file is refused early,** with what to do next.

### For teachers
- **The teacher page of every lesson in the grades says how to teach it with one computer and a projector**, how a learner who sees, hears
  or moves differently can join in, and which words to show a learner new to English.
- **Marked examples of the hand-ins** for every grade, and pictures of the route a right program drives.
- **A printable certificate for every module and every grade.**
- **New sheets to print:** Our class and the class record, robot care, sorting cards, a word tally, try-at-home cards for Grades 3 and 4,
  and the quizzes, cards and tables of Grades 5 to 12. Many of the older sheets have new file names (#399, #428).
- **The class view reads a zip of hand-ins** in the class folder, as the lessons site downloads them. There is nothing to unpack.
- **EVN: Seal work for your teacher** puts a team's result files and programs in one file that only the teacher opens. A damaged hand-in no
  longer stops the class view.
- **EVN: Show my signing code (teachers)** shows your teacher key's signing code again, with Copy.
- **The challenges say what help a learner may use**, an AI tool included.
- **The minutes of a Grade 1 to 4 lesson are in a box for the teacher** at the foot of the page (#409).
- **The syllabus tables for teachers in Singapore were read again** against the published documents.
- **The picture sheets of the quizzes no longer show the answers.**
- **The calibration page, the class view and the files you hand in show the time on your own clock**, not UTC (#487).
- **Teacher pages of Grades 3 to 12:** what you read before the class is in short sentences, and the lesson's goals stand a line each.
- **Change cards:** the teacher's pages have one for each module whose robot is not the class robot. It says what to add or turn, to which
  port, where in millimetres and in holes, and how to see in a minute that it is right (#421).
- **"How the program works"**, a closed box on most teacher pages of Grades 5 and 6 and of the Python course: the program step by step, one
  run in numbers, and what to ask when it goes wrong (#443).
- **The teacher pages** now say where a class that is new to robots starts.

### The board in VS Code
- **Two VS Code windows no longer fight over the board.** One has it at a time, and the other offers **Take over**, which stops the motors
  first (#412).
- **Flash firmware says what is using the board**, and stops a program only when you press **Stop it and flash**.
- **Where each port is:** a drawing of the board with its ports, and the same in words.
- **The Board view, the calibration page and the data logger stay still while nothing changes** (#468).
- **A remote window (WSL, SSH, a container) says that it cannot see a board plugged into your computer**, and offers **Close remote
  connection** (#482).
- **The status bar notices mpremote as soon as it is installed** (#450), and hiding one EVN item there no longer hides the others (#471).
- **Shorter messages, with a button for what they tell you to do** (#69).
- **Over Bluetooth, `main.py`'s first prints show** (#65).
- **A flash whose drive went away during the copy, with no board that answers, says that the firmware may be only half there**, and how to
  flash again. *EVN: Install mpremote* says when Python 3 is missing.
- **Ctrl+Shift+F5 is Debug: Restart again while you debug.** The red **Stop** always stops the motors (#454).
- **A window in the background looks for a board every 30 s, not every 4 s** (#458).
- **A Run that waits for Stop says so**, and a cable pulled while a long line runs still warns that a motor may be on.
- **The walkthrough's steps for mpremote, the board's connection in the browser and the simulator tick when they are done**, not when a
  panel opens. *My projects* shows the Notebooks folder once.

### The board itself (with this version's firmware)
- **The light flashes when the battery is low:** three times every 2 seconds, about half an hour of driving before the board switches itself
  off. A program that uses `evn.led` keeps the light. The flashes have not been fully checked on a board yet ([The board](docs/BOARD.md))
  (#460).
- **A drive base with two EV3 Medium motors keeps to its path better when one wheel is held back** (#388), and `DriveBase` takes each
  wheel's own diameter, `wheel_diameter=(62.4, 62.1)`, left then right, on the board only (the simulator refuses a pair) (#390). Neither has
  been measured on the floor yet.
- **`evn.clock(seconds)` answers with the time it has just set** (#452).
- **A seven-segment display shows a decimal as you typed it:** `2.300` for 2.3, no longer `2.299`. Not tried on a display yet (#463).

### Sensors, calibration and data
- **The set-up wizard finds the wheels, drives a test square and fills in your blocks program.** Its lines for a robot with an IMU now run.
  Lines you copied before stop with an error: copy them again ([Calibration](docs/CALIBRATION.md)) (#64).
- **A colour sensor in too much light says *Too bright*** in place of its light reading, in the Board view and the Console.
- **Four colour sensors stay in view through *Calibrate all*** (#60).
- **Data files open in Excel with °C, mm/s² and names as written.** A Python reader of your own needs `encoding='utf-8-sig'` (#479).

### The browser IDE
- **Enter at the end of a line you have typed is a new line.** Before, the list of names could take it and change what you wrote.
- **Your first Run works when the network is gone**, once the page has opened with a network. Before, Run did nothing and said nothing.
- **The command list no longer offers *Show my projects folder in the file explorer***, which only VS Code on a computer can do.
- **Getting started begins with a program in the simulator, with no board**, and each of its pages has a picture (#421).
- **A new board in the browser:** the first steps have *New board? Put its firmware on*. It says which buttons to press, downloads the file
  and says where to put it. When the browser's list of boards is empty, a message says why.
- **Welcome lists EVN's own walkthrough alone**, and the folder of your programs is called *My projects*.

### Reading and hearing the lessons
- **Lesson lists, quizzes and teacher pages no longer scroll sideways at 200 % text.**
- **Nearly all lines, dots and bays that only a colour told apart** now have a dash, a word, a letter or a shape too.
- ***Read this code* says units and `=` as words**, and can say where a loop, a function or a branch ends.

### Safety, keys and names
- **Deleting your progress is harder to do by mistake.** The command is now called *EVN: My progress: delete it here* and stands after
  *EVN: My progress*; the question starts on **Back up first**.
- **The settings of a folder you open can no longer choose the Python that the extension runs**, and a Python package in it no longer runs
  when you press Run. Did you set `evn.pythonPath` in a folder? Set it in your User settings. In Restricted Mode the folder's board port and
  projects folder are not used, and notebooks do not run (#403, #404).
- **`evn.port` opens a port only:** `COM7` or `/dev/ttyACM0`, never a network address. Any other text is a board's serial number, as before.
- **In the browser IDE, a program you run cannot read your stored keys.**
- **Clear the Junior work** on the lessons site's *My progress* takes the pairs' names, work and hand-ins, and the teacher's PIN and keys,
  out of that browser on a shared computer.
- **A licence key that is wrong gets a plain answer** that says what to do.

### Documents
- **More pictures, and the Mac's keys beside the Windows ones.** Every command is on the [Commands](docs/COMMANDS.md) page.
- **The notebook guide says where `import cv2` works:** in the browser IDE's notebook (#75).
- **A robot whose own `boot.py` keeps you out:** the pages say how to get in again ([Troubleshooting](docs/TROUBLESHOOTING.md)).
- **The site says who makes EVN** and who designed the board. *What you need* names the cells that EVN supplies in Singapore.

## 0.2.82 (2026-12-17)

### Simulator
- **`dc(0)` now coasts the motor, as on the board.** Before, the simulated motor was held, driven at 0. Some
  lesson figures moved with it, and the lesson pages quote the new ones.
- **A drive base with gears keeps to its wheels' limits.** Its default speeds and what `settings()` allows are now in
  wheel units, as on the board.
- **A ball that rests on a tray or the floor is no load.** The claw only carries the weight of a ball it really lifts,
  and a scoop or bin counts only the balls inside it.

### Browser IDE
- **Run a PC program in the browser.** **EVN: Run PC program** runs the open `.py` file as `python file.py` would. Its
  output view shows what it prints, asks for `input()`, and shows `cv2.imshow` pictures; its Stop stops the program. A
  program's camera is the simulator's.
- **EVN: Get the camera lessons ready to use offline** keeps OpenCV and NumPy in the browser, so the camera lessons' PC
  programs run offline. Opening a Python file that imports `cv2` starts it too.

### Junior mode
- **Find my program** puts the view back where the program is.
- While the robot stands still during a run or a Step, its motor hum and glow stop.
- The teacher's pane says why recordings were not added (too many at once, the pair changed, the pane closed, or the
  last files still being added).

### For teachers
- **Save submission works.** A learner's *Save submission* in the Simulator now seals the hand-in (the challenges'
  master key is in the extension), so a teacher can open it with **EVN: Open a challenge submission**. When this
  version was built, only automated tests had checked this; no teacher had tried it by hand yet.
- **See a whole class's hand-ins in one table**: **EVN: Open a class folder (the class view of hand-ins)**.
  Choose the folder and your teacher key; each row can be verified, or all of them, and the table saved as a CSV
  file. Nothing is sent anywhere.
- **Reply to a hand-in.** **Reply** on a row of the class view saves a small file for the learner, who opens it with
  **EVN: Open a teacher's reply** on the computer that saved the hand-in. It works for hand-ins saved with this
  version or later, not for Junior ones.
- **Set up the class's computers with a link.** The class view and the Junior page's teacher pane copy a class link. Opened on
  a class computer, it keeps your class key there once you type your teacher PIN.
- The challenge report has a title and names its language, for screen readers.
- **Attest**, on the challenge report and in the class view, is hidden until badges open.

### Lessons
- Many lesson pages have clearer wording, and many have new pictures.

## 0.2.81 (2026-12-15)

### Firmware
- **A motor is never judged by the command before.** For up to a millisecond after a new command, some checks could still
  read the motor's state from the command before it: "coasting" for a motor just told to run, or "still running" for one
  just stopped. A drive, a motor model change, an encoder phase check, a write to the board's flash and the data
  logger's *stalled* column now never pair a new command with the old state. The motor control itself is as in 0.2.80.
- **Known issue: a short, slow move can rock at its target instead of finishing.** In one test run, an EV3 Medium turning 5° at
  5 deg/s rocked a few degrees around its target for 4 s and was not reported as done. 0.2.62 once did this on a similar move. A motor can also
  stop about half a degree from its target and stay there, as on earlier versions. We are working on both.

### Board view and console
- **The console comes back by itself after a reset.** When the board's USB port closes while the board is still plugged in
  (its RESET button, a reboot, a short power dip), the Board view says *Live console: reconnecting* and connects again
  after 1, 2 and 4 s. If the port keeps closing, the row says *stopped*, and a click on the plug connects again. Not
  yet tried on a board.
- **A board that is plugged in and does not answer is named as that**, not as unplugged: the message says to hold the user
  button for 2 s, or to switch the board off and on.
- **On a busy computer, a board is no longer called unplugged because one look for it failed.** The extension looks a second
  time first, and keeps a console that is still receiving.
- When an extension update is refused because a newer one came out meanwhile, the Start view offers the newer one at once.

### Simulator
- **Read a pixel's colour under the camera picture.** Point at the camera preview (or tap it, or use the arrow keys or the
  small buttons) and one line shows the pixel's x, y, its R, G, B, and its H, S, V as OpenCV gives them. Enter or the Pause
  button holds the picture still.
- **The same for a saved picture**: right-click a JPEG or PNG and choose **Open in the frame viewer (H, S, V)**.
- **How far did it get?** On *Obstacle course*, *Maze runner* and the EVN Open levels, a run that missed the goal now says
  *Stopped 62 % of the way to the goal (the shortest clear way).* It does not change the score.
- **More for the trail** in the Tools pane: **Wheels too** draws each wheel's path, **Keep earlier trails** leaves up to ten
  earlier trails faint on the floor when the robot is put back, and **Mark each run's end** puts a marker where each
  program ended ([Simulator](docs/SIMULATOR.md)).
- **Draw where your program thinks the robot is.** `simtrail.believed(x, y)` draws a second trail beside the true one, so you
  can see an odometry estimate drift away. It is in the simulator only.
- **Neighbourhood delivery** has new versions of its three levels: the street's houses and bakery are drawn on the floor, each
  house with its number.

### Junior mode
- **A ruler and markers on the Junior page**, on the lessons that use them: drag the ruler's ends, or put a numbered marker where
  the robot is.
- **The page checks a pair's guess or reading.** On some lessons the pair taps in where the robot will stop, which way it will
  face or the flags it will pass, or types what it measured. A face shows whether it was right, and the teacher sees each
  pair's tries behind the gear. They are not kept when the simulator closes.
- **Check my program** works on Grade 2's word-blocks lessons (G2.4) too.
- **A Junior program uploaded to a real robot stops by itself after 60 s**, and the motors stop however it ends. Each press of
  the button in a *wait for my button* block starts the 60 s again. Run in the simulator is as before.

### Notebook
- **Check this cell** now judges a cell that has a check, and shows a hint when it is not right yet. The first lesson with one is
  G7.1.3.

### Keys
- **On a Mac, Run is now Ctrl+Cmd+R**, in place of Cmd+F5.

## 0.2.80 (2026-12-07)

### Firmware
- **Printing a huge whole number no longer reboots the board.** Turning a big integer into text is about 8 times faster:
  `print(3**100000)` (47 713 digits) takes about 13 s on a bench board, where it used to run past the 30 s a single
  calculation may take. Printing more than roughly 60 000 digits raises `MemoryError` (an estimate), and so does
  `str(3**100000)`, which needs a second copy of the text
  ([details](docs/TROUBLESHOOTING.md#known-limitations-of-this-build)).
- **`calibrate()` on a port whose encoder keeps counting says so.** When a port has a stored calibration and its encoder
  counts with the motor coasted (a shaft still turning, or an empty port picking up noise), `calibrate()` used to answer
  "stop the port and try again" for as long as the count went on. It now names the counting encoder, and after 5 s of it
  measures afresh instead of waiting. A stored calibration is still applied once the shaft is at rest. On one bench
  board, `calibrate()` measured two empty ports that kept counting and refused both: "shaft moving during noise profile".
- **The motor loop takes a little less time.** The same control law, with the same results bit for bit, takes a
  few microseconds less each millisecond (the longest loop with one motor running went from 99 to 95 us on one bench
  board).
- **The `select` module is in the firmware**, with the C half of `asyncio`. `import asyncio` itself does not work yet: its
  Python files are not on the board.

### Board view and console
- **Test a motor in one step.** Right-click a motor: **Test this motor (speed, angle)...** takes a speed and an angle as
  one entry (`200, 90`), or one of the ready-made turns, or the last turn you used on that port
  ([Board view](docs/BOARD_VIEW.md)).
- **The battery row turns red when one cell is low**, under 3.3 V, as `evn.battery.low()` does, and not only when the
  whole pack is. It stays red until the pack is back at 6.75 V and both cells at 3.375 V.
- **`evn.set_stop_button()` typed in the console lasts for its line**, as at the board's REPL: the next line starts with
  the user button's stop on again.
- **On Linux, a board whose serial port is refused now says why**: the message names the group your user has to be in.
- In the browser IDE with the Getting started page open, the name box of *New Python program* and *New blocks program*
  and the list of board ports closed by themselves. They now stay open.
- In the browser IDE, opening a second tab no longer takes away the "leave this page?" warning of a tab that is running
  a robot.

### Blocks
- **"change [variable] by" works on the board.** The Python it made imported a module the board does not have, so the
  program ran in the simulator and stopped with an error on the board.
- Adding or moving an item with the gear of *join*, *create list with* and the dictionary block keeps each slot's text
  with its item. Before, a new first slot looked empty and the saved file held the old text there.
- The *Advanced* blocks' grey is a little lighter, so they stand out from the dark block list.

### Simulator
- **A distance sensor can ride on a servo.** Give it a *pan servo* in the robot configurator and it turns with the horn,
  so one sensor scans the field like a small lidar ([Simulator](docs/SIMULATOR.md)).
- **A distance sensor can also ride on an arm or a turntable.** Choose the mechanism under *rides on* in the robot
  configurator: the sensor sits at the arm's tip or on the turntable's top, moves with it, and can have a pan servo there
  too. A claw, a scoop, a bin or a door does not carry one yet.
- **A turntable for the arm**: a plate on a positional servo that carries an arm, a claw, a scoop or a bin, and a preset
  with a two-link arm and claw on it.
- **Workspace** in the Tools pane draws where the arm's hand can reach, in the 2D and the 3D view, and says it in words.
- **The cone beam is closer to the real sensor.** A distance sensor set to *cone* now sees the robot's own body and
  mechanisms, takes its reading over 23 ms as the real one does, and the panel draws the cone's rays. The *tilt up* setting
  belongs to the cone beam only; a saved robot that had it on the plain beam opens without it (it did nothing there).
- **`m.control.thermal(True)` works in the simulator as on the board.** On a CM22-2230 or a Pololu 25D, a motor driven
  and stalled at its cap for 2 s is derated to the model's hold voltage, as the firmware does, and `thermal()` reads the
  count and the derate; it cools back one count a millisecond, and `thermal(False)` gives the program's cap back. Before,
  the switch was kept but nothing heated, so an arm that sags on the board did not sag in the simulator.
- **Motor calls are checked as the board checks them**: the order of the checks, gear lists with decimal tooth counts,
  very small numbers and `max_voltage`, so a call the board refuses is refused here, with the board's message.
- **The Board view on the simulated board** lists a touch array and which of its electrodes are touched, and refuses an
  upload or a delete while a motor it started still drives, as the board does. A file you delete there while a program
  runs is no longer brought back.
- **The simulated board's REPL edits lines as the board's does**: cursor keys, Ctrl-K and Ctrl-U, the last eight lines,
  Ctrl-E paste mode and the automatic indent. Tab completion is not there yet.
- **The readouts follow the window.** Docked beside the field from 1000 px wide and over it below, now also when the
  window is resized, until you press Dock readouts; docked under the field on a narrow window, the field keeps at least
  60 % of the height the two share.

### Course and challenges
- **When a program ends, its motors coast and its servos stop**, as on a board when `main.py` returns. In a challenge run
  that goes on after the program, the robot now rolls to rest.
- **A level's pass is judged on the exact score**, not on the rounded one the card shows, so a shown 60.0 that is really
  59.96 no longer passes a level that asks for 60.
- **Tag navigator's level 3, *Hidden tags*, now has a pass rule.** *Balancer* 3, *Perfect parking* 3, *Robot says
  hello* 1-3, *Rescue line open* 1-3 and others have new versions, with corrected fields, pars or descriptions.
- **Keep track's level 3, *A sensor fails* (practice), now needs a program on your PC**, as level 2 does: the robot has a
  camera, the walls have eight tags, and the camera going dark is a third failure to name. It runs in desktop VS Code
  only, and its par is 11 mm instead of 35 mm. A program written for the old version has to be changed.
- **Honest runs no longer read NOT VERIFIED over a rounding difference.** A run made in the browser IDE and checked in VS
  Code could differ in the last digits of a measured value, and about half of the run times exactly 2 ms apart, which is
  allowed, were refused. The check is made on the teacher's side, so it is the teacher who needs this version.
- **Save submission stays on after a practice Run.** Pressing Run on a challenge level used to turn it off, with your
  challenge runs not yet saved. The results card now says that Save still seals those runs, and their score, not the practice.
- **Rescue line open: a robot lost in the evacuation zone is called after 60 s** with no rescue and no progress, and put
  back on the course. The referee card has a **seed** setting, for other victim places.
- **A level run with a program on your PC keeps a copy of that program's folder** from the moment you press Run challenge,
  and **Save submission** seals that copy, so a later edit never changes what you hand in.

### Junior mode and offline lessons
- **More for the youngest on the Junior page**: buttons that move or turn the robot a little by hand, a card with the
  pair's own program from an earlier lesson, **Check my program** on a lesson that has a check, and the colour sensor's
  reading shown as the colour's name with its number.
- Grade 2 has a picture block to **wait a half, a quarter, a tenth or a twentieth of a second**.
- **Print this lesson** in the offline lessons saves the page as one file to print from your browser. The viewer also
  offers newer lessons when there are some.
- **On a computer set up for a school lab, the simulator takes the lab's own key** when no other key on it is good.
- **Lesson texts corrected** across the grades: measured figures, unclear steps and answer pages. *Tag navigator*'s module (G10.4) is open on the lessons site.

### Notebook
- On the desktop, a Stop pressed just as a cell starts, or while it loads NumPy or another package, no longer restarts the
  notebook's Python: the cell does not run and your variables stay. A load that goes on for more than 3 s after the Stop
  still restarts it, and in the browser IDE a Stop always does.

### Reporting a problem
- The public form now says it is for teachers and adults, as what is typed there is public. Learners: ask your teacher.

## 0.2.79 (2026-11-25)

### Junior mode
- **Junior mode, a page for G1 and G2 pairs.** In the offline lessons, a picture-block lesson has **Open in Junior
  mode**: the page fills the window with the pair's program of picture blocks, the robot, and two big buttons, Run and
  Stop. VS Code's side bars and bottom panel close, and the keys that would open them are kept from the children.
  *EVN: Open a lesson in Junior mode* opens a lesson already opened on this computer again.
- **Everything a child must not change is behind the teacher's gear.** Hold the gear for three seconds and type a
  four-digit PIN, chosen on each computer the first time; five wrong PINs lock the pad for a minute, and *EVN: Reset the
  Junior teacher PIN* clears a forgotten one. The Teacher pane sets up the pairs: each pair is a picture (24 to choose
  from) and the names the teacher types, so no child types a name. Each pair taps its picture and gets its own program,
  kept at once on the computer; the lesson's own file is never changed.
- **Captions are always on, and every block reads itself aloud on a tap.** A speaker sits at the front of each block in
  the program, on the step card and on the caption. Speech uses only a voice installed on the computer; with none, the
  speakers are crossed out and the captions stay. One-switch users can work the page by switch scan.
- **A lesson's files are one-tap cards.** A lesson can open on the pair's own empty program, with its starter programs
  as cards in the top bar (*Your own program*, *Program 1*, ...): a tap opens that file for the pair and leaves their own
  program as it was. Save asks for a pair first, with an "Ask your teacher" note.
- **Rounds on the Junior page.** Level 3 of *Neighbourhood delivery* and *Perfect parking* now runs on the Junior page
  as three rounds of three runs, with two minutes to change the program between rounds.
- **Lesson checks read picture-block programs**: how many of a kind of block the program has, how many times they ran,
  and the light's flashes, where the robot stood for each. A Python program, or an empty one, fails such a check.
- Grade 2 gets five more picture blocks, among them *set LED to* with a slot for a sensor's reading.

### Course and challenges
- **Ten new challenges in the Course list**, their levels scored with a pass rule unless named as practice below:
  - *Ball rescue* (G3.4): bring one ball, then two, from the pick-up box to the home zone; faster scores more.
  - *Warehouse picker* (G5.4): fetch the red crate to the home bay; then fetch crates in the order on a slip your
    program is given; then read the slip off the floor's coloured squares, with one aisle blocked.
  - *Digital twin* (G11.1): predict where the class robot goes on a scripted drive, then with a payload you are not
    told, then for a robot you are not shown, from its own log alone.
  - *See the unseen* (G11.2): find the flywheel's speed, a hidden weight and a changing load from the shaft's angle
    alone.
  - *Keep track* (G11.3, practice): keep track of the robot on a 60 s tour and say how sure you are: odometry and gyro
    on a slippery patch, landmark fixes from the camera, then a sensor that fails. Level 1 has the small errors a real
    robot cannot avoid, an uneven mat among them.
  - *Sort by sight* (G12.2): push thirty cubes, cylinders and balls into the bin of their shape, under the training
    light, a light no training frame showed, then objects you have not seen.
  - *Arm bench* (G9.2), *Balancer bench* (G9.4) and *Flywheel bench* (G11.2): the lessons' rigs (an arm, a balancing
    robot, a flywheel), to practise on; *Cruise control practice* (G7.3): a held start and a push.
- **The Balancer's levels are scored**: they count the time upright and end the run when the robot falls (tips past
  45 degrees or touches the floor).
- **New levels** on challenges you know: *Weightlifter* 2 and *Cruise control* 2, *Drag race* 2-3, *Robot parade* 2-3,
  *Robot vacuum* 2-3, *Neighbourhood delivery* 3, *Perfect parking* 3, *Ship navigator* 2 and 4-6, *Treasure map* 4,
  *Mini mission* 4, *Colour sorter* 4, *Model match* 3 and *Line grand prix* 3.
- **Run challenge has the camera.** A camera level's scored runs now see through the robot's virtual camera, as the
  Simulator panel does (*Ball chaser*, *Lane keeper*, *Keep track* 2). A run whose camera delivered under 90 % of its
  frames, as on a slow computer, is not counted and runs once more; a second miss ends the job and says why.

### Board view and live console
- **A USB replug with the pack on reconnects.** The automatic reconnect sat at "busy" until you pressed Stop, because
  the board was still running the console's own helper from before the unplug. It now reattaches to it, and only to
  this console's own helper: a program of your own, or a Bluetooth link, still shows "busy". Not yet tried on a board.

### Blocks
- **Block words are easier to read.** Twelve block colours (the nine categories, comments, Lists and colour) had white
  words under 4.5:1 contrast; each is now a little darker, at 4.5:1, with its hue kept.

### Notebook
- A Stop pressed while your own `__str__` or `__repr__` runs no longer restarts the notebook's Python: the Stop ends the
  cell and your variables stay.

## 0.2.78 (2026-11-15)

### Accessibility
- **My progress is readable in every VS Code theme.** The page drew dark text with no background of its own, so in a dark
  theme it was dark on dark. It now takes the theme's own text and background colours (Light, Dark and High Contrast all
  at least 4.5:1); the page you download or keep in a backup still prints dark on white.

### Simulator
- **The RCJ referee no longer calls a robot that backs a few mm over a junction's branch the course does not take, then
  drives on along the course** (5.5.1c), also the first time through a junction the course comes back to later. A
  back-up further past the branch is still called, as is turning round onto the tile before. Still open: the second time
  through such a junction, the same back-up over the branch it took the first time is still called.
- **Simulated motors run as the board's do.** `run()` no longer reaches the motor's no-load speed: it stops at the
  board's speed budget (0.95 of the pack, less the friction voltage), easing into it, so an EV3 Large's `run(1000)` on a
  7.9 V pack cruises at about 870 degrees/s, not 917. A `Motor()` whose model's speed limit is under its no-load speed
  (CHR-GM16, CM22-2230, Pololu 25D) starts at the no-load speed, as on a calibrated board, so `run(100)` in percent is not
  held back before `calibrate()`. A move given to a motor under 5 degrees/s starts from rest where the shaft is, and a
  `run_angle()` or `run_time()` counts from the last finished move's target only while the shaft is within 45 degrees of
  it: after `track_target(720)` a `run_angle(300, 90)` now turns 90 degrees from the shaft instead of heading for 720.
  `hold()` holds where the shaft is. A `straight()` or `turn()` right after `robot.stop()` or `brake()` starts both wheels
  from rest. `evn.calibration()` reports `v_break_mv` as the simulated motor's own breakaway (its friction voltage, 700 mV
  on an EV3 Medium; it read 1000), and `DriveBase.speed_unit()` on a closed base raises, as on the board.
- **Simulated moves are capped as the board caps them.** `run_angle()`, `run_target()` and `run_time()` no longer cruise
  at the motor's no-load speed: like the board they stop at the no-load speed at the pack less what the acceleration
  takes, so an EV3 Large's `run_target(2000, 3600)` on a 7.9 V pack cruises at about 797 degrees/s, not 917, and a
  `then=Stop.NONE` move runs on at that speed; `run_time()` is sized for the speed the motor will get, so it still takes
  its time. `DriveBase.hold()` during a `drive()` or a maneuver holds each wheel where it is (it held where the
  wheels were being told to be, a little behind). `DriveBase()` refuses its wheels with the board's messages, and a
  wheel diameter of exactly 1 or 1000 mm as the board does. `calibrate(wait=False)` no longer changes `full_speed()` or
  the speed limit at once: a later `calibrate()` or the next `Motor()` does, as on the board.
- **A data log a simulated program saves shows in the Board view.** After `evn.DataLog(...)` and `save()`, the Board
  view's data folder said "no data logs yet": the simulated board never passed on what was saved under `/data`. Now the
  log is listed by name after Read the board, downloads into your Data folder and opens in the data viewer as a board's
  does, stays on the simulated board for the next run, and its delete button removes it.
- **The 3D view opens on the robot.** Its first view stands behind the robot, close enough that the robot is larger in
  the view, with the course ahead of it. **Dock readouts** puts the time, the sensors and the referee in a column beside
  the field so they cover none of it; it is on when the window is at least 1000 pixels wide, and the button switches it.
- **The wheels are the LEGO 32019 tyre's 20 mm wide**: the robot's footprint, the tyres' collision boxes and the drawing
  take it (the diameter is still the one you set). **Apply** in *Configure robot* lists sensors placed closer than their
  modules as a warning, never a refusal.
- **A camera sees the robot's models**: the board, the sensors' modules, the wheels and the motors are in every
  camera's frame, whatever the 3D view's **Models** button says. Such a frame takes longer to draw (73 ms against 18 ms
  for a 640 x 480 PNG on a software renderer, less on a GPU).
- **Show names** now labels a challenge course's named items in the 3D view too, and a practice run lost when the
  simulator restarts its worker now says so. A maze level's submission report shows each run's map, and Read aloud
  speaks it.
- **Fixes.** A `DriveBase` wait times out on its own stall clock, and a soft reset is no longer lost when the simulator
  restarts its worker. On the simulated robot, the Board view's IMU `stationary()`, `ready()`, `up()`, `read()` and
  `reset_heading()` follow the simulated IMU instead of stand-ins. A program saved with Windows line ends is judged the
  same as one without by the lesson checks. A Ctrl-C from the serial bridge coasts the motors before it stops
  the program, and `ticks_add()` / `ticks_diff()` take integers past 2^53 exactly. The physics engine's code now
  loads only with the engine, on the courses and levels that use it.
- **The simulated IMU keeps the board's two rates:** the DMP's (200 Hz until set) and the raw registers' (1000 Hz until
  set). `dmp(False)` now samples at the raw `sample_rate()` (it stayed at 200 Hz), `dmp(True)` comes back at the DMP's
  own rate, and `dmp(False, rate=5)` raises `ValueError` as on the board (it went through).
- **The simulated ADC's `continuous()` readings come at the board's cadence:** every 2 ms at 860 SPS (they came every
  ~1.4 ms), 125 ms at 8 SPS: 1 / DR read at the board's next 1 kHz poll.
- **Simulated numbers and colours as on the board.** A `Motor` or `DriveBase` argument too large for the board's 32-bit
  floats now raises `ValueError` ("must be a finite number"); `drive(10**400, 0)` drove at the cap. `print()` of a
  colour equal to a named one prints its name (an `hsv()` of calibrated white prints `Color.WHITE`), and the messages
  of `settings()` and of a time that is negative or over 2147483647 ms read as the board's.
- **The RCJ referee counts a servo as a robot driven:** a program started mid-game (not after a lack of progress) that
  then moves a servo makes the game practice, as one that drives a motor does (5.3.7, 4.1.1). A servo's `stop()` does not.
  With the `autoCaptain` setting on, the referee no longer calls a lack of progress as the robot nears the evacuation
  zone, where no line is judged: it called one there in every game, as "from the line".
- **A Run says when the robot cannot start behind the start tile's joint** (rules 5.4.1), in the panel's note, as the map
  builder already did.
- **A mechanism preset never adds a third touch array:** with two fitted and neither with the preset's electrodes free,
  its button is off (two is the configurator's limit, and Apply refused the third).
- **A challenge level's file loads the first time the level needs it**, checked against its checksum. If it does not
  load, the panel stays on the course before and says "The challenge level's file could not load", and the next time
  the level is opened the file is fetched again.

### Course and challenges
- **Thirty-one new challenges in the Course list**, their levels scored with a pass rule unless named as practice below:
  - *Robot says hello* (G1.1): drive from the garage to one visitor's mat, then two, flash the light at each and come
    back; on level 3 stop on the star, scored on how close.
  - *Neighbourhood delivery* (G1.2): stop in house 3's square and flash; then wait at the bakery for the load, with the
    light on, and take it on to house 7.
  - *Zoo trip* (G1.3): visit the lion, then the giraffe, then every animal on the card in any order, never a wheel on a
    hedge.
  - *Robot parade* (G1.4): drive a square through four corner flags in order and back into the start box.
  - *Perfect parking* (G2.1): park with the front bumper between the bay's lines, then turn back at a line first and
    reverse into the bay.
  - *Robot vacuum* (G2.2): a bumper robot cleans 20 of the 30 dusty squares, somewhere new each run, in an empty room;
    a robot that is never stuck against a wall for 2 s scores more.
  - *Traffic-light town* (G2.3): drive Main Street to the school with a colour sensor and never run a red light: the
    lights change on a clock, drawn in their colour in the 2D and 3D views. Level 2 turns at a sign.
  - *Bus route* (G2.4): drive one lap of the Oval route's black line, through its checkpoints in order and close to
    the line.
  - *Drag race* (G3.1) and *Line time-trial* (G3.2): sprint and stop inside the green box; lap the Oval twice, then a
    lap of S-bends and zigzags, then one of corners and gaps, against the clock.
  - *Mini mission* (G4.3): push the red cube into the red zone and the blue cube into the blue one.
  - *Translate and beat* (G5.1) and *Shape artist* (G4.1): drive shapes that close (a square, a triangle and a hexagon,
    a star, a rosette), scored on how far the end is from the start. Shape artist's third level, a star on a mystery
    robot, is practice.
  - *Rescue line lite* (G5.3) and *Full rescue line* (G6.3): follow a line over a course of tiles to the goal tile:
    round corners first, then gaps, a T junction with its green marker, a dead end, a crossing, a cube, a speed bump and
    ramps. A tile course is judged by the RCJ referee's tile rules, and the card says when the tile judge ended a run.
  - *Treasure map* (G6.1): visit four treasures the run places on the 100 mm grid, then five in your own order, and come
    back to base.
  - *Hill climb and push* (G6.2): climb a 25 degree ramp and stop in the green zone, then with a 600 g load, then push
    a 600 g box 900 mm into the zone. The ramps and platforms are drawn in the 2D and 3D views.
  - *Shared-space service robot* (G6.4): in a hawker hall, stop square at table 3 so the cup is put in the robot's
    tray, then carry it to the return station.
  - *Weightlifter* (G7.2): choose the gear, lift a payload the program is not told to +45 degrees and hold it 2 s; 40 to
    60 g, then 140 to 160 g with the energy counted.
  - *Cruise control* (G7.3): hold 200 mm/s for 10 s with `dc()` only, then with a payload.
  - *EVN Cup mission* (G7.4): a 120 s match of six missions: the rover, the beacon and parking first, then all six, then
    all six with the cubes' colours shuffled.
  - *Blind navigator* (G8.2): with no landmarks, drive a square drawn for each run, then five waypoints, then the same
    over slippery patches with a gyro bias the program is not told.
  - *Rescue line open* (G8.4): the RCJ referee runs an 8-minute game on a 2026 practice field: field #01, then a field
    drawn for each game, then one with victims.
  - *Model match* (G9.1), practice: predict a motor's step, the free motor's and then the arm's, and write the
    prediction to the flash before the step.
  - *Arm position shoot-out* (G9.2), practice: hold an arm at five targets, bare and then with a 200 g payload, then
    with a payload clamped on or taken off once in each run, unannounced, and an angle reading that jitters.
  - *Line grand prix* (G9.3): follow a line round a flowing loop, then a loop with hairpins and an S-bend.
  - *Measure with a camera* (G10.2): a still robot's camera frames go to your PC program, which writes each disc's floor
    position; on level 2 the camera's tilt and height are not told.
  - *Tag navigator* (G10.4): visit four stations marked by ArUco tags on posts, in any order, then in the order the run
    gives. The third level, with hidden tags, is practice, as are three bench levels of the same task.
  - *Autonomous courier* (G12.1): carry a parcel from the depot to two zones and back on a known map, then with boxes
    that are not on the map, then with boxes dropped during the run and a person walking.
  - *EVN Open practice* and *EVN Open car practice* (G12.4): practice for the capstone against example requirements,
    four for the robot and five for the car: five runs, then twenty unseen starts judged on the Wilson bound, then a
    shifted start and a push.
- **G10.3's challenge has a pass rule now, with two more levels:** four loose cones to pass on the side their colour
  says, and a track drawn new for each run. As their briefs say, levels 2 and 3 stay practice until the simulator's
  camera reaches a run: no sensor sees a cone's colour yet. Its first level is now version 2. Three bench levels of the
  same task are practice.
- **The Balancer's second level** (practice): hold your place through three pushes drawn for each run.
- **Disturbance gauntlet:** Run challenge also asks for your PID program, which runs on the same draws. The card shows
  your controller's error as a ratio of the PID's (never scored), and a Run without that program cannot be handed in.
  The draws and scores are unchanged. Level 1 is now practice, as levels 2 and 3 already were.
- **Four camera scenes to practise on:** a wall board, a checkerboard on a stand, and the fields of *Measure with a
  camera* and *Tag navigator*. The printed tags are OpenCV's DICT_4X4_50 (Apache 2.0, THIRD_PARTY_NOTICES.md).

### Board view and live console
- **The user button's stop lets go at your next Board-view command.** After the button stopped a program, every motor
  command was refused until the next connect. Now the next command you start in the Board view releases the stop: a
  motor, servo or LED row, a motor's calibration, a line typed in *Send a command* or the Console view, the first move of *Set
  up drive base*. Program output, a Stop click and the Board view's own readings never release it, and a release moves
  nothing. Connecting again releases it too, and an automatic reconnect now says so. A program that caught the button's
  stop and then calls `Motor.calibrate()` gets the stop again at once, instead of failing seconds later.
- **The IMU's one-click Calibrate is level + front.** After the level calibration it asks you to lift the robot's back so
  it tips nose-down 20 to 45 degrees and hold it still about 2 s: the board's own `imu.find_front()` finds which sensor
  axis points forward and stores it with the calibration, so you no longer read the module's axes yourself. Close that
  dialog to keep the front as it is. Advanced still offers the level calibration alone and the two poses; the old
  Advanced nose-down step, which proposed the axes from the extension's own reading and needed a 60 degree tip, is gone.
- **A paused console keeps listening after a board RESET.** Its listener lost the port when the board reset and did not
  come back; it is now started again (after 1, 2 and 4 s). If it still cannot hold the port the row says so and offers
  Pause, which tries again.
- "Select board port" with no mpremote offers *Set Python path* again, and editing `evn.port` while the simulator is the
  board no longer restarts the live console.
- **Set up drive base** (the rocket button on the Motors row): pick the left and right motor ports, calibrate both, drive
  a few centimetres to find each wheel's direction, pick the wheel and type the axle track, choose the IMU; it ends with
  the `DriveBase(...)` line, copied or inserted at the cursor.
- **Start now** on the "Board is waiting for the user button" row starts `main.py` from VS Code (the board resets into
  it, as *Upload and run now* does). With the console paused, a program you start with the user button shows the status
  bar's *running* item and **Stop**.
- **Shorter hovers and dialogs.** The motor row's hover says what the row and its buttons are; the calibration figures
  are behind its **Details** link. The calibration dialogs are one sentence with the rest underneath, and the colour
  panel's footnote is one line with the exposure modes behind a disclosure.
- The colour calibration, compass map and data logger panels open in the active editor column (`evn.panels.openIn`:
  `"beside"` brings the old place back). While the data logger records or a compass / colour calibration runs, the IMU's
  find-the-front step is refused instead of leaving them unanswered.
- A data log whose name holds `\` or `:` now downloads under a safe file name, from a board or the simulator.
- **Saved simulator maps are capped at 2 MiB in all**, beside the cap of 100 maps, and the map builder refuses a save
  past it.
- **Bluetooth ports on macOS and Linux.** A port named `/dev/cu.HC-05` or holding "Bluetooth" (macOS) and `/dev/rfcomm`
  ports (Linux) are taken as the board's Bluetooth ports. The commands are now *Pair the Bluetooth module* and *Use the
  Bluetooth port for the board*. Not yet tried on a Mac or a Linux PC.
- **Updates are checked byte for byte.** The site's `latest.json` now names the SHA-256 of the extension it offers, and
  **Update** installs a download only when it has exactly that digest (it reads `latest.json` once more first if the
  copy it holds is older than the site's), so a damaged or swapped file is never installed.
- Smaller fixes: *Set up drive base* refuses a length finer than 0.1 mm instead of writing it rounded; an open colour
  calibration panel stays in the column you put it in; a motor whose Stop failed keeps its Stop button; after *Start
  now* on an older firmware the row says to flash the current one. With no board found, the status bar's hover asks
  whether the board is switched on (the red LED) and plugged in, and the IMU calibration's progress says that pausing
  the console cancels it.

### Challenge submissions
- **Re-test a submission offline, for teachers.** For a level whose run is linked to a PC program, the submission
  report has **Export re-test job**. On a separate login of a desktop PC, **EVN: Re-test jobs (offline)** runs the
  exported `.evnretest` jobs one after another, with the learner's PC program, on a PC that is offline, and writes
  each result beside its job; **EVN: Read re-test results** shows a result in the open submission report, with the
  credited score (the lower of the sealed one and the re-test's). The Python that runs the PC program is the one the
  new `evn.retestPython` setting names by its absolute path, never one found on PATH. Both commands are in every
  Command Palette; in the browser IDE the first says it needs the desktop.

### Blocks
- **A Lists category**: Blockly's list blocks, counting from 0 as Python does, and two dictionary blocks (create
  with keys and values, get a key's value; a missing key stops the program with `KeyError`).
- **A blocks file keeps its robot.** A save writes the robot a program without **set up robot** drives into the file,
  so the file keeps it if the extension's standard robot changes; the block's hover says which robot that is
  (docs/BLOCKS.md, "The robot a file drives without set up robot").

### Notebook
- **The licence texts of the notebook's packages come with the extension** (`licenses/nb/`): NumPy, SciPy, Matplotlib
  and the libraries they bundle, as THIRD_PARTY_NOTICES.md names them. The desktop download fetched the packages
  without them.
- The notebook page says that its NumPy, which runs in WebAssembly, gives `-inf`, `inf` or `nan` with no
  `RuntimeWarning`, and that a `nan` cast to `int` gives 0: check a result with `np.isfinite()`.

### Browser IDE
- Clearer wording in the port chooser, and closing the tab asks first while a Run or the REPL holds a real board's port.
- The physics engine's script is published exactly as built. The site stored it with other line ends, so it did not
  match the checksum the browser IDE's offline copy checks each file against.
- **An example opens straight from the site.** Each row of the site's *Example programs* page has *Open in the browser
  IDE*, which opens that example in the browser IDE (`ide/?example=02_motor/motor_minimal.py`). A link opens only one
  of the extension's own examples, never another file; the first visit's getting-started walkthrough then waits for
  the next visit.
- **Frame folder and Score report work in the browser IDE.** The frames come as one zip to save with the Explorer's
  *Download...*, and the `report.json` your PC program writes goes back with *Upload...*.

### Lessons
- **Engineer start, a new module on the lessons site** ([learn.coresg.tech](https://learn.coresg.tech)): twenty-two
  one-hour sessions in Python for newcomers who can already program. Measure runs, then model a motor and control it,
  steer by wheels and a gyro, and follow a line at speed.
- Offline lessons on Windows: a lessons policy folder that cannot be read is now noted in the log, and you get your own
  offline lessons instead; a sealed folder with no credential no longer stops every account's lessons.

### Documentation
- **The Examples list as it is now.** The getting-started guide's sidebar picture and its run steps, the blocks editor's
  page, Programs and the README's Motor steps show and describe the Examples list with one row per object, as the
  sidebar shows it, in place of folders.
- The guides are rewritten in shorter paragraphs, with new screenshots and module photos. Getting started shows how
  the cells' 25 A rating is worked out, and the Bluetooth page gives its defaults as the firmware has them.
- The API pages give each item's details in a list under its table, and the site's Help link opens *Reporting
  problems* in Troubleshooting.

### Firmware
- **The MPU-6500 IMU recovers faster when its own gyro calibration lands.** When the IMU's built-in calibration finishes
  while the robot is still, the firmware kept taking its old bias estimate off the gyro until two readings in a row
  agreed on the new one (about 0.75 s, up to 2 s), which put a small turn into a `Pose`'s rotation and into `heading()`.
  It now drops the old estimate at once and takes nothing off until the new one is confirmed (about 0.25 s). On the
  bench board that turn after a landing went from 0.28 to 0.11 degrees on average (16 alternating runs), `heading()`'s
  from 0.32 to 0.12. The cost: a single unsteady reading at rest can drop a good estimate for about half a second
  (on the host model, at worst 0.16 degrees of `heading()` over 25 s). Measured on one board's MPU-6500; the LSM6DSV
  is unchanged.
- **The four motor outputs now switch a quarter period apart.** Until now all four motor ports switched on at the
  same instant in every PWM period (40 microseconds at the default 25 kHz), so the battery saw the sum of their current
  steps at once. The firmware now starts the four ports' PWM a quarter period apart (ports 1 and 2, and 3 and 4,
  half a period apart), so those steps are spread out. On the bench board the loaded moves of EV3 Medium, EV3 Large and NXT motors were
  unchanged (8 alternating runs, no result worse beyond its noise, no missed motor tick); the battery reading's
  ripple showed no difference either, as its charger averages over many periods. Measured on one board.
- **`DriveBase.use_gyro(True)` armed while the robot moves no longer starts about 10 ms behind** (at 600 mm/s it ended
  about 5 mm short). A `use_gyro(True, timeout=...)` that raises no longer leaves its gyro loop to arm later, and
  `use_gyro(True)` returns at once when the gyro loop is already on for this Pose.
- **`DriveBase.drive()` with a speed near the largest float drives at the cap.** A speed so large that the wheels'
  speeds overflowed (`drive(2e38, 0)` on small wheels) sent NaN to both wheels; it now drives at the cap with the radius
  kept, as any other speed over the cap does, and a result that is still not a finite number raises `ValueError` before
  anything moves.
- Groundwork for the LSM6DSV IMU, which comes in a later release: the firmware is 496 bytes larger and behaves as
  before, and `evn.LSM6DSV` is still not there.
- `evn._encoder_phases()`, the measurement the bench's wheel check uses, returns only once its closing coast has been
  taken, so a `Motor()` straight after it is no longer refused with "command in flight: retry".

### Release gate
- `run_mpy_load.py`, the `.mpy` loader's host test, needs a POSIX host. On Windows the release gate counts it as one
  named exempt row, never a pass. It passed on Linux (Ubuntu 24.04, 28 passed, 0 failed, 6 of 6 mutants) at the files
  this release ships (the record: `docs/session/2026-11-13_int2/mpy_load_linux.md`).
- The loaded-move grader (`tools/bench/loaded_abba_grade.py`) no longer passes a set whose moves stalled: it reports
  LOADED INCOMPLETE (exit code 3), and a stalled reference is not graded.

## 0.2.77 (2026-11-12)

### Simulator
- **No more stalls while a program runs.** On some graphics (an Intel Iris Plus on Windows, through Chromium's compositor),
  the Simulator panel stopped drawing for about 0.4 s every 1 to 3 s while a program ran, in VS Code and in the browser
  IDE. The panel now redraws at the screen's own rate while a program runs or the robot has just moved, and stays idle
  otherwise; the longest frame went from about 0.4 s to under 20 ms. The robot's motion and every result are unchanged.

## 0.2.76 (2026-11-11)

### Simulator
- **`evn.ADRC`, `evn.PID` and `evn.DataLog` run the board's own code.** The simulator now runs the firmware's controller
  code and the data logger's record code, compiled to WebAssembly: `ADRC` and `DataLog`, which raised `OSError` in the
  simulator before, now work, and `ADRC`, `PID` and `DataLog` take the board's arguments, give the board's errors and settings and compute what the board computes.
  `ADRC` and `PID` work in single precision as on the board, so their outputs are float32 values. A `PID` has only the
  board's attributes (`p`, `i`, `d`, `output`, `error`, `saturated`, `restarted`); its gains are read with `settings()`.
  `DataLog` samples a `Motor`'s `angle`, `speed`, `load` and `stalled`, `evn.battery`, `evn.button` and your own `log()`
  rows after every simulated tick, and `save()` writes the board's CSV to `/data`; a log still recording is stopped and
  saved when the program ends. A sensor channel (an IMU, a colour or distance sensor, a touch array, an ADC) still raises
  `OSError` in the simulator.
- **The serial bridge.** Serial1 and Serial2 can be connected to a program on your PC (Configure robot ->
  Serial bridge): a TCP port on 127.0.0.1 that pyserial opens as `serial.serial_for_url("socket://127.0.0.1:47801")`,
  timed by the simulated wire, with the board's baud. The PC side of the camera lessons can now drive the robot.
- **`UART.repl(True)` works over the serial bridge.** What the program prints, and its traceback, go out on
  the header as on the board (`\r\n` line ends, at the wire's rate), and a Ctrl-C (`0x03`) from the PC stops the program
  with every motor coasting.
- **Each sensor has a noise stream of its own.** A colour sensor, a distance sensor, the IMU, each encoder and
  the debris now draw their noise from their own generator, seeded from the run (a practice Run draws its noise as run 1
  of seed 0, so the same program from Back to start reads close to the same values on every Run), so adding a sensor no
  longer changes another's readings. Every noisy reading differs from before, and a submission sealed before this
  version re-runs NOT VERIFIED.
- **An arm or a claw now loads its motor.** A motor turning the class robot's arm or claw carries the part's inertia and
  its weight (the default 30 g, 110 mm arm on an EV3 Medium about 1.85 times the motor's own inertia), so it speeds up,
  stops and holds as a loaded motor does. The lesson pages' figures were measured again on it.
- **Models in the 3D view.** A **Models** button (3D view only, on by default) draws the EVN board, the colour and distance
  sensors, the IMU, LEGO wheels sized to your configured diameter and turning with the motors, and the EV3 Medium, EV3 Large
  and NXT drive motors, in place of plain boxes; off draws the view as before. The wheels and motors are converted from the
  LDraw parts library (CC BY 4.0; THIRD_PARTY_NOTICES.md).
- **The RCJ referee no longer calls a lack of progress on a robot left facing back near a joint of its line.** A robot
  that turns round, or drives on tail first, and stops near a joint is not called, nor one that stops on a wrong line it
  has only turned onto: moving forward, the robot must also have been carried at least 5 mm along that line, on it, and a
  back-up can take that distance away but never add it. Before, about one stop in ten after a turn round was put back.
  Nor is a robot called facing on along the course on the small forward settle after a back-up near a junction's branch,
  or as it drives on from there. Turned round and driven back onto the tile before is still called, and now also when a
  back-up first took the sensors past the joint.
- **A program that prints in a loop no longer runs a challenge out of memory.** Only the end of a run's output is kept as
  it prints (the card and a submission keep its last 4,000 characters, as before).
- **Fixes.** The Board view's motors (`m1` to `m4`) still work after a Stop that restarts the simulation (they raised
  `NameError`); a program started while a course was still loading no longer runs twice after a restart.
- **A simulated `DriveBase` accelerates as the board's does** (written 2026-12-03: it shipped in this release unannounced).
  Straights accelerate and brake at the motors' full limit, as the firmware has since 0.2.75 (the simulator's default
  was still 75 %). `drive()` follows the board's own ramp plan: both wheels reach their speeds on the same tick, so an
  arc's start eases in as on the board instead of each wheel ramping at its own rate (`drive(300, 90)` from rest takes
  0.27 s to reach its speeds, not 0.18 s). `robot.settings(straight_acceleration=...)` sets a lower figure, as on the board.

### Course and challenges
- **Maze runner, a new challenge.** Three levels from the G3.3 module in the **Course** list, each scored, sealed
  and re-tested as the obstacle course is: one winding corridor, a dead end, and an island that a right hand on the wall
  never reaches. A plain scene joins them, *Ten-cell corridor*, the G8.3.2 corridor on real walls.
- **Maze mapper, a new challenge.** Three levels from the G8.3 module, a new 6 x 6 maze every run and always 10 runs:
  find the green exit cell on the edge and stop on it; explore a perfect maze, write `map.txt` with the motors stopped and
  come home to the start cell by a shortest path; reach the green centre of a maze with loops, map it and come home by a
  cheap route (1 a cell, 1.5 a quarter turn).
- **Precision stop (G7.1), Slalom gates (G8.1) and Ball chaser (G10.1), new challenges.** Precision stop: stop the front
  bumper 100 mm from the far wall from twenty starts, then from a moving start through a speed trap, then from starts
  turned up to 6 degrees (that level is practice until the distance sensor's doubled noise comes). Slalom gates: five
  gates in order and the finish line, then faster, then five gates placed at random for each run and written to
  `gates.json` before it. Ball chaser: touch the orange ball, then the orange ball among a red, a yellow and a brown ball
  and an orange cube;
  two bench levels of the same task write the ball's position to the flash for a stand-in camera.
- **Three more challenges, from G10.3, G9.4 and G11.4.** G10.3's: stay between two black lines, 300 mm
  apart, for two laps of a 6 m loop. Balancer: a balancing robot (a rig of its own, not the class robot) released upright at the Run.
  Disturbance gauntlet: hold a flywheel at 300 deg/s through three step loads with your own controller over `dc()`, hold
  an arm level through a payload, and one tuning across twenty drawn plants. G10.3's and the Balancer are not scored
  yet; the gauntlet's first level is scored and has a pass rule, its other two are practice.
- **A level can fix its number of runs, and the card says whether the runs pass.** The obstacle course's levels are at
  version 2: the same courses and scoring, now always 5 runs (the Runs box shows 5 and is greyed out), a submission holds
  5, and the card's line reads PASS, FAIL or NOT YET for the level, read out by a screen reader too. Submissions saved
  with version 1 still open and verify as before.
- **Your progress keeps your passes.** A PASS is kept in *My progress* on this computer: the level, when you first and
  last passed it, and your best score with its runs. **Practice** on the card runs your program again from the same
  starts and is never saved or recorded. Saving a submission notes its fingerprint and its place in your projects folder,
  with your name taken out of the file name. A progress file that has grown very large drops the one record it cannot
  keep, and says so, instead of becoming unreadable.
- **Course files can do more.** A level can hide its draws (a maze, a ball's place, the gates) until the run, draw mazes,
  two-line tracks and balls, put a fixed rig (a balancing robot, a flywheel or arm bench) in place of the robot, add step loads to
  a shaft, read each motor's energy over a run, compare two programs run by run, give an obstacle or the walls a colour of
  their own, and leave the start box unpainted.

### Lessons
- **Check this program.** A lesson can now say whether your program does what its page asks: put its `# check: <name>`
  line at the top of your program and press **Check** in the Simulator panel (or run **EVN: Check this program**). The check
  runs your program in worlds of its own, leaving the field and the board alone, and its card shows PASS or FAIL line by
  line with a hint; a check that asks you to predict takes your number first and records whether it was within the
  tolerance. A check is practice: nothing it says is a mark. The first checks are on G5.1.3, G5.1.6, G5.1.7, G5.2.2,
  G6.1.2 and G6.1.3.
- **The pages say what is now on screen.** The teacher pages of G5.1, G5.2 and O2's first sessions no longer say they
  wait on the checks or the Tools pane: they name the check by its screen and its `# check:` line, and the Tools pane's
  closing error, heading error, ruler, protractor and markers. O2.2, O2.5 and O2.6 print the same check lines.
- **Figures measured again.** The lesson pages' simulated figures were measured again on this version's
  simulator (the sensors' own noise streams, the arm and claw inertia), and the obstacle course's pages at its fixed
  5 runs. The G8.3 pages use the maze's 280 mm cells.

### Accessibility
- **The blocks editor by keyboard, with spoken block names** (in the VS Code extension and the browser IDE). This came in
  0.2.75 and was missing from its notes: blocks can be placed, moved, copied and pasted from the keyboard with Blockly's
  own keys, each block in the toolbox has a spoken name, a block's tip is Alt+J (off Ctrl+J, VS Code's Toggle Panel), the
  splitter is resized with the arrow keys, and the status line is read out. Automated checks only so far.
- **Say the robot's position** (the command *EVN: Say the robot's position*, Ctrl+Alt+P, on a Mac Cmd+Alt+P, with the
  Simulator panel active): a screen reader says the robot's x, y and heading and, on a challenge course, the nearest
  named item and its side. It is said in the panel only and never reaches your program.
- **Read aloud on the challenge and check cards.** The card's title, its PASS / FAIL line, each run and the summary are
  read with a voice built into your computer (never a voice on a server), each part outlined as it is said; Escape stops.
- **The Simulator panel's accessibility pass.** Chip text and the overlays reach the contrast target in both schemes,
  every toggle says whether it is on (and shows it with a bar, not only a colour), the course, 3D and camera views are
  named images to a screen reader, and a pane opens at its top.
- **An accessibility statement for schools.** The school trust pack's accessibility section now lists what is live (with
  the release it came in, and whether a person or only automated checks have tested it), what is planned and the known
  gaps; it is written from one status table, so it cannot claim a part that has not shipped.

### Tools / IDE
- **Offline lessons on a Windows lab: EVN: Enrol this computer for offline lessons.** An administrator (elevated) enrols a PC once;
  the folder it uses is locked to administrators and the system, and the lesson viewer on that PC reads its packs there.
- **Lesson pictures carry the licence mark.** A licensed school's lesson images are served in a version marked for its
  licence (invisible: at least 41 dB from the original); an image a page offers as a download is never marked.

### Firmware
- **`evn.Bluetooth`: an empty serial header now says so.** `Bluetooth(n)` with nothing plugged into that header used to
  open with no error and a dead port. It now raises `OSError("no Bluetooth module on serial port n")` (with `wait=False`,
  `state()` reads `'absent'`); a module in data mode opens as before.
- **`evn.Bluetooth`: switching on with the module's button held should now program it from `boot.py`.** After the board
  is switched on, `boot.py` keeps asking the module until the board has been up about 2 s, since the module is likely still
  starting; after a watchdog reboot, a reset or at the REPL it asks once, as before. The cost: after switching on,
  `boot.py`'s `Bluetooth(n)` waits until about 2 s of uptime. Both fixes are checked against a simulated module, not yet
  on a board.
- **The data logger's record code moved into a file of its own** (`hal/hal_datalog_core.inc`), shared with the
  simulator's WebAssembly build of `DataLog`. No change in behaviour is intended.
- **Known in this release:** on the EVN ALPHA 1.3 bench board, the EV3 Medium motor's steady-state speed error is
  about 2.6 deg/s on average where 0.2.75 had about 0.9 (8 alternating runs an image, every 0.2.76 run 2.0-3.4); on the
  other bench board the same motor is within its run-to-run noise (0.11 -> 0.52 deg/s). The same source with the
  memory layout unlocked matches 0.2.75 (1.29 vs 1.24 deg/s), so it comes from where the code is placed, not from a
  change to the motor control; accepted by the owner 2026-11-11 (docs/gates/0.2.76.md).

## 0.2.75 (2026-11-08)
- **Simulator challenges: reading `simtrail`'s errors no longer costs the run.** A read in a scored run is still refused, now
  with a named error, `simtrail.ReadRefused` (a `RuntimeError`): the program stops at that line and the run goes on as if
  the program had ended there, so a program that draws its path and prints `closing_error()` last keeps its points. The
  refusal is stated under the run's row.
- **Simulator: the JGA25-370 runs on the pack too, as the firmware now does.** No default 6 V cap: `settings()` reads 9000,
  `dc(100)` reaches 612 deg/s on the simulator's 7.9 V pack (636 at 8.2 V; the bench unit: 645), and the speed limit follows the voltage as on the board
  (`settings(max_voltage=6000)` gives 462; `control.limits(speed=)` sets a figure of your own). On every motor,
  `full_speed()` and 100 % now follow `settings(max_voltage=)` and a `full_speed(deg_s)` scales with the supply, as on the
  board; `max_voltage=0` reads 1 mV. `calibrate()` raises a speed limit under the motor's no-load speed to it, and `settings()`
  and `speed_unit()` refuse a replaced or closed Motor, as on the board.
- **Simulator: the RCJ referee no longer calls a lack of progress on a robot that stops or backs up on its own tile, facing
  on along the course.** A straight that
  ended 20-50 mm short of a tile's joint settled backward by a fraction of a millimetre, and the referee read that as
  backing onto a line out of sequence (5.5.1c): about one stopping place in ten lost the attempt and the robot was put
  back. A back-up now counts only over a joint the line sensors really crossed, and never over the tile's own joint ahead;
  a real reverse past the tile before is still called, at any speed, at that tile's joint rather than as the reverse
  begins. Still open: a robot facing back along the course (turned round, or driving on tail first) can be called where
  it stops near a joint of its own line.
- **`calibrate()` keeps a motor's load (ledger MC-59, the owner's ruling).** A wheel, an arm or a gear train may stay on the
  shaft: `calibrate()` keeps the record and warns (`WARNING: Motor(n): ...`, `evn.calibration(port)["warning"]`), and raises
  only when no controller could run on what it measured: no breakaway (0.80 duty, the high pulse, the ramp's top), no three
  of the four pulses within 2x, or a shaft that did not keep turning. *the four pulses disagree...* and *running friction
  far below...* are warnings now, and a pulse with no fit no longer ends the calibration. New: *running friction well above
  this motor model's*, for a clear load that used to pass in silence (a light one still does: a clean motor's friction varies
  as much). A kept record says its reason, and the model's band and the drift beside it, until the next power-up.
- **Firmware: a `DriveBase` accelerates and brakes on straights at the motors' full limit again.** The straight
  acceleration and deceleration default were 75 % of the limit, set from one robot's tyre slip on one floor (2026-09-20);
  they are the whole limit again, as the turns and speeds already were (on two EV3 Medium motors with 62.4 mm wheels,
  about 1630 mm/s^2 instead of 1230), so short moves take up to about 13 % less time on the host model. The price, also
  on the host model: the top cruise of a default straight and of `drive()` drops about 2 % on EV3 Medium and 4 % on EV3
  Large, so a straight past about 4.8 m (Medium) or 1.6 m (Large) arrives slightly later than before. A wheel that catches
  during the acceleration puts the robot up to about twice as far off its line as at 75 %; once at speed it is the same. A
  robot whose tyres slip lowers it: `robot.settings(straight_acceleration=1230)`.
- **Firmware: the JGA25-370 runs on the battery, not capped at 6 V.** Its 6 V is the seller's rating, and the cap cost up
  to about 29 % of its speed and torque on a full pack (taken off, up to 40 % more on paper; measured at 8.2 V,
  `dc(100)` 645 deg/s against 476 under the cap). Like every other library motor it now sees the battery, and its
  speed limit is its no-load speed at the voltage it runs on (about 600 deg/s on the pack; calibrated, the figure the
  record gives). `m.settings(max_voltage=6000)` holds it to the seller's rating, and the speed limit follows (462 deg/s
  uncalibrated); `control.limits(speed=)` sets a figure of your own, which a later cap no longer moves. `settings()` now
  reads 9000, `calibrate()` pulses against the pack rather than 6 V, `run_until_stalled(duty_limit=)` is a share of
  `max_voltage` so the same figure pushes harder into an end stop, and `control.limits()` reports the torque at 9 V
  (912 mNm). A custom motor's rated voltage still caps it.
- **Firmware: `DriveBase.use_gyro(True, wait=False)` and `timeout=`.** `use_gyro(True)` waits for `IMU.ready()` and raises
  `OSError` after `timeout` ms (35000 by default). With `wait=False` it returns at once: the robot drives on its wheels
  until the IMU is ready, and the gyro takes over at the first move after that, for a program that should not wait.
  By default `IMU.ready()` needs the robot at rest, so a program that never rests may never get the gyro (`use_gyro()` stays
  `False`). Turning on while moving leaves the robot about 10 ms of travel short. `wait=` and `timeout=` go with
  `use_gyro(True)` only (`TypeError` otherwise).
- **Firmware: `Motor.control.thermal()`, an opt-in, best-effort guard against holding a motor stalled at full drive**
  (GitHub #144). **Off by default**: a program turns it on per motor with `control.thermal(True)` (every `Motor(port)`
  starts with it off), and only the **CM22-2230** and the **Pololu 25D** have figures for it (`ValueError` on any other
  motor). It is an estimate, not a measurement: these motors have no published thermal data, the board measures no
  motor current or temperature, and the figures are a seller's table (CM22-2230) or a stand-in (Pololu gives no rated
  current; its maximum-efficiency current is used). On, a stall at full drive for 2 s lowers the drive to a hold that
  puts the rated current through the winding (1.58 V on the CM22, 2.10 V on the 25D) while the shaft stays stalled; the
  full drive is back 56 s (CM22) / 30 s (25D) after the shaft is freed. A `DriveBase` slows both wheels together then,
  `settings()` keeps reading your own voltage cap, and `calibrate()` is refused while derated, saying how many seconds
  are left. It never counts `dc()` under 100 %, a hold below full drive, or a shaft creeping just above the stall speed.
  `control.thermal()` reads `(on, derated, heat_ms, limit_ms, hold_mv, cool_ratio)`. `calibrate()`'s "cannot start"
  error now names its reason.
- **Firmware: `evn.UART` and `evn.Bluetooth` take a receive buffer bigger than 255 bytes** (`rxbuf=`, 256 to 16384
  bytes, opt-in). The receive buffer holds 255 bytes, which the Bluetooth module's 230400 baud fills in about 11 ms, so
  a program that waited, moved or printed for longer while data streamed in lost bytes (`overflow()` counted them), and
  `rxbuf=` above 255 was refused. Now `UART(1, rxbuf=2048)` or `Bluetooth(2, rxbuf=2048)` takes a buffer of that size
  from the program's memory, given back by `deinit()` / `close()` and at every soft reset (a Run from the editor,
  Ctrl-D); without `rxbuf=` the buffer stays 255 bytes and uses none of it ([UART](docs/API_SYSTEM.md)).
- **Firmware: `evn.set_stop_button(None)` also turns off the 2 s hold-to-reboot.** A program that reads the user button
  could not see a hold of 2 s: the board restarted. Now, while a program has the stop off, the button is only its
  input; Ctrl-C, the program's end, or switching the board off and on with the button held (main.py skipped) get you
  back. With the stop on - the default - holding the button 2 s still restarts the board.
- **Firmware: an IMU with a stored calibration starts from it in raw mode too.** With a record from `IMU.calibrate()`,
  `dmp(False)` and `dmp(gyro_cal=False)` start from it: `heading()` integrates from the first reading, and `ready()`
  comes once the orientation agrees, even with a motor driving. `heading_confidence()` reads 0.5 on the stored bias; in raw mode
  it reads 1 once the automatic average has measured it at the first rest (`dmp(True, gyro_cal=False)` stays at 0.5, as before). A stored calibration that does not fit the module is
  refused at the first rest, and the start falls back to the average. Without one nothing changes.
- **Firmware: `Pose.settings()` takes the filter's noise figures** (`gyro_noise`, `compass_noise`, `accel_noise`,
  `lateral_noise`, `gyro_bias_walk`, `accel_bias_walk`), live, range-checked all or nothing, not stored; the new
  `Pose.noise()` returns them, and `settings()` still returns `(wheel_diameter, axle_track)`. The defaults are unchanged.
- **Simulator: a move draws as it runs.** `straight()`, `turn()`, `curve()`, `run_angle()`, `run_target()` and every other
  call that waits for a condition drew nothing until it ended; the robot jumped to its end state. They now draw as
  smoothly as `wait()` does. Nothing simulated changes.
- **Simulator: fewer false illegal starts for a robot of the full 250 x 250 mm.** On the WRO courses a robot that exactly
  fills the start area is no longer marked "not completely inside the start area" or "larger than 250 x 250 x 250 mm" from
  rounding or a few micrometres of engine error. An arm that sags or falls before the Run can still move the robot out,
  as on a real table. A robot more than 0.005 mm outside the area is still marked.
- **Simulator: the WRO RoboMission courses are in everyone's Course list** (docs/SIMULATOR.md, "WRO RoboMission").
  WRO RoboMission Junior 2026, Elementary 2026 and Senior 2026 are listed for every user; the hidden developer setting
  is no longer needed for them (0.2.72 to 0.2.74 listed Junior in developer mode only).
- **Simulator: WRO RoboMission Senior 2026** (docs/SIMULATOR.md, "WRO RoboMission Senior 2026"). A new course, after
  Elementary in the Course list: WRO's Senior game of 2026, "Mosaic Masters", on the same table - its own mat (load
  WRO's Senior mat PDF; a schematic until then), WRO's 3D-printed mosaic frame fixed in the middle with a pattern paper
  under it, and the 71 game objects (three tools, 24 mosaic tiles, 40 cement elements and four barriers with their
  balls) as the EVN owner's LEGO models of WRO's building instructions, solid bodies of the physics engine as on
  Junior, and a WRO referee that scores the 2-minute run by the Senior scoring sheet (233 points). The pattern paper and
  the cement elements' places are drawn from the seed (**Randomise**), and the cement starts in random piles as the
  rules allow (about five a field, flat, at most two high); a tile set over an opening slides into it down
  the frame's funnel. More than 6 motors marks an illegal start; cameras are allowed. A knock can unseat a barrier's
  ball, and the barrier is then damaged. Not modelled: a wheel climbing the frame or a game object (the robot stops at
  the frame's edge); studs hold by friction only (no clutch); a starting pile is never taller than two or leaning, where a real
  referee's may be; nothing breaks. Not affiliated with or endorsed by the
  World Robot Olympiad Association.
- **Simulator: WRO RoboMission Elementary 2026** (docs/SIMULATOR.md, "WRO RoboMission Elementary 2026"). A new course,
  beside Junior in the Course list: WRO's Elementary game of 2026,
  "Robot Rockstars", on the same table - its own mat (load WRO's Elementary mat PDF; a schematic until then), the 16
  game objects (two cables, the guitar, the keyboard, the congas, the microphone, six notes, the clef, the amplifier
  and two speakers) as the EVN owner's LEGO models of WRO's building instructions, solid bodies of the physics engine
  as on Junior, and a WRO referee that scores the 2-minute run by the Elementary scoring sheet (255 points). The robot
  starts facing left, into the field; four of the notes are shuffled from the seed (**Randomise**); more than 4
  motors or any camera marks an illegal start. The amplifier's knob is a separate part: knocked off its pin, the
  amplifier is damaged and its bonus is lost. Not modelled: a wheel climbing a game object; studs and pins hold by
  friction only (no clutch). The referee card's notes now name each course's own sheet. Not affiliated with or
  endorsed by the World Robot Olympiad Association.
- **Simulator, WRO Junior 2026: "touching" read as on Elementary and Senior, "upright" as on Elementary** (docs/SIMULATOR.md,
  "WRO RoboMission"). The three rule books print the same "touching" sentence, and Junior now reads it the same way: an
  object is judged by what of it touches the mat, whatever else it rests on. And "upright" now means what WRO's answer on
  Elementary's microphone says, on visitors, artefacts and red towers: partly lifted is not upright. Scores change in these states only.
  - *Up.* A visitor, red tower or artefact touching its area while resting partly on another object or on the robot now
    scores as its part on the mat reads (0.2.74: 0). If that lean tilts it more than about 1 degree it is not upright: a
    visitor or artefact takes the lower 5, a red tower still 0.
  - *Down.* A dirt particle touching the cobblestone while resting partly on something loses its 2 points; a barrier or
    the parrot touching the mat outside the grey areas that way counts as moved and loses its 10 (0.2.74: both scored).
    A visitor, artefact or red tower on the mat but tilted more than about 1 degree, one edge lifted by the claw or the
    object leaning against the robot when the run ends, is no longer upright: a visitor 10 to 5, an artefact 15 to 5, a red
    tower 15 or 10 to 0. An object standing flat keeps its score, so back the robot off a tall object before the run ends.
  - *1 mm.* An object up to 1 mm above the mat counts as touching it, as on Elementary, so one carried on a robot part
    that low now scores (0.2.74: 0, "held"). An object lifted clear of the mat, more than 1 mm, still scores 0 in missions
    3.1-3.3, and dirt, a barrier or the parrot lifted clear score as before.
  - Yellow towers are unchanged.
- **Simulator, WRO Junior 2026: the default floor is drawn as printed.** Before you load the mat, the schematic now
  shows every printed mark as Elementary's does: the four grey squares and the two sponsor panels (markings that score
  nothing), the barrier symbols, the broken-tower symbols in the yellow squares, the cards under the tower starts, the
  museum's facade, the grey stone under the targets and the excavation site's dirt. A colour sensor reads them as it would on the real mat. Scoring is
  unchanged.
- **Simulator, WRO Junior 2026: the artefacts stand the right way round** (fixed; 0.2.74 had them turned 90
  degrees). Each artefact's two handles now stick out along the excavation site's row, parallel to the field's long
  edge, as in the rules' photo of the field, so a claw coming from the field meets the handles. The drawing and the
  physics body are the same model, so both are turned. The other game objects are unchanged.
- **SciPy in the notebook (NOTEBOOK_DESIGN.md NB-7).** SciPy 1.14.1 and OpenBLAS 0.3.26 (Pyodide 0.28.3's own builds,
  each checked against the lock's sha256) join NumPy and Matplotlib: in the browser IDE, loaded per import, and on the
  desktop in the first-use download, now **Install NumPy, SciPy and Matplotlib (30.0 MB)** (21 files; it was 14.8 MB).
  Their licences (SciPy's, the code it bundles, OpenBLAS's and its LAPACK's) are in `licenses/nb/` and
  THIRD_PARTY_NOTICES.md. `test_notebook_packages.js` runs one cell per sampled lesson against a known answer, each
  with a mutant (a wrong known answer fails): `curve_fit`, `lfilter`, `expm` / `cont2discrete`, `solve_discrete_are`,
  `solve_ivp`, `bode`, `distance_transform_edt` / `cKDTree`.
- **Known in this release:** one `stalled()` call after a pause (cold) is about 2 us slower than in 0.2.74 on the motor
  board with the JGA25-370 and CHR-GM16 (46.12 -> 48.12 us, +4 %, 8 alternating runs an image; accepted by the owner
  2026-11-07). The same image on the drive-base board makes that call 14 % faster (57.00 -> 48.75 us, 4 alternating runs
  an image). Both boards now read about 48 us; 0.2.74 read 46 on one and 57 on the other.

## 0.2.74 (2026-11-04)
- **Simulator: the WRO RoboMission Junior 2026 course runs on a physics engine** (docs/SIMULATOR.md, "WRO
  RoboMission"; still in developer mode only). The game objects are now the EVN owner's LEGO models of WRO's
  building instructions, brick by brick, and they are solid bodies of the Jolt Physics engine: the robot pushes them,
  a claw grips, lifts and sets them down, they stack, slide and tip over, and the colour and distance sensors read
  them where they lie, tipped ones included. An object that is not upright scores as the scoring sheet says (a toppled
  red tower scores nothing). The engine is loaded only when this course is picked; the other courses are unchanged.
- **Simulator, WRO Junior 2026: two red towers in one red target area score once** (WRO's Q&A of 2026-06-17): the
  referee counts the better tower in each target area (15 completely, 10 partly); the other reads "target taken".
- **NumPy and Matplotlib on the desktop notebook: a first-use download (NOTEBOOK_DESIGN.md NB-6, OQ 88 ruled (c)).**
  The VSIX still carries no notebook package; it now carries their list, the tracked `media/nb/nb-packages.json` (a
  few KB; `npm run package` needs no wheel cache), and `prepublish.js` refuses a package without it or with one off the
  lock. The first time a cell imports one, the cell stops with one line
  naming what is missing, and a prompt like *Install mpremote*'s offers **Install NumPy and Matplotlib (14.8 MB)** or
  **Cancel**; **EVN: Install notebook packages** does the same from the palette. The 19 files come from the site's
  browser-IDE copy (`<evn.docsUrl>/ide/extensions/evn-alpha/media/pyodide/`, https or a local host only; a redirect is followed only on that
  origin, so another host is never contacted) into `globalStorageUri/nb-packages/pyodide-<version>/`, one install at a time (a lock file; a second window is
  told another is installing), through the window's own staging folder: each file must match the
  list's size and sha256 (the list itself must match the shipped, pinned lock), a mismatch is fetched once more and
  then refused, a cut download resumes with a Range request next time, and the set is moved into place only when
  whole, so a kernel never sees a partial set. Cancel (at the prompt or during the download) keeps nothing. No
  request is made before the click. The site's `nb-packages.json` is read first: a site on another Pyodide gives one
  line and fetches nothing; packages left from another Pyodide give the kernel's "for Pyodide X; this extension needs
  Y" line and go after the new install. Offline, or a stall (30 s without data), ends with one line, never a hang.
  After the install a **Restart Python** button restarts the notebook's kernel. Tested by `scripts/nb6_install_rows.js`
  (a local stand-in site, with three mutants) from `test_notebook.js`, and the real wheels installed and loaded offline
  in `test_notebook_packages.js`.
- **A hint under the commonest errors.** When a program you run stops with an error, on the board or in the
  simulator, the terminal adds one line that starts `Hint:`, naming the line and where to look, for example
  `Hint: Line 3: look at 'prnt' here and where it first appears above.` It never says what the error means. A
  program you stop gets none. The setting `evn.python.errorHints` (`on` / `off`) turns hints off. A challenge run's
  result shows none yet.
- **Autocomplete in the browser IDE (and wherever Pylance does not run).** Typing `evn.` offers every name of the
  module, `m1.` (with `m1 = Motor(1)`) exactly the motor's methods and properties, and a call (`m1.run_angle(`) shows
  its parameters with their types and defaults, the current one highlighted, and the first paragraph of its
  documentation - from the same stub as the hover. Nothing is offered inside a string or a comment. The setting
  `evn.python.completion` follows the hover's rule: `auto` (default) answers only where no Pylance / Pyright /
  BasedPyright serves the file with the stubs (so a Pylance user never sees two lists), `always`, `off`. *EVN: Check
  Python setup* says which applies. Tested by `scripts/test_completion.js` (with mutants) and a `test_web.js` row in
  the browser IDE (A11Y_DESIGN.md §4.6, A6).
- **Hovers and completion follow where a name is bound.** A name is taken for an `evn` object only by its last
  assignment before the cursor: after `m1 = 3`, `m1` is no longer a `Motor`; a function's parameter hides an outer name
  inside that function only; `Motor = 3`, `def Motor` or `evn = 3` hides the import. In a notebook, a cell sees the
  imports and objects of the Python cells above it. A dot that starts a continuation line inside brackets is followed
  too.
- **The notebook's ways in (NOTEBOOK_DESIGN.md NB-5).** EVN: New notebook (`EVN Projects/Notebooks/Notebook.ipynb`, its
  first cell reading the newest log through `evn_nb.data()`); Open in notebook on a CSV from the data viewer's page, the
  Explorer's context menu and the Board view's download prompt (the same CSV reopens the same notebook; a CSV outside
  the projects folder is copied into `Data/` first, never over a file); Check this cell (runs a cell's
  `metadata.evn.check` through the check runner CHK will register; until then it says the check cannot run yet); Show
  data table (a figure output's `evn_table`, also from a saved and reopened file). A figure's alt text and table are
  now saved in the `.ipynb`: VS Code's ipynb serializer kept only an output's `metadata.metadata`, and dropped them. The
  user page is `docs/NOTEBOOK.md`.
- **Extension updates on a slow link no longer fail after 2 minutes.** The update download used to be cut off 120 s
  after it started, so a large update over a busy school connection could fail. It is still never stopped in its first
  2 minutes; after that it stops only when no data arrives for 30 s, or when it takes longer than its size allows at
  64 kB/s (at most 30 minutes). The notification shows how much has arrived and has a **Cancel** button.
  **Release rule (NB-0):** these limits act only when the *installed* extension downloads the next update, so this
  change must ship in a published release **before** any release that grows the VSIX (the notebook's packages,
  NOTEBOOK_DESIGN.md NB-3 to NB-5).

- **Firmware: the first getter call after a pause (cold) is fast again** (0.2.73's known issue). 0.2.73's new gyro-bias
  average grew the `IMU`'s motion-tracking code and moved it in the flash cache, so a getter called after a pause cost
  3 to 21 % more than in 0.2.72. The average now runs as a function of its own and the tracking code keeps its place:
  every cold getter measured is faster than in 0.2.73 (alternating runs against 0.2.73). On the motor board all 18,
  by 4 to 14 us (`done()` 41.5 -> 35.8 us, `stalled()` 54.5 -> 47.0 us, `db.stalled()` 52.8 -> 45.0 us, `db.done()`
  115.5 -> 101.5 us); on the drive-base board all 19, by 3 to 11 us (`done()` 48.6 -> 44.5 us, `db.stalled()` 66.9 ->
  58.0 us, `db.done()` 132.8 -> 121.8 us). Every getter called in a loop (hot) is as fast as in 0.2.73.
- **Firmware: an `IMU` mounted on its side settles from the first reading:** `ready()` comes about 0.7 s after the
  `IMU()` call instead of about 4 s. On such a mount `heading()`, a `Pose` and `DriveBase.use_gyro(True)` need `axes()`
  naming the face that is up (as before): without it `heading()` does not follow turns about the vertical from the
  first packet (0.2.73 hid that for its first ~4 s), a tilt about the body's z axis goes into it 1:1 and a turn past
  ±90° steps it by ~180°, and a `Pose` turns about a horizontal axis. On such a mount `screen_orientation()` now
  reports in the frame turned up from that side, so a level side mount reports no orientation until it tilts. A robot
  held on its side when `IMU()` starts and then put down level now starts 90° off and waits for the attitude to settle
  (it used to start right). A vibrating surface (a running 3D printer on the same table) delays `ready()`, which waits
  for 250 ms of stillness (unchanged, now documented)
  ([heading and motion](docs/API_SENSORS.md#heading-and-motion-heading-reset_heading)).
- **Known in this release:** W1 is partly fixed (0.2.73): one huge integer power, product, division or conversion
  runs up to about 30 s without rebooting the board, but printing or `str()` of a huge number such as `3**100000` still
  runs past that and reboots it about 33 s after the line began, and any other single operation that runs 3 s without
  reaching a wait (a search in a very long string, a regular expression that backtracks without end) still trips the
  3 s watchdog: the motors coast and `evn.reset_cause()` returns `"watchdog"`. The CHR-GM16-030PA 9V 1:63 settles
  1.3 ms later than on 0.2.69 (0.2.70's known issue). On the drive-base test robot (56 mm wheels) the `DriveBase`
  defaults ask about 1 400 wheel °/s; its loaded wheels reach about 850, so a default turn or straight cannot follow its
  profile. A HiTechnic Color V2 times out about 2 reads in 800 at 300 kHz; a `VL53L1X` read blocks about 3.8 s after
  the sensor is unplugged with several devices open. 0.2.67's known issues against 0.2.66 were not measured again (a
  `DriveBase` with different acceleration and deceleration limits caps both by the larger one; `DriveBase.hold()`'s
  3-5° oscillation in up to about 1 in 9 holds; `imu.acceleration` +28 % against 0.2.62; USB output dropped after
  500 ms without a host read; auto exposure benched on the `ColorSensor` only; `imu.calibrate_gyro()` under a `Pose`
  +4.3 %). An update straight from 0.2.70 may still say "No Servers" once (0.2.70's own code runs it); the Download
  button works. 0.2.72's single getter costs against 0.2.71 (below) were not measured again.
  `Display.ports()` can name an `LSM6DSV` on a port (it identifies the chip by its ID), while the `LSM6DSV` class is not
  in this release: `evn.LSM6DSV` raises `AttributeError`. An EV3 Medium overshoots a loaded move's target by 0.73° on average, 0.3° more than on 0.2.62 and within run-to-run noise of 0.2.73 (accepted by the owner). This release was gated on the drive-base board alone: the JGA25-370 and the CHR-GM16-030PA were not measured against 0.2.73.

## 0.2.73 (2026-10-31)
- **Firmware: one huge integer calculation of up to about 30 s no longer reboots the board** (W1, a known issue since 0.2.69). The 3 s hardware watchdog was fed only between Python steps and in waits, so one calculation such as `3**100000` (about 4 s) rebooted the board. A huge integer's power, product or division, and its conversion to or from text, are now fed while they run, for at most 30 s from the start: one still running then is taken as a frozen board, and the watchdog reboots it about 3 s later, as before. **Printing a huge number still reboots the board:** turning it into text is far slower than computing it (the conversion goes over the whole number once for every digit it writes), so `print(3**100000)`, `str(3**100000)`, or typing `3**100000` at the REPL (which prints the result) runs past 30 s and the board reboots about 33 s after the line began; compute with the number and print a part of it (`x % 10**20`), or print a smaller one. A frozen board still reboots 3 s after its last Python step; other single operations over 3 s without a wait (a search in a very long string, a regular expression that backtracks without end) still reboot it. While such a calculation runs the board does not answer the console; Ctrl-C, the extension's Stop and the end of the program take effect when it ends (a motor move already running goes on until then), and the user button still coasts the motors at once. Host-checked (`tools/host_tests/run_longop.py`: the feed, and a hang that still trips, with mutants of a feed that never stops and one that never starts).
- **Firmware: a Run from the editor keeps the slow-starting sensors warm** (GitHub #120, PERF-15). Every Run (and
  Ctrl-D) starts with a soft reset, which used to switch every sensor off, so a program with an `IMU` reloaded its DMP
  (about half a second), waited about a second more for `ready()` and lost the gyro calibration the IMU learns after
  8-25 s of stillness, at every Run. Now the soft reset is the button run's boundary for the `IMU`, `VL53L1X`,
  `HuskyLens` and the colour sensors (`ColorSensor`, `TCS3430`, the HiTechnic colour sensors): the program's Python
  objects still go, but a running sensor is kept ready - doing nothing, so a program that never opens it pays nothing -
  and the next program's constructor takes it over at once, in exactly the state a first start gives it (the default
  settings, the port's stored calibration; an `IMU` at `heading()` 0), only sooner: an `IMU` without the DMP reload or
  the wait for `ready()`, and with the gyro calibration it has learnt kept. A sensor the last program re-configured, one that
  was unplugged or swapped, and one no program used through a whole run start from scratch; `close()` still switches a
  sensor off. The editor's own stop and console keep the sensors ready too. Every other device starts fresh, and the motors coast at every program's end as before.
  [What a button run keeps](docs/MAIN_PY.md#what-a-button-run-keeps).
- **Firmware: the `IMU`'s own gyro-bias average in raw mode and with `dmp(True, gyro_cal=False)` is dropped when the
  robot moves or a motor drives** (GitHub #280). In these two modes the driver averages a second of readings by itself
  after 1 s still, and `ready()` turns `True` when it lands. A motion during that second (a motor started, the robot
  bumped) went into the bias. Now the average stops and starts again from nothing as soon as `stationary()` turns
  `False` or a motor drives (`run()` at any speed, `run(0)` and `DriveBase.drive(0, 0)` included, `dc()`, a
  `track_target()` whose shaft moves; a motor holding, braked or coasting does not count), and it does not start while
  a motor drives. So `ready()` comes about 2.5-3 s after the motors stop (2.4-3.2 s measured on the bench board), and
  a program whose motor drives from start to end never reaches it in these modes; `calibrate_gyro(n)` still averages
  on request, motors or not. The default DMP mode (the DMP's own gyro calibration) is unchanged
  ([heading and motion](docs/API_SENSORS.md#heading-and-motion-heading-reset_heading)).
- **Firmware: the older PID motor law is gone, and `control.pid()`, `control.evn()` and `control.law()` with it**
  (GitHub #139). Since September 2026 every motor has run the self-calibrated ADRC law by default; the PID law was still in the
  firmware, chosen with `control.law("pid")`, and `control.pid()` / `control.evn()` set gains that only it read - on the
  default law they were accepted and ignored. `control.law()` is removed as well: with one law left it could only
  answer "adrc". Now every motor runs the
  ADRC law: what replaces them is `calibrate()`
  (it measures the motor on its port and stores the result), `control.limits()` (speed, acceleration, torque) and
  `settings(max_voltage=...)`. A program that calls one of the three gets `AttributeError`: delete the line. A blocks
  program with the "use ADRC / PID control" block still opens; the block is no longer in the toolbox and does nothing
  (its line in the Python is `pass` with a comment, so it is valid inside an `if` or a loop too), so delete it too.
  A comment block that is the only block inside an `if`, a loop or a function now also makes a `pass` line, so that
  program runs instead of stopping with an `IndentationError`. The firmware is smaller, and each motor's 1 ms control step
  does less work.
- **Known in this release:** W1 is partly fixed (above): one huge integer power, product, division or conversion now
  runs up to about 30 s without rebooting the board, but printing or `str()` of a huge number such as `3**100000` still
  runs past that and reboots it about 33 s after the line began, and any other single operation that runs 3 s without
  reaching a wait (a search in a very long string, a regular expression that backtracks without end) still trips the
  3 s watchdog: the motors coast and `evn.reset_cause()` returns `"watchdog"`. The CHR-GM16-030PA 9V 1:63 settles
  1.3 ms later than on 0.2.69 (0.2.70's known issue). On the drive-base test robot (56 mm wheels) the `DriveBase`
  defaults ask about 1 400 wheel °/s; its loaded wheels reach about 850, so a default turn or straight cannot follow its
  profile. A HiTechnic Color V2 times out about 2 reads in 800 at 300 kHz; a `VL53L1X` read blocks about 3.8 s after
  the sensor is unplugged with several devices open. 0.2.67's known issues against 0.2.66 were not measured again (a
  `DriveBase` with different acceleration and deceleration limits caps both by the larger one; `DriveBase.hold()`'s
  3-5° oscillation in up to about 1 in 9 holds; `imu.acceleration` +28 % against 0.2.62; USB output dropped after
  500 ms without a host read; auto exposure benched on the `ColorSensor` only; `imu.calibrate_gyro()` under a `Pose`
  +4.3 %). An update straight from 0.2.70 may still say "No Servers" once (0.2.70's own code runs it); the Download
  button works. 0.2.72's single getter costs against 0.2.71 (below) were not measured again.
  `Display.ports()` can name an `LSM6DSV` on a port (it identifies the chip by its ID), while the `LSM6DSV` class is not
  in this release: `evn.LSM6DSV` raises `AttributeError`. The first getter call after a pause (cold) is slower than in 0.2.72 (accepted by the owner 2026-10-31; 8 alternating runs an image): on the drive-base board 11 getters +3 to +10 % (`pose.position()` 90 -> 99 us, `stalled()` 56 -> 62 us, `db.done()` 125 -> 132 us, `done()` 45 -> 49 us, `control.stalled()`, `angle()`, `imu.acceleration()` / `tilt()`, `pose.heading()` / `state()`, `db.state()`), on the motor board 18 getters +3 to +21 % (`done()` 35 -> 43 us, `db.stalled()` 45 -> 53 us, `stalled()` +17 %, `control.stalled()` +15 %); every getter called in a loop (hot) is as fast as in 0.2.72, and so are the drive-base poll, the busy loop, the Pose and the compass loops. The firmware's own build date reads 2026-11-01 (`os.uname()`, the boot banner): it was built and gated for a Sunday publish and released a day early, unchanged.

## 0.2.72 (2026-10-30)
- **Simulator: challenges.** Three new courses, *Obstacle course* Levels 1 to 3: get the robot from the blue start box into the green goal, around red obstacles. On a challenge course the panel's header has **Runs** (1 to 20) and **Run challenge**: your program runs that many times, each from a start moved and turned a little at random, and every run is scored (50 at the goal, up to 40 for speed against the level's par time, 10 more if it touched nothing; the score is the mean, so reliability counts as much as speed). Runs are fast and exactly repeatable: the same program, robot and start give the same result on any computer. **Try** on a run puts the robot at its start. **Save submission…** seals your program, robot and results for your teacher's code and EVN as a `.evnsub` file; teachers make their key with **EVN: Make a teacher key**, and **EVN: Open a challenge submission** re-runs a submission and says whether it is verified ([Simulator](docs/SIMULATOR.md#challenges)).
- **Lessons: EVN: Open lessons.** The new command opens the EVN lessons site ([learn.coresg.tech](https://learn.coresg.tech)) in your browser. If the licence key you entered for the simulator unlocks the lessons, you are signed in; otherwise you see the site's sign-in page and its free preview. The key is never put in a link: the extension trades it with the site for a one-time sign-in address that lasts two minutes. A key may unlock the simulator, the lessons or both, and is signed in on a limited number of devices at once; the site's *Account* page lists them and signs one out. The site's address is the `evn.lessonsUrl` setting (https only) ([Simulator](docs/SIMULATOR.md#lessons)).
- **Firmware: `imu.find_front()` - the IMU's front axis from one nose-down tip** (GitHub #63). Gravity cannot tell forward on a level robot, so `calibrate()` finds the top axis and kept the front where it could. After `calibrate()` on a level surface, `find_front()` waits while you lift the robot's back so it tips nose-down 20 to 45 degrees and hold it still about 2 s, then picks the sensor axis pointing forward (sign included), puts it into `axes()` and stores it with the port's calibration (while a motor drives, it is in force at once and written to the flash by the next `calibration()` once no motor drives; a power-off before that loses it); it returns that axis. A slow lift is waited out: it answers only once the robot holds still. It refuses in plain words a tip under 20 degrees ("tip it further"), a diagonal one ("tip it nose-down, not sideways"), one over 60 degrees (the top axis in force is not up: calibrate first), or no still tip within 30 s. A tip straight sideways or nose-up cannot be told apart by gravity and names that side. Blocks: **calibrate IMU** has a *front: tip it nose-down* choice. The Board view's one-click *level + front* comes later.
- **Firmware: `Motor.calibrate()` returns once its record is in flash** (a known issue since 0.2.70: it returned
  up to about 0.1 s before the write, so switching the board off straight after it could lose the calibration). The wait
  adds up to about 0.15 s (often none), none on a port whose call already waits for the shaft's rest (the Pololu 25D). With another
  motor driving, the flash is not written (as before): the call returns 0.25 s after the run with the result in
  force and prints `WARNING: Motor(n): calibration in force, not stored yet: ...`; the record is written once every
  motor has stopped (`evn.calibration(port)["stored"]`). A failed write prints a warning too (before: silent).
- **Firmware: a `DistanceSensor` (VL53L0X) left mid-setup recovers without a power cycle.** The chip's setup steps
  switch it to other register pages or hold it in reset for a moment; one failed I2C transaction there, or the program
  ending (or `close()`) in the middle, used to leave it so, and it then answered with the wrong ID - `lost`, or
  `OSError: no VL53L0X on port n` - until the board was switched off and on (seen on a bench board: an untouched sensor
  went `lost` under the port map, then read 0x3F where its ID belongs). The driver now remembers a port it left
  mid-setup and puts the chip back with ST's own register writes before it reads the ID again (at the close, at the
  next re-try, at the next `DistanceSensor(n)`); a chip it has just released from reset gets about 1 ms to boot before
  anything is sent to it. On a bench board a test script made those writes to a real sensor left in each state its
  setup can leave (another register page, the private access, the memory read, held in reset): each time the sensor
  answered with its ID again within 1 ms, no power cycle. One of those states reads 0x3F at the place the bench
  board's sensor did: the sensor left in the private access on page 1. The firmware with this fix then ran 600 s on
  a bench board with a `DistanceSensor` open, and the sensor never went `lost`, so the firmware's own recovery was not
  exercised there. A port it did not leave so is never written before its ID is read; one it did is never written
  while a `ColorSensor` or a `VL53L1X` is open on it, nor when a colour sensor answers there; and neither the OLED port map (`Display.ports()`)
  nor `VL53L1X(n)` sends such a port the VL53L1X ID probe (to this chip a register write). The memory of such a port
  lasts until the board resets: after `machine.reset()`, the reset button or a firmware update (the sensor still
  powered), a chip left mid-setup still needs the power cycle.
- **The LSM6DSV comes in a later release.** `evn.LSM6DSV(port)` (the ST LSM6DSV gyro and accelerometer with its own sensor fusion), the QMC6309 compass behind it, a `Pose` / `DriveBase` that follow it, its blocks and examples are not in this release: the firmware is built without them, so programs on the MPU-6500 `IMU` keep their speed. They ship once they cost those programs nothing.
- **Firmware: the OLED start picture** (held since 0.2.70). A `Display(port)` opens with the EVN mark (the N of the EVN site's icon) in the middle of the panel, and keeps it until the program draws: the first call that draws on the screen (`write()`, `print()`, `pixel()`, `clear()`, ...) blanks the screen first, then draws (a bare newline, or a pixel off the panel, draws nothing and keeps it); `contrast()`, `flip()`, `invert()`, `on()`, `off()` and `scroll()` keep it. `splash()` shows the mark again, and the next drawing call blanks it the same way. `mirror(True)` keeps the mark until the first printable character is mirrored.
- **Firmware: `Display.ports(True)`, a live map of the 16 I2C ports** (held since 0.2.70; docs/API_DISPLAYS.md, "Port map"). The screen shows ports 1-8 down the left and 9-16 down the right in a small 4x6 font: a plain number for an empty port, a boxed one for a port where a device answers, with the name of a known device (`?` for one the firmware does not know) or, for a device your program has open, its newest reading, live (`123 mm`, `h 271`, `C 1234`, ...). The firmware identifies one port every 0.1 s by its ID register (all 16 in 1.6 s), never a port a program has open or uses through `evn.I2C`, and never waits. Reading an ID register writes the register's number first, so a chip that is not an EVN device but answers at an address an EVN device uses receives those bytes about every 1.6 s while the map is on: one byte at 0x01, 0x0D, 0x1E, 0x39, 0x5A-0x5D, 0x68-0x6B and 0x76-0x77; two (0x02, then 0x03) at 0x48-0x4B; and at 0x29 up to four in three writes (0xC0, 0x92, then 0x01 0x0F, which writes 0x0F into register 0x01 of a chip with 8-bit registers). A port expander such as a PCF8574A takes them as data. The map owns the screen (it repaints every 0.2 s); while it is on, a busy loop runs about 2-2.5 % slower (measured on one board on a test build); off, it costs nothing. `ports(False)`, `close()` or a soft reset ends it. Example: `13_display/display_complete.py`.
- **Firmware: `Display.set_font('small')`** - `draw_text()` in the 4x6 Tom Thumb font (4 pixels a character, 6 rows), as the EV3 screen's `set_font()`; `'normal'` (8x8) is the default and comes back with a new `Display(port)` or a soft reset. `write()`, `label()`, `data()`, `text()`, `print()` and the mirror stay 8x8.
- **Firmware: less work on the main core between your program's steps and in the `Motor` / `DriveBase` getters.** The interpreter checks whether the board's service poll is due before calling it (it is called about one time in eight, at the same moments as before), and the most used getters (`Motor.angle()` and `done()`, the drive base's `distance()`, `angle()`, `state()` and `done()`) use divisors and limits worked out once, with the same results to the last bit for the same encoder reading (`db.state()` now takes its distance and angle from one reading). What this changes in your program's speed against 0.2.71 is measured by this release's release check, and its numbers are recorded with it (`docs/gates/0.2.72.md` in the EVN repository).
- **Simulator: an RCJ ramp scores 10 for each inclined tile by default** (docs/SIMULATOR.md, "The referee"; rules 3.7.4).
  The referee's ramp setting now starts at *per tile*: a ramp two tiles long scores 20, not 10, so a run up a
  long ramp scores more than before. The 2026 rules score per ramp tile (the 2025 rules already did in 3.7.4; the 2026
  final removed the leftover once-a-ramp sentence from 5.6.1). *ramp: per ramp* in the referee's settings keeps the
  old way (10 once a ramp).
- **Simulator: a WRO drive base preset in the configurator** (docs/SIMULATOR.md, "The WRO drive base preset").
  **Preset: WRO drive base** writes the EVN owner's competition drive base into the form - two EV3 Medium wheels on
  ports 3 (mirrored) and 2, 62.6 mm wheels 176.7 mm apart, its body and rollers - measured from its LDraw model; your
  sensors and other hardware stay, and **Apply** uses it on any course.
- **Simulator: dragging or turning a tile no longer deletes the tiles it would lie on.** In the map builder, a tile
  dragged onto another tile (with no bridge's clearance between them) goes back where it was, and a turn that would
  lay it on another tile is not made; the builder says why and how to replace that tile (pick this one in the list and
  put it on the cell). Before, the other tile was removed with no undo. Putting a tile on a cell still replaces what
  is there.
- **Simulator: custom tiles, ink drawn over ink.** An arc drawn again over an arc on the same circle (twice, either
  way round, or part of it) is one line, as a redrawn straight already was; before, the tile had no route or one
  that folded back, with no warning. Ink drawn beside a line's centre (two lines a few mm apart, their ink
  overlapping) is warned "ink drawn over ink" in the tile editor and the map.
- **Simulator: a tile's Height no longer deletes the tile under it.** In the map builder, a Height that would leave a
  tile less than a bridge's 225 mm clear from another tile on its cell is refused and said (the least clearance and
  the height that makes a bridge); before, the other tile was removed with no undo. Putting a tile on a cell still
  replaces what is there.
- **Browser IDE, developer mode only (`?evn-dev=sim`): the Simulator panel is the board while it is open** (docs/WEB.md,
  "Developer mode"). The developer mode's stand-in board and the panel's robot were both "EVN simulator", and the
  Console stayed on the stand-in (which runs no Python) while the panel said "in use as the board". Opening the panel
  now unplugs the stand-in and plugs the robot in under the name (the Console and the Board view follow it at the first
  port poll after a 4.5 s gap: 5-9 s), as without the developer mode; closing the panel brings the stand-in back.
- **Simulator: ramp and seesaw angles, low bridges and zone walls** (docs/SIMULATOR.md, "Building a map"). A ramp's
  incline and a seesaw's tilt are set per tile (a field beside **Ramp** / **Seesaw**, `"incline"` in the map JSON: any
  angle over 0 up to 45 degrees; absent, 24.6 and 15 as before, so saved maps lay out exactly as they did). A ramp
  climbs its plan x tan(angle); past the rules' 25 degrees (3.7.2), or a seesaw from 20 (3.8.2), the map says so and
  whether it is within the rules' +-10 % (3.11.5). A bridge with 225 to 250 mm under it and zone walls of 90 to
  100 mm are built and warned instead of refused (3.2.3, 3.9.3: the rules' value less 3.11.5's -10 %); less is
  still refused, and the builder puts a tile on an occupied cell in place of what is there unless the two make such a
  bridge. An object on a seesaw is left out as a simulator limit (rules 3.8.3 bars
  only scoring elements there).
- **Simulator: WRO RoboMission Junior 2026** (docs/SIMULATOR.md, "WRO RoboMission"). A new course (in this release the
  Course list shows it in developer mode only; it comes to everyone in a later release): the 2362 x 1143 mm table with its 50 mm walls, the 27 game objects at their start places (the artefacts and the
  dirt laid from a seed; **Randomise**), and a WRO referee that times the 2-minute run from Run, scores it by the
  Junior scoring sheet (230 points), marks an illegal start and keeps the last result until the next Run (**End run**
  is the team's STOP). The robot pushes the objects, a claw grips, lifts and sets them down, and the colour and
  distance sensors see them; the physics is plan-only (nothing tips over or breaks). The floor is a schematic until
  you load WRO's own mat PDF (**Load WRO mat...**; kept in the extension's storage - on your computer, or on the remote host under Remote-SSH,
  WSL or Codespaces - never shipped or uploaded). Not affiliated
  with or endorsed by the World Robot Olympiad Association.
- **Simulator: the RCJ official fields** (docs/SIMULATOR.md, "Official RCJ fields"). The map builder imports a
  Rescue Line field saved by the RCJ Map Editor (**Import RCJ field…**) and lists the eight 2026 official fields
  under **Open…** > **2026 official fields** (bundled; the RCJ Rescue Committee's fields, the rescue CMS's tile
  images under its MIT licence). Each imports with the CMS's own course order and published counts; designs the tile
  library has not become custom tiles, their arcs kept as arcs. The warnings say where an official field breaks a
  rule as the simulator reads it. An imported field's speed bumps lie across the line, crossed near their middle
  rather than alongside an arm, each on its own tile; a field whose bumps fit nowhere imports in about a
  second, its bumps left out (said) rather than laid over another item.
- **Simulator: the referee's lack of progress by the 5.5 figures** (docs/SIMULATOR.md, "The referee"). The line lost
  (5.5.1b): the robot may go anywhere within the next tile, but must be over the line where it crosses that tile's
  exit; a line not in the sequence (5.5.1c): the robot carried along another line where it crosses a tile's edge -
  a branch not taken, a line beside, a later part of the course, or back onto the tile before. No other automatic
  call: the new `autoCaptain` setting (off) calls the captain's lack of progress after 30 s without progress, or
  with the robot far off the course, for unattended runs. The next tile counts as reached when more than half of the
  robot is on it with its line sensors over that tile's line (the band between its outermost colour sensors and the
  line's half width plus 3 mm beyond them, so a one-sensor edge follower is over the line; it was
  its front sensors within 70 mm of the line), the same band as at the exit, so a robot driving beside the line is
  called on its first tile. A back-up over the joint just crossed is not a wrong line.
- **Simulator: the referee scores the Start tile and every speed bump.** A game started on the Start tile scores its
  5 points (the figure under 5.6.3), so every referee score is 5 higher than before; a speed bump anywhere on a tile
  scores the tile's 10, not only one over the line, and each bump scores once (one lying across two tiles, or on a
  tile the course crosses twice).
- **Simulator: custom tiles - any design within the rules** (docs/SIMULATOR.md, "Custom tiles"). A map may carry its
  own tiles (`customTiles`): lines and arcs of any width 10-20 mm, gaps, junctions with printed green markers, the red
  Goal strip. Their routes come from the drawn line; the rules' bounds (3.3.1 width, 3.3.2 gaps, 3.3.5 the Goal
  strip, 3.6 junctions and markers, 3.8.3 seesaws) are warned, naming the rule - only a tile that cannot be built
  (ink off the tile, no line, bad data) is refused, so a real competition tile always opens. Maps without
  custom tiles lay out exactly as before.
- **Simulator: the map builder's tile editor** (docs/SIMULATOR.md, "The tile editor"). New tile… or Edit a copy of a
  placed tile: straights, arcs (a centre may lie up to 100 mm off the tile: a gentle curve), gaps, green markers and
  the Goal's red strip on a 5 mm grid (arcs in 15-degree steps), the line width 10-20 mm, Undo; Delete takes off the
  selected piece, never the placed tile behind the editor. Each change is checked live by the map's own rules check, a refused tile cannot be
  saved; a saved tile is placed and turned from the palette like a library tile.
- **Simulator: the tile library is examples, not a set** (rules 3.1.4: "There are different tile designs (teams can find
  examples under Section 3.3, 'Line')"). A map may use any number of each library tile: the "n placed, the set has m"
  warning is gone, and the builder's tile list shows one competition set's count as information only.
- **Simulator: `evn.UART`** (docs/SIMULATOR.md, "Serial headers"). `UART(1)` / `UART(2)` in the simulator take the
  board's arguments and raise its errors, and time the wire in simulated time as the board's PL011 does (the 1023-byte
  send ring, the 32-byte FIFO, the 255-byte receive ring with `overflow()`, read timeouts in simulated milliseconds).
  Received bytes, the overflow count and the port's format carry across Stop / Run, as on the board. No link to a
  process on the PC yet: written bytes go nowhere.
- **Simulator: cameras for your own programs** (docs/SIMULATOR.md, "Cameras"). Up to two cameras on the simulated
  robot (Raspberry Pi Camera Module 2 / 3 / 3 Wide, Global Shutter, a USB webcam, or custom: where it sits and looks,
  resolution, field of view, frame rate, latency, JPEG / PNG), their frames timed by the simulation's clock (the same
  frame numbers and times at every Speed) and streamed on 127.0.0.1 with your token for OpenCV
  (`cv2.VideoCapture(".../cam/1/stream.mjpg?token=...")`, or `frame.jpg` with the frame's simulated times in its
  headers). The 3D view shows each camera's field of view, **Camera** previews the first camera's frames, and
  **Copy OpenCV code** gives the Python lines. A line no longer shows a thin grey break where two pieces of a named
  course's line meet (in the 3D view too), and the 3D view draws again after the browser drops and restores its WebGL
  context.
- **Simulator: the referee's game by the rules** (docs/SIMULATOR.md, "The referee"). Every new game (the robot put
  down by hand, the referee turned on) starts from the map's field - victims, obstacles, debris and seesaws back
  (5.6.7); the dead victim scores only when placed after both live ones are rescued (5.6.6); a game started off the
  Start tile, or with the robot driven or reprogrammed from outside mid-game, is marked *practice* with its reason
  (5.3.7, 4.1.1); **LoP: restart** restarts main.py at a lack of progress, as a power cycle would (4.2.8).
- **Simulator: any line tile as a ramp** (docs/SIMULATOR.md, rules 3.7.5). In the map builder, a selected straight,
  corner, gap tile, T or crossing can be laid as a ramp (its *Ramp* box): the short ramp's 24.6° slope with its line
  and green markers on it, a ramp to the robot, the colour sensors and the referee (scored with the ramp it belongs to).
  It climbs to whichever drawn side is picked (`"ramp": 1-3` in the map's JSON; `true` as before, to its top), so a
  T's through line can climb; a line leaving the slope across its side needs a matching ramp beside it (one climbing
  the same way from the same height) - onto a flat tile that side is a wall, which the builder warns of (rules
  3.2.1). Ticking Ramp re-seats the objects on the tile on the slope. The builder warns of a ramp rising straight into a
  drop-off, or dropping straight into a rise, along the line (rules 3.7.6: no peak; a flat tile between). A curve can
  be laid as a ramp too: its arcs lie on the slope as polylines a point every 2 mm, which the robot, its colour sensors
  and the referee read as the flat curve's.
- **Simulator: the line and the obstacles clear of the field's edge** (docs/SIMULATOR.md, rules 3.3.4, 3.5.7). The map
  builder warns, naming the tile and the distance, where the line comes within 100 mm of the field's edge (a tile's
  side with nothing beyond, or a step of more than 5 mm: a raised tile's or a ramp's side), a wall, a bridge's pillar,
  a seesaw or an obstacle it does not run through, and where an obstacle comes within 250 mm of the field's edge or of
  an inclined tile. A warning only: every saved map still opens. The *Tile set sample* and the *Hazards sample* are
  now warned (their tiles reach the field's edge; the Hazards obstacle stands on a one-tile-wide straight).
- **Simulator: the RCJ game sample, rules sizes, the start behind the joint** (docs/SIMULATOR.md). A new course and
  map builder sample, *RCJ game sample*: a whole Rescue Line game - a gap, a bump, a seesaw, ramps, a junction and a
  dead end, an obstacle, checkpoints, the evacuation zone with its victims and the Goal. A speed bump may be as large
  as a tile (rules 3.5.1), and the rules' sizes are accepted to their +-10 % tolerance (3.11.5) with a warning: a bump
  11 mm high, debris 3.3 mm (a bump longer than 330 mm, which 0.2.71 allowed, still opens, with a warning). A robot longer than the Start tile allows in front of its axle starts pulled back behind
  the joint (5.4.1).
- **Simulator: the referee rescues the victims** (docs/SIMULATOR.md, "The referee"; rules 5.5.6, 5.6.6-5.6.10). A
  victim at rest for 0.2 s entirely inside its evacuation point, the robot not touching it, is rescued: the referee
  takes it out of the play and the multiplier counts it once (live into green, the dead one into red after both
  live). At a lack of progress a victim the robot holds is put down at the nearest clear spot under it (never onto
  another victim or an evacuation point), one it only pushes stays, and one carried out of the zone is
  put back at random in it, the same places for the same seed. The referee card shows the victims rescued.
- **Simulator: mechanisms** (docs/SIMULATOR.md, "Mechanisms"). The configurator puts a claw, a lift arm, a scoop, a
  storage bin or a release door on the robot, on a servo or a motor port (two presets: an arm + claw on servos 1 / 2,
  a scoop on motor 3 with a door on servo 1). They follow the shafts, grip, lift, carry and drop balls; the weight
  they carry loads the servo or motor (an overloaded servo stalls) and the robot. A claw's gripper contacts on a
  touch-array electrode or ADC input tell a live (conductive) victim from a dead one; a ball-held switch says one is
  in. Drawn in 2D and 3D.
- **Simulator: victims** (docs/SIMULATOR.md, "The 3D elements"; RoboCup Junior Rescue Line 2026 rules 3.10). The map
  builder places live victims (silver, conductive), dead victims (black) and fake ones (a grey or black ball, or a
  printed image) in the evacuation zone, and **Randomise victims** puts 2 live + 1 dead (and fakes) at random from a
  seed, the same seed the same places. They are 45 mm, 70 g balls with an off-centre centre of mass that roll and are
  pushed as the loose balls are; a colour sensor reads a live one silver-bright and a dead one dark, a distance
  sensor sees them. A map is refused when a victim is the wrong size or weight, off the zone's floor or on an
  evacuation point.
- **Simulator: loose balls** (docs/SIMULATOR.md, "The 3D elements"). A map can place balls (`"type": "ball"`:
  radius, mass, colour, an optional off-centre centre of mass - what the victims of rules 3.10 will be built on). They
  fall, bounce a little, roll down ramps as a solid sphere does, rest on gentle slopes (an off-centre one on steeper
  ones), and are stopped by tiles, walls, obstacles and each other; the robot pushes them, and a ball held by a wall
  (or by an obstacle a wall holds) stops the robot. The panel draws them in 2D and 3D. The engine also has kinematic shapes on the robot (for scoops
  and claws to come) that carry, lift and squeeze them and report the load they feel.
- **Simulator: servos, touch arrays, ADCs and switches** (docs/SIMULATOR.md, "What the simulated board has"). `Servo`,
  `TouchArray` (MPR121) and `ADC` (ADS1115) run in the simulator with the board's constructors, methods, readbacks
  and errors. The configurator fits servos on S1-S4 (a Geekservo 270 / 360 / continuous or a generic one: it follows
  its pulse at 500 deg/s and stalls under a load beyond its 0.196 N m) and touch arrays and ADCs on I2C ports, with
  limit switches and bumpers on their electrodes and inputs: a feeler that closes on a wall, a block, a ramp, a raised
  tile, the seesaw or a bump within its reach and stays closed while pressed against it. The panel shows each servo's
  shaft.
- **Simulator: the evacuation zone** (docs/SIMULATOR.md, "Building a map"; RoboCup Junior Rescue Line 2026 rules
  3.9). The map builder's **Evacuation zone** puts a 4 x 3 cell room on the map: 120 x 90 cm with its 20 mm walls,
  which stand inside its cells so the tiles round it are untouched (100 mm high unless set; white, grey, blue, yellow or wood), an entrance with a silver strip and an exit with a
  black strip (each one cell's edge of its outline, chosen in the builder), the red and green evacuation points
  (30 cm triangles with 60 mm walls) in two corners away from the doorways. The line ends at the entrance and begins
  again at the exit; the robot, its distance sensors and pushed obstacles meet the walls; a colour sensor reads the
  silver strip brighter than the white (an assumption: a real strip read at an angle reads dark). Victims: the
  entry above.
- **Simulator: the RCJ Rescue Line referee** (docs/SIMULATOR.md, "The referee"; rules 3.4, 5.3-5.7 of the 2026
  draft). On a map the panel keeps the score live: the 8-minute game clock, the tiles reached in the line's sequence,
  hazard points once a pass, checkpoints (marked in the map builder) at 5 / 3 / 1 / 0 points a tile by the attempt,
  lacks of progress called by the panel's button or by the referee when the line is lost past the next tile or a line
  out of sequence is reached - never for going round an obstacle, backing up or turning (the robot put back on the last checkpoint, the seesaws ahead tipped its way, the start
  button pressed for it), the exit bonus after 5 s stopped on the Goal and the evacuation zone multiplier (its victims
  to come). A ramp scores per ramp (5.6.1) or per tile (3.7.4), a setting.
- **Known in this release:** one calculation that runs 3 s without reaching a wait (one huge integer calculation such as `3**100000`) trips the 3 s watchdog and reboots the board, as on 0.2.71: the motors coast and `evn.reset_cause()` returns `"watchdog"`. The CHR-GM16-030PA 9V 1:63 settles 1.3 ms later than on 0.2.69 (0.2.70's known issue). On the drive-base test robot (56 mm wheels) the `DriveBase` defaults ask about 1 400 wheel °/s; its loaded wheels reach about 850, so a default turn or straight cannot follow its profile. A HiTechnic Color V2 times out about 2 reads in 800 at 300 kHz; a `VL53L1X` read blocks about 3.8 s after the sensor is unplugged with several devices open. 0.2.67's known issues against 0.2.66 were not measured again (a `DriveBase` with different acceleration and deceleration limits caps both by the larger one; `DriveBase.hold()`'s 3-5° oscillation in up to about 1 in 9 holds; `imu.acceleration` +28 % against 0.2.62; USB output dropped after 500 ms without a host read; auto exposure benched on the `ColorSensor` only; `imu.calibrate_gyro()` under a `Pose` +4.3 %). An update straight from 0.2.70 may still say "No Servers" once (0.2.70's own code runs it); the Download button works. Single getter calls against 0.2.71 (accepted by the owner 2026-10-30; measured in 8 alternating runs an image on the drive-base board, the same getters on the motor board): `db.state()` 38 -> 55 us a call, `pose.position()` 16 -> 21 us, `pose.state()` 21 -> 26 us, the compass's `field` 38 -> 53 us, `imu.acceleration()` 21 -> 26 us, `motor.load()` 11.3 -> 12.7 us; the first call after a pause (cold) +19 % to +114 % on 12 getters (angle, stalled, control.stalled, imu.acceleration / tilt, pose.position / heading / state, db.distance / angle / done / stalled). Faster than 0.2.71: `db.done()` 18 -> 11 us, `db.distance()` 15 -> 12 us, `db.angle()` 15 -> 13 us, `model.state()` 21 -> 17 us, `motor.done()` 5.2 -> 4.2 us, and the loops that call them (the drive-base poll -11 %; docs/gates/0.2.72.md). `Display.ports()` can name an `LSM6DSV` on a port (it identifies the chip by its ID), while the `LSM6DSV` class is not in this release (above): `evn.LSM6DSV` raises `AttributeError`.

## 0.2.71 (2026-10-26)
- **Files: a write refused while a motor drives no longer corrupts or loses a file.** A refused `write()` writes
  nothing and can be repeated; a refused `close()` still raises `OSError: [Errno 16] EBUSY` but keeps its data and
  writes it once the motors stop (or at the program's end); a refused `open()` creates nothing. At most 8 open files
  and directories per file system (`EMFILE` for the 9th, after one garbage collection); about 1.6 KB of heap is set
  aside per mounted file system. `DataLog.save()` interrupted by a refusal closes its file at once (the rows written
  so far reach it once the motors stop) instead of leaving it to the garbage collector. A file object never closed
  still loses its buffered bytes when the garbage collector frees it while a motor drives (as in 0.2.70): close files
  or use `with`. After a refused folder change on a board with many folders (about 48 nested or 125 in one folder,
  counted over the whole file system), the rest of that program cannot write; soft-reset or power-cycle once: that
  finishes the repair before `boot.py` (a one-time wait, about 15 s at 100 folders in a shallow tree, up to about
  80 s) and writes work again; the editor waits for it and says "repairing the file system" (see the known
  limitations).
- **Firmware: a rare filesystem error on renames between folders fixed.** In 0.2.70 and earlier, `os.rename()` of the
  only file in a folder into another folder could raise `OSError: 84` although the file was moved: about once in 1 600
  renames when a program saves to a temporary folder and renames the file into place. From the second such error on,
  the filesystem could be left damaged (a folder unreadable, or every write failing with `OSError: 84` after a reset,
  until the flash is reformatted and its files lost). The firmware now carries a one-line fix to LittleFS, the
  filesystem MicroPython uses (the upstream report: littlefs issue #949). On 0.2.70, keep a second file in the
  temporary folder, or write the file in place.
- **Firmware: an OLED the firmware cannot identify still opens.** `Display(port)` on a panel whose status byte does not follow the display commands (the EVN OLED's does; another SSD1306 board's may not) now opens it with a `WARNING:` line instead of timing out (`OSError(ETIMEDOUT)` in 0.2.70). Such a panel is not re-initialised after a reset without an unplug; open it again.
- **Simulator scoring fixes**: the progress no longer freezes after a detour round an obstacle (it picks up where
  the robot rejoins the line if the line skipped is within 200 mm plus the distance the robot drove; a cut across the
  course is not scored, and the progress stays where the robot left the line - though driving back and forth off
  the line counts as distance too) or at a dead end (a robot that turns round within about 100 mm of the arm's end
  carries on down the arm instead of counting down; one that turns round further from the end, backs down the arm
  or is put down on the way back is not scored on the way back, as before); the finish time is taken only when the robot arrives at the end
  (put down there, it is neither negative nor taken at the first move); "off the line" no longer reads 14-23 mm on
  the tile after a seesaw. The *Hazards sample*'s obstacle moves to a straight of its own on the way to the Goal,
  after the bumps, the ramps and the seesaw, with floor on both sides to drive round it (between the seesaw and the
  long ramp no robot could); the course is now 19 tiles, 6.0 m.
- **Extension: the robot simulator** (docs/SIMULATOR.md). An EVN ALPHA with no board: the **EVN Simulator** panel shows
  a robot on a line-following course (the Rescue Line tiles of the firmware's line-following simulation, an oval for
  laps, or an empty floor), and while it is open the simulated board is the port **EVN simulator**. Run, Upload as
  main.py, the REPL, Stop, the Board view (live motors, battery, colour sensors, the motor buttons, the command line)
  and the Console all reach it, on the desktop and in the browser IDE, with no Python or mpremote installed. Open it
  from *Start*, the Board view's new **Simulator** row, **EVN: Open the simulator** or the port picker.
- **The simulated board acts as the board does**: `read()` returns at the sensor's next sample (it waited for a 10 ms
  step, half the colour sensor's rate); in `SpeedUnit.PERCENT` the done() tolerances stay 50 deg/s; a file write while
  a motor drives is `OSError: 16` (EBUSY) (`dc(0)` drives until any coast, and so does a motor the Board view's
  buttons turn), a file error carries MicroPython's errno (`ENOENT` 2, not 44), and a file a program writes stays at
  the next Run and is listed, downloaded and deleted in the Board view; `time` has the board's names only (no `time.time()`), `sys.print_exception()`
  is there and `help()` prints the board's text; tracebacks show the program's frames only; and the binding's argument
  rules and values: `drive(50)` in PERCENT is a `TypeError`, `arc(0, ...)` a `ValueError`, a move at speed 0 runs at
  1 deg/s, `control.limits()` reads and applies the model's torque, keyword use of a positional-only argument is a
  `TypeError`, `stall_timeout` is checked, `target_tolerances(speed=0)`, `full_speed(deg_s)` and wheels with different
  gears are accepted, `motor.model` and `control.pid()` / `evn()` / `state()` are there (`pid()`, `evn()` and
  `model.settings()` are kept and read back; the simulated controller does not use them), `DriveBase.state()` gives
  floats and `Motor(1.0)` is a `TypeError`. Each Run starts in the flash's top folder again. A file deleted in the
  Board view while the console is live is gone for the next program too (it could still be imported).
- **The hardware configurator**: the simulated robot's drive base (motor model, ports, which motor is mounted
  mirrored, wheel diameter, axle track) and up to four colour sensors (I2C port, position, height), kept per user;
  **Copy setup code** gives the lines that build the robot in a program, **New program** writes a first line
  follower for it. Drag the robot to place and turn it; the panel times each run and says when the course is done.
- **The map builder** (docs/SIMULATOR.md, "Building a map"): build your own course from the tiles of a RoboCup Junior
  Rescue Line competition set - all 37 kinds of its tile list (104 tiles: straights, gaps, kinks, zigzags, chicanes,
  corners, roundabouts, intersections, the Start and the Goal, ramps), each drawn as printed and checked against the
  drawings to within 2 mm. Place, turn and drag tiles on a 300 mm grid, and put the rules' 25 mm green intersection
  markers on the junctions (T, crossings, Y, roundabouts: left, right, a dead end on both sides, straight on with
  none - checked against all ten figures of the 2026 rules, 3.6); the builder draws the line the robot will be
  scored along and says what is wrong (a tile off the line, a line that stops, a junction with no way on, a
  roundabout with no way out, no Goal, more of a tile than the set has). Maps are kept per user, listed under *Course*, and export to / import from a `.evnmap.json` file. A new
  course, *Tile set sample*, is 21 of the set's tiles from Start to Goal (7.7 m).
- **The simulator in 3D** (docs/SIMULATOR.md, "The 3D elements"): the RoboCup Junior Rescue Line 2026 rules' 3D
  elements. In the map builder a tile takes a **height** (a ramp climbs from it: 137.5 mm for a short ramp, 275 mm for
  a long one, at 24.6°; a tile placed next to another takes its height), a tile 260 mm or more up (250 mm clear under it) is a **bridge** on
  25 mm pillars that the robot drives under, a straight can be a **seesaw** (15° either way), and **obstacles**
  (fixed, heavy or light enough to push), **speed bumps** (up to 10 mm) and **debris** (loose 3 mm dowels) go on the
  course. The robot rolls over the heights (its wheels climb a bump's edge, the caster rests, the body and the sensors
  scrape), gravity loads its motors up a ramp and holds or rolls it on one, it tips a seesaw, stops against what is
  solid and pushes what is light, and drops off an edge. A new course, *Hazards sample (3D)*. The **3D** button shows
  the course and the robot in 3D (orbit, zoom, follow).
- **The robot's chassis, distance sensors and an IMU** in the configurator: its mass, body, height, clearance and
  caster; up to four VL53L0X `DistanceSensor`s (they see obstacles, pillars and the sides of ramps) and an MPU-6500
  `IMU` (heading, tilt on a ramp or a seesaw), with the firmware's API in the simulator's `evn`. The default robot
  gets the owner's robot's distance sensor on port 5. The robot's tyres now grip and slip as tools/linefollow's model
  has them (they used not to slip), and a colour sensor's reading follows its height over the floor.
- **Fixed:** after the robot was put down (Back to start, or dragged), its colour sensors stopped sampling.
- **Fixed in the simulated robot's motion and physics:** `run_time()` given while the motor turned kept the speed
  it had and then stopped dead; it now goes the firmware's distance (a run from rest at the speed for the time:
  186.7 degrees for `run_time(200, 1000)` after `run(800)`, 793 before) and is done at its time; with
  `then=Stop.NONE` it goes the distance a run from rest covers with no slowing down and runs on from there at
  `speed` (100 degrees/s after `run(1000)` and `run_time(100, 200, then=Stop.NONE)`, 400 before; a `time` too short
  to reach `speed` now goes on up to it, as the board does: 1000 degrees/s after `run_time(1000, 300,
  then=Stop.NONE)`, 900 before); a move with `then=Stop.NONE` never finished, so `run_time()` and `run_angle()` with
  it and `wait=True` hung (they return at `time`, and at the target, as on the board); a `wait=True` move returned up
  to 10 ms after it was done (now at the tick it is done, never before its `time`); a `run_angle()` or `run_target()`
  given while the motor turned always carried its speed on, even toward a target too close to stop at or behind it,
  and `run_time()` carried on a coasting or braked motor's speed (a move given while the motor turns over 5
  degrees/s now chains the speed only when the motor is held by a command - `run()`, a move, `dc()` - with room to
  stop before the target, else it starts from rest on the shaft and brakes, as the board does: up to 1500 degrees/s
  off before);
  `run_time(0, t)` kept a moving motor moving (it now holds it where it is, done when `t` is up); `curve(0, angle)`
  did nothing (it turns on the spot, as on the board); a `turn()` during `drive()` stopped the forward motion in one tick (each wheel now gets
  its own move as on the board: the outer wheel carries its speed on, the inner one brakes - the robot runs on about
  30 mm and comes back to where the turn was called); a second `DriveBase` froze the first (every drive base is
  ticked); the IMU's accelerometer never felt a crash (it reads the mean acceleration over its period, so driving into
  a wall at 300 mm/s reads the +-2 g range's -2 g, 0 before); `dmp(False)` left the IMU at +-2 g where the board
  goes back to +-16 g (a `dmp(False)` with the DMP already off keeps `ranges()`, as on the board), and
  `linear_acceleration()`, `read()` and `angular_velocity()` were not held to the range; a pushed obstacle went into the side of a raised tile and
  stayed there (it stops at the side, and still slides up a ramp onto the tile at its top; a box pushed slowly off a
  raised tile came to rest up to 11 mm inside its footprint: the side now pushes it out at rest too, and a loose box
  it meets, and loose boxes beyond that in a row up to 8 deep, are shoved on as far as they can go, at most 3 mm a
  tick; a box jammed against a fixed one stays where it is; a row of 12 or more touching loose boxes still stops the
  robot); a colour sensor sampled
  every 5.0 ms, not 4.8 (2083 samples in 10 s, 2000 before); a 300 mm wheel on a Pololu 25D or a CHR-GM16 never
  finished a move (the wheels' control law now assumes the configured wheel and mass, not a fixed 1.6 times the
  motor's inertia: `straight(1000)` done in 0.68 s and 3.04 s; the default robot's moves end at their profile's end,
  `straight(500)` in 1.28 s, 1.40 before).
- The simulator runs the program in Pyodide (CPython 3.13 in WebAssembly) with an `evn` module that has the
  simulated robot's hardware - `Motor`, `DriveBase`, `ColorSensor`, `PID`, `wait`, `StopWatch` and the rest of the
  board's basics, with the firmware's arguments and errors - and MicroPython's `time.ticks_*`, `micropython.const`
  and traceback layout. Pyodide (MPL-2.0) ships in the extension (`media/pyodide`, about 12 MB).
- **Fixed: the panel reaches a running program.** The **Button** now reaches a program waiting for it
  (`while not button.pressed(): wait(10)`, the *01 Board* example, used to wait for ever), a **Speed** change takes
  effect at once instead of after the run, and **Stop** (Ctrl-C) coasts the motors, as the board does, and raises
  exactly one `KeyboardInterrupt`: the program's `finally:` / `except KeyboardInterrupt:` runs to its end (a board call
  in it used to raise a second one and cut it short), and the run ends after it. This works where the page can share
  memory with the simulator, and where the editor's JavaScript engine has WebAssembly JS Promise Integration (the
  program hands the simulator a turn every few milliseconds; each board call costs about 0.1 µs more of the computer's
  time, and the program's clock is unchanged: its waits end where they asked, a late timer slows the run on the wall
  instead); with JS Promise Integration the **Course** list can change the course mid-run too. With neither, the Button
  and the Speed wait for the program's end as before, the Course list waits until no program runs, and Stop restarts the
  simulated board (docs/SIMULATOR.md, "Good to know"). Pressing and releasing the Button with no program running starts
  `main.py` when the board has one. `import signal` fails, as on the board (it has no such module). A `print()` without
  a newline shows when the program waits, not only at the next newline. A new `Motor()` starts from its model's speed
  and acceleration limits, and a new `IMU()` at 200 Hz, as on the board (a previous run's `control.limits()` or
  `sample_rate()` used to carry over).
- **The simulator's licence** (docs/SIMULATOR.md, "Licence"): the simulator is free until 31 December 2026. From 1
  January 2027 it is free for 14 days from the first time it opens, and after that it opens with a licence key - one
  line of text that starts with `EVNSIM1.`, checked by the extension itself with no internet connection, on the desktop
  and in the browser IDE (on the desktop, Settings Sync carries it to your other computers). The panel's header and the
  Board view's *Simulator* row say until when it is free, or the trial's days left. New commands: **EVN: Enter a
  simulator licence key**, **EVN: Show the simulator licence**, **EVN: Remove the simulator licence key**. Schools in
  Singapore can buy licences through Vendors@Gov; anyone else: kenneth@coresg.tech.
- **Extension: updating the extension from inside VS Code works again** ("No Servers"). Recent VS Code desktop builds hand the extension a storage folder under a `vscode-userdata:` address that the installer cannot read from; the downloaded VSIX is now saved under the same folder's plain file path. An update started from 0.2.70 still runs 0.2.70's code: if it says "No Servers", use its **Download** button and install the VSIX by hand (Extensions view, *Install from VSIX...*) once.
- **Firmware: the flash layout re-picked on the board** for this release's code (the OLED and file-system changes moved the interpreter 112 B and reordered the calls into RAM): every measured program loop is as fast as on 0.2.70 or faster (below).
- Memory: static RAM headroom 5 852 B (0.2.70: 5 884 B) against the 5 644 B floor (the LittleFS guard's call chain raised it from 5 204 B); the Python heap 128 KB, of which the file system now keeps 1 632 B per mounted file system for the write guard.
- **How this release was checked:** the release check on the drive-base board alone (two EV3 Medium wheels, an MPU-6500, a compass), 4 alternating runs against 0.2.70 and 0.2.62: motion (the loaded move set on the EV3 Medium) every row within noise and every move done in 4 of 4 runs, no motion-core miss; the main core's loops every row within noise of 0.2.70 - a drive program's polling loop -5.0 %, the Pose's price -6.5 %, the busy loop -3.1 % (-2.8 % with sensors open), `db.distance()` -1.7 %, the IMU + compass loop +1.0 % (docs/gates/0.2.71.md). The same code on 0.2.70's layout had run five of those loops 1.3-40 % slower, so the layout was searched on the board first.
- **Known in this release:** single motor and drive-base getter calls cost more than on 0.2.70 on the drive-base board (accepted by the owner 2026-10-26, measured in 4 alternating runs an image): `motor.load()` 14 -> 42 us, `motor.done()` 10 -> 20 us, `model.state()` 47 -> 62 us, `db.done()` 16 -> 53 us a call; the first call after a pause (cold) +21 % to +177 % on 14 getters (angle, speed, load, stalled, done, control.stalled, angle.geared, model.state, pose.position / heading / state, db.angle / done / stalled). The loops above, which call them, are faster. The CHR-GM16-030PA settle (+1.3 ms vs 0.2.69) and W1 (a calculation running 3 s without a wait reboots the board) are unchanged from 0.2.70.

## 0.2.70 (2026-10-21)
- **Firmware: the drive-base and motor fixes land** (issues #2-#17, held back from 0.2.68 and 0.2.69). Drive base: with `use_gyro(True)` a `drive()` loop is corrected again (#2); calling `use_gyro(True)` again on a moving base keeps the correction (it threw it away, and the robot swung about 6°, #3); a second base's `stop()` / `brake()` no longer switches off the first base's chassis loop (#4); `then=Stop.COAST_SMART` under the gyro keeps the pose correction (#5); `done()` stays False during a gyro `drive()` (it turned True after 2 s, #6); every maneuver accelerates at the `settings()` value, not at 96 % of it (#7). Motors: `dc()` under a voltage cap no longer makes `load()` read a load that is not there (#8); `run_time(..., then=Stop.NONE)` returns at the end of its time, and `run_time(0, t, then=Stop.NONE)` no longer creeps for ever (#11); `full_speed()` reads back right under a voltage cap (#12); a low-resolution custom encoder keeps `run()`'s exact speed (#13: an 80-count motor at `run(333)` for 270 s ended 20.5 counts short on 0.2.69, 0.8 on 0.2.70); an asymmetric `control.limits(acceleration=(a, d))` no longer slows every move (#14); `run_until_stalled(then=Stop.NONE)` no longer leaves the motor pushing into the obstruction at the full pack (#15); after a soft reset (Ctrl-D, or a Run from VS Code, which starts with one) a new `Motor(port)` starts from the defaults, not from the last program's stall tolerances, gains and settings; a `main.py` started again with the user button runs in the same boot and keeps them (#16); switching an axis the PID law holds to `control.law('adrc')` no longer kicks the motor the wrong way (#17). On the PID law: the stiction floor no longer pushes a negative `track_target()` the wrong way (#9), `stalled()` fires in reverse too, so `run_until_stalled(-speed)` returns (#10), and `stalled()` no longer reports a freely turning shaft. Each fix was reviewed and checked on the host; #5, #17 and the free-shaft `stalled()` fix on the host only, the others also on a board where the bug shows.
- **Firmware: more time for your program.** The board's main core skips the drivers of devices nothing has opened, and the firmware's code is placed in flash by a layout measured on a board, so the fixes above no longer cost your program time (as they did in 0.2.68's builds). Measured by the release check on this release's own file against 0.2.69 (the drive-base board, 4 alternating runs): the time a pass takes is 20.2 % less for a busy loop, 50.3 % less for the `Pose`'s price, 17.4 % less for `db.distance()`, 39.6 % less for a drive program's polling loop, 41.2 % less for a loop reading the IMU and the compass and 17.4 % less for a busy loop with sensors open.
- **Firmware: a lighter motor-control tick** (issues #109-#112, #115): five more parts of the 1 kHz tick do the same work with fewer instructions (the drive base's trim slew when it has nothing to do, per-tick constants and the pack voltage worked out once a tick, the motor output, compares with constants, the angle conversion). Every host motion test gives the same output, bit for bit. One behaviour change: a motor output that is not a number (NaN) now coasts the motor; it drove it at full power (#111).
- **Firmware: the pack voltage behind every motor** (issue #140, its first part). The motion core uses the battery reading only while it is fresh and plausible. Without one, every voltage cap is held against a full pack (8.4 V), so a missed reading can no longer run a 6 V motor at 6.8 V, and the control law runs on the last good reading.
- **Firmware: the battery charger's driver** checked against TI's BQ25887 datasheet: a battery reading is published only when the charger has finished its conversion (a conversion still busy after 300 ms is dropped, not published); a negative result (bit 15 set) counts as 0 and stays out of the average, instead of reading as a large voltage; the charger's watchdog is reset once a second, so it no longer drops to its default mode every 40 s while the firmware runs. The pack's two readings come in one transfer.
- **Firmware: the user button stops a program** (issue #133, its first part). A press while a program runs coasts every motor at once (the motion core watches the button itself, so a busy program cannot delay it), stops calibrations and servos, and ends the program with `SystemExit: the user button stopped the program`, as on Pybricks hubs. Motor commands are refused until the next program or REPL line starts. Closing the USB port coasts motion started from the REPL; a running program is never cut. New: `evn.set_stop_button(None)` makes the button an input for the program (`evn.set_stop_button(evn.button)` makes it the stop again); every program starts with the stop on. Ctrl-C, `evn.stop_all()` and a 2 s hold (a reboot) still stop the motors. **A Python program that reads `evn.button.pressed()` must call `evn.set_stop_button(None)` first**, or the press ends it; the blocks do this for you (*wait for a button press* turns the stop off only for its wait, *button pressed?* for the whole program), and so do the examples that read the button. The Board view's connection survives a button stop and shows "stopped by the user button".
- **Firmware and extension: `main.py` and the user button with VS Code connected** (issues #65, #82). While `main.py` waits for the button, the LED double-blinks (two short flashes a second, unlike the idle and connected blinks), and the wait line is printed again when a console connects. The console no longer ends that wait: the Board view reads "Board is waiting for the user button (main.py)" with **Connect instead**, a press starts `main.py` and its prints show in the Console view, and the row goes back to waiting when it ends. **Pause** now keeps listening to the board (read only) while nothing else needs the port, and the new **Disconnect** frees the port.
- **Firmware:** a `Display` is taken as one only when the chip's status follows the display on / off commands its set-up sends (a second check after the chip acknowledges its address, since it has no ID register); another device at that address is refused. `help()` and the `Pose` usage show the standard robot (below). The encoder phase measurement behind `calibrate()` waits at most 400 ms a call, well inside the 3 s watchdog.
- **Blocks and examples: one standard robot** (issue #99): left motor 4 mirrored, right motor 3, 62.4 mm wheels, 170 mm track, as the blocks' default robot and in every sample. A blocks program saved by 0.2.69 or earlier keeps the robot it drove (it opens with a *set up robot* block for motors 1 / 2, 56 mm, 112 mm, and says so); the blocks file format is now 3. The BME280 is the "Environment sensor" everywhere (#93; the class stays `EnvSensor`, saved programs load as before).
- **Documentation:** the BOOTSEL gesture corrected: hold BOOTSEL, press and release RESET, let go; or, with the board switched on, unplug USB, hold BOOTSEL, plug it back in. A switched-off board does not run on USB power (USB only charges the cells). The 3 s watchdog is documented (Known in this release, below). Bluetooth steps for macOS and Linux (#85; not yet tried with an EVN module on either). "Report a problem" and "Suggest a change" open issue forms on the site's repository (#83, #88). An empty motor port's `angle()` drifts (most likely mains pickup on the unplugged encoder inputs): not a fault. The board's lights: LED1 yellow charging, LED3 red power on, LED6 green USB cable connected.
- **Extension: Run on the board is the Run button's default** in a Python file. The editor's Run button ran the file with the computer's Python first; now its first entry is **Run on the board**, then **Upload as main.py**, then the Python extension's own Run. A workspace where you already picked the Python extension's Run keeps that pick until you choose **Run on the board** once from the button's menu. The BOOTSEL messages in the extension and the site say the board must be switched on for the USB replug and give RESET + BOOTSEL first.
- **Extension: the colour calibration panel with many sensors** (a tester's report: severe lag and failed steps on robots with many colour sensors, over USB as well as Bluetooth). Measured on a board with sixteen cards in the panel watching one sensor: the board spent 783 ms of every 240 ms telemetry tick reading and sending them (about 7 kB a tick, more than its USB carries at 4 updates a second), so the live view ran at about 1 update a second and every button waited behind it until it timed out. Now:
  - the board sends a sensor's reading only when it changed, and only the part that changed (about 60 bytes instead of 420);
  - only the cards on screen are read live, and none while the panel is hidden; a card is set up when you first scroll to it;
  - the live readings take at most 100 ms of a tick: with more sensors on screen than fit in it, they take turns (sixteen on screen update about 1.5 times a second each, and the buttons answer at once);
  - **Calibrate all** reads the stored records back once at the end of each step, for the sensors it changed, instead of every record and a full sensor scan after each sensor;
  - the "Auto would pick" preview is computed only on a card whose Advanced is open.
  Measured the same way, before the last change to how the board writes its telemetry line: 136 ms of the board's time a tick instead of 783 ms. The firmware is unchanged.
- **Extension: text first in a narrow colour panel.** Sensor names, the colour and its match, the status pill and the card's messages are no longer cut short with "..." or to one line: the bars shrink first and then move under the text.
- **Extension: the live console updates 4 times a second as set** (it managed about 3: the board skipped a tick in three to the host's timer jitter).
- **Not in this release:** the OLED start picture (the site's icon on a `Display` until the first drawing call) and the port map are held for a later release.
- Memory: static RAM headroom 5 884 B (0.2.69: 7 044 B), against the 5 204 B floor; the Python heap 128 KB.
- **Motion on every library motor, before the release check** (the loaded move set against 0.2.69 in alternating runs, on this firmware's code): the EV3 Large passed on the drive-base board (4 free-shaft sweeps per control law, and the loaded move set); the EV3 Medium in the release check (below); the Pololu 25D 9.7:1 HP 12V, the NXT, the JGA25-370 6V 77RPM and the CM22-2230 12V 1:49 every row within noise; the CHR-GM16-030PA 9V 1:63 every row within noise but one (below).
- **How this release was checked:** the release check on the drive-base board alone (two EV3 Medium wheels, an MPU-6500, a compass), 4 alternating runs against 0.2.69 and 0.2.62: motion (the loaded move set on the EV3 Medium) every row within noise and every move done in 4 of 4 runs, no motion-core miss; the program-side rows every one faster than 0.2.69 (above) and than 0.2.62, the loaded move set's sampling loop 0.4 % shorter; no row needed confirming runs.
- **Known in this release:** the CHR-GM16-030PA 9V 1:63 settles 1.3 ms later than on 0.2.69 (497.4 -> 498.7 ms, +0.26 %, beyond noise over 8 alternating runs on free shafts; accepted as a known issue). One calculation that runs 3 s without reaching a wait (one huge integer calculation such as `3**100000`) trips the 3 s watchdog and reboots the board, as on 0.2.69: the motors coast and `evn.reset_cause()` returns `"watchdog"`. On the drive-base test robot (56 mm wheels) the `DriveBase` defaults (`turn_rate` 517°/s, `straight_speed` 685 mm/s; they scale with the robot) ask about 1 400 wheel °/s; its loaded wheels reach about 850, so a default turn or straight cannot follow its profile. `Motor.calibrate()` can return before its result is stored in flash. A HiTechnic Color V2 times out about 2 reads in 800 at 300 kHz; a `VL53L1X` read blocks about 3.8 s after the sensor is unplugged with several devices open. 0.2.67's known issues against 0.2.66 (above) were not measured again on this release's new flash layout: the busy loop with sensors and the loaded sample spacing now take 17.4 % and 0.4 % less time than on 0.2.69, the single-read costs of 0.2.67's layout were not re-measured; still known: a `DriveBase` with different acceleration and deceleration limits caps both by the larger one (the fix in #14 is for a single motor); `DriveBase.hold()`'s 3-5° oscillation in up to about 1 in 9 holds, `imu.acceleration` +28 % against 0.2.62, USB output dropped after 500 ms without a host read, auto exposure benched on the `ColorSensor` only, `imu.calibrate_gyro()` under a `Pose` +4.3 %).

## 0.2.69 (2026-10-18)
- **Firmware: a lighter motor-control tick** (issues #106-#108). The 1 kHz control tick on the motion core does the same work with fewer instructions: absolute values and comparisons with zero no longer go through the floating-point library's compare routine (each was a call of about 45 cycles; the results are the same for every input), and a motor on the default control law no longer keeps the speed estimate only the PID law reads. A host model of the tick, on the real motor engine, puts the saving at about 8 % of the tick with two driven motors (about 5.2 µs less a motor and a tick from the second change alone); it has not been timed on a board. Motor behaviour is unchanged: every host motion test gives the same output, bit for bit, as 0.2.68. The one exception is a motor switched from `control.law('adrc')` to `control.law('pid')` while it holds or moves: the PID law's speed estimate now starts from the speed the board measured the tick before, instead of history it did not keep (in the host model, the first reading after a switch while accelerating is within 2 deg/s of the shaft).
- **Firmware: a lighter `Pose` filter step** (issues #117, #119). The pose estimator's filter, which runs on the motion core, tests for finite numbers and compares with constants without the floating-point library's compare routine (56 such calls a step down to 1; the same answer for every input, checked over all 2^32 values), and takes the sine and the cosine of an angle from one ROM call instead of two (the RP2040 ROM's sine already returns the cosine; checked against the B0, B1 and B2 boot ROMs). Every host pose test gives the same output, bit for bit, as 0.2.68; the saving has not been timed on a board.
- **Extension: a faster Run and Upload** (issues #123, #125). **Run** opens the board's port once and keeps it for the program, the coast after it and the REPL, inside one process (it started up to four processes and opened the port up to five times): about 0.7 s less a Run on the test PC, 1.1 s less when you stop a program with Ctrl-C. It needs mpremote 1.25 or newer, and falls back to the old way otherwise. In the REPL after a run, Ctrl-C now stops the program and keeps the REPL open on Windows too, as the banner says. **Upload as main.py** sends the file in one session as checked chunks, each sent only when the board has room for it, and replaces `main.py` only when the size and a checksum match: a failed upload leaves the old `main.py` whole. An 8 KB file needs 1 compile on the board instead of 34.
- Tools: the MicroPython image also builds on Linux / macOS hosts (issue #128; the Windows build is byte for byte the same); the host checks give the same verdicts on Linux and on a 4-core machine (issue #132, five of its six points).
- **Not in this release:** the drive-base fixes (issues #2-#7) and the motor fixes (issues #8-#17) are still held back. They add no work to your program's loops, but every build with them so far places the firmware's code in flash so that a program gets less time than on 0.2.68 (on the drive-base board, `db.distance()` 14-40 % slower and the drive poll loop up to 37 % slower, depending on the build). The fix is to keep the hottest code in RAM, so that its speed no longer depends on where the rest lands; it comes in a later release.
- Memory: static RAM headroom 7 044 B (0.2.68: 6 788 B), against the 5 196 B floor; the Python heap 128 KB.
- **How this release was checked:** the release check on COM22 alone (two EV3 Medium wheels, an MPU-6500, a compass), 4 alternating runs against 0.2.68 and 0.2.62: motion (the loaded move set on the EV3 Medium) every row within noise and every move done in 4 of 4 runs, no Core 1 miss (the largest settle time 544.2 -> 545.1 ms); the seven Core 0 rows within noise against 0.2.68 (busy loop 6.408 -> 6.395 us a pass, -0.2 %; the Pose's price -0.6 %; db.distance() +0.5 %; the drive poll loop -0.6 %; the IMU + compass loop -0.1 %; the loaded sample spacing +0.0 %; the busy loop with sensors -0.2 %) and faster than 0.2.62 on every row. Motion on the other bench boards, the loaded move set against 0.2.68 in alternating runs: EV3 Large and EV3 Medium on the second bench board, 4 runs of each image, every row within noise; the Pololu 25D 9.7:1 HP 12V and the CHR-GM16-030PA 9V 1:63 on the third, 3 runs of each image, every row within noise (on the motor-control code of this release; the `Pose` filter change does not touch motor control). The new Run and Upload were checked on a board: an 8 KB `main.py` uploaded in 0.89 s (3.36 s with `mpremote cp`) and read back byte for byte, and a Ctrl-C during a running program reached the board and coasted the motor. The firmware's flash code sits at 0.2.68's addresses (only code in RAM changed), so no layout screen was needed.
- **Known in this release:** every known issue of 0.2.68 (and 0.2.67) still applies (above).

## 0.2.68 (2026-10-18)
- **Firmware:** the code of 0.2.67 with the new version number (`evn.version` reads `0.2.68`); motor, drive-base and sensor behaviour are 0.2.67's.
- **Not in this release:** the drive-base fixes of the 2026-10-17 drive-base review (issues #2-#7: a gyro `drive()` loop, `use_gyro(True)` called again, a second base's `stop()`, `COAST_SMART` under the gyro, `done()` during `drive()`, the 96 % acceleration) and the motor fixes of the 2026-10-17 motor review (issues #8-#17, and the PID law's `stalled()` on a turning shaft) are fixed and reviewed but held back: on the drive-base board a build with them left a program less time than 0.2.67 does (a busy loop beside a running `Pose` 12 % slower, a drive program's polling loop 19 %, some single reads such as `db.done()` and a motor's `done()` and `load()` 30-260 %). They come in a later release; issues #2-#17 stay open until then.
- **Extension: the 2026-10-17 bug review** (issues #18-#59, all 42 fixed; each fix is checked by host tests and, where it applies, against the simulated board, none on a board yet):
  - Leaving VS Code coasts a running program before it closes (#18).
  - One rule decides who holds the board's port: a command that took it keeps it, and the live console runs only when nothing holds it (#19, #30, #31). Flashing one board no longer ends another board's terminal, and a command that has ended can no longer leave the port marked as taken.
  - Run / Upload work from an unsaved file (#20). The REPL opens clean after a failed run (#21). The port picker's "Name this board" keeps the picker open (#22). Commands no longer say "no board found" right after plug-in (#23). `NaN` and `-Infinity` read correctly in the console (#33). After a Bluetooth drop the message is right (#34).
  - Python setup: Install mpremote uses the Python it found (#24) and installs without a shell (#25). An `evn.pythonPath` with a space works (#26). Only an RP2040 BOOTSEL drive counts as the board (#27). Port names read right on non-English Windows (#28). Cancelling a flash is quiet (#29).
  - Browser IDE: UTF-8 output split across chunks (#32), a console stopped while the port opens (#35), two ports with one name (#36, #37), cancelling the browser's port chooser (#38).
  - Data Logger: correct `time_s` (#39), two captures at once (#40), big logs shown whole (#41).
  - Simulated board: Ctrl-C / `stop_all()` / soft reset stop a calibration (#42), a new `Motor` starts at angle 0 (#43), sensor settings clear at soft reset (#44), Ctrl-D on a half-typed line (#45); its REPL line keys now behave as the board's.
  - Blocks: `break` in *forever* (#46). Run / Upload / Export from the title bar (#47). Undo / revert / checkout redraws the blocks (#48). Ctrl+F5 runs once (#49). Quick edits are no longer lost (#50).
  - Board view and panels: motor "encoder reversed" and detents shown (#51), live reads follow the device (#52), colour panel errors (#53), IMU and servo texts (#54, #55), "Open docs for symbol" (#56), My projects renames and names (#57, #58), examples with auto-save (#59).
- **Extension: easier calibration and Board view** (the 2026-10-17 VS Code UX review, issues #60-#74; #64, the setup wizard, is not built):
  - The colour calibration panel has compact rows (four sensors on one screen), a one-click **Calibrate** / **Calibrate all** that guides you from the white to the black, and every camera control under an **Advanced** that remembers whether it was open (#60, #61). The board calls are the same as before.
  - One calibration status page shows what the board stores, with a one-click and an Advanced path for each calibration, **Calibrate all motors** and **Calibrate what needs it** (#62). An optional nose-down step proposes the IMU's front axis from gravity and sets it only after you confirm (#63).
  - Board view rows show live values first, the calibration as an icon, three inline actions and **Stop** kept on a moving or holding motor (#67); a one-click ±90° motor jog that coasts at the end (#68); I2C rows named by their class (#70); one battery warning threshold (#71); the Start view's height (#74).
  - A program the board is already running is shown: the console listens before it speaks, so it never types into a program that prints at once, the status bar shows `main.py running on the board` with a red **Stop**, and the Console view comes up with the output (#65).
  - The output channels are named **EVN ALPHA log** and **EVN Board** (#66); shorter tooltips in tester units (#69); the upload question can remember its answer (`evn.uploadMain.then`, #72); one Examples row per example (#73).
  - Starting `main.py` with the user button while VS Code is connected is not built: the live console still ends the board's wait for the button. Use **Upload and run now**, or **EVN: Pause the live console (free the port)** first.
  - These are checked on the host and against the simulated board; the jog and the new pages have not been tried on a board by eye.
- **Documentation site** (the 2026-10-17 site review, issues #75-#105): Getting started is a six-step tutorial with eight task pages (programs, Board view, data logger, `main.py`, Bluetooth, commands, the board with its pinout, lights and buttons, troubleshooting), macOS / Linux ports included; old links still land. Every page has its own address, the home page and the navigation are new (Examples, Browser IDE, Help), and the site has a search, a reading width, Note / Tip / Warning callouts, API tables as cards on phones, and no errors in an automated accessibility check. New pages: What's new, Known limitations and help us test, the REPL, calibration, a Blocks reference with a picture of every block, and the examples. The browser IDE opens with its own walkthrough. Closing the browser tab still does not stop the motors: press **Stop**, or the board's user button, before you close it. Still to come: a channel for your reports (#83), *Edit on GitHub* (hidden for now), the battery cells' rating and what ships in the box (#76), a clearer blink pattern while the board waits for the button (#82), whether Bluetooth works on macOS and Linux (the guide is tested on Windows only; #85), the environment sensor's name (#93), and one standard robot for every example (#99).
- Tools: the release check refuses a record whose parts disagree with each other or with the grading rule, rebuilds the items only the owner may accept from the runs themselves, and needs the owner's own words for every acceptance. `check.py` checks the flash interface (boot2 03h at CLKDIV 4, and the bundled UF2's boot2 block). The publish step refuses an unpushed `main`, checks the toolchain and checks the md5 of the files the site serves. The free-shaft sweep tools need `--ser` for every board action (no board is picked for you) and coast the named board on error, timeout and Ctrl-C; the check that every driving bench coasts on every exit now reads the code (64 benches). The drive-base grader counts a row the control trial could not judge as missing only when the reference judged it. Several host checks SKIP by name when a tool is missing (one used to FAIL, others passed with only a note).
- Memory: static RAM headroom 6 788 B (as 0.2.67), against the 5 196 B floor; the Python heap 128 KB.
- **How this release was checked:** the release check on COM22 alone (two EV3 Medium wheels, an MPU-6500, a compass), 4 alternating runs against 0.2.67 and 0.2.62: motion (the loaded move set on the EV3 Medium) every row within noise and every move done in 4 of 4 runs, no Core 1 miss; the seven Core 0 rows within noise against 0.2.67 (busy loop 6.369 -> 6.382 us a pass, +0.2 %; the Pose's price -3.8 %; db.distance() +0.8 %; the drive poll loop -0.2 %; the IMU + compass loop +0.5 %; the loaded sample spacing -0.0 %; the busy loop with sensors +0.6 %) and faster than 0.2.62 on every row. The firmware's symbol map is identical to 0.2.67's, so no layout screen was needed. Not covered by this release check: the Pololu 25D 9.7:1 HP 12V and the CHR-GM16-030PA 9V 1:63 (0.2.68 changes no motor control).
- **Known in this release:** every known issue of 0.2.67 still applies (the same firmware). Against 0.2.66: a busy loop while sensors are open +1.2 % (5.757 -> 5.827 us a pass) and the loaded move set's sampling loop +0.14 % (12.1475 -> 12.1648 ms a sample); single reads `Motor` `model.state` +6 / +8 % on the two boards, the first `speed` read in a program +12 / +13 % and the first `pose.state` read +15 / +17 %, a busy loop with the IMU and compass open +3-5 %, and on one board the first `pose.position` read +12 % and `DriveBase.stalled` +9 % (details under 0.2.67). Also: `DriveBase.hold()` can keep a small 3-5° oscillation in up to about 1 in 9 holds on some motors; `imu.calibrate_gyro(500)` under a `Pose` takes about 4.3 % longer than on 0.2.63 (0.2.64, not measured again); auto exposure is benched on the `ColorSensor` (TCS34727) only (0.2.66). The drive-base issues #2-#7 and the motor issues #8-#17 are still present (above).

## 0.2.67 (2026-10-17)
- **Firmware: `DriveBase.hold()`** (Pybricks' third stop, beside `stop()` that coasts and `brake()`): stops the robot and actively holds it in place - both wheels are held where they are, on the same tick, until the next command, and it returns once the wheels have taken it (at most 2 ms), as `stop()`. A moving robot brakes as hard as its motors can (it can skid, as on Pybricks) and the wheels are pulled back to where they were at the call; in a host model of two EV3 Mediums on the real motor engine, a wheel at 600 deg/s overran 5.8° and came back within 0.04°. A robot already holding after a `then=Stop.HOLD` move is left exactly where it holds, so the next move still counts from its aim. With `use_gyro(True)` its place and heading are held, and a robot whose `Pose` has stopped raises `OSError` as every other command does. On the board (two EV3 Medium wheels in the air): each hold took effect in under 5 ms and pulled both wheels back to where they were at the call. **Known issue:** a held wheel can keep a small 3-5° oscillation in up to about 1 in 9 holds on some motors, as `Motor.hold()` can (the same motor control underneath); the fix is pending.
- **Blocks:** *stop the robot* has a third choice, *hold* (`drive_base.hold()`).
- Examples: `03_robot`'s complete program holds the robot after its turn on the spot.
- Firmware API: `HiTechnicCompass.age()` answers during `calibrate()`, as every sensor's `age()` does: the sensor gives no heading while it calibrates, so it reads the age of the last reading, growing (it raised `ValueError` until 0.2.66; the owner, 2026-10-17). `heading()` and `north()` still raise `ValueError("HiTechnicCompass is calibrating: call calibrate_stop() first")`.
- Firmware API: `DriveBase.reset(distance=0, angle=0)` takes its arguments by keyword as well as by position (`reset(angle=90)`), as in Pybricks.
- Firmware API: `TCS3430.integration_time(ms)` refuses values outside 2.78..711.7 ms, the range its message and the docs state (2.0..2.78 and 711.7..712 were rounded before); `GestureSensor.integration_time(ms)` states and enforces the same 2.78..711.7 ms (256 cycles of 2.78 ms; it said and took up to 712). `Compass.bias()` under a range below 4.0 Ga now says `call range(4.0) first` (it said 4.7). After `close()`, `TouchArray.clear_overcurrent()` and the `ColorSensor` / `GestureSensor` `detectable_colors()` raise `ValueError("... is closed")` like every other call.
- Extension: the `evn.port` setting's description names the command **EVN: Select board port**.
- Firmware: an `RGBLED` strip's memory (640 B a strip) now comes from the Python heap when the strip is created and returns to it at `close()`, instead of 2.7 KB of the board's static RAM held for all four ports from boot; a program whose heap is full gets `MemoryError("RGBLED(n): no memory for the strip's 640-byte buffer")` and nothing is attached.
- Firmware: a `Display`'s picture memory (1 024 B a display) likewise comes from the Python heap when `Display(port)` opens it and returns to it at `close()` or the soft reboot, instead of 2 KB of the board's static RAM held for both display slots from boot: an open display takes 1 024 B of the heap, and a program whose heap is full gets `MemoryError("Display(n): no memory for the display's 1024-byte frame")`; a third open display still raises `OSError` (at most two).
- Memory: the Python heap stays at 128 KB; the board's static RAM headroom is 6 788 B (0.2.66: 2 216 B) - the RGB LED strip's and the display's buffers now come from the Python heap only while one is open - 1 592 B more than the 5 196 B the deepest call chain the firmware can reach needs beyond Python's own 1 792 B stack-check margin (the chain is 6 988 B; 0.2.66 was short of that need by about 3 KB, a latent risk only at the deepest Python recursion).
- **How this release was checked:** the release check ran on one board (two EV3 Medium wheels, an MPU-6500 and a compass), 8 alternating runs against 0.2.66 and 0.2.62 (`firmware/GATE.json`). Motion (EV3 Medium, the loaded move set): every move done in every run, no missed control tick, and every row within run-to-run noise of both. Core 0 against 0.2.66: the drive poll loop 131.9 -> 102.1 us a pass (-22.6 %), `db.distance()` 45.6 -> 39.2 us (-14.0 %), the `Pose`'s price -10.5 %, the IMU + compass loop -2.6 %, the busy loop level; every row faster than 0.2.62. Not covered by this release check: the Pololu 25D and CHR-GM16 motors (0.2.67 changes no motor control).
- **Known in this release:**
  - Two Core 0 loops are slightly slower than on 0.2.66 (the release check, confirmed over 8 runs; accepted by the owner 2026-10-17): a busy loop while sensors are open 5.757 -> 5.827 us a pass (+1.2 %), and the loaded move set's sampling loop 12.1475 -> 12.1648 ms a sample (+0.14 %). Both are faster than 0.2.62 (-53.6 %, -2.0 %).
  - The release's flash layout (chosen on the board for the drive base) makes a few single reads slower than on 0.2.66, accepted by the owner (2026-10-17). These were measured on two boards, 4 runs against 12 of 0.2.66, outside the release check, which grades motion and the Core 0 loops only:
    - `Motor` `model.state` single read: 21.4 -> 22.75 us (+6 %) on one board, 21.0 -> 22.75 us (+8 %) on the other.
    - The first read in a program: `speed` +12-13 % and `pose.state` +15-17 % on both boards; `pose.position` +12 % and `DriveBase.stalled` +9 % on one.
    - A busy loop with the IMU and compass open: +5 % without a `Pose` on one board, +3 % with one on the other. On that second board the sensors' busy loop is +0.9 % and 2000 `pose.position()` calls take +5 %.
    - Every other single read stays at 0.2.66's, and the drive-base loops are faster: the drive poll loop -22 %, `db.distance()` -13 to -15 %, the `Pose`'s price -10 to -19 %.
    - Single reads were not compared with 0.2.62 for this release. 0.2.66 shipped `imu.acceleration()` 20.0 -> 25.5 us against 0.2.62, accepted by the owner 2026-10-17; on 0.2.67 it is within noise of 0.2.66.
  - `DriveBase.hold()`: a held wheel can keep a small 3-5 deg oscillation in up to about 1 in 9 holds on some motors, as `Motor.hold()` can (owner-accepted 2026-10-17; above).
  - As in 0.2.64 (not measured again for this release): `imu.calibrate_gyro(500)` while a `Pose` runs takes about
    646.5 ms against 620 ms on 0.2.63 (+4.3 %).
  - Auto exposure is benched on the `ColorSensor` (TCS34727) only; on the `GestureSensor`, `TCS3430` and HiTechnic
    sensors it is checked on the host and against the simulated board only (0.2.66).

## 0.2.66 (2026-10-17)
- **Firmware: more time for your program beside a gyro drive base.** The IMU's service (the MPU-6500's per-packet path) and the I2C layer under it now run from the board's RAM instead of flash, so reading the IMU mostly no longer waits on the flash cache (the SDK's low-level I2C calls still run from flash): a program that drives a `DriveBase` with a gyro has more of the processor for its own code: measured on the bench rigs, Python's share beside a `Pose` on wheels + IMU went from 35 % to 52 % (the drive-base board) and from 41 % to 58 % (the second bench board). The release check on the drive-base board (four alternating runs, 0.2.65 → this release, a `Pose` on wheels + IMU, the compass attached): a busy loop with the Pose 10.27 → 6.41 µs a pass (37.6 % faster), what the running Pose takes from it 1.708 → 0.673 µs a pass (−60.6 %), 2000 × `db.distance()` 68.18 → 45.60 µs a pass (−33.1 %), a drive program's polling loop 216.4 → 131.8 µs a pass (39 % faster), a loop reading the IMU and the compass 9 445 → 4 519 µs an iteration (twice as fast), a plain loop beside the IMU 8.569 → 5.747 µs a pass (−32.9 %), the loaded move set's sample spacing 12.35 → 12.15 ms. MicroPython's shared method-call path (the code every `obj.method()` call runs through) is in RAM as well: hot single reads (a getter called again and again, such as a motor's `angle()` or `load()`) cost what they did on 0.2.65 (`tools/bench/getter_timing_ab.py --release`, four runs of each image on both IMU boards: release-ready), and cold reads (the first call after a pause) and loops of reads are 22-61 % faster.
- **Extension: the colour calibration panel** (the owner's request and rulings of 2026-10-16). The colour sensor row's pulse button, and a new **Calibrate colour sensors...** button in the Board view's title bar, open one page beside the editor with a card for every colour sensor on the board (`ColorSensor`, `GestureSensor`, `TCS3430`, `HiTechnicColorSensor`), live at the console's rate: a bar per channel in % of the sensor's full scale with the top 5 % a clip zone (red with a channel in it), the stored black and white and the target marked, and what a program sees (`hsv()`, the colour `color()` names and its confidence). **Take white** meters the white first in the card's exposure mode - Shutter priority (the default: the integration held, the gain picked), Gain priority, Program (a minimum rate), Manual - so a white sheet close under the module's LED no longer clips, and stores the white and the setting together: every later constructor starts at it. Then **Take black** at that setting. Each card also shows what auto would pick before anything is applied, a lock on what is held, the target in % and EV (40-90 %: the white's highest allowed level, 85 % by default in Shutter priority and Program, 70 % in Gain priority), anti-flicker (50 / 60 Hz, Gain priority and Program), scene presets (Line follower, Colour sorter, Room light), the height match (the level now as % of the calibrated white), the ambient warning (the black as % of the white, above 10 %), the meter's noise, **Colour check** (each colour the program looks for, with a ready `detectable_colors((Color(h=..., s=..., v=...), ..., Color.NONE))` line to copy) and **Measure gain steps**. The toolbar takes the white, the black or the exposure of every ticked card at once, and **Link sensors** gives the ticked sensors of one chip one common setting (the lowest gain any of them needs). Under the cards, **Stored on the board** lists the colour record of every I2C port 1-16, a port with nothing plugged in included, with Clear where its sensor is attached. The black / white dialogs stay only for a firmware without `exposure()`. **What was benched:** auto exposure on four `ColorSensor`s (TCS34727) of the bench board COM17 - a white that clipped at 16x metered to 4x, stored with the white and read WHITE, and the setting restored after a soft reset; the `GestureSensor`, `TCS3430` and HiTechnic paths, and the panel itself, are checked on the host and against the browser IDE's simulated board.
- **Firmware API (bindings):** `calibrate_white(auto=...)` on `ColorSensor`, `GestureSensor` and `TCS3430` (opt-in from Python; `calibrate_white()` alone behaves as before), `exposure()`, `auto_exposure()`, `store_exposure()`, `calibrate_gains()`, and `HiTechnicColorSensor.exposure()`; `stored_calibration()` / `evn.color_calibration(port)` gain `exposure` and `gain_steps`, and `clear_calibration()` forgets both. A program's own `gain()` / `integration_time()` stay RAM only.
- **Blocks:** the *calibrate colour sensor*, *calibrate gesture sensor* and *calibrate TCS3430* blocks have an **auto exposure** tick next to the white (`calibrate_white(auto='shutter')`); saved programs open unticked, as before.
- Live console: a `watch` can carry several `methods` on one port (one result each in the telemetry), and the new `colorcal` command reads `evn.color_calibration(p)` for all 16 ports (`docs/CONSOLE_PROTOCOL.md`). The browser IDE's simulated board answers all of it with the firmware's own pick and meter (ported), its white sheet placed so that it clips the simulated colour sensor at 16x; `npm run dev:ide -- --check` drives the panel on it.
- Firmware: `evn._usb_state()` (a bench diagnostic) counts USB output the 0.5 s send timeout gives up on: `tx_drop_bytes` and `tx_drop_events` are the bytes, and the writes (one `print()` makes several), abandoned while a terminal holds the port open but stopped reading - the first after waiting 0.5 s, later ones at once until the terminal reads again. It is a lower bound: output while no terminal is connected, and output cleared when a terminal reopens the port, are not counted. Nothing else changes - the 0.5 s wait is the same (the owner, 2026-10-16: "Ship in 0.2.66 after step A"); `tools/bench/mpy_run.py` prints the count for each run, warns when a run lost output, and writes it beside the run's raw file, where the loaded-move-set grader refuses a run that lost any.
- Firmware: `evn._usb_last()` and `evn._usb_stall()` read `None` on the first boot after this firmware is flashed over an older one (the diagnostic block's check word now carries its size, so an older block is not misread).
- Tools: `tools/bench/mpy_run.py` soft-resets the board explicitly and reads its USB drop count before and after every run (`<raw>.usb.json`). New host check: `test_mpy_run_usb.py`.
- Firmware: `calibrate()` keeps one pulse record shared by the four motor ports (one port pulses at a time, as before) instead of one each, which frees about 10 KB of the board's RAM; calibration itself is unchanged.
- Firmware: the safety margin MicroPython keeps below its deepest Python call is 1 792 B (was 512 B, short of what the board's own background work can need under a deep call). A recursive Python function now raises `RuntimeError: maximum recursion depth exceeded` about 5 levels earlier than on 0.2.65.
- Memory: the Python heap stays at 128 KB; the board's static RAM headroom is 2 216 B (`__end__` 0x2003b758; the IMU path in RAM costs 9 216 B, the shared calibrate record frees about 10 KB) (0.2.65: 2 496 B; the floor is 1 024 B).
- Tools: new build-time checks after every MicroPython link - `tools/check_imu_hot.py` (the IMU path stays in RAM) and `tools/check_core0_stack.py` (the stack margin covers the deepest chain) - each with its host test.
- **How this release was checked:** the rule-13 release check on ONE board, the drive-base board (EV3 Medium wheels on ports 2 / 3, MPU-6500, compass), four alternating runs against 0.2.65 and 0.2.62: the loaded move set (EV3 Medium) SHIP - every move done in 4 / 4 runs, no missed control tick, every row within its noise (settle 544.14 → 543.85 ms, done 588.11 → 587.35 ms against 0.2.65); the seven Core 0 rows SHIP, every one faster (above). Not covered by this record: the Pololu 25D 9.7:1 HP and CHR-GM16-030PA motor models. A first run of the check read the settle time 5.6 ms longer; that was the bench's own defect (settle timed from a move's first sample rather than its command), fixed and the check run again. The record is `firmware/GATE.json`.
- **Known in this release:**
  - `imu.acceleration()` (a hot single call) 20.0 → 25.5 µs against 0.2.62 (+28 %, the second bench board, four
    runs of each image) - accepted by the owner 2026-10-17. Other hot single reads cost what they did on 0.2.65,
    which listed `motor.control.stalled()`, a motor's `angle()`, `db.done()`, `imu.acceleration()`, `db.state()`,
    `imu.tilt()` and a motor's `load()` slower than on 0.2.64, the cause where the build's code sits in flash.
  - As in 0.2.64 (not measured again for this release): `imu.calibrate_gyro(500)` while a `Pose` runs takes about
    646.5 ms against 620 ms on 0.2.63 (+4.3 %).
  - Also present in 0.2.65 (not new): a held motor on a free shaft can settle into a small back-and-forth after
    `hold()` from speed (0.2.65's hunt breaker is unchanged: on for every library motor but the EV3 Large, on the NXT
    not verified on a board). `DriveBase.hold()` still waits for its fix.
  - Auto exposure is benched on the `ColorSensor` (TCS34727) only; on the `GestureSensor`, `TCS3430` and HiTechnic
    sensors it is checked on the host and against the simulated board only (above).

## 0.2.65 (2026-10-16)
- **Firmware: a held motor that keeps up a back-and-forth against friction at the end of a move now settles, on every library motor but the EV3 Large (designed from the NXT; not yet shown on a board - see what was measured below).** At a stopped target the motor control's own estimator could swing a friction-held shaft to and fro for good, a degree or two each way at about 15 times a second (an NXT motor on a bench board after `hold()` from 340 deg/s: 4 holds in 60 on 0.2.64). Each swing ends with the shaft standing still while the control still pushes it - the other way each time. When that has alternated four times with the shaft inside the target's deadband (and inside it one swing earlier too), the control now settles the hold where a settled hold rests: its estimate at the shaft's measured position, no speed, no learned push. It never does this outside the deadband, where a still shaft is the breakaway push's to move, nor against a steady load (a load pushes one way only), nor while the target moves (`run()` holds and every moving reference are unchanged). **The EV3 Large keeps 0.2.64's hold exactly** (the owner's ruling, 2026-10-16: "Exclude EV3 Large"), and so does a custom motor set up on the EV3 Large's control class ("Keep: custom Large-class off"); a custom motor on the EV3 Medium's class has it on, with no measurement of its own. What was measured, on the bench board COM17 (four alternating runs against 0.2.64): **EV3 Medium** (wheels on, in the air) 2 holds in 160 hunted against 1 in 160 on 0.2.64, not settled 4 / 160 against 1 / 160 (one-sided Fisher p 0.19, not a difference) - this board did not hunt on 0.2.64, so the benefit is not shown on it; the EV3 Medium's loaded move set (wheels on) passed against 0.2.64 on eight alternating runs against eight, no row slower beyond its noise, no move missed, no late motor tick. **EV3 Large** (bare shafts, the change off): 16 / 80 against 22 / 80 (the same control law: the back-and-forth is still there on the EV3 Large). **NXT**, the case the change was designed from: NOT VERIFIED on a board for this release (no NXT board attached). **JGA25-370, CHR-GM16, CM22-2230:** on, NOT VERIFIED on a board. **Pololu 25D:** on, but a cogging motor's hold rests in a detent (0.2.60's detent target), where the change never acts. `evn._hunt_breaks(port)` (a bench diagnostic) counts the re-settles on a port since boot, 0-255 (it wraps: take a difference).
- Memory: the Python heap stays at 128 KB; the board's static RAM headroom is 2 496 B (0.2.64: 1 472 B; the floor is 1 024 B).
- Tools: the release check waits up to 10 s for `IMU.ready()` on every image (the owner, 2026-10-16: "Allow 10 s on this rig"; the wait is printed in the Core 0 summary), and so does the getter timing bench (`tools/bench/mpy_getter_timing.py`, the wait on its RUN line). New: `tools/bench/mpy_hold_hunt.py` (the held-motor back-and-forth bench). New host checks: `run_drive_clock.py` section 14 (the change's per-model switch through the real engine), `run_adrc_hold.py`'s hunt cases, `test_hold_hunt_bench.py`.
- Docs: `PID` and `ADRC` each have a section of their own in the API reference (constructor, methods, example and notes), as every other object has; the reference's index and the Controllers blocks link both.
- **How this release was checked:** by the owner's ruling of 2026-10-09 the release check ran on **one** bench board (COM17, an EVN ALPHA 1.3: two EV3 Medium motors with their wheels in the air and an IMU, no compass), four alternating runs of this release against 0.2.64 (the previous release) and against 0.2.62 (the last release without a known speed regression): its motion rows on the EV3 Medium only - every move done in every run, no motor tick missed or late, every row within its run-to-run noise against both - and its four speed rows, each within its noise of 0.2.64 (a plain loop beside a running `Pose` 8.65 -> 8.51 us a pass, the `Pose`'s share 1.48 -> 1.23 us, `db.distance()` 50.9 -> 51.9 us (+1.9 %), a drive program's polling loop 148 -> 144 us), without the IMU-and-compass loop (no compass). The IMU on this board has no stored calibration and the robot sits nose down, so `ready()` came after up to 4.0 s: the check waited up to 10 s for it on every image (the owner, 2026-10-16: "Allow 10 s on this rig"). The hold change was benched on the same board (above): the EV3 Medium 2 holds in 160 hunted against 1 in 160 on 0.2.64 and its loaded move set passed on eight alternating runs against eight; the EV3 Large (bare shafts, the change off) 16 / 80 against 22 / 80, with no re-settle in its 80 holds. Not judged by this release's check: the EV3 Large (benched for the hold change only, not in the check's record), the NXT, Pololu 25D, CHR-GM16, CM22-2230 and JGA25-370 motors, a drive base with a compass, and the IMU's sample spacing under load (reported, not graded); the record is `firmware/GATE.json`.
- **Known in this release:**
  - The owner accepted each of these for this release (2026-10-16: "Accept all, run the gate"), measured on the bench
    board COM17 (two EV3 Medium motors and an IMU, no compass), four alternating runs of this release and of 0.2.64:
  - Single reads cost more than on 0.2.64, in us a call when called again and again: `motor.control.stalled()` 9.0 ->
    23.4 (+160 %), a motor's `angle()` 10.5 -> 16.1 (+54 %), `db.done()` 15.0 -> 21.8 (+45 %), `imu.acceleration()`
    24.6 -> 28.5 (+16 %), `db.state()` 88.6 -> 99.1 (+12 %), `imu.tilt()` 52.5 -> 58.1 (+11 %), a motor's `load()` 19.4
    -> 21.4 (+10 %); and a first call after a pause (16 reads, each timed after a ~13 ms pause), +5 to +54 % (a motor's `angle()` 164 -> 218,
    `speed()` 155 -> 218, `control.stalled()` 109 -> 167, `db.done()` 145 -> 216, `pose.state()` 120 -> 171). Against
    0.2.62 seven are slower when called again and again: `pose.heading()` +15 %, `db.state()` +55 %, a motor's
    `angle()` +48 % and `load()` +49 %, `control.stalled()` +156 %, `imu.acceleration()` +42 %, `imu.tilt()` +12 %. The
    cause is where this build's code sits in flash; a drive program's loops run as fast as on 0.2.64 (above).
  - As in 0.2.64 (not measured again for this release): `imu.calibrate_gyro(500)` while a `Pose` runs takes about
    646.5 ms against 620 ms on 0.2.63 (+4.3 %).
  - Also present in 0.2.64 (not new): a held motor on a free shaft can settle into a small back-and-forth after
    `hold()` from speed. This release's change did not show a benefit on the bench board's EV3 Mediums (2 holds in 160
    against 1 in 160 on 0.2.64), the EV3 Large keeps 0.2.64's hold (16 holds in 80 on bare shafts), and on the NXT
    the change is not verified on a board. `DriveBase.hold()` still waits for its fix.

## 0.2.64 (2026-10-10)
- **Firmware: speeds in percent on a `DriveBase`** (the owner's request of 2026-10-09: "Same as how we do motors? With speedunit.percent", steering as LEGO's move steering) - `DriveBase(..., speed_unit=SpeedUnit.PERCENT)` (or `robot.speed_unit(SpeedUnit.PERCENT)`), the same keyword as a `Motor`'s: `drive(speed, steering)` then drives like LEGO's move steering, both in % - the faster wheel at `speed` % of the robot's full speed (the slower motor's `full_speed()`, so two motors that differ still drive straight at steering 0), the slower at `speed * (1 - 2 * |steering| / 100)`: steering 0 drives straight, 50 pivots on the inner wheel and 100 spins in place, at any speed; positive steers right, negative speeds drive backwards, values outside -100..100 are clamped. Every other speed of the robot is a % too: `settings()`' straight speed and turn rate, `state()`'s two speeds and `follower()`'s three (100 % straight = the full speed along the path, 100 % turn rate = a spin with both wheels at full speed); accelerations stay mm/s² and deg/s². Without the keyword nothing changes (mm/s and deg/s). The top of the range is held at what both motors can drive under control at the battery's present voltage, the two wheels scaled together (the same path, a little slower): on the bench board's two EV3 Mediums at 7.4 V, `drive(100, steering)` drove at about 87 % of full speed at every steering from 0 to 100, and a larger speed drives as 100. Checked on the bench board: the steering table, a pair whose full speeds differ (one set to 0.8 of the other's with `full_speed()`) driving straight, the % settings and readings, the errors, and a `drive()` loop at 100 Hz that missed no motor tick.
- **Firmware: `PID` and `ADRC`, controllers for your own loops** (the owner's request of 2026-10-09). `from evn import PID, ADRC`: build one, call `update(setpoint, measurement)` each time round your loop, and send the output where you like - a motor's `dc()`, the robot's `drive()` turn rate, a servo. `PID(kp, ki=0, kd=0, *, filter=20, limits=None, integral_limit=None, dt_max=200)` takes the derivative from the measurement through a 20 ms filter (a setpoint step never kicks the output) and stops adding up its integral while the output sits on a limit; `ADRC(b0, wc, *, order=1, wo=None, limits=None, dt_max=200)` estimates everything pushing on what you control (friction, a load, your hand) and cancels it, with the observer the motors' own control law uses. Both compute in C on the board, several times faster than the same loop in Python, allocate nothing after construction and touch nothing on the motor core; their terms (`pid.p`, `pid.i`, `pid.d`) and estimates (`adrc.estimate`, `adrc.rate`, `adrc.disturbance`) are readable, `settings()` reads and changes them, `reset()` starts afresh. The time between updates is measured by the board (or given as `dt=` ms); one long pause is a restart (`restarted`), and a loop that is always slower than `dt_max` (200 ms) raises `ValueError("updates further apart than dt_max: raise dt_max")` rather than silently running without its I and D terms. Units (the owner's ruling, 2026-10-09): ms for time, gains per second, bandwidths in rad/s; PID gains of either sign.
- **Blocks:** *set up robot* has a *speeds in* choice, *mm/s* or *% of full speed*, as *set up motor* has (`speed_unit=SpeedUnit.PERCENT`); *drive at speed _ turning _* and *set robot speed _ turn rate _* no longer name a unit and take the robot's (in % *drive at* steers like LEGO's move steering). *start moving: steering 0 % at speed 50 %* is new (`drive_base.drive(50, 0)`) for a robot set up in %; on a robot in mm/s it shows a warning. Saved programs open unchanged (mm/s).
- Blocks: a **Controllers** category (after Pose): **set pid to PID kp ki kd** (or **ADRC** order b0 bandwidth) keeps a controller in an ordinary variable - as many as the program needs - and **controller pid output for target ... measured ...**, **reset controller**, and the PID's terms / the ADRC's estimates take the variable. `examples/23_controllers/` is a line follower on a colour sensor in blocks and Python.
- Examples: `03_robot`'s complete program drives a pivot on one wheel and back in percent.
- Docs: `PID and ADRC` in the API reference (with a line follower and a heading hold), the Controllers blocks, `help()`; `examples/23_controllers/` (minimal: a line follower in blocks and Python; complete: every method of both); the `evn-pid` / `evn-adrc` snippets.
- Tools: `tools/host_tests/run_user_ctrl.py` runs the controllers' C on simulated plants - the analytic steady error and settling time, the overshoot of a second-order loop, the anti-windup, no derivative kick, the given and the measured time base alike from the first update, the restart and slow-loop rules, the ADRC against a load and through saturation, its gains bit for bit equal to the motor law's, every error leaving the object unchanged - each test beside a deliberate defect it must catch, and the C against a double-precision model; `test_user_ctrl.py` checks the model and that the binding carries no arithmetic.
- Tools: `tools/bench/mpy_imu_start.py`, the IMU start-up bench, runs on the 128 KB heap again (on 0.2.63 the whole file raised `MemoryError` while compiling): it is cut into seven parts by `#@mpy_run part` lines, and `tools/bench/mpy_run.py` sends a script so cut part by part in one session, each part compiled alone; `tools/host_tests/test_imu_start_bench.py` checks that every part compiles alone and that the parts print the whole file's lines.
- Tools: `tools/board_runner.py` runs the bench scripts from one queue per bench board - the board named by its USB serial, each image flashed once a visit and checked by its md5, a soft reset between scripts, a record a stopped run resumes from, the motors coasted on every way out; `tools/xip_model.py` models the flash cache on the two-core images (0.2.63 on).
- **How this release was checked:** by the owner's ruling of 2026-10-09 the release check ran on **one** bench board (COM17, an EVN ALPHA 1.3: two EV3 Medium motors and an IMU, no compass) - its motion rows on the EV3 Medium only, its speed rows without the IMU-and-compass loop. The other motor models (the EV3 Large, the Pololu 25D and the CHR-GM16 among them) and a drive base with a compass were not judged by this release's check (the owner accepted this, 2026-10-09); the record is `firmware/GATE.json`.
- **Known in this release:**
  - The owner accepted each of these for this release (2026-10-10: "Ship"), measured on the bench board COM17 (two EV3
    Medium motors and an IMU, no compass), four alternating runs of this release and of 0.2.63:
  - Reading the IMU one call at a time costs a little more than on 0.2.63: `imu.acceleration()` 20.0 -> 24.75 us
    (+24 %), `imu.tilt()` 49.75 -> 52.6 us (+6 %); the first `angle()` of a geared motor after a pause 236 -> 274 us
    (+16 %) and the first `load()` 204.5 -> 214 us (+5 %). The cause is where this build's code sits in flash: the
    layout chosen keeps the drive base's loops fastest (a drive program's polling loop 194 -> 152 us a pass, the
    `Pose`'s share 1.65 -> 1.48 us, `db.distance()` 80 -> 51 us).
  - `imu.calibrate_gyro(500)` while a `Pose` runs takes 646.5 ms against 620 ms (+4.3 %).
  - Also present in 0.2.63 (not new): a held EV3 Medium on a free shaft can settle into a small back-and-forth
    (4-5 deg) after `hold()` from speed, in about 3 holds in 100 at 7.4 V. `DriveBase.hold()` waits for its fix.

## 0.2.63 (2026-10-09)
- **Firmware: `Pose` runs on the motor core.** Its filter steps now run on the board's second core beside the motors, on the motors' own 1 ms clock, instead of in the gaps of your program: a busy program (a long `print`, a big calculation) no longer delays them, and your program gets that time back - on a bench board (EV3 Medium wheels and an IMU, no compass) a plain loop beside a running `Pose` takes about 10 µs a pass where 0.2.62 took about 49 (9.8 against 49.1, one run of 0.2.62), the `Pose`'s own share of a pass about 1.7 µs against 39.5, `DriveBase.distance()` about 80 µs a call against 418, and a drive program's polling loop about 0.19 ms a pass against 2.76; against the same firmware with the filter still in your program's gaps, over eight alternating runs, each of them is faster well beyond run-to-run noise (9.8 against 20.5 µs, 1.7 against 10.3, 80 against 138, 194 against 630). A bare loop with nothing open runs about as on 0.2.62 (3.56 against 3.53 µs a pass, +0.8 %: Known in this release, below). What you can see: on the wheels alone it steps 200 times a second (177-194 before; checked on the host models); while the program is busy it keeps stepping on the wheels every 5 ms after the first 15 ms, the heading over that time then the IMU's kept readings' as before (`Pose._stats()` counts those steps in its seventh number, where it used to count one per busy moment); and a `DriveBase` with `use_gyro(True)` reads the pose up to a millisecond after it was measured, so `pose_error()`'s forward error reads up to about 1 mm more while cruising at 300 mm/s. If the motor core has stopped on a fault (every motor coasted), `Pose(...)`, `reset()` and `settings(...)` raise `OSError` (EIO: the motor core did not answer) instead of waiting; `settings()` still raises `ValueError` for a value out of range.
- **Firmware: the Python heap is 128 KB (139 KB in 0.2.62).** The drive base's position estimate (`Pose`) now runs on the board's second core, the motor core (below), from the board's RAM instead of flash, and its code - about 16 KB with the filter's arithmetic - comes partly from the heap: `gc.mem_free()` reads about 11 KB less, and a program that ran within 11 KB of 0.2.62's limit may now raise `MemoryError`. Four of the motor core's own files are now compiled for size rather than speed to make the room; that core's stack grows from 2 to 3 KB in memory the heap never used.
- **Firmware: the motor engine's 1 ms tick now runs inside its timer interrupt, so nothing else the second core does can delay it** - the groundwork for moving the drive base's position estimate onto that core. Motors move as before: four alternating runs of the loaded move set against 0.2.62 on two boards and three motor models gave the same move times, settling and accuracy, every move done, no missed or late tick; the tick itself takes up to 2-3 µs longer on four motors. Two safety changes come with it: if the second core ever crashes, every motor coasts at once instead of holding its last power, and a file write gives up after 5 ms (the write fails as busy, nothing written) instead of waiting for ever on a second core that does not answer. It takes about 1.8 KB of the board's static RAM (the Python heap: above).
- **Firmware: about 6.6 KB of the board's static RAM freed for the work that moved to the second core.** The 2 KB the C library kept for `malloc` (which nothing in the firmware calls) is gone, and `math.erf`, `math.erfc`, `math.lgamma` and `math.gamma` run from flash instead of RAM: their results are unchanged, bit for bit, and each call takes longer - `erf` / `erfc` about 5-11 µs, `lgamma` / `gamma` about 23 µs (59 / 53 / 51 / 59 µs a call instead of 49 / 47 / 28 / 35). The firmware now refuses to build with less than 1 KB of static RAM free.
- **Firmware: a second `Pose(...)` on the same sources takes the running one over** (the owner's ruling of 2026-10-02, as for `Motor`, `Servo` and `IMU`). A `main.py` that builds its own `p = Pose(...)` at the top used to raise `OSError("a Pose object already exists")` from the second press of the user button on, because Python still held the last run's `p` when the new run built its own. Now a `Pose(...)` on the same wheel ports, IMU port and compass port as the running one replaces it: the new object starts from its own arguments (x, y and heading 0, as `close()` then `Pose(...)` would), and every call on the older one raises `ValueError("Pose was replaced by a newer Pose on the same sources")`, `print()` shows `Pose(replaced)` and its `close()` does nothing. A `DriveBase` that held the older Pose treats it as closed (its next maneuver with `use_gyro(True)` raises; build the base with `pose=` the new one, or with `imu=`). A `Pose(...)` on other sources still raises while one runs: one Pose per robot. Which sources count as the same, and that the new object starts afresh instead of carrying on the running estimate, are the owner's rulings (2026-10-09). Checked on host models and on a bench board (the take-over in about 5 ms).
- **Firmware: a second `IMU(port)` takes the running IMU over instead of starting it again** (the owner's ruling of 2026-10-02, as for `Motor` and `Servo`). Building `IMU(3)` again - a re-run cell, a helper that makes its own, the Board view's IMU row beside an `IMU` you built at the console prompt - used to reset the chip and reload its DMP (about half a second), put `heading()` back to 0 and make the IMU learn its gyro bias again (`ready()` False for up to 25 s without a stored calibration), and an `evn.Pose` or `DriveBase(..., imu=3)` lost its gyro for that time. Now the new object takes the IMU as it runs, in a few milliseconds: the heading with its `reset_heading()`, the learnt bias and `ready()`, `settings()`, the rate and `axes()` stay, and a Pose keeps its IMU without a gap. The older object is **replaced**: every call on it raises `ValueError("IMU(3) was replaced by a newer IMU(3)")`, `print()` shows `replaced`, its `close()` does nothing (before, an older object's `close()` put the newer one's IMU to sleep), `DataLog.add()` refuses it, and a `calibrate(wait=False)` it had running stops with nothing stored. `IMU(port, calibrate=True)` still starts the IMU again, as before. **A program run again from the user button keeps its IMU, at heading 0**: the IMU the last run left running keeps its DMP, its learnt gyro bias and `ready()` - no half-second restart and no wait for the bias - and every setting the last run gave it (the rate, `axes()`, `dmp()`, `filter()`, `ranges()`, `settings()`; an IMU an imported module set up stays set up, as Python does not run the module again), and the new run starts at `heading()` 0, as Pybricks resets the heading when a program starts (before, every button run started the IMU again: about half a second, the default settings, and `ready()` False until the bias was learnt again). A `calibrate(wait=False)` or `calibrate_gyro()` the last run left running stops with nothing stored. The run's first `IMU(port)` starts at heading 0 too, as on a first run, unless the run already called `reset_heading()`. A setting one run changes is still in force in the next, so set what your program needs at its start. A Run from the editor still starts the IMU again (it begins with a soft reset). Checked on host models and on a bench board (the take-over in about 1 ms, the DMP not restarted, the heading kept; the run boundary's heading 0 with the settings kept); a real button run twice, by hand, is still to come.
- **Firmware: a program run again from the user button starts a kept `DriveBase` and `Pose` afresh** (the owner's ruling of 2026-10-02, as Pybricks starts every program afresh). A `DriveBase` (and its `Pose`) that an imported module made - Python keeps the module between button runs and does not run it again - used to carry on from the last run: `distance()`, `angle()` and the pose's x, y and heading went on from where the last run left them, while the IMU above now starts at heading 0. Now each button run starts such a base at `distance()` and `angle()` 0 with no maneuver in force, and its `Pose` at x, y 0 with the heading 0, as `reset()` does (with a compass among the Pose's sources too: the compass then holds the new zero, as after `reset()`); the base's `settings()`, `follower()`, `use_gyro()` and `pose`, and the Pose's sources, settings and learnt gyro bias are kept. Nothing moves. A kept `Motor` reads `angle()` 0 again when it was built with `reset_angle=True` (the default), as a fresh `Motor(port)` does; built with `reset_angle=False` it keeps its count. Checked on host models and on a bench board (the kept base at 0 mm / 0°, its Pose at 0, 0, the wheels' angles 0, nothing moved); with a compass among the Pose's sources the new zero's hold is still to be checked on the board.
- **Firmware: `IMU.heading_confidence()` says when the heading can still creep after `ready()`.** `ready()` keeps its quick start (about a second of stillness with a stored calibration), but the IMU's DMP measures its gyro bias itself only 8 to 25 s into stillness (about 14 s on the bench), and until then the heading builds on the stored calibration's bias - off by its drift with temperature, so it could creep a fraction of a degree (up to ~1.5° before 0.2.60). Without a stored calibration, a module whose gyro bias happens to be small reads `ready()` at once while its heading drifts at that bias, degrees in those seconds. `heading_confidence()` reads `0` before `ready()`, `0.5` once ready while the DMP has not measured its gyro yet, and `1` once it has (raw mode: `1` as soon as `ready()`; `dmp(True, gyro_cal=False)` stays at `0.5`, its DMP never measures one). To start from the steadiest heading, wait for `1` with the robot still and a time limit, then `reset_heading()`. The firmware sees the DMP's measurement in the DMP's memory, which it reads (about 0.5 ms of the I2C bus) in place of every other once-a-second temperature reading while the robot is at rest, and only until it has seen it (`temperature()` is then refreshed every other second); never while the robot moves or a motor drives. On a bench board without a stored calibration (three runs) the 1 came 0.7-0.8 s after the DMP's own yaw stepped down from about 0.6°/s to under 0.02°/s, every time; with a stored calibration it is still to be checked on the board.
- **Firmware: an `IMU` in raw mode takes its turn with the other devices, unless a `Pose` reads it.** Since 0.2.59 the firmware reads the `IMU` and the `Compass` - the two sensors `evn.Pose` reads - ahead of every other I2C device, and an `IMU` in raw mode (`imu.dmp(False)`, 1000 readings a second by default) was read first too, whether a `Pose` used it or not: with many devices open it took the other sensors' turns and much of the program's time (on the bench board with nine devices open, that change measured on its own before 0.2.59 shipped left a plain loop about 11 % of the board's time where 0.2.58 gave it about 26 %; in the released 0.2.59 a loop beside a raw-mode `IMU` and the same devices took about 1.7 times as long as on 0.2.58). Now a raw-mode `IMU` goes first only while a `Pose` - or a `DriveBase` built with `imu=` - reads it, when it is part of the robot's position; otherwise it is read in turn like any other device, also when it is a second `IMU` beside a robot's. The `IMU` in its default DMP mode and the `Compass` still go first. In a host model of the bench rig with a raw 1 kHz `IMU` open and no `Pose`, a program keeps about 42 % of the board's time where it kept 12 %, and the raw `IMU`'s readings are as fresh as on 0.2.58 (about 8 ms at worst); with a `Pose` on it, the `IMU` is read as often as on 0.2.59-0.2.62 (about 4 ms at worst), at that release's price. The switch follows the `Pose`: it starts when the `Pose` is built and ends when it closes. Read in turn, a raw-mode `IMU` also collects the bias average it takes by itself before `ready()` (after a second still) more slowly, so that average now lasts up to 2 s - about 400 readings with nine devices open, where 0.2.59-0.2.62 took its 1000 in about 1.2 s and counting them in turn would have taken about 5 s; with a `Pose` on it, it is always the whole 1000 readings, about 1.2 s as before. Read in turn, its `stationary()` also looks over a longer time: its last 250 readings, about 1.2 s with nine devices open, so it turns `True` up to about 2.5 s after a motion stops (0.2.58 did the same); with a `Pose` on it, about 0.6 s. On a bench board with six devices open (a shorter turn than the nine above), a busy loop beside a raw 1 kHz `IMU` with no `Pose` took 4.8 ms against 10.2 ms on the firmware before it (11.6 ms on 0.2.62), and the price the change accepts was measured there too: `imu.calibrate_gyro(500)` in raw mode with no `Pose` took 753-762 ms against 634-636 ms (18-20 % longer), and `ready()` after `imu.dmp(False)` came 350-450 ms later (about 3.0 s against 2.5-2.6 s). The board with all nine devices is still to be measured.
- **Firmware: `imu.calibrate_gyro()` waits for as long as its readings keep coming.** It gave up after a total time worked out from the sample rate, and an `IMU` read in turn with many other devices collects more slowly than its rate (in the host model of the bench rig, 500 raw readings take about 2.5 s against the 1.5 s it allowed - 0.2.58 ran out the same way). It now raises `OSError` only when no new reading has come for three periods plus the other devices' turns plus 0.1 s (about 0.15 s with nine devices open).
- **Firmware (needs the firmware of this release): a `VL53L1X` region the chip cannot select reads `status()` `'roi fail'`.** ST's range status 13 (UM2555 section 4.2: the sensor could not use the `roi()` with that centre) read `'min range fail'`, the name of status 3, so the two could only be told apart by `raw()[1]`; it now has its own name, in `status()` (and so in the Board view's live row when it shows `status`), in a `DataLog`'s `status` column and in the console firmware's `x vl` line. Every other status keeps its name. A program that tested `status() == 'min range fail'` to catch a bad region tests `'roi fail'` now (`raw()[1] == 13` works on both).
- **Firmware: the CM22-2230 12V 1:49 is re-measured on two bare motors.** Its library figures came from one motor driving a gear train; they now come from six calibrations of two motors with nothing on their shafts. For a CM22-2230 user: before its first `calibrate()` the motor starts from a closer guess of its strength (b0 5900, was 5650; the six calibrations read within 8 % of it), and `Model.state()` works from the motor's own running friction (0.25 V; the gear train's was 0.40 V). The 1:49 ratio is now verified - one output turn, then ten, against a mark on the shaft - so 3136 counts per output revolution stand (to what a mark read by eye after ten turns can show). A port you have calibrated keeps controlling from its own calibration and does not need calibrating again; only `Model.state()`'s estimate takes the new friction figure. The limits stay 700 deg/s and 5000 deg/s²; on the battery the motor runs about 760 deg/s. Do not hold it stalled.
- **Board view: the IMU row works beside your own `IMU` object.** With an `IMU(port)` of yours at the console prompt - held by a name, a list or dict, an object's attribute such as `robot.imu` or an imported module, up to two levels down (`robots[0].imu`), also after `from evn import *` - the row's live values and its calibrate / clear buttons use your object instead of replacing it; when yours is out of reach (a temporary such as `IMU(3).heading()`), calibrate and clear take the IMU back without restarting it. The row also follows your next `IMU(port)` after you close one.
- **Blocks:** the IMU's *is still* / *is ready* block has a third choice, *has calibrated its gyro (steadiest heading)* (`imu.heading_confidence() == 1`).
- Examples: `11_imu`'s complete program waits for `heading_confidence()` after `ready()`.
- Docs: the sensor reference (`imu.sample_rate()`, `imu.calibrate_gyro()`, the background refresh), the `Pose` notes and the hovers say which readings go first, and when.
- Tools: the pose's host checks run the estimator as it now runs, on the motor core: `tools/host_tests/run_pose_stall.py` and `run_pose_compass.py` tick it every simulated millisecond through a Core 0 stall too (a stall is now stepped on the wheels every 5 ms, its reset and IMU-out checks keyed to the first polls after it), the compass's follower checks judge the estimate at the instant it was computed, and `tools/host_tests/pose_compass/mutants.py`'s 82 review mutants target the new code; the new `tools/host_tests/run_pose_slices.py` runs the motor core's slices under a scheduler that lets the other core and the 1 ms tick land between any two of them (64 seeds x 20 s: every ordering rule checked at each step, the result equal to the plain order wherever the inputs were the same, the drive base's follower stepping once per estimate, 15 named cases, the compass held to 25 steps a second and the wheels to 200) and proves each rule can fail (22 deliberately broken copies, each caught); `tools/sched_sim.py` simulates the motor core's schedule with the estimator on it (`tools/host_tests/test_sched_sim.py` keeps its table equal to the firmware's).
- Tools: `tools/host_tests/run_periph_sched.py` checks the raw-mode `IMU` as rotation work, the same `IMU` read first while a `Pose` reads it and back in turn once the `Pose` closes, the DMP `IMU` read first, two IMUs side by side, `imu.calibrate_gyro(500)` (its 500 readings) with the bench rig open, the time to `imu.ready()` once the bias is dropped, with and without a `Pose` (also beside a second `IMU`), the time to `imu.stationary()` after a motion, each state's misses of the `Pose`'s 3 ms stale rule and the program's share of the board against the alternative, and the switch made and undone in the middle of a running program; `tools/host_tests/run_pose_stall.py` checks that a `Pose` marks its `IMU` while it runs and only then; `tools/bench/mpy_periph_sched.py` judges a raw `IMU` as any other device, and its busy loop by the same day's alternated run against the release before (0.2.59's stored figure is a sanity bound only).
- Tools: `tools/resource_audit.py --elf` reads the `.heap` section's size instead of assuming the SDK's 2 KB (the board-side figure takes it from the probe when it reports one).
- Tools: the CM22-2230 benches follow the bare motors (`tools/bench/mpy_cm22_profile.py` traces each calibration in 48 KB, which fits the heap; `mpy_cm22_moves.py` stalls the motor under a voltage cap below the bare motor's friction, 160 mV).
- Tools: `tools/release_gate_run.py` runs and grades the release check on the COM17 bench board too, and on one board when the owner rules so (`--boards`; the record's `coverage` names the board and what it did not cover); `run --same-image` is a dry run of the whole check against itself. The release layout has a third pad, `EVN_RELEASE_PAD_HAL` (0: no change to this image), before the IMU driver's code.
- **How this release was checked:** by the owner's ruling of 2026-10-09 the release check ran on **one** bench board (COM17, an EVN ALPHA 1.3: two EV3 Medium motors and an IMU, no compass) - its motion rows on the EV3 Medium only, its speed rows without the IMU-and-compass loop. The EV3 Large, the Pololu 25D, the CHR-GM16 and a drive base with a compass were not part of this release's check; the record is `firmware/GATE.json`.
- **Known in this release:** the owner accepted each of these for this release (2026-10-09); each was measured on the bench board COM17 (two EV3 Medium motors and an IMU, no compass), four alternating runs of this release and of 0.2.62.
  - Reading the drive base or a motor one call at a time costs more than on 0.2.62: the first `db.distance()` after a short pause 33 → 54.5 µs (+65 %), `db.angle()` 33.9 → 45 µs (+33 %), `db.state()` 63.9 → 116.5 µs (+82 %; called once about every 13 ms 449 → 478 µs, +6 %), `pose.heading()` 11.4 → 12.6 µs (+11 %), a `Motor`'s `speed()` 13 → 18 µs (+38 %), `load()` 14.5 → 19.4 µs (+34 %), `stalled()` 9 → 12 µs (+33 %) and `angle()` on a geared motor 15 → 19 µs (+27 %). These are the price of one call; a loop that reads them runs far faster than on 0.2.62 (2000 × `db.distance()` 407 → 80 µs a pass, a drive program's polling loop 2.78 → 0.19 ms a pass: the release check's rows), because the `Pose` no longer runs in your program's gaps. The cause is where this build's code happens to sit in flash (the layout chosen for the drive base's loops first); the two other layouts tried moved the cost between calls rather than removing it. Accepted by the owner, 2026-10-09.
  - `wait(1)` with nothing open returns after about 1.09 ms instead of 1.04 ms on 0.2.62 (the median, +52 µs, +5 %); it is never early and never more than 4 ms late, as before. Accepted by the owner, 2026-10-09.
  - A bare Python loop with nothing open takes 3.560 µs a pass against 3.531 µs on 0.2.62 (+0.8 %, the release check's reported row). Accepted by the owner, 2026-10-09.
  - The Python heap is 128 KB (above; accepted by the owner, 2026-10-09): a program within about 11 KB of 0.2.62's limit may now raise `MemoryError` - the bench's own 66 KB `mpy_imu_start.py` is the first that no longer compiles on the board ("memory allocation failed, allocating 10725 bytes").

## 0.2.62 (2026-10-03)
- **Firmware: the Python heap is 139 KB** (140 KB in 0.2.61): the board now keeps at least 1 KB of its static RAM free for the work planned on the second core (0.2.61 kept about 0.2 KB), and that kilobyte comes from the heap. `gc.mem_free()` reads about 1 KB less; a program that ran within 1 KB of 0.2.61's limit may now raise `MemoryError`.
- **Firmware: the CM22-2230 12V 1:49 joins the motor library** (`Motor(port, model="cm22_49")`, `evn.configure_motor(port, "cm22_49")` or the Board view's gear): a 22 mm 12 V planetary gearmotor, 185 rpm, with a 16 ppr hall encoder on the motor shaft, so 16 x 4 x 49 = 3136 counts per output revolution. The port is capped at its 12 V rating (above the battery, so the cap never binds: on the battery it runs about 740 deg/s), it runs on the EV3 Large control class with `control.limits()` 700 deg/s and 5000 deg/s², and its encoder counts with its drive on the EVN cable. **Its figures were measured through an external 1:1 gear train with backlash** (three `calibrate()` runs of one unit: b0 5309-5951, τ 16.5-18.4 ms, running friction 388-406 mV, 1136 deg/s at 12 V against the seller's 1110): the library's model of the motor, its first-guess b0 and its limits come from those, and the motor will be measured again on a bare shaft, which may change them. Calibrate it once (`m.calibrate()`, about 11 s, shaft free) before its first closed-loop move. On the bench (through the train, calibrated) it finished every move within 0.22° of its target (two encoder counts; 0.08° on average) and ran the same moves 12-17 % faster than the same motor configured as `"custom"`, which starts from a lower acceleration (2400 deg/s²). Do not hold it stalled: on a full battery its stall reaches the gearbox's 8.5 kg·cm maximum (by the seller's table) and about 5x the motor's rated current. Another ratio of the family (1:3.5 to 1:510) is a custom motor with 16 x 4 x the ratio counts.
- Tools: the host tests know the CM22-2230 (the runaway guard, a clean calibration on the real `adrc.c`, the plausibility band against its three records and a drive base up to its τ ceiling, its plant block on the real observer); its bare-shaft re-profile is a tracked bench (`tools/bench/mpy_cm22_profile.py`, `cm22_ripple_metrics.py`, and `mpy_cm22_turns_hand.py`, which checks the 1:49 against a mark on the output shaft); its closed-loop check is one too (`tools/bench/mpy_cm22_moves.py`: run_angle at two accelerations, `run()` steps, a hold and a stall under a voltage cap below the motor's friction, with `cm22_moves_metrics.py`).
- **Firmware: a drive base with an IMU and a compass is back to 0.2.59's speed.** On the bench's drive-base board (EV3 Medium wheels, an IMU and a compass, the release gate's four alternating runs), a Python loop beside an `evn.Pose` runs 13 % faster than on 0.2.61, the Pose's own cost per pass is 14 % lower, `DriveBase.distance()` 4 % and a drive program's polling loop 2 % faster; against 0.2.59 every one of them is now within run-to-run noise (the polling loop the same to the microsecond), and a loop reading the IMU and the compass is 6 % faster than on 0.2.59. 0.2.61's known issue for those rows no longer applies. The code is 0.2.61's; what moved is where some of it sits in memory.
- **Known in this release:** as in 0.2.61, on a Pololu 25D (or any motor whose rotor cogs) moves overshoot their target more than on 0.2.59 and report `done()` a little later - 0.2.60's change that brings the shaft to rest in the detent nearest its target; the final position error is better than on 0.2.59. On the bench board's two Pololu 25D (the loaded move set, eight alternating runs): overshoot 1.23° against 0.2.59's 0.75° (0.2.61: 1.27°), `done()` 477 ms against 472 ms; the CHR-GM16 and the EV3 Medium move as on 0.2.59. Accepted by the owner ("Accept both, publish", 2026-10-03); the release gate's record is `firmware/GATE.json`.

## 0.2.61 (2026-10-03)
- **Firmware: a motor holding a load keeps holding it when the next command comes.** `hold()`, and `run_target()` / `run_angle()` from a hold, used to forget the load the controller had learned (an arm's weight, something it pushes against), so the shaft sagged until it had learned the load again. The load is now kept, and a move's start push adds to it; an arm lowered under its load no longer drops a few degrees after it stops. `hold()` holds the load itself: an arm that `run_target()` lifted into place no longer keeps the extra push that turning against friction needed. An arm clearly light enough for friction to hold (under about 85 % of the motor's breakaway) is held with no push at all, as before; one close to the breakaway, where the controller cannot tell whether friction alone would hold it, is held with a push just beyond it (about 1.15x the breakaway), so it cannot slip. After a slow lift (about 20°/s or slower, where the motor moves in small jerks) `hold()` cannot tell the arm's weight from the friction and keeps the whole push that lifted it: the arm does not sag, but a light arm is held with a push it does not need. A motor that nothing blocks, calibrated with its mechanism, runs as before (on the CHR-GM16 its moves now settle a fraction of an encoder step differently, below); against an end stop (`run_until_stalled()`, a target 3° or more past the stop) it runs as before until `hold()` re-targets it there. A `DriveBase`'s wheels keep the previous behaviour. The carried load is measured so far only in the host model, for the EV3 Medium and Large (an EV3 Medium holding an arm at 1.5x its breakaway: `hold()` sagged 6° before, 0° now, after a fast or a slow lift; an arm just over its breakaway, lifted into place and settled: 2.7° on average before, 0.07° now); the Pololu 25D, CHR-GM16 and JGA25 are not yet measured under a load, and on the CHR-GM16 and JGA25 the load is learned only on moves of about 50°/s or faster. On the bench, the hold change built on 0.2.59 (md5 67360cd9 - not yet this release's image, which also carries 0.2.60's changes) ran the move sets of two Pololu 25D and two CHR-GM16 motors with the shafts free, alternately with 0.2.59: every move of the loaded set done (68 of 68 in every run) and no missed control tick (an earlier build did the same with two EV3 Medium motors); in the short-move sets 3 of 64 Pololu 25D moves, each a five-degree move, stopped 3-5° short at a gear detent and never reported `done()`, as 3 of 64 did on 0.2.59 (the earlier build: 6 of 96, against 4 of 96); the Pololu 25D otherwise as on 0.2.59, its short moves overshooting a little less; the CHR-GM16's moves settle a fraction of an encoder step differently - pooled over two benches, short moves end 0.024° further from their target on average and long moves' peak to peak after `done()` is 0.06° larger, and on the second bench the drift after `hold()` is 0.014° more, every one well under one encoder step (0.204°), the end positions to the step the same. With nothing to carry the new `hold()` never acts there, so this shows only what else changed. On this release's image, against 0.2.60 and 0.2.59 on the two bench boards (four alternating runs of each, the shafts free: the loaded move set per motor model, then its slow moves and `hold()` from a hold): every move done in every run (68 of 68 on the Pololu 25D / CHR-GM16 board, 34 of 34 on the drive-base board), no stall, `hold()` after a slow move sagging 0° in every run, and no missed or late control tick in any run of any release. The means, 0.2.60 → this release (0.2.59 in brackets), the standard moves, then the slow moves: the EV3 Medium (drive-base board, ports 2 / 3) overshoots 0.52 → 0.69° (0.47), then 0.74 → 0.79° (0.76), ends 0.06 → 0.06° (0.11), then 0.20 → 0.18° (0.22) from its target, settles in 529.0 → 529.5 ms (531.5), then 465 → 477 ms (452), and reports `done()` after 589.2 → 587.4 ms (587.2), then 760 → 749 ms (745); the Pololu 25D (1 / 4): overshoot 1.17 → 1.16° (0.81), then 2.01 → 1.83° (1.97), final error 0.63 → 0.63° (0.77), then 1.19 → 1.11° (1.41), settle 546.9 → 546.8 ms (541.4), then 695 → 702 ms (754), `done()` 476.9 → 475.8 ms (473.2), then 727 → 720 ms (698); the CHR-GM16 (2 / 3): overshoot 0.31 → 0.23° (0.30), then 0.36 → 0.39° (0.40), final error 0.00 → 0.00° (0.003), then 0.001 → 0.00° (0.00), settle 481.8 → 482.5 ms (482.1), then 435 → 441 ms (446), `done()` 508.8 → 508.0 ms (508.8), then 693 → 696 ms (698). No row is slower than 0.2.60 beyond its noise. Against 0.2.59 the Pololu 25D's overshoot and `done()` time are slower (Known in this release, below); its settle and slow `done()` times, slower than 0.2.59 over the first four runs, were within their noise over eight runs of each (settle 552.2 ms on 0.2.59, 550.9 ms on this release; slow `done()` 711.7 and 721.4 ms).
- **Known:** the motor cannot feel a load taken away while it holds still - a weight lifted off, an arm lowered onto a rest that now takes its weight, a load that changes in the last few milliseconds before a command. It keeps pushing as if the load were there (up to about 2 V on an EV3 Medium), drawing current for as long as it holds, and the next command starts with the old push: a lurch or slip of a few degrees (more than on 0.2.59 when the load changed just before the command) until the controller catches up. A push beyond the breakaway does not wait for a command: once the load is gone the shaft turns on its own until the controller catches up, as on 0.2.59 for a heavy arm (in the model about as far as before for an arm at 1.5x its breakaway). An arm just over its breakaway now jumps further when its load is taken off - in the model about 5° on an EV3 Medium, where 0.2.59 jumped 1.5-3° after letting the arm sag about 4° at `hold()` first, which it now does not (sag and jump together about 5° against 6.4-7.6°). That now also includes an arm held close to its breakaway (from about 85 % of it), which `hold()` holds with a push just beyond the breakaway - more than friction alone needs, drawing current where friction alone might have held it. If its load is taken off while it holds, it jumps a few degrees on its own (in the model about 5° on an EV3 Medium and 1.5-1.7° with a wheel's calibration, where 0.2.59 stayed still; 21-23° in a plain model of the Pololu 25D, without its cogging), and its next move starts with that push (in the model an EV3 Medium's first drive on the move up is about 3.5 V where 0.2.59 gave 1.4 V, and on the move down about 0 V against -1.4 V; the moves track better on average). Use `stop()` when the motor need not hold. `hold()` called while a heavy arm is still settling at its target (in the model this can last a second or more after a slow move) holds it as before this release: it sags until the controller has learned the load again. So does an arm lowered slowly onto a target with a load just over the breakaway (its push is let go as it stops, before any `hold()`), and an EV3 Large holding an arm just over its breakaway (its rotor has almost no running friction to stop a slow creep): a slip of a degree to four, as on 0.2.59. In the model a few slow moves (20°/s or slower; 15 of about 1 200, 13 of them a light arm lowered) that 0.2.59 stopped on target slide 1-3° past it before any `hold()` (others land closer), because the carried load changes how the motor's small jerks fall. After an explicit `hold()`, the next move of an arm under about 85 % of the breakaway starts as it did before this release, unless a slow lift left the whole push that lifted it in place (above).
- **Firmware: `evn.Pose` with a compass takes the compass's heading as soon as it joins** (the `Pose` built, a field that becomes the Earth's, a calibration installed) instead of holding heading 0 for 0.8 s and then snapping to it unannounced; the position so far is turned with it, and the frame is then refined onto the mean of up to 16 readings. The join is not taken in a turn faster than 30°/s. Nothing moves: a `DriveBase` with `use_gyro(True)` re-anchors on the join and turns its ideal robot with the refinement, which lands at once even in the middle of a turn - so the gyro's scale error on the program's first turn after building a `Pose` stays out of the drive base's reference. A turn in place then ends where it was commanded: the compass corrects the heading at the next stop (a gyro within the 5 % allowed for, also when the compass's reading was refused for the whole turn). After driving with the compass's reading refused (a drive motor's field reaching it), the first stop is not where the compass last agreed, so a turn's error found there is held - the robot off its command by it - and corrected at the next stop 20 cm or more away, where the compass reads the same. `reset(heading=...)` keeps its frame (it used to be undone 0.8 s later): the compass is re-referenced to it from readings taken with the heading still the reset's and the robot standing still - at once from those before the reset, so a turn may follow straight away - and then corrects the drift in it. `Compass.north()` or a new calibration leaves a frame `reset()` chose alone. `sources()` leaves `'compass'` out while it contributes nothing (while its frame is measured - about 0.6 s once the robot stands still, up to 5 s for a robot that never does - and while a disagreement is held).
- **Firmware: frame readings are taken standing still** - the wheels not commanded to move and within about one encoder step for 0.3 s, so a motor holding its position and hunting a step back and forth counts as still, and the first milliseconds of a drive do not. Readings taken while the speed changes (the chassis pitches) wait, and so do readings taken while driving, which carry a drive motor's field if it reaches the compass. Only when the robot turns before it has stood still with the frame's heading are the readings it took cruising straight used, with that field in them: let the robot stand still for a second before or after `reset()`, and keep the compass away from the drive motors.
- **Firmware: with the IMU and the wheels, a compass that disagrees by more than about 5° is held, not followed** - a steel table leg the robot drives up to, a drive motor's field while driving, something magnetic brought near the robot standing still, even slowly. It is taken as right only after a break in the gyro's record, or when the gyro's scale error (5 % of the turning since the compass last agreed within its noise) can have made it, seen steady at rest where the compass last agreed (for the frame of a join or a `reset()`: where its readings were taken standing still, at one place, not where it was finished - a robot that stood still for 0.3 s or more before it drove off has the frame measured where it stood, not at its next stop; one that drives off at once has it measured at its next stop, and a disturbance there goes into the frame) or at two places 20 cm apart: so a turn in place with a gyro that reads a few % high is corrected at the next stop, and a steel table leg met after a straight and a turn is held - unless the frame was measured beside it: let the robot stand still for a second after building the `Pose` or `reset()`, before it drives off. A disagreement within about 5°, or one that builds up slowly before it passes 5°, still pulls the heading through the compass's ordinary corrections.
- **Firmware: the Python heap is 140 KB** (141 KB in 0.2.60): the learned load across a hold and the compass's frame took the last of the board's static RAM, and the drive base has the first claim on it. `gc.mem_free()` reads about 1 KB less; a program that ran within 1 KB of 0.2.60's limit may now raise `MemoryError`.
- **Firmware: `Motor` getters read one short snapshot and allocate nothing an integer does not need.** `angle()`, `speed()`, `load()`, `stalled()`, `model.state()` and `control.stalled()` read the motor's state in one short copy and round in integers where they can (`angle()` returns a small integer, as MicroPython itself would, where 0.2.60 built a long integer every call). Values are unchanged. On the bench board with the Pololu 25D and CHR-GM16 motors (alternating runs, 0.2.60 → this release): `angle()` 27 → 10 µs a call, a geared motor's `angle()` 27.1 → 14.4 µs, `stalled()` 15 → 9 µs, 2000 × `m.angle()` 37.7 → 7.7 µs a pass; called repeatedly, every getter is as fast as on 0.2.60 or faster on both boards, but the first call after a pause (one call about every 13 ms) is slower beyond its noise for `done()` on this board, 173 → 206 µs (+19 %), and on the drive-base board (the IMU and the compass attached) for `speed()`, 222 → 308 µs (+39 %), `stalled()`, 181 → 245 µs (+36 %), and `control.stalled()`, 174 → 246 µs (+41 %).
- **Firmware: the millisecond service loop's own path runs from on-chip RAM** (USB housekeeping, the peripheral dispatcher, the wheel readings an `evn.Pose` takes and its compass's standing-still check, the wheel angles `DriveBase.distance()`, `angle()` and `state()` read), where in flash it collided in the flash cache with the Pose's filter, so more of the processor is left to your program while a Pose runs; this release also chooses where its code sits in flash for the drive base first. On the two bench boards, four alternating runs of each release, 0.2.60 → this release (0.2.59 in brackets), with a `Pose` on the wheels: a drive program's polling loop (`db.distance()` / `pose.heading()` against a limit) 413.1 → 111.5 µs a pass (798.8), 2000 × `db.distance()` 118.6 → 31.7 µs a pass (105.5), what a running Pose takes from a busy Python loop 4.32 → 2.35 µs a pass (4.23); with a `Pose` on the wheels and the IMU, the compass attached: the polling loop 7.02 → 6.45 ms a pass (6.34), 2000 × `db.distance()` 988 → 873 µs a pass (825), what the Pose takes from a busy loop 472 → 119 µs a pass (102); every one of these rows is faster than on 0.2.60 on both boards; the drive-base board's three are slower than on 0.2.59 (Known in this release, below). In the layout timing every `Pose` and `DriveBase` getter is as fast as on 0.2.60 or faster on both boards, except the first `db.stalled()` after a pause (one call about every 13 ms) on the drive-base board: 216 → 269 µs (+25 %).
- Tools and benches: `tools/bench/mpy_loaded_moves.py` adds a slow pass per port (slow moves and `hold()` from a hold; `SLOW = False` runs the earlier set alone) and `loaded_moves_metrics.py` tables it; `mpy_pose_rest.py` checks the compass's join, `reset()`'s frame and a garbage collection under a live `Pose`; `mpy_chr_observer.py` dithers its sample wait and `chr_observer_metrics.py` judges the reference and candidate logs in the order they ran, with a drift term (a pair it cannot judge is INCONCLUSIVE, exit 2); `tools/free_port.py` starts the wrapped command once its first sweep has closed the port's holders instead of after a fixed 1.5 s.
- Tools: `tools/bench/getter_timing_ab.py` grades every row of `mpy_getter_timing.py` (every Motor, Pose, DriveBase, IMU / compass and cold-call row (one call about every 13 ms), the three busy loops, a drive program's polling loop) against the pooled run-to-run noise of both images, three runs an image, checks that every run saw the same devices, the IMU ready and the same live Pose sources, and asks for one more pair before failing on noise; one question a mode: `--draws` (is a change's code slower, apart from the flash layout it drew), `--release` (the image a release ships against the last release; a regression that stands goes to the owner, and only the owner's own dated acceptance, `--accept`, makes it a known issue), `--trade` (does the RAM given to the drive base pay; a run that cannot decide - a run given twice, runs of two script versions - is rerun, never read as a lost trade). `mpy_getter_timing.py` times each cold call (about every 13 ms, poll-free) right after a short service poll, so a poll never lands inside it (the Pose's rows flipped between two values run to run before), and prints the margin it left. `tools/bench/mpy_core0_bank.py` checks the RAM-resident service path on the board (the poll, the button, the I2C scan flag, a smoke test of the Pose's wheel reads; the on-board LED's heartbeat and the 2 s long-press reboot with the owner, both seen working: the blue LED blinks 5 times a second while a computer holds the port open and once idle). `tools/xip_model.py` models the Pose with its IMU and compass (`--sources`) and what a set of functions in RAM would buy (`sram`); the release picks its flash layout for the drive base (`EVN_RELEASE_PAD_*`, `tools/bench/README.md`).
- Tools: the release gate (`tools/release_gate_run.py` on a bench board, with `tools/bench/mpy_gate_core0.py`; `tools/release_gate.py`, `tools/release_gate_sim.py`). A firmware release ships only after four alternating runs against the previous release - and against the last release without a known slowdown, 0.2.59 for this one - on both bench boards: the loaded move set per motor model (its slow moves and `hold()` graded on their own) and the Python-side timings a drive base depends on (a drive program's polling loop, what a running `Pose` takes, `db.distance()`, a busy loop, and on the drive-base board the IMU + compass loop). A row slower than its reference by more than 3 standard errors of the runs' own noise gets four more runs, and fails if it is still beyond 3.4 standard errors over all eight; a slower row, or a move left undone more often than with the reference, ships only as a known issue the owner accepts, and a missed control tick never. `tools/release_public.py` refuses a new firmware without that record (`firmware/GATE.json`).
- **Mostly fixed: 0.2.60's known issue.** Python code that reads the IMU and the compass ran slower on 0.2.60 than on 0.2.59, and a program with an `evn.Pose` on the IMU much slower (0.2.60's note below). The cause was where a build's Core 0 code sits in flash; this release runs the service loop's own path from on-chip RAM and chooses its flash layout for the drive base (above). On the drive-base board (two wheels, the IMU and the compass; four runs of each release, alternating), 0.2.59 / 0.2.60 / this release: a loop that reads the IMU and the compass every pass 9.85 / 11.68 / 9.07 ms a pass; the same loop with a `Pose` running on the wheels and the IMU 17.90 / 18.77 / 16.74 ms a pass; the spacing of that loop's samples while the motors move 13.34 / 15.81 / 12.30 ms; a busy Python loop with that `Pose` running 112.3 / 488.4 / 131.9 µs a pass, which leaves a Python program about 2.7 % (3.6 % on 0.2.59, 0.8 % on 0.2.60: a bare busy loop's pass over this one's) of the board's main core (Core 0). The two IMU + compass loops and the sample spacing are faster than on 0.2.59; the busy loop with the Pose is not: over eight alternating runs 111.4 µs a pass on 0.2.59 against 133.1 µs (+19.4 %), what the Pose takes from it 101.0 → 120.4 µs (+19.2 %) (Known in this release, below). With the compass also fused into the Pose (the layout timing on the same board, not a gate row), what the Pose takes from a busy loop is 269 µs a pass on 0.2.59, 877 on 0.2.60 and 732 on this release: that part of 0.2.60's slowdown is only partly recovered. Motor control runs on the other core (Core 1) and is unaffected: every move done and no missed or late control tick in any of the gate's 20 runs on either board.
- **Known in this release:** on a Pololu 25D (or any motor whose rotor cogs), moves overshoot their target more than on 0.2.59 and report `done()` a little later; this came with 0.2.60's change that brings the shaft to rest in the detent nearest its target (0.2.60's notes below), and the final position error is better than on 0.2.59. On the bench board's two Pololu 25D (the loaded move set, eight alternating runs of each release), 0.2.59 → this release: mean overshoot 0.79 → 1.26° (+59 %), `done()` after 472.4 → 476.3 ms (+0.8 %), final error 0.84 → 0.59° (-29 %); against 0.2.60 each is the same within its noise (overshoot 1.17 → 1.16°, `done()` 476.9 → 475.8 ms, final error 0.63 → 0.63°; four runs of each). On the drive-base board (two wheels, the IMU and the compass; a `Pose` on the wheels and the IMU, eight alternating runs of each release) four Python-side timings are slower than on 0.2.59, 0.2.59 → this release: a busy Python loop with the Pose running 111.4 → 133.1 µs a pass (+19.4 %), what the Pose takes from it 101.0 → 120.4 µs (+19.2 %), 2000 × `db.distance()` 825.8 → 874.5 µs a pass (+5.9 %), a drive program's polling loop 6.34 → 6.44 ms a pass (+1.7 %); every one is much faster than on 0.2.60 (488 → 132 µs, 472 → 119 µs, 988 → 873 µs, 7.02 → 6.45 ms; four runs of each), and the loop that reads the IMU and the compass with that Pose running is faster than on 0.2.59 too (17.90 → 16.74 ms a pass, -6.5 %). On the Pololu 25D / CHR-GM16 board (the layout timing): the first `Motor.done()` after a pause (one call about every 13 ms) takes 173 → 206 µs against 0.2.60 (+19 %), and a loop that reads an attribute 2000 times (`evn.battery.voltage`) 7.8 → 8.6 µs a pass against 0.2.59 (+11 %). On the drive-base board the first call after a pause of `speed()`, `stalled()`, `control.stalled()` and `db.stalled()` is slower than on 0.2.60 (222 → 308, 181 → 245, 174 → 246, 216 → 269 µs). The owner accepted all these rows for this release (2026-10-03). The price of a `Pose` with the compass fused is named with its numbers above.

## 0.2.60 (2026-09-29)
- **Firmware (needs the firmware of this release): `evn.UART` is MicroPython's `machine.UART`** (as on the Raspberry Pi Pico): `UART(id, baudrate=115200, bits=8, parity=None, stop=1, *, timeout=0, timeout_char=0, invert=0, txbuf=1023, rxbuf=255)` on Serial 1 or 2, a stream with `read([n])`, `readinto(buf[, n])`, `readline([size])` and `for line in uart` (`read()` / `readinto()` wait the object's `timeout` for the first byte and `timeout_char` for each next one, `readline()` waits `timeout` for every byte); `init()` changes only the settings it is given; `flush()`, `txdone()`, `sendbreak()`, `deinit()`, `UART.INV_TX` / `UART.INV_RX`; `print(uart)` shows every setting. EVN keeps its own rules: `write()` queues every byte and never times out, `init()` and re-opening an open port never drop a queued or received byte, one object per serial header, and `overflow()`, `flush_rx()` and `repl()` stay. The differences from `machine.UART`, each with its reason, are listed in the API reference.
- **Changed: `UART.readline()` keeps the line's `b"\n"` and waits the object's `timeout`** (0 unless you set one) instead of 5 s. `.strip()` the line, and give the wait to the constructor (`UART(1, 9600, timeout=1000)`) or to the call (`readline(timeout=2000)`): an old `readline(2000)` now asks for at most 2000 bytes and returns at once. `Bluetooth.readline()` is unchanged.
- **Firmware:** a `Bluetooth` object opened on a header a `UART` left at another format (7 data bits, parity, 2 stop bits, inverted lines) sets it back to 8N1.
- **Firmware: `evn.I2C` has MicroPython's `machine.I2C` methods, with the same arguments.** New `readfrom_into()`, `writevto()` and `readfrom_mem_into()`, a positional `stop` on `readfrom()` / `readfrom_into()` / `writeto()` / `writevto()`, and `addrsize=8/16/24/32` on the `*_mem` methods (the address sent most significant byte first): a MicroPython driver that is handed an `I2C` object runs unchanged on `evn.I2C(port)`. `writeto(addr, buf, False)` holds the write (at most 4 writes / 32 bytes) and sends it at the start of the object's next call, so the usual `writeto(addr, bytes([reg]), False)` then `readfrom_into(addr, buf)` register read works; an error in the held write is raised by that next call. A read with `stop=False` raises `ValueError` (a read always ends with a STOP). `writeto()` and `writevto()` now return the number of bytes acknowledged (an int, where `writeto()` returned `None`). The board asks for no STOP between the held write and the read (a repeated start, as in `readfrom_mem()` and every built-in sensor's register read); a capture of the bus proving it on the wire is still to be made.
- **Firmware: `evn.I2C(port, timeout=50000)`** sets how long one call may take, in µs (1..2000000), 50 ms by default as MicroPython's `machine.I2C` on the Pico. Chips that hold the clock low while they measure (an Si7021 / HTU21D read in hold-master mode, an SHT3x clock-stretched single shot) no longer time out: every call had a fixed 5 ms before. A long transfer still never times out by being long. A call holds the board's sensor service (the IMU, the compass, `evn.Pose` and a `DriveBase`'s `use_gyro(True)` correction) until it ends, so on a robot driving with `use_gyro(True)` keep transfers short: start a measurement and read it on a later pass (the chip's no-hold mode), or pass a smaller `timeout=`.
- **Firmware: every `evn.I2C` transfer method takes up to 4096 bytes** (`readfrom()` / `readfrom_mem()` took 256, `writeto_mem()` 255), so a whole EEPROM page fits; on a slowed port, what fits one second of the bus (`freq // 9` bytes). 4096 bytes are about 0.1 s of the bus at 400 kHz, during which the sensor service waits (above).
- **Firmware: `calibrate()` refuses a result that is not plausible, instead of storing it.** A CHR-GM16 whose wheel caught now and then stored b0 3214, tau 39 ms and no running friction - half the motor's b0 - without a word, and then hunted on it. The calibration now checks, as soon as its pulses are done (before the slow ramps), that its four pulses agree on the motor's response time (the slowest at most 3x the fastest: one motor has one time constant) and, on a port set to a CHR-GM16 or an EV3 Medium (with the gear, `evn.configure_motor` or `Motor(port, model=)`), that the running friction is not far below the model's (under 0.3 of its figure, and never under 0.15 V) while everything else looks like that motor. A result that fails is not applied and not stored - the port keeps the calibration it had - and `calibrate()` raises `RuntimeError("calibration failed: the four pulses disagree on the motor's response time ...")` or `("calibration failed: running friction far below this motor model's ...")`: free the shaft, check the motor chosen for the port, and calibrate again. A load that grows with the speed (a fan, a propeller) also fails the friction test, although the rest of its result would be about right: calibrate the motor without it (behind gear play, where the calibration mends its first pulse - below - the test is not applied and such a load is stored, its b0 about right). None of the 113 good calibrations on the two bench boards (EV3 Medium, CHR-GM16, Pololu 25D) would have been refused by the friction test, none of the 56 whose pulse times were logged by the pulse test. A motor calibrated under its mechanism (a wheel, a gear train) is not held to its bare figures, and a motor of another kind on the port (an EV3 Large on a port set to EV3 Medium, say) is stored with the warning below, as before.
- **Firmware: gear play no longer spoils a calibration.** The calibration's first pulse starts from wherever the shaft was left, so a mechanism's gear play, or a touch only that pulse met, distorted it alone - and with it the stored numbers (in a host model of the calibration, a motor behind 20-30 degrees of play stored two thirds of its b0, or was refused). The calibration already repeats that pulse at its end (the drift check); when the other three agree with the repeat and not with the first pulse, the first pulse now takes the repeat's response time, and its speed is read from the second half of its own record, after the play was taken up. A touch that pulse alone met late in its record (in that second half) is not mended: it stays in the stored numbers and shows as the drift check's note (in the host model, a light touch 350 ms into the first pulse stored 0.60 V of running friction for the motor's 0.42 V, with the *warming up* note). It keeps its place in the pulse order, so the drift check still runs and a mechanism warming up during the calibration is still warned about and does not tilt the result (in the host model, behind 10-30 degrees of play with the friction changing while it was measured, the running friction lands within 23 mV in 9 of 10 cases, for mechanisms whose time constant is up to about 50 ms; one three or four times slower than its motor read up to about 110 mV high). The running-friction test below is not applied to such a calibration.
- **Firmware: `calibrate()` says at once when the result is outside the range its motor model is known for** (`WARNING: Motor(n): stored b0 is not plausible for this motor model`, usually another kind of motor on the port), as `Motor(n)` does at every boot; it used to appear only after a reboot. The result is still stored and used. When the drift check warns too, one note names both. The Board view shows the warning beside its "calibrated" message.
- **Firmware: the CHR-GM16-030PA 9V 1:63's library model comes from its own calibrations.** The observer's model of this motor - what `motor.model.state()` reads, and the model of the `'pid'` control law - now takes the speed per volt, the time constant and the running friction that eight `calibrate()` runs of two units measured (137.7 deg/s per V, 21.7 ms, 0.41 V; it carried the seller's no-load (143.3 deg/s per V) and the first unit's 22 ms and 0.54 V). Checked on the host with the real observer code against the two units' measured constants, on a free shaft: its estimation error is now within about 1° (up to 3.6° before, at full speed; `model.state()`'s angle also runs ahead of `angle()` by the speed x 3 ms, as it always has - the estimate is the next 5 ms step's) and its current reads about 26 mA (34 before). How the motor moves does not change under the default control law, which runs every port on its own calibration and never reads this model; under `control.law('pid')` the model feeds the control itself, and that law has not been benched with it. Correction to the 0.2.43 entry below: the no-load speed `calibrate()` reported there, 1179 deg/s, is at 9 V (the calibration prices it at the motor's rated voltage), not at the 8.12 V battery - this motor runs about 8.5 % under the seller's 1290 deg/s, and that comparison cannot confirm the 1:63 gearbox (the encoder is on the motor shaft).
- **Firmware: a Pololu 25D (or any motor whose rotor cogs) now comes to rest in the detent nearest its target, not in the one before it.** At the end of `run_angle()` / `run_target()` / `track_target()` the controller used to let the shaft settle as soon as it was within half a detent of the target, and a shaft still short of the crest in front of the target's detent then fell back a whole detent (6.2 deg): on the bench's short set 22 of port 1's 80 moves ended more than 1.5 deg short of the target against 14 long, on both 0.2.58 and 0.2.59, and the shaft often wobbled for a second or more before it settled. Now, once the move's profile has ended, the controller aims at the detent nearest the target and lets the detent take over only when the shaft is inside it. `done()` is also `True` when the shaft rests in that detent (within 2.5 encoder edges of it, 1.9 deg on the Pololu: up to about 5.2 deg from the target; before, a short move that stayed in its start detent could hold there quietly and never report done). A `track_target()` fed a target that wanders about the point between two detents (a joystick, a sensor) no longer flips the shaft from detent to detent: the aimed detent changes only once the target has moved a quarter edge past the midpoint. In the host model of the bench's move sets (the rig's two Pololu 25D, the detent at every position against the encoder): moves resting in another detent than the target's 20 % -> 1.2 % (short moves) and 21 % -> 0 (the reversal repro), moves ending more than half a detent off 16 % -> 2 % / 0.1 %, every move done within 3 s (84 and 224 were not), the time from the end of the move to the final rest 0.5 s -> 0.07 s (mean; the slowest 4.5 s -> 0.6 s), and no bias any more between resting short and resting long. If the controller's idea of where the detents are has gone wrong unseen (the cable out and the shaft turned), an endpoint that keeps hunting around the aimed detent for a second gives that detent up and runs 0.2.59's endpoint for it, keeping the detents' phase - not always as well as 0.2.59 settled: in the host model, with the phase 2 to 4.5 encoder edges off one way, 3-16 % more of the short moves still hunt 5 s after `done()` than on 0.2.59 (none more often never done), and a `track_target()` held or wandering near one spot with the phase 2 edges or more off can hunt with swings of up to about 25° where 0.2.59 sat still (still open); a shaft held against an obstacle and a long `track_target()` step on its way do not count as hunting (host model: 0 of 80 stalls and 0 of 112 long steps set it off), and a steady load that makes the endpoint hunt falls back to 0.2.59's endpoint too (with a steady 0.3 / 0.6 / 1.0 V load 31 / 198 / 232 of 768 short moves never report done, against 107 / 312 / 331 on 0.2.59). The target and `control.state()`'s reference are unchanged. Motors that do not cog (LEGO, JGA25, CHR-GM16) run exactly as before, and so does a Pololu until the controller has learnt where its detents are (its first coasted rest after power-up or `calibrate()`). The Python heap is 141 KB (142 before) to make room. On the bench (COM7, alternated with 0.2.59) port 1's short moves ending more than 1.5 deg short fell from 46 to 22 of 80, rests in another detent from 10 to 6 (port 1) and 16 to 4 (port 4) of 160, and the reversal repro's late rests in another detent from 12 to 0 of 72 on each port. It also found one case that got worse, now fixed: a Pololu that lands in its target's detent before the move's profile has ended, past the detent's bottom, was held there by the cogging compensation until it crept over the crest into the next detent (port 4's `run_angle(50, -10)` after a `+10`: 21 of 36 moves swung more than 5 deg past the target and back, against 5 of 36 on 0.2.59). Now, once the shaft has passed the bottom of the detent the move will end in, the controller stops cancelling that detent and lets it brake the shaft (host model, detents of a less-than-ideal shape: 63 of 132 such moves -> 0; over 256 detent shapes such swings fell by a third and nothing else got worse). On the board (COM7, alternated with 0.2.59 again) that move swung more than 5 deg past the target on 0 of 36 moves (0.2.59: 4 of 36), no move of the reversal repro did on either Pololu (0.2.59: 2 of 144), and the gains above held (every move done; rests in another detent 9 -> 3 and 9 -> 5 of 160 short moves, 22 -> 0 of 144 reversal moves). Still open: a positive move to a target about halfway between two detents can swing back one detent and forward again into the target's detent in the first 0.1 s or so after `done()` first reports `True` (24 and 11 of the reversal repro's 36 positive moves on the two ports, 0.2.59: 1 and 0), and on the bench the rests lean long of the target (more than 1.5 deg long on about a third of the short moves, short on about a fifth).
- **Firmware: a `DriveBase` keeps one clock for both wheels.** When one wheel is held back - blocked, or loaded more than it can drive - its move waits (as a `Motor` has since 0.2.22), and now the other wheel waits with it and both carry on together, so the robot stays on the line or arc it was asked for instead of turning about the held wheel; `drive()` does the same, also when your program calls it over and over in a loop (a line follower, a **drive at** block in a forever loop). In the host model on two EV3 Mediums, a wheel blocked for 0.15 s in a 30 cm straight leaves the robot 4.7 mm off the line instead of 61 mm, a 90° turn in place 4.2 mm off the spot instead of 18.6 mm, and `drive()` keeps its heading instead of turning 25° for good. A wheel the runaway guard coasts now stops the other wheel where it is at once, instead of letting it drive on until your program's next `DriveBase` call. Nothing changes while neither wheel is held back (the same motor commands tick for tick). The shared wait is the default `"adrc"` controller's: wheels switched to `control.law("pid")` drive exactly as before (their start-up stiction pause is not shared); with one wheel on each law, the `"adrc"` wheel's wait holds the `"pid"` wheel, never the reverse.
- **Firmware: `drive()` called again ramps from where the wheels are.** Each `DriveBase.drive()` call now starts its two wheels' ramps from the speeds they are at, not from the speeds your previous call asked for, so the same `drive()` called over and over in a loop (a **drive at** block with a turn rate in a forever loop) drives exactly the path of one call (with `use_gyro(True)` each call still restarts the pose correction, so such a loop is not corrected yet), and a line follower's changing command still brings both wheels to their new speeds together. The same holds for a `drive()` made while a `straight()` / `turn()` / `curve()` with `wait=False` is still running, or while the wheels are still rolling after `stop()` or `evn.stop_all()`: both wheels start from the speeds they have. Before, a call repeated before its ramp had ended restarted both wheels at the straight acceleration: in the host model on two EV3 Mediums, `drive(400, 90)` called in a loop turned 79-83° in its first 1.2 s instead of 93°, a spin changed into a straight mid-ramp could leave one wheel creeping to its speed for over a second, and a `drive()` onto a running maneuver ended its two wheels' ramps up to 0.24 s apart. And when one wheel's ramp would need more than the weaker motor's acceleration limit, both ramps are now slowed together, so the arc during the ramp is kept (before, only that wheel was slowed). A straight `drive()` from standstill is unchanged.
- **Firmware: a still IMU keeps its heading.** Whenever the robot is still and no motor drives, the gyro bias a stored calibration leaves (its drift with temperature) is measured and taken off `IMU.heading()` and `angular_velocity()`, and off the gyro `evn.Pose` integrates: the heading no longer creeps about 1.4° in the seconds after `ready()` before the DMP's own calibration lands, and the pose's gyro no longer jumps when it does. (Host model, not yet on the board: a calibration 0.1-0.15°/s off, `heading()` within 0.14° over 25 s where the DMP's own yaw moved 2.2°; an uncalibrated IMU moved right after `ready()` drifts no more than before, at the bench's gyro noise too. A bias is taken off only once it stands out of the gyro's noise, so while the robot moves what is left is a bias still too small to tell - under ≈ 2.2° a minute right after a short rest, ≈ 1.4° 2 s after the robot stops, ≈ 0.8° from about 2.5 s, ≈ 0.6° after 4 s (estimated from the gyro's noise; the quarter second holding the stop and the first still one do not count; the gyro `evn.Pose` integrates counts packets, so at a lower DMP rate it needs a proportionally longer rest) - and the bias's change after the last rest. On the gyro `evn.Pose` integrates (not `heading()`), about one rest in a hundred ends with an estimate the gyro's noise lifted over its bar, and that estimate is taken off whole: up to ≈ 1.3° a minute wrong until the next rest (host model). A steady turn slower than 0.5°/s that no motor drives - the robot pushed by hand - is taken for bias while it lasts.)
- **Firmware: `IMU.calibrate()` on a running IMU drops the bias the DMP had learnt.** When the IMU's DMP had already learnt its own gyro bias, `tilt()` used to swing by up to ~18° and `ready()` stayed False for ~11 s after `calibrate()` (the DMP took the bias off a second time); the firmware now clears the DMP's learnt bias with the old calibration, which should keep the orientation steady and bring `ready()` back within about a second (host model; the board check is still to come). `clear_calibration()` drops it the same way.
- **Firmware: `IMU.sample_rate()` in DMP mode is live.** Changing the DMP rate (`sample_rate()`, or `dmp(rate=)` with the same features) no longer restarts the DMP: the orientation, `heading()` and `ready()` carry on, at every rate down to 12 Hz (host model). `dmp(True)` with the settings already in force does nothing. The DMP runs at 200 Hz divided by a whole number, so a rate between runs at the next one up (150 at 200 Hz); the firmware now times its packets on that rate, not on the one asked for, within about 2 ms of each packet through the change (host model).
- **Firmware: a turn while the IMU's orientation is still settling is kept more exactly on a moving robot.** `heading()` then follows the gyro about the up measured while the robot was still (or the last trusted orientation), not about one reading of the vibrating accelerometer (host model, 0.2 g of vibration during a quarter turn: 0.04° off where it was 3.4°).
- **Firmware: `GestureSensor()` and `TouchArray()` open with many I2C devices open.** Opened after the other sensors of a big rig (seven I2C devices and the IMU on the bench), `GestureSensor()` raised `OSError("gesture sensor on port N gave no first sample")` every time on 0.2.58 and 0.2.59: its start-up takes 16 short I2C steps, each waiting its turn among the open devices (about 0.1 s with eight others open in the host model), and the wait allowed 78 ms. `TouchArray()` has 31 such steps and allowed 234 ms, which a big rig also exceeds (about 0.3 s with nine others in the host model). From 0.2.60 both waits allow for every I2C device open, and a healthy sensor still returns as soon as its first reading is in; a sensor that stops answering during its start-up (one that is not there at all fails the constructor at once) is reported after up to 0.13 s (`GestureSensor`) / 0.19 s (`TouchArray`) alone and about 0.65 s / 1.2 s with nine I2C devices open, the sensor included. A setting such as `gesture_config()` or `thresholds()` allows for them too: up to about 0.5 s / 0.65 s alone, 1.6 s / 2.7 s with nine.
- **Firmware: `GestureSensor()` and its settings return with every reading in.** On a module whose clock runs a little slow, `GestureSensor()` or a setting such as `integration_time()` could return with the proximity but not yet the colour, and a colour reading straight after it (`raw()`, `rgb()`, `color()`) raised "not responding" for up to one cycle. From 0.2.60 they return once every engine that is on has its first reading, or once the sensor reports gesture mode, and the sensor looks for a late colour every millisecond rather than a whole cycle later (`integration_time(712)` still returns in about 0.75 s).
- **Firmware: a `GestureSensor` setting on an unplugged sensor raises sooner.** From 0.2.60 `gesture_config()`, `integration_time()` or any other setting on an unplugged sensor raises `OSError("gesture sensor on port N not responding")` about 0.25 s after the sensor's next reading finds it gone - about 0.25 s after the call when it was already unplugged, otherwise within one colour / proximity cycle plus 0.25 s of the pull (about 9.5 s at the longest cycle, `integration_time(712)` with `wait_time(8540)`) - instead of at the end of the setting's wait (with that cycle about 19 s on 0.2.59). A sensor that still answers but gives no reading is reported at the end of the wait, which 0.2.60 lengthens to cover a second start-up (about 37 s with that cycle).
- **Console firmware:** `x tc <port> r` on a TCS3430 the firmware has lost prints `FAIL` ("lost: nothing asked") instead of `OK`: nothing is asked of a sensor that is gone.
- **Blocks: Pose.** A *Pose* category: set up pose with a compass, pose x / y / heading / speed / turn rate, pose uncertainty, pose is using the wheels / IMU / compass, and set pose to x y heading (a re-framing: nothing moves). One `pose` per program, built from the *set up robot* geometry, the motors' directions and the IMU of *robot follows its gyro*; the robot adopts it (`DriveBase(..., pose=pose)`), so the pose the blocks read is the one the robot follows. Without a pose block the generated code is unchanged.
- **Blocks: Serial and I2C.** UART: set up UART on serial port N at a speed, send (with or without a new line), received line (wait up to T ms), received text (everything waiting), bytes waiting, throw away what has arrived. They use only the calls `machine.UART` has (`UART(id, baudrate)`, `write`, `read(n)`, `any`): a line the wait cuts short is kept and comes whole from the next *received line*, a line with no end in 1024 bytes comes as that piece, a device that never stops sending cannot hold the block past its wait, and text that is not UTF-8 comes as one character per byte. A port is either the Bluetooth module or a UART: the editor warns on each block when both kinds name the same port. Raw I2C: the addresses that answer, a device answers at 0x.., read a register (a byte, a signed byte, 16 bits high or low byte first, signed or not), read N bytes as a list, write a byte or 16 bits. The hex fields take two hex digits and refuse the board's own addresses (0x70 on every port, 0x6A on port 16); a 16-bit value outside 0..65535 stops the program with `ValueError` instead of writing something else.
- **Blocks: Files.** Add a line to a file or replace it with one, text of file, file exists, delete file, files on the board. A missing file reads as empty text and deletes as nothing; a write or delete while a motor drives stops the program with `OSError` 16. *Text of file* is for small text files (the whole file is read at once).
- **Blocks: existing programs.** *Bluetooth received line* gives bytes that are not UTF-8 as one character each instead of stopping the program with `UnicodeError`. A Python block that uses `os.`, `struct.` or `json.` gets the module imported, and a variable called `file`, `os`, `struct` or `json` is renamed in the generated code. A Python block that constructs `uart_1` or `bluetooth_2` itself (as programs did before the UART blocks) no longer gets a second one made at the top of the program; the editor warns on a Python block whose `UART(...)` / `Bluetooth(...)` would open a port a UART or Bluetooth block already uses, or whose `Pose(...)` - or `DriveBase(..., imu=...)` / `compass=...`, which builds one - would be a second Pose beside a pose block or *robot follows its gyro* (the program would stop there with `OSError`).
- Examples: `04_pose`, `19_uart`, `20_i2c` and `21_files` have their minimal and complete programs as blocks too.
- **Browser IDE: a syntax error before the last few lines of a longer program shows its traceback** when you run it, with the line to jump to, where it said only "the board refused the program": the board checks a program while it is still arriving, and when it stops at an error (a `SyntaxError`, a `MemoryError`) before the program has all arrived, that is now read like an error raised when it runs. The live console names the piece of its board program such an error hit, and an error as its board program starts now always ends the connection with the error shown (it could leave the console connected with nothing answering).
- **Data viewer: the heaviest held recording fits again** (0.2.59's known issue). The live console now sends its board program in small pieces, without its comments, instead of in one go, so the board's memory is no longer left in small holes: after the console connects, the largest free block is about 95 KB where it was 18 KB (the same ~114 KB free; measured on 0.2.59's firmware, whose Python heap is 1 KB larger than this release's). The console also connects with about a third less data, which helps most over Bluetooth, and every later command the extension runs at the board's raw prompt keeps the flow-controlled upload (after the first it fell back to plain chunks).
- **Corrections to the 0.2.59 notes.** `VL53L1X.distance_mode()` and `distance_threshold()` take the name as a string: `b'short'` happens to be accepted there but is not part of the API (the stub now types `distance_threshold()`'s window as `str` too). An unplugged TCS3430 does not raise at once: the firmware notices at its next look at the chip, up to 90 % of a cycle (integration + wait) after the last reading, and until then the readings return that last one with `age()` growing; from then on every call raises `OSError` at once, whatever the wait. A VL53L1X calibration interrupted by Ctrl-C or a `close()` gives the sensor the values it had before (its own on a port with no calibration stored): a `close()` at once, a Ctrl-C by the sensor's next reading (within about one timing budget, at most about half a second). A hard reset of the board (the RESET button, the watchdog, a flash, `evn.reset()`) while it calibrates a port with no calibration stored yet (about 2 s), or right after a Ctrl-C stopped that, leaves the sensor on the calibration's zeros: `clear_calibration()` puts its own values back - unless the port's record never reached the flash (a motor was driving when the calibration started; `stored_calibration()["part_offset"]` is `None` after the reset): then power the sensor off and on (unplug and replug it) before calibrating or setting it again, or the zeros are kept as its own values. The same holds for a port's first `offset(mm)` / `crosstalk(cps)` set by hand while a motor drove: a hard reset before its record reached the flash leaves the sensor on the value set with `part_offset` `None`, and the next calibration or setting would keep that value as the sensor's own - unplug and replug it first. A calibration stored while a motor drives is written to the flash by the next `stored_calibration()` (or the next calibration change) once the motors have stopped, not by the stop itself (the docs said it reached the flash once the motors stop). The VL53L1X's `clear_calibration()` raising `RuntimeError` (a motor drives while another calibration waits for the flash) may leave the port's calibration in force until it is called again with the motors stopped (the docs said the sensor's own values were back already, true for only one of its two causes).
- **Docs: the price of serving the IMU and the compass first, restated from the bench.** The 0.2.59 notes and the sensor reference put the whole 1.5x slower busy loop (27 -> 40 ms an iteration, nine devices open) on that change. That loop also read every device and drew a display frame every 10th pass, and on 0.2.59 the display frame and some getters take longer; measured on its own, serving the IMU and the compass first cost a plain busy loop about 1-4 % and a loop of `age()` calls about 13 %. The notes left out that the IMU itself costs more on 0.2.59: with the IMU alone in DMP mode and nothing else open, a plain busy loop runs about a quarter slower than on 0.2.58 (about 41 % of its nothing-open speed against 55 %, bench board), and a loop beside an `evn.Pose` over the IMU and the compass 25 % slower; the cause is being traced. A raw 1 kHz IMU (`IMU.dmp(False)`) costs more than the reference said: by itself it left a busy loop about 12-14 % of its speed on the bench board (12.8 % on 0.2.59), not about half, so lower `IMU.sample_rate()` or keep the DMP. The faster I2C engine the 0.2.59 notes mentioned cost Core 0 on the bench board instead of giving it back, as built, and is not merged.
- **Docs:** `DataLog.start()` takes its RAM as one contiguous block (`size` plus about 3.4 KB): a long program can leave the heap in pieces too small for it with more free in total - make the `DataLog` and `start()` it early, or give a smaller `size`.
- Docs: the `I2C` section of the API reference (the methods, `stop=False`, `timeout`, the differences from `machine.I2C`: an absent address and a refused first byte raise `ENODEV`, a zero-byte transfer `ValueError`), the hovers, `help()`, a new `evn-i2c-driver` snippet and `examples/20_i2c` updated.
- Developer-mode simulator: the serial port object has `machine.UART`'s methods.
- Tools: `tools/host_tests/run_uart.py` checks the UART driver on a simulated PL011; `tools/bench/host_uart_machine.py` benches `evn.UART` on a board, through an HC-05 link or, with a TX-to-RX jumper, on its own (`--loopback`).
- Tools: `tools/bench/host_blocks_categories.py` runs the four new categories on a board (the MPU-6500 named by its WHO_AM_I register before anything is written; with a TX-to-RX jumper on Serial 1, the UART lines and a 1000-byte line at 115200, 460800 and 921600 baud).
- Tools and benches: the VL53L1X host harness covers a failed flash write on a port with no record (203 checks); `mpy_hotplug.py` grades the TCS3430's "raises at once" on the median raising call and every raising call against the driver's silent-chip bound (one 100 ms bound on every call failed a correct build after a re-plug that browned out); `mpy_hitechnic.py` and `mpy_vl53l1x_features.py` print the heap before and after they hand back the block reserved for their DataLog. `mpy_hitechnic.py` grades its 100 kHz against 10 kHz data check from one 256-bin count per byte instead of 500-entry lists: on the board those lists needed 2 KB blocks the script's fragmented heap no longer had (MemoryError); `test_ht_quantiles.py` proves the same percentiles. `con_tcs3430.txt` runs its store lines only when the port has no record (`?black=0 white=0 record=none`, as `con_hitechnic.txt` does).
- Benches: `tools/bench/mpy_imu_start.py` grades the live rate change (part V) and the heading at rest; `mpy_imu_cal.py` grades `calibrate()` on a running IMU over the 30 s after it.
- **Known in this release:** Python code that reads the IMU and the compass runs slower than on 0.2.59, and a program with an `evn.Pose` on the IMU much slower. Measured on a drive-base board (two wheels, the IMU and the compass; four runs of each release, alternating; the means): a loop that reads the IMU and the compass every pass took 12.9 ms a pass against 10.5 ms (+22 %; the "about 13 %" first given here was the same loop's spacing while the motors moved, 14.8 against 13.1 ms); with a Pose running on the wheels and the IMU, a busy Python loop took 818 µs a pass against 216 µs (about 3.8x slower), leaving a Python program about 1.5 % of the board's main core (Core 0) where 0.2.59 left 3.4 %. The cause is where this build's Core 0 code sits in flash: the code that serves the IMU, the compass and the Pose runs slower from where it landed (the IMU's own code also changed in this release, and the bench did not separate the two). The next release addresses it; a test build with that code moved into the chip's fast memory ran the same loops faster than 0.2.59. Motor control runs on the other core (Core 1) and is unaffected: every move done, no missed control tick.

## 0.2.59 (2026-09-28)
- **Firmware (needs the firmware of this release): a second `Motor(port)` or `Servo(n)` takes the port over** instead of raising `OSError(EBUSY)`. The motor coasts, a `calibrate(wait=False)` the older object started stops, a `DriveBase` it is a wheel of closes (with the `Pose` it built), and every call on the older object raises "Motor(n) was replaced by a newer Motor(n)" while its `close()` does nothing - so re-running a cell simply works. The Board view takes a port back the same way from a `Motor` or `Servo` made at the console (Stop, run, calibrate, configure; a servo's Stop stops your own `Servo` where it is); reads and refused commands take nothing.
- **Firmware: `stop()`, `brake()` and `close()`** on a `Motor` or `DriveBase`, and `evn.stop_all()`, return once the motor has taken the command (at most 2 ms), so a file write straight after them is no longer refused.
- **Firmware: `calibrate()` after a finished `calibrate(wait=False)` returns that run's result at once** instead of measuring again for ~12 s. A command that moves, holds or stops the motor in between (its `DriveBase`, `close()`, a take-over, `evn.stop_all()`) drops the result; reads and settings do not. `evn.configure_motor()` checks the model and numbers before the port: a wrong spec raises `ValueError` even while a `Motor` holds the port.
- **Firmware: the Pololu 25D's cogging feed-forward keeps its detent phase as a running average of the shaft's coasted rests**, one for rests reached turning forward and one for turning back, so one rest a step off or half a detent away no longer turns the feed-forward round (2 of 120 bench rests did). The phase starts over after `calibrate()` and after a `configure_motor()` that changes the motor, and after three rests in a row far from it that agree with each other (counts lost with the cable out); `calibrate()` returns once the new phase is taken, about 0.3 s later.
- **Firmware: the IMU starts right side up.** The DMP now starts from the face the module lies on, so an upside-down module reads upside down from the first sample: `tilt()`, `up()` and `heading()` are correct from the start, and `heading()` no longer swings about 145° in the first seconds. Until the orientation agrees with the accelerometer, `heading()` follows the gyro's turn about the vertical (a turn made then is kept) and `ready()` waits; with a stored calibration `ready()` comes in about a second. `sample_rate()` and `dmp()` on a module without a stored calibration no longer freeze `heading()` and `ready()`; with `dmp(True, gyro_cal=False)` `ready()` comes in about 2 s (without a calibration `heading()` then drifts at the gyro's raw bias, about 1° per 5 s on the bench unit: `calibrate()` removes it).
- **Firmware: the IMU rides through busy moments.** A pause of Core 0 (a file write, a long calculation) no longer restarts the IMU's orientation, and two in a row no longer do either; the packet time base follows the DMP's clock as the board warms up. With the IMU in its default DMP mode, `evn.Pose`'s heading through a pause of up to 140 ms is the gyro's, not the scrubbing wheels' (about 1° per 0.1 s pause in a fast turn before).
- **Firmware: the IMU and the compass are served first.** With many I2C devices open, the two sensors `evn.Pose` reads are read as soon as their data is due: with nine devices `IMU.age()` stays under ~11 ms where it climbed to 118 ms with FIFO resets. The price, measured on the bench board with nine I2C devices open and the IMU in its default DMP mode: the other devices' readings are staler (a TCS34725's worst age 11 -> 21 ms, a HiTechnic colour sensor's 20 -> 41 ms) and a busy Python loop runs about 1.5x slower (27 -> 40 ms an iteration); in return `IMU.age()` stays at 10-14 ms (it reached 110-379 ms) and `evn.Pose` never falls back to the wheels for a stale IMU (69-132 times in the same run before). With few devices open the cost is small. With a raw 1 kHz IMU (`IMU.dmp(False)`) a busy program runs several times slower with many devices open - lower `IMU.sample_rate()`, or keep the DMP, which is the drive base's IMU mode. A faster I2C engine that gives this time back is in development.
- **Firmware: `wait()` is exact.** `wait(ms)` (and `time.sleep_ms()`) is never shorter than asked, includes the fraction (`wait(1.5)` is 1.5 ms), keeps the sensors refreshed at 1 kHz to the end and ends within the refresh running when the time is up.
- **Firmware: `Display.show()` keeps the IMU fresh.** A full frame (~30 ms) now lets the IMU and the compass be read between its chunks, so `IMU.age()` right after `show()` stays under the pose's 15 ms rule (it was ~30 ms); a frame takes up to about 9 ms longer.
- **Firmware: I2C at its true rate.** "400 kHz" ports now run at 400 kHz (they ran at about 351 kHz); a bus held low after its recovery fails each transfer at once with `OSError` instead of waiting 5 ms or more per attempt, and recovers by itself when the lines come free; switching to a 100 kHz port (the HiTechnic sensors) no longer slows the switch itself.
- **Firmware: the IMU, compass and colour calibration clears**: a `clear_calibration()` refused with `RuntimeError` (a motor driving while another calibration waits for the flash) now changes nothing, and a calibration in progress carries on.
- **Firmware: TCS3430 (EVN Extended) at the standard's depth.** New `ir2()` (the IR2 channel, measured on request - `xyz()` stays fresh even with `ir2()` in a loop), `wait_time(ms)` (0..8540), `autozero(nth, mode)` and a Z-channel window (`thresholds()` / `interrupt()` / `clear_interrupt()`). The black / white calibration is stored per I2C port like a `ColorSensor`'s (`stored_calibration()`, `clear_calibration()`, `evn.color_calibration()` shows `'TCS3430'`), and the Board view's Calibrate covers it. An unplugged TCS3430 raises `OSError` at once, whatever the wait; readings resume after the re-plug. No lux or colour temperature: ams publishes no matrix for the bare sensor.
- **Firmware: HiTechnic sensors (EVN Extended) at the standard's depth.** Color V2: `color_index()`, `normalized_rgb()`, `ambient_raw()`. `HiTechnicColorSensor`'s black / white is stored per I2C port (`stored_calibration()`, `clear_calibration()`, `evn.color_calibration()` shows `'HiTechnic Color V2'` / `'HiTechnic Color V1'`), with the Board view's Calibrate / Clear. `HiTechnicCompass` checks every heading against the sensor's heading word: a torn read while turning is read again, never returned; a garbled colour read is never returned. The Board view no longer offers V2-only readings on a V1.
- **Firmware: VL53L1X (EVN Extended) at the standard's depth.** New `inter_measurement()`, `roi()` (ST's SPAD numbering), `signal_threshold()`, `sigma_threshold()`, and `distance_threshold('below' | 'above' | 'inside' | 'outside', ...)` with `detected()`: the sensor does the detecting, the other measurements read *not detected*, one per period. Every setter takes effect at once and returns on the first reading under the new setting; a setter on an unplugged sensor raises `OSError` and keeps the previous setting; a sensor that stops ranging is soft-reset and carries on. `distance_mode(b'short')` works as well as `'short'`.
- **Firmware: VL53L1X offset and crosstalk calibration, stored for the port.** `calibrate_offset(target_mm)` / `calibrate_crosstalk(target_mm)` against a flat card at a measured distance, `offset([mm])` / `crosstalk([cps])` (`None` puts the sensor's own values back), `stored_calibration()` / `evn.vl53l1x_calibration(port)`, `clear_calibration()`. An uncalibrated port keeps the sensor's factory values; a calibration interrupted by Ctrl-C or a close always gives the sensor its own values back. The Board view's VL53L1X row shows the calibration.
- **Data logger:** `evn.DataLog` records the TCS3430 (`xyz`, `raw`, `ir`, `xy`, `hsv`, `color`), the VL53L1X (`distance`, `status`, `raw`, `detected`) and the HiTechnic colour sensor and compass (a HiTechnic colour quantity only while the sensor is in its mode: your program chooses it, the logger never switches it; `DataLog.quantities()` lists only what a V1 has); the extension's data logger and the data-log block offer them.
- **Blocks:** TCS3430 wait time, auto-zero and Z window; VL53L1X time between readings, field of view, thresholds, detection and calibration; HiTechnic colour index, normalised and ambient readings.
- **Console firmware:** `x tc <port>` (TCS3430), `x ht <port>` (HiTechnic) and `x vl <port>` (VL53L1X).
- **Flashing with two boards on USB:** a drive letter that did not answer is never written, and is used again only after it is seen empty twice; "firmware flashed" needs a clean answer from the board that came back.
- Developer-mode simulator: the VL53L1X's new getters and `detected()`, the TCS3430 and HiTechnic calibrations.
- Tools: the VL53L1X driver is checked against ST's own ULD package (STSW-IMG009 3.5.5) in its source and on the wire, every setting included (`tools/vl53l1x_uld_compare.py`; `check.py --no-skip` needs the download and a host C compiler); `THIRD_PARTY_NOTICES.md` carries ST's notice while the licence question is with the owner. `release_public.py` builds the extension bundles before its checks and names every missing prerequisite; `usb_cycle_micropython.py` / `usb_cycle_console.py` take `--ser` / `--port` and refuse to guess between two boards. New benches for the IMU start-up, the dispatcher, the TCS3430, HiTechnic and VL53L1X features, the port take-over and the cogging phase.
- **Known in this release:** `Motor` getters (`angle()`, `speed()`, `stalled()`) called from Python take about 1.6x longer than on 0.2.58 (a tight `angle()` loop 39 -> 63 us); motor control itself is unchanged (the loaded move set 16 / 16 on the bench, no missed control tick).
- **Data logger (extension):** a held recording asks the board again for a larger block when it answers "size is too small for these channels". **Known in this release:** in the data viewer, the heaviest held recording (three motors at 1 kHz beside the battery) can be refused with "not enough free RAM to hold this set": the viewer's agent program, now larger, leaves the board's memory in smaller pieces. Record fewer channels, stream the recording, or record it from your own program with `evn.DataLog` (a program has the whole memory). Fixed in the next release.

## 0.2.58 (2026-09-27)
- **Firmware (needs the firmware of this release): a runaway guard.** A motor whose encoder counts against its drive (a JGA25 or Pololu 25D before its first `calibrate()`, a custom motor given a `no_load_speed`, the port's own motor rewired) is coasted about a quarter of a second into the runaway, and the waiting call or the next motion command raises `RuntimeError` telling you to `calibrate()` with the shaft free. A different motor plugged into a port whose record says *encoder reversed* is generally not caught: change the motor with the gear first. On the bench a Pololu run against its encoder coasted at 224-282 ms (0.2.57 let it turn about 3000° until the program stopped it), and the endpoint sets on two Pololu 25D (long 1.22 / 1.18° mean error, short 1.26 / 1.28°, every move done) and the loaded move set on two EV3 Mediums (8 / 8, finals 0.00°) ran with no false trip and no missed Core 1 tick. A DriveBase wheel that trips while a maneuver runs with `wait=False` coasts both wheels.
- **Firmware: `calibrate()` prints its drift warning** (the same `WARNING: Motor(n): …` line `Motor()` prints), and `Motor()`'s "not calibrated" line no longer silences a later warning. The whole warning path was run on a board (a test image with a lowered threshold): the record, the print, the console agent and the Board view's *calibrate again warm*.
- **Firmware: `evn.battery.low(threshold=6600)`** and a **battery low?** block: True when the pack, averaged over about the last second, is below the level (mV) or its weaker cell below half of it, until both are 150 mV above again - about 30-35 min of driving are left before the pack cuts out at about 6.1 V.
- **Firmware: `main.py`'s start wait ignores line noise** (site issue #1): only Enter or Ctrl-A..E ends the wait, other bytes are dropped, so a module on a REPL header no longer stops `main.py` from starting at the button. At a terminal, press Enter first.
- **Firmware: the gesture sensor's colour calibration no longer refuses a live reading at a long integration time or wait**; a reading is refused only in gesture mode, before the chip has finished a new colour cycle after gesture mode starts or ends, or when it is more than two colour cycles old.
- **Firmware: the IMU, compass and colour calibration records answer per port.** `pending` in `evn.imu_calibration()`, `evn.compass_calibration()` and `evn.color_calibration()` is true only while that port's own change waits for the motors to stop, and `stored` means the port has a record and nothing of it waits; another port's waiting write no longer counts. `clear_calibration()` on an IMU, compass, colour or gesture sensor returns `False` only while the port's old record is still in flash, writes nothing for a port with nothing stored, and a colour clear leaves the other chip's record alone. The Board view's rows follow (a record already in flash no longer shows *not yet in flash*).
- **Firmware: a Ctrl-C while an Extended Peripheral is being opened no longer leaves its port taken** (`HiTechnicColorSensor()`, `HiTechnicCompass()`, `HuskyLens()`, `VL53L1X()`, `TCS3430()`); on the bench 12 of 12 interrupted VL53L1X / TCS3430 constructors left their slot attached on 0.2.57, 0 of 12 on this firmware. `VL53L1X.timing_budget(15)` in long range now says "15 ms is short mode only: call distance_mode('short') first".
- **Firmware:** `evn._cogging(port, amp_mv)` (a bench hook) returns the amplitude it set. The MicroPython heap is 142 KB (was 143) to make room.
- New command **EVN: Restart the board without flashing**: a board in BOOTSEL mode goes back to the firmware already in its flash, nothing written, no driver needed. With several boards on USB a restart or a flash reports the board that came back, and says so when it returns in BOOTSEL; one flash or restart runs at a time. The flash tooltips say a flash keeps programs, files, calibrations and motor settings.
- **Run over Bluetooth waits for the link**: "waiting for the Bluetooth link", retries for 8 s; a port that never opens is reported as *program NOT started* (ten back-to-back Runs over an HC-05: 10 / 10, was 7 / 10).
- Board view, Bluetooth rows: a silent header reads *no answer (a module in data mode, or nothing attached)*; *Make it permanent* asks you to check the prompt comes through before writing `boot.py` for a header the board cannot see, refuses when the REPL did not land there, and offers to put the REPL back on the header it came from.
- A Python program can no longer be named `*.evnblocks` / `*.evnblocks.py` (the hidden file a blocks run writes).
- Data viewer: the statistics show the samples the board took beside the rows ("2 (1,284 samples)"), with the reason they differ in the tooltip.
- Blocks: HiTechnic compass *start / finish calibrating*, HuskyLens *first arrow*, *IDs learned*, *forget everything learned*, VL53L1X *timing budget*, TCS3430 *integration time*; the complete block examples use them.
- Calibration guide: the Board view's colour calibration has screenshots (taken on the browser IDE's simulated board); the simulator dates a colour record the way the board does. `calibrate()`'s drift check states its bound: under 3 %, a friction that only rises or only falls leaves at most about 2.4 % of speed per volt and 0.13 V of running friction on a JGA25 under a gear train. `Pose.parameters()` is described as what it is: the geometry the pose was given, refined only by wheels + compass without an IMU.
- The examples' type check now really runs: it had analysed no files since it was written. The robot and pose examples take `pose = robot.pose` and check it is not None, so an editor in basic type checking shows no false errors.
- Tools and benches: `tools/bounty_ledger.py` (the bug-bounty ledger and its scoring); `tools/vl53l1x_uld_compare.py` (the VL53L1X configuration against ST's code); `mpy_compass.py` benches a port with a stored compass calibration and never stores or clears one; the floor and drive-base bench scripts retargeted to the second drive base (right wheel port 2, left port 3, compass on I2C 3) with the about-turn after-shock sets, the axle-track spin and the compass ladder; `check.py` runs the C calibration, battery-low and start-wait harnesses (a host C compiler is needed).
- Bench: the APDS-9960, VL53L1X and TCS3430 benched on the second rig without hands (identified by ID register; every driver bench passes, and the section-4 checks - reading age, every bad argument refused, read rate - pass on both new Extended sensors). The drive-base bar on the second base's EV3 Mediums reads 170-171 / 172 on 0.2.50 and 0.2.57 alike (single-wheel endpoints 1.5-2.2° against a 1.5° tolerance set on another base): the rig, not a regression. The IMU at 200 Hz takes 35 % of Core 0's poll (19 % at 100 Hz), almost all in the packet reads.

## 0.2.57 (2026-09-27)
- **Firmware (needs the firmware of this release): `calibrate()` no longer misreads a mechanism that is warming up while it is measured.** A JGA25 gearmotor driving a gear train, calibrated cold as its first motion of the session, read a running friction of 0.52 V (above its own breakaway) where the motor really ran on 0.23 V: the train's friction fell over the calibration's first seconds, the low pair of pulses saw it cold and the high pair warmer, and the two-point line turned 4 % of speed into 0.29 V. The four pulses now run low, high, high, low, so a drift no longer tilts the line, and the first pulse is run once more at the end to measure the drift (`evn.calibration(port)["drift"]`); when the mechanism changed by more than 3 % meanwhile the record's warning, the Board view's row and its tooltip say *calibrate again after a minute of running*. A calibration takes about 12-13 s (was 11-12); the Board view waits up to 75 s. On the bench the warm JGA25 under its train reads 0.19-0.29 V of running friction, a drift of 0.2-0.3 % and no warning on three calibrations of this firmware, and the line it stores now sits within 0.08 V and 2.5 % of the line the motor runs on (0.29 V and 5 % before). Against 0.2.56, each image calibrated then benched the same way: two Pololu 25D finish their long set 16 / 16 at 1.25° mean error on both (0.2.56: 1.29 / 1.21°) and their short set 16 / 16 at 1.27 / 1.36° (0.2.56: 14 / 16 at 1.94° and 16 / 16 at 1.56°); two EV3 Mediums with wheels in the air run the loaded move set 8 / 8 at 0-1° overshoot and exact endpoints on both images. The pulses now run in the order low, high, high, low, so the shaft still alternates direction and ends near where it started.
- **Firmware: `Motor.load()` reports the torque at the motor** (as `control.limits()[2]`, the torque limit and the data logger's `load` quantity; it was at the output of the gears, which only differed on a `Motor(port, gears=…)`); `load(output=True)` gives it at the output. Owner's decision, 2026-09-27.
- Bench: the JGA25-370 gearmotor driving a gear train and two wheels, calibrated in place (12 s: the train's friction and inertia become part of the motor's model) and run through the loaded move set - every move done, no overshoot, every endpoint exact, no stall. `Motor.load()` benched on it (`tools/bench/mpy_motor_load.py`): it reads the torque the calibrated motor does not account for, so a motor calibrated with its mechanism attached reads about zero driving that mechanism and shows what is added on top; the stub and the API reference now say so. The bench's steady-speed line also checks the calibration's kinetic-friction figure, which under this gear train came out 0.29 V above the line the motor really runs on (the controller cancels the difference; the reading of `load()` carries it as a −25 mNm bias at 100 °/s).
- Bench: a drive base calibrates its own compass. `tools/bench/mpy_compass_planar.py` starts the planar calibration, pivots the base slowly one way and back (one wheel forward, the other back, 60 °/s at the wheels), coasts, fits and stores the record, then turns once each way to check it. On the bench base (HMC5883L between two EV3 Mediums, untethered over Bluetooth): all 8 directions covered in 18 s, fit error 0.7 %, the calibrated heading sweeping a full turn with the field steady within 5 % and the heading confidence 0.96; the record survived a reset. The [calibration guide](docs/CALIBRATION.md#compass) says how a program does the same.
- Bench: the loaded move set with the wheels on the ground, untethered over the HC-05 (two EV3 Mediums carrying the base, 62.4 mm wheels): 0.2.56 against the 0.2.50 reference, two runs each, alternating - every move done on both, 360° moves in 805 ms with 0-1° overshoot and whole-degree finals of 0 or ±1 on both, the ±600 °/s steps rising in 130-145 ms and settling at zero; no difference beyond the bench's 1° resolution. The Bluetooth module drops the first seconds of a large burst, so the bench script can log to a file on the board (`LOG_PATH`) that is fetched over USB afterwards.
- Bench: the colour sensor's black / white calibration with real cards, with the owner's hands (one TCS34727 in room light, no LED): the white sheet stored at 15 % of full scale, then through the stored calibration red read RED at 0.97, green GREEN at 0.78, blue BLUE at 0.93 and nothing NONE at 0.98. The hand bench script gained twelve-second windows and grades each window on its last three seconds.

## 0.2.56 (2026-09-27)
- **Firmware (needs the firmware of this release): `hsv()` is calibrated by default.** `ColorSensor.hsv()` and `GestureSensor.hsv()` now read through the black / white calibration in force on the sensor whenever it has one — the port's stored record, or on the `ColorSensor` a `ranges()` the program set — (the reading `color()` classifies: a calibrated white reads saturation 0, value 100) and are unchanged with none (each channel as its % of full scale). The data logger's `hsv` quantity logs the same calibrated reading. `hsv(normalized=False)` is the raw full-scale reading regardless; `hsv(normalized=True)` still means the default. The blocks' hue / saturation / brightness reads therefore follow the calibration too. The owner's decision (2026-09-27) on the point the 0.2.54 review left open: the same feel as the TCS3430, whose `hsv()` is always calibrated. The other three points were confirmed as shipped: a `ColorSensor(port)` starts with the stored record, `ranges()` follows a `gain()` / `integration_time()` change, one colour record per port shared by the two chips.
- **Bench: the JGA25-370 6 V gearmotor on a real board for the first time** (COM22 port 4, free shaft; the motor control is unchanged since 0.2.53): `calibrate()` 10.7 s (b0 2941, tau 27 ms, breakaway 0.42 V, no cogging measured, so the pre-load rule of 0.2.50 never engages on it), then the short, long and short-after-a-spin endpoint sets 16/16 moves each, mean error 0.08 / 0.07 / 0.06 deg, largest 0.26 deg, no fling from a settled rest. A loaded set and `Motor.load()` on it are still owed.

## 0.2.55 (2026-09-27)
- **Board view: the colour sensor and the gesture sensor calibrate from their row.** A `ColorSensor` (TCS34725) or `GestureSensor` (APDS-9960) row has a **pulse** button (and *Calibrate this colour sensor (black, then white)...* on right-click) that walks through the 0.2.54 black / white calibration the way the compass's does: step 1 the black (the colour sensor with nothing in front, the gesture sensor covered completely), step 2 the white (a white sheet in front; for the gesture sensor a few cm away in the room light), each confirmed in a dialog; a reading the board refuses shows the firmware's own `ValueError` word for word (a saturated white, a dark white, a bright black, a stale gesture-sensor reading) with **Try again**; the gesture sensor's gesture engine is turned off for the two readings and back on afterwards. The message at the end gives the stored record (chip, black, white, or *not yet in flash* while a motor drives) and a **Clear calibration** button; *Clear this colour sensor's calibration...* on right-click says when the flash is cleared only once the motors stop. The row shows the port's calibration (*calibrated \<date\>*, *(black only)* / *(white only)*, or *calibration is for the gesture sensor* when the port's one colour record is the other chip's), and its tooltip the black and the white. The console agent's `devices` entry of a colour or gesture sensor now carries `cal` = `evn.color_calibration(port)` (the live console's protocol, `docs/CONSOLE_PROTOCOL.md` in the extension's source); the browser simulator answers the same calls (and refuses a white at gain 60 as saturated). Needs the 0.2.54 firmware. New host test `tools/host_tests/test_console_agent_color_cal.py` (the agent under CPython with a model of the record: 22 checks, one a firmware without `evn.color_calibration`) and 11 more checks in `test_protocol.js` (7 against the simulator); not yet run against a board from the Board view.
- The browser simulator has a gesture sensor (an APDS-9960 on I2C port 7): `GestureSensor` readings (a swipe every 4 s, proximity, colour), its settings and the black / white calibration calls answer as on the board.

## 0.2.54 (2026-09-27)
- **Firmware (needs the firmware of this release): the colour sensor and the gesture sensor have a black / white calibration, stored on the board for the port.** `ColorSensor` (TCS34725) and `GestureSensor` (APDS-9960) get the interface the TCS3430 and the HiTechnic colour sensor already had: `calibrate_black()` (the colour sensor with nothing in front; the gesture sensor covered completely, since its only LED is infrared and its colour sees the room light), `calibrate_white()` on a white sheet, `black_reference()` / `white_reference()` to read them back (`(None)` clears one), plus `stored_calibration()` and `clear_calibration()`, and `evn.color_calibration(port)` reads a port's record without opening the sensor. Unlike the extended sensors' (kept in the program's memory), it is **stored in the board's flash** per I2C port, like the IMU and compass calibrations, so every later `ColorSensor(port)` / `GestureSensor(port)` starts calibrated, after a reboot and a re-plug; it is written only when it changes and never while a motor drives. The calibrated white reads saturation 0, value 100 and `color()` / `color_match()` classify that white-adapted reading with the shared Pybricks matcher and its confidence (the lesson of the TCS3430: a white reference, not a colour distance against full-brightness colours). On `ColorSensor` it is the same state as `ranges()` (the lows are the black, the highs the white, in counts at the gain and integration time in force), but `ranges()` changes stay in the program (only the calibrate calls, the reference clears and `clear_calibration()` write the flash); the calibration now follows a `gain()` / `integration_time()` change. `GestureSensor.hsv()` gains `normalized=True` like `ColorSensor.hsv()`; its calibrate calls refuse a stale reading (call `engines(gesture=False)` first: gesture mode freezes the colour). One colour calibration per port: calibrating a `GestureSensor` on a port replaces a `ColorSensor`'s record there and the reverse. New blocks **calibrate colour sensor** and **calibrate gesture sensor colour** (black / white), a snippet `evn-color-cal`, the examples and the [calibration guide](docs/CALIBRATION.md#colour-sensors) show it; the browser simulator's colour sensor accepts the same calls. Bench (three TCS34727 on the rig's I2C ports 1-3, `tools/bench/mpy_color_cal.py`, no hands): 95 checks pass, the stored record survives a fresh `ColorSensor(port)`, a gain change rescales `ranges()`, clearing one port leaves the others; each flash write stalls the 1 kHz motor loop about 45 ms, as the IMU and compass writes do, so calibrate with the motors stopped. The hand test with cards (`mpy_color_cal_hand.py`) and the APDS-9960 part (no module on the rig) are still owed.

## 0.2.53 (2026-09-27)
- **Firmware (needs the firmware of this release): an EV3 Medium's short move no longer jumps as far past its target at the start.** Traces of 96 short moves (2-10 deg at 50-200 deg/s) showed the same stick-slip at the start as 0.2.51 found at the end: the shaft sits about 25 ms while the push climbs to the static friction, then jumps at about 160 deg/s past a 100 deg/s reference, is braked and stops 0.4-0.6 deg past the target 10 ms before the reference gets there, and a third of the moves then need the endpoint push. The release brake of 0.2.51 now also follows the breakaway at the start of a move, only while the shaft is faster than the reference (a shaft still catching up, or a loaded wheel, is never braked), and it ends the moment it is not. Bench (port 4, free shaft, alternating with 0.2.52): moves overshooting 2° or more 8 / 6 vs 15 / 12, done 115 / 119 ms vs 137 / 142, x̂1 overshoot 1.13 / 1.12° vs 1.31 / 1.16, the assist armed after 49 / 55 moves vs 68 / 56, measured overshoot 0.60 / 0.54 vs 0.72 / 1.02; the form before the position condition read the same way (7-14 vs 8-18 lurches, done 114-122 vs 131-150 ms). A Medium with a wheel off the ground 1.20 / 1.15 deg overshoot against 1.26 / 1.27 (final error equal); EV3 Large unchanged (no brake: its kinetic friction calibrates at zero); CHR-GM16 0.08 / 0.12° mean error / overshoot vs 0.09 / 0.17; the Pololu 25D's endpoint is its detent and is untouched. The wheel-on-the-ground loaded set is still owed.
- **Firmware: encoder eccentricity measured on every bench motor and found negligible** (`docs/session/2026-09-27_encoder_runout.md`): at constant speed the once-per-turn position error is at or below 0.04 deg on both EV3 Mediums and the Large, 0.05 deg on the CHR-GM16 and under 0.1 deg on the Pololu 25D, far inside every endpoint band, so nothing is compensated or stored.
- Housekeeping from two read-only audits (no behaviour change): stale comments and numbers in the control code and docs corrected (the encoder's idle clamp is 17.4 s, not 8.7; the breakaway ramp's three edges; the pre-load on a rotor that cogs is exactly the running friction; the spring-back rule is dormant on every library motor), two dead observer fields and an unused function removed, a `track_target()` retarget now clears the spring watch, a gain change during a hold nudge takes the nudge back at the old gains, the browser simulator accepts the same custom-motor ranges as the firmware and reports plausible calibration numbers per model, the site README's download rows name the current version, `calibrate()`'s hover and the tester docs say how long it takes (about 11-12 s per port, up to about 48 s if a breakaway has to be re-measured; the Board view waits 60 s) and that an older firmware refuses a v8 calibration page.

## 0.2.52 (2026-09-27)
- **Firmware (needs the firmware of this release): `calibrate()` no longer reads a motor's breakaway voltage too low now and then.** The breakaway is found by raising the voltage slowly until the shaft moves three encoder edges. Those edges could come from slack in the gears (the play the previous pulse left) or from the gear train still settling after the coast, before the motor itself broke free: an EV3 Medium calibrated 13 times in a row read 1.30 V and 1.47 V twice against 1.94-2.16 V the other eleven times, and after the 1.30 V calibration its short moves overshot 1.20 deg instead of 0.7-0.9. The calibration now counts only motion in the direction it is pushing, starts counting again from wherever the shaft has stopped (no encoder movement for 20 ms), and measures a direction again (at most twice, keeping the highest reading) when its breakaway reads below the running friction the same calibration measured, which a real breakaway never does. A calibration that needs no second try takes as long as before; each second try usually adds about 0.8 s (at most about 2.7 s), so one port's calibration stays well inside the Board view's 60 s. A stored calibration keeps its numbers until the motor is calibrated again, so calibrate once more to benefit.
- **Firmware (needs the firmware of this release): the CHR-GM16-030PA 9V 1:63's default acceleration is 10000 deg/s² (was 5000).** On the bench (port 3, free shaft, 7.86 V, alternating with 5000) the fast endpoint set was as accurate at 10000 (0.09 deg mean error, 0.07 deg overshoot, both runs) and finished its 16 moves in 7.15 s instead of 7.87 s; the short set 0.16 / 0.25 deg against 0.14 / 0.27; four 720 deg moves at 900 deg/s landed exactly and took 925 ms each. A program that sets its own `control.limits()` keeps them; a CHR configured before this release gets the new default by itself unless its limits were set by the program. Not yet benched with a wheel on the shaft.

## 0.2.51 (2026-09-27)
- **Firmware (needs the firmware of this release): an EV3 Medium that arrives just short of a short move's target no longer lurches 2-3 deg past it.** The endpoint's breakaway push let go only at the first encoder edge, 13 ms after the rotor had broken free under the full static friction, and the rotor plus the wound gear train carried the shaft 2-3.5 deg past the target, where the push armed the other way (a trace of 128 short moves: the push armed after arrival in 62, and those overshot 1.7 deg on average against 0.7 for the rest). The release now pushes back with the calibrated static-minus-kinetic excess for 6 ms. On the bench (port 4, free shaft, three reference runs against one): moves overshooting 2 deg or more 19 / 21 / 16 -> 10, the pushed moves' overshoot 1.7 -> 1.4 deg and their settle wobble 2.2 -> 1.8 deg peak to peak; time to `done()` unchanged. Only on a motor without magnetic detents at a stopped target; the Pololu 25D's endpoint (its detent) is unchanged. A pulsed push (short pulses instead of the ramp) was tried first and does not move this gear train's output at all.
- **Firmware: a Pololu 25D (or any motor whose rotor cogs) that has only ever been given `run_target()` / `run_angle()` now rests in its detent at the endpoint as one given `run()` did** (the detent-rest flag was set on the speed and tracking commands only, since 0.2.47).
- `tools/bench/mpy_loaded_moves.py` no longer needs the COM7 rig's IMU and compass (both are found by their ID registers on any I2C port and are optional; the rig line lists every device found) and keeps its samples in RAM until the motors coast instead of printing them during the moves (the old script's 5 ms period was really 26 ms). The Python heap is 143 KB (was 144).
- **Firmware: `calibrate()` measures a motor's time constant between the steps of its search.** The time constant τ (and with it the controller's `b0 = K/τ` and `a1 = 1/τ`) was taken from a grid with 10 % steps, so it could be up to 5 % off depending on the motor: in a host model of the whole calibration, b0 came out 2.9 % low on the EV3 Medium, 1.1 % high on the EV3 Large, 0.5 % high on the Pololu 25D and 1.5 % high on the CHR-GM16. The best grid point is now refined by a parabola through its residual and its two neighbours' and the fit solved again there: 0.999-1.001 x true on all four in the same model. `calibrate()` takes about 40 ms longer per port. New host test `tools/host_tests/test_cal_fit.py`. Not yet benched on the board; a stored calibration keeps its numbers until the motor is calibrated again.

## 0.2.50 (2026-09-27)
- **Firmware (needs the firmware of this release): a motor that cogs no longer flings its short moves after a calibration or a coast.** The open item of 0.2.49 is found and fixed. It was never the feed-forward's phase: from a settled detent rest (any coast or brake after motion; a same-session `calibrate()` ends in one) the Pololu 25D's rotor breaks away 10-16 ms late under the friction pre-load of a move from rest (0.8 x its 1.48 V breakaway) while its running friction is 0.10 V, and the excess push threw the shaft two or three detent pitches past a 2-10 deg target; after a reboot the rotor happened to rest off its detent and the same moves were gentle, which is why every bench had looked fine. On a rotor that cogs the pre-load is now the breakaway less the cogging feed-forward's amplitude (the feed-forward carries the detent as a function of position). On the bench (port 1, library Pololu, 8.08 V) the short set after a spin: 12-15 deg mean overshoot before, 1.2-1.4 after, every move done; after a reboot 3.1 -> 0.7 (short) and 1.5 -> 0.4 (fast). CHR-GM16 (0.14 / 0.21 deg) and EV3 Medium unchanged by construction (they do not cog). The 0.2.49 workaround (reboot after calibrating) is no longer needed.
- **Firmware: a `run_angle()` / `run_target()` from rest no longer starts with a step to the breakaway voltage.** The friction pre-load (0.8 x the calibrated breakaway) now includes the profile's acceleration feed-forward instead of adding it on top, and never drops below the calibrated kinetic friction. Short moves (2-10 deg) on a free EV3 Medium overshoot less (mean 1.41 -> 1.24 deg and 1.50 -> 1.30 deg on two units, five alternating runs each) and report `done()` sooner; EV3 Large 0.47 -> 0.32 deg; long moves, `run()` and `track_target()` unchanged.
- `evn._cogging(port, amp_mv)` (a bench hook) can override the cogging feed-forward's amplitude until the next calibration; `tools/bench/mpy_short_trace.py` traces the short set's moves at eight target phases. The Python heap is 144 KB (was 145).

## 0.2.49 (2026-09-27)
- **Firmware (needs the firmware of this release): `calibrate()` finds out whether a motor's rotor cogs, so a custom motor with magnetic detents is controlled like the Pololu 25D.** The calibration now ends with 20 short kicks, noting where the shaft comes to rest after each: a rotor with detents always rests in one, so the rests line up at the detent period (the Pololu 25D: every 8 encoder edges), while a LEGO motor, the JGA25 and the CHR-GM16 rest anywhere and are reported as not cogging. A **custom** motor that cogs then gets what the library Pololu has — the detents cancelled while it moves (the push is its breakaway minus its running friction) and the shaft resting in its nearest detent at the end of a move, with half a detent pitch of `done()` tolerance — without a library entry: the Pololu 25D configured as a custom motor measured 8 edges and ran the endpoint move sets like the library configuration. A library motor keeps its library figure; the measurement only checks it. `evn.calibration(port)` reports `cogging_edges` (what the port runs on), `cogging_measured`, `cogging_confidence` and `cogging_note`, and the Board view's motor tooltip says when a rotor cogs. `calibrate()` takes about 11 s instead of 7. The calibration record's format changes: after going back to an older firmware, configure and calibrate the motors again.
- **Firmware: `done()`'s default tolerance follows a calibration made in the background.** After `calibrate(wait=False)` finished, an open `Motor` kept the tolerance it was built with; it now follows what the port runs at once.
- **Firmware: `Motor(port, model=...)` on a port configured as a custom motor of the same class no longer keeps the custom motor's calibration numbers** (the record is not applied to the library motor, and now its numbers are not left running either).

- **Firmware: the cogging feed-forward's phase no longer drifts after a coast.** The feed-forward that cancels a rotor's detents takes its phase from where the shaft rests after coasting freely. The estimator parks a resting shaft's position at the far edge of the encoder step it stopped in, half a step past where the rotor can be known to be, and after one free coast (or a `calibrate()` in the same session) the feed-forward pushed with that error: a short move's overshoot on the Pololu 25D rose from about 3 deg to 14 deg until the next reboot, whose seed happens to sit mid-step. The phase is now the middle of the step, which is where the boot already put it. **Still open:** a `calibrate()` of a motor that cogs, followed by moves in the same session, still overshoots short moves by 10-14 deg on the Pololu 25D (13.6 deg before this change, 9.9 after; 3.1 after a reboot; every move finishes) - the phase value is not the cause (it reads the same after the calibration as after a reboot), something the live calibration leaves behind is, and the next release chases it. Until then: **reboot the board after calibrating a motor that cogs** (`evn.reset()`, or the reset button), as the calibration page keeps the result.
- The hold-trace bench prints only after its motor has coasted; the simulator's calibration takes the board's 11 s.

## 0.2.48 (2026-09-27)
- **Firmware (needs the firmware of this release): no false speed on the first encoder edge after a long rest.** The encoder's PIO program counts the clock cycles since the last edge in a word whose sign says which way that edge went; after 139.6 s with no edge the count wraps and the sign reads as the other direction. Since 0.2.42 (encoder phase tables per direction) the idle ticks then took the other direction's table for the step's bounds, and the first edge after a rest of more than 140 s was clamped against those stale bounds: one 1 ms sample of a false speed (405 deg/s in the host model of the rig's port 4, whose encoder has hysteresis). That sample reached `speed()` while the motor coasts, the legacy PID law's speed and the controller's starting speed if a move began on that very tick; the default controller's observer runs on the position, so a move that starts later was never affected. A tick with no edge now keeps the last edge's direction, so the bounds and the next edge always come from one table. The age of the last edge (what tells a drive base its wheel is engaged) is clamped at 8.7 s instead of overflowing. Modelled in the host test `tools/host_tests/test_quadrature.py` (0 deg/s where the old rule read 405); on the board a move and a coasting kick after a 150 s rest behave as after 5 s, with no missed tick (the one-tick sample itself is below what a program can resolve). Found by the host model of the estimator written this release.
- **Docs: seventeen contradictions fixed** across the API reference, the stubs and hovers, and the getting-started guide: every library motor's default speed and acceleration limits and `full_speed()` figures (a table for all six), the CHR-GM16's 9 V cap ("never binds" on a 2S pack), `run(100)` after `calibrate()` (not clamped: the limit becomes the measured full speed), `target_tolerances()` defaults per motor, `Stop.COAST_SMART`'s 2 deg window, the Geekservo 360 in the Servo row, and "a smaller API" dropped from the extended peripherals (they are supported like the standard ones; EVN just does not stock them).
- **Bench: `tools/bench/mpy_endpoint_ab.py` can average out "phase luck".** With `PHASES` set, each port coasts to a zero and runs the set five times from aims spread over the encoder cycle, so the pooled mean no longer depends on where the shaft happened to stand; the default stays one pass, the figure every release's A/B numbers were taken with.

## 0.2.47 (2026-09-27)
- **Firmware (needs the firmware of this release): a motor that cogs rests in its nearest detent.** The Pololu 25D's rotor has a magnetic detent every 6.2 deg at the output, and a target that falls between two detents cannot be held there: the controller's push per degree is a thirtieth to a fiftieth of what a detent pulls with, so the end-of-move push built up until the shaft broke away, snapped a whole detent past the target, and the push built up the other way - the 4-8 deg wobble after `done()` that the bench showed on every short move. Now the controller lets the shaft settle into the nearest detent: on a library motor that cogs, the endpoint band and the default `done()` tolerance are half the detent pitch plus a quarter encoder step (3.3 deg on the Pololu 25D; every other motor keeps 1 deg / two encoder steps). On the bench (both Pololu units, fast + short + long sets, 96 moves per image, 8.2 V): the wobble after `done()` in the bench's 300 ms window fell from 5.7-7.8 deg peak-to-peak to 4.6-5.7 (the window still holds the settle; the trace shows the hold itself quiet at 0 V within 200 ms, where the reference build kept 0.5-1.25 V standing on the stalled motor), every move done, the mean error 1.0-1.5 deg either way (the shaft rests in a detent: up to half a pitch from the target) and the arrival's overshoot unchanged (the shaft crosses its last crest at low speed either way). The cogging feed-forward keeps cancelling the detents while the shaft moves, so speed control is unchanged. For positioning finer than half a detent this motor needs a higher gear ratio; the docs say so.

## 0.2.46 (2026-09-26)
- **Firmware (needs the firmware of this release): the Geekservo 360° servo.** `Servo(port, "geekservo_360")` drives KittenBot's grey GeekServo 2KG, a servo that turns to an angle over a full turn: 0..360° over 500..2500 µs (KittenBot's own mapping, 180° = 1500 µs), starting at 180°, `move()` up to 400 deg/s. On the bench (the servo coupled to an EV3 Medium's encoder) 0..360 commanded gave 356° of travel, every position within 3.2° of a straight line and within 4° from either side; `move()` was followed at 300 deg/s when 300 was asked and at 387 against the 400 cap (the servo does not go faster under that load, so 400 is the limit). It is in the *Board* view's servo picker, the *set up servo* block (*Geekservo 360 degrees*), the `evn-geekservo` snippet, `help()`, the stubs and the API reference. The console's `E <servo> p 360` selects it too.
- **The *Board* view: *Custom servo...*.** The gear on a servo port now offers *Custom servo...* for any servo that is not in the list: a name (kept in the editor), its range in degrees (0 = a continuous-rotation servo, then driven by speed), its shortest and longest pulse in µs (200..2800) and its direction. The live console builds `Servo(port, "generic", reverse, range=, min_us=, max_us=)` for it as `s<port>`, the row shows the name and range, its tooltip gives the `Servo(...)` line to paste into a program, and the play button asks for an angle within the range, or a speed for a continuous one. Checked on the board: the custom form with the Geekservo 360's numbers lands within 1° of the profile. The *generic 180°* entry now says its real pulses (500..2500 µs; it said 1000..2000).

## 0.2.45 (2026-09-26)
- **Firmware (needs the firmware of this release): EVN Extended Peripherals.** A second tier beside the standard peripherals: devices the firmware drives natively with a smaller API, identified by an ID string, an ID register or a handshake (never by the address alone), read from a cache refreshed in the background and found again after an unplug. Five to start: **`HiTechnicColorSensor(port)`**, the HiTechnic NXT Color Sensor V2 or V1 (`version()` says which) through an NXT cable adapter: `color()`, `color_match()`, `detectable_colors()` as `ColorSensor`, the sensor's own `color_number()` (0..17), `rgb()`, `hsv()`, `reflection()`, and on a V2 `ambient()` (LED off), `raw()` and `mains(50 / 60)`; **`HiTechnicCompass(port)`**: `heading()` in whole degrees, `north()`, and the sensor's own calibration `calibrate()` / `calibrate_stop()` / `calibrating()`; **`HuskyLens(port)`**, the DFRobot AI camera in I2C mode: `algorithm(HuskyLens.OBJECT_TRACKING)` and the six other algorithms, `blocks(id)` as `(x, y, width, height, id)`, `arrows(id)`, `count()`, `learned()`, `frame()`, `learn(id)`, `forget()`; **`VL53L1X(port)`**, ST's time-of-flight distance sensor that reaches 4 m (identified by its model ID after the VL53L0X and TCS34725 that share its address are ruled out): `distance()` in mm (`None` when not valid), `status()`, `raw()`, `distance_mode('long' / 'short')`, `timing_budget(15..500)`, long mode at 33 ms by default; **`TCS3430(port)`**, the ams-OSRAM XYZ colour and light sensor with an infrared channel (told from the APDS-9960 at the same address by its ID): `color()`, `color_match()`, `detectable_colors()` and `hsv()` with the same matcher as the other colour sensors, `calibrate_black()` / `calibrate_white()` and `black_reference()` / `white_reference()` (below), `xyz()`, `raw()`, `ir()`, `xy()` (uncalibrated chromaticity), `saturated()`, `gain(1..128)`, `integration_time(2.78..711.7)`, one 2.78 ms cycle at 64x by default. Bench-validated on the rig (a HiTechnic Color V2, a HiTechnic Compass and a HuskyLens: 54 / 54 and 42 / 42 checks, 0 bus errors, the other devices on the bus unaffected; a VL53L1X on port 1 and a TCS3430 on port 16); the V1 colour sensor is supported from its register map. Documented in the API reference (*EVN Extended Peripherals*), `help()`, the stubs and hovers, five snippets (`evn-hitechnic-color`, `evn-hitechnic-compass`, `evn-huskylens`, `evn-vl53l1x`, `evn-tcs3430`) and a new *Extended Peripherals* group of examples, `examples/extended_peripherals/`, with a folder per device (`01_hitechnic_color/` to `05_tcs3430/`), each with a minimal and a complete program in Python and blocks (the Examples tree and the site's example listing show a group as a heading over its folders). They are not `DataLog` sources.
- **Firmware: the TCS3430 sees colours after a black and a white.** Its reading stays in the sensor's linear XYZ: `calibrate_black()` (nothing in front, or a black target) is subtracted per channel, `calibrate_white()` (a white sheet under the module's own LED) divides each channel by the white's and scales it to D65, so a white target reads `s` 0, `v` 100; then the sRGB standard's inverse matrix gives the RGB behind `hsv()`, and `color()` / `color_match()` use the same matcher as `ColorSensor` (a CIELAB match was tried first and dropped: against Pybricks' full-brightness colours the lightness swamped the hue). `black_reference()` / `white_reference()` return the references as `(X, Y, Z)` per 1x-gain cycle, or `None`, and clear them with `None`; they live in the object's RAM (nothing stored on the board) and stay valid when `gain()` or `integration_time()` change. **Call `tcs.calibrate_black()` then `tcs.calibrate_white()` at the start of a program**: uncalibrated, the warm LED makes a white sheet read yellow and nothing in front read blue. Checked by hand on the rig (2.78 ms at 64x, targets about 1 cm): nothing NONE 1.00, white WHITE 1.00, red RED 0.98, green GREEN 0.75, blue BLUE 0.91–0.93. The example, the `evn-tcs3430` snippet and a *calibrate TCS3430 black / white* block show the two lines.
- **Firmware: the HiTechnic colour sensor takes the same black and white.** `HiTechnicColorSensor` has `calibrate_black()`, `calibrate_white()`, `black_reference()` and `white_reference()` too, V1 and V2: a two-point calibration of its active-mode red, green and blue (0..255, ambient cancelled), each channel (reading − black) / (white − black), clamped 0..100 %, before `hsv()`, `color()` and `color_match()` (`rgb()` stays the sensor's own). The references are `(R, G, B)` in counts, kept in the object's RAM; `calibrate_white()` raises `ValueError` when a channel is not at least 10 % above the black, and a V2 is switched to active mode first. Shown in the complete example, the `evn-hitechnic-color` snippet and a *calibrate HiTechnic colour sensor black / white* block.
- **Firmware: a clock per I2C port.** `evn.I2C(port, freq=100000)` slows one port (10000..400000 Hz) for a device that needs it, and `I2C(port).freq()` reads the rate a port runs at; every other port stays at 400 kHz, and the end of a program puts them all back. The HiTechnic sensors run their port at 100 kHz by themselves (at 400 kHz they failed about one read in 800).
- **Firmware: `evn.I2C` reaches addresses 0x01..0x07.** `scan()` lists 0x01..0x77 and every call accepts them (0x00, the general call, stays refused): 0x01 is the NXT's 8-bit address 0x02, where every HiTechnic and LEGO NXT I2C sensor sits.
- **Blocks: an *Extended* category** with a sub-category per device: *set up* blocks, the HiTechnic colour sensor's *calibrate black / white*, colour, *sees*, colour number, reflection and channels, the HiTechnic compass's heading and *set heading*, the HuskyLens's algorithm, objects seen, first block (x, y, width, height or ID; -1 when it sees none) and *learn*, the VL53L1X's distance (-1 when not valid) and *long / short range*, and the TCS3430's *calibrate black / white*, colour, *sees*, X / Y / Z / infrared / hue / saturation / brightness and gain.
- **The *Board* view names the new devices** by their ID (HiTechnic Color V1 / V2 and Compass by their ID strings, read at 100 kHz; the HuskyLens by its handshake; the VL53L1X by its model ID, read only after the VL53L0X and TCS34725 ID registers at the same address; the TCS3430 by its ID register), reads them live with the eye button and offers their settings on the pencil button (the V2's mains frequency, the compass's heading, the camera's algorithm and *learn*, the VL53L1X's distance mode and timing budget, the TCS3430's gain and integration time). The data logger does not list them: `evn.DataLog` records motors and standard peripherals.
- **The API reference is split into pages.** It had grown to one page of 1,700 lines; `docs/API.md` is now a short index (the ports, the units, the differences from Pybricks, safety, and a table of every section) and the reference is five pages: *The board, the motors, the drive base and the pose*, *Standard peripherals: sensors*, *Standard peripherals: displays, lights, servo and Bluetooth*, *Extended peripherals* and *Ports, programs, the data logger and timing*. Every section moved whole. On the site each part is its own page with previous / next links and a way back to the index, and a link of the one-page era (`#/api/<section>`, from an older extension build or a bookmark) is forwarded to the part that now holds that section. **EVN: Open online documentation for the symbol under the cursor** opens the right part.

## 0.2.44 (2026-09-26)
- **Firmware (needs the firmware of this release): every motor reaches the speed its battery can hold.** The motion engine keeps 5 % of the battery in reserve for disturbances and, until now, also priced a move's acceleration against its cruising speed for the whole move: `run()` and moves cruised `acceleration x time constant` below what the battery could hold - a CHR-GM16 100 deg/s below it, an EV3 Large 115, a Pololu 25D 260. Now the cruise is the full budget and `run()` ramps into it the way the motor itself does at full voltage (an exponential approach over the last stretch, re-read from the battery every millisecond), while a move keeps its trapezoid and the existing reference hold covers the ramp's end. On the bench at 8.0 V, `run()` at each motor's limit held 3679 -> 3922 deg/s (Pololu 25D), 895 -> 988 (CHR-GM16), 1384 -> 1476 (EV3 Medium), reaching 90 % of the limit at the ideal ramp time where before it never did, with less overshoot at the ramp end, not more; the endpoint sets on all four bench motors (two reference and two candidate cycles, alternating) are unchanged within their run-to-run scatter. `control.limits()` is unchanged; a motor's speed limit still comes from its library figure or its measured no-load speed.

## 0.2.43 (2026-09-26)
- **Firmware (needs the firmware of this release): the CHR-GM16-030PA 9V 1:63 joins the motor library.** A 16 mm permanent-magnet DC gearmotor, the 9 V variant with the 1:63 gearbox and a 7 ppr hall encoder on the motor shaft: `evn.configure_motor(port, "chr16_63")` (or `"CHR-GM16-030PA 9V 1:63"`, also as `Motor(port, model=...)` and in the *Board* view's motor picker). 1764 encoder counts per output revolution (7 x 4 x 63, 0.204 deg per count), no-load 215 rpm = 1290 deg/s at 9 V (seller's table: rated 300 g·cm = 29 mNm at 185 rpm, stall at least 1.8 kg·cm = 177 mNm at 0.56 A at most), the port capped at its 9 V rating (above the battery, so the cap never binds; 1290 deg/s needs 9 V), EV3 Large control class, default limits 900 deg/s and 5000 deg/s². Its encoder counts with its drive on the EVN cable, so nothing is flipped; `calibrate()` it once all the same. On the bench (free shaft, 8.1 V battery) `calibrate()` took 6.1 s and read a no-load speed of 1179 deg/s at 8.12 V, which is the seller's 1290 at 9 V; with those numbers 32 of 32 moves of 2-720 deg at 50-1290 deg/s finished, mean error 0.17 deg, worst 0.30 deg; `run()` held 700, 800 and 900 deg/s within 1 deg/s (946 deg/s is the most the battery gives it), and the speed followed the ramp exactly up to 10000 deg/s²; the default acceleration is 5000 all the same, because a faster ramp takes speed off the top on the battery (at 10000, `run(900)` held only 804). The motor comes in ratios from 1:10 to 1:360: another ratio is not this entry, but a *Custom...* motor with its own counts per revolution (7 x 4 x the ratio). On the library entry the same bench read: calibration passes its plausibility band, `run(900)` held 900.0 deg/s, and the endpoint sets finished 32 of 32 moves, mean error 0.17-0.21 deg (one move 0.72 deg, the rest within 0.30).
- **Firmware: `help()`'s calibration line says about 7 s** (it said 4.5 s).

## 0.2.42 (2026-09-26)
- **Firmware (needs the firmware of this release): the encoder is calibrated in each direction of turning, on every motor.** A quadrature encoder's four edges never sit exactly a quarter cycle apart, and `calibrate()` has measured where they are since 0.2.20 - but only with the 1 kHz control tick, which cannot time an edge that shares a millisecond with another. That left the Pololu 25D (eight edges per millisecond at calibration speed) and any encoder with a narrow phase running on the assumed even spacing, and an encoder whose edges sit at different angles depending on the direction of turning (Hall-sensor hysteresis: one of the bench EV3 Mediums reads 8/106/9/133 substeps of 256 one way and 105/9/133/9 the other, 0.43 deg apart) was rejected as unusable. Now `calibrate()` times every edge with a microsecond poll at the tail of each of its four pulses (both directions, two speeds; the calibration takes about 7 s now and the shaft moves up to about a turn and a half each way) and keeps **one table per direction**; the controller places a stopped shaft by the table of the direction it arrived in, and a reversal is read at zero speed. Timing alone cannot say how far one direction's cycle sits from the other's, so the two tables are pinned at the same edge and, when that pinned channel is the one whose edges move (they never fire early), the reverse table is re-gauged onto the other channel; two tables that agree within 4 substeps of 256 are averaged into one, so a motor whose edges read the same both ways runs exactly as before. On that Medium the end-of-move error over the same 16-move set fell from a mean of 0.38 deg on 0.2.41 (two cycles; every forward move parked 0.49 deg past its target) to 0.12 deg (three cycles, one of them every move within 0.11 deg); the other bench motors, whose edges read the same both ways, are unchanged within the run-to-run scatter, and every LEGO move finished in every cycle. `evn._encoder_table(port)` now returns both tables `(table_fwd, table_rev, widths_fwd, widths_rev, note, pin_state, step)`; `evn._encoder_phases(port, duty, install=True)` installs the direction it spun. The calibration page is format 7 (older pages load with their one table both ways); **firmware older than this refuses a page written by it whole** - the ports then boot on the compiled fallback (EV3 Large on 1-2, EV3 Medium on 3-4) with no calibration - so after a downgrade configure each port's motor again (the *Board* view or `evn.configure_motor()`) and run `calibrate()` on it.

## 0.2.41 (2026-09-26)
- **Firmware (needs the firmware of this release): the Pololu 25D 9.7:1 HP 12V joins the motor library.** Pololu item #4842, the 9.7:1 Metal Gearmotor 25Dx63L mm HP 12V with the 48 CPR encoder: `evn.configure_motor(port, "pololu25d_9_7")` (or `"Pololu 25D 9.7:1 HP 12V"`, also as `Motor(port, model=...)` and in the *Board* view's motor picker). 464.64 encoder counts per output revolution (48 per motor turn x the exact 9.68:1), rated 12 V (above the battery, so the port is never capped), no-load 1000 rpm = 6000 deg/s at 12 V and about 3500 deg/s on the battery, EV3 Medium control class, default limits 3000 deg/s and 20000 deg/s² (the speed follows the ramp exactly up to 20000 on the bench units). Its encoder counts against its drive on the EVN cable, so `calibrate()` it once before the first move: the calibration finds that and flips the port. Its stall current on a full battery (about 3.4 A) is above the port's 3 A continuous rating: do not hold it stalled.
- **Firmware: positioning on a motor that cogs.** The Pololu's rotor has six magnetic detents per motor turn (one every 6.2 deg at the output): coasted, it only ever comes to rest in one, and leaving one costs about 1.2 V. On 0.2.40 `run_angle()` on this motor parked 6-13 deg short and never returned (0 of 8 moves finished on one unit). Three changes, each measured on both bench units: **a cogging feed-forward** cancels the detents' pull (its size is what `calibrate()` measures as breakaway minus running friction, its position is taken from the shaft resting coasted for 0.3 s: at boot, and then after every coast in which the shaft moved freely - a shaft held still while coasted is not trusted; it works below about 900 deg/s, where it matters, and fades out above); **the end-of-move push** notices a shaft that springs back after a step and pushes on (only on a motor whose control could not otherwise reach its own breakaway voltage: no LEGO motor or JGA25 qualifies); **`done()`'s default tolerance** is two steps of the motor's own encoder and at least 1 deg (1.55 deg here; it was 1 deg, less than the controller's own endpoint band on this encoder, so a move could stop 1.15 deg off and never report done). Result: 192 of 192 moves of 2-1080 deg at 50-3000 deg/s finish, mean error 0.7-1.0 deg, worst 4.5 deg. EV3 Large and EV3 Medium (free shafts, and Mediums driving wheels): unchanged, 384 moves against 0.2.40 (the feed-forward never runs on them; the new push rule stays off below its threshold). A `target_tolerances()` position below two encoder steps can again leave a move never reporting done.
- **Firmware: `angle()` exact on an encoder whose counts per turn are not a whole number.** The conversion rounded the Pololu's 29736.96 substeps per turn to 29737: 0.5 deg of drift per 1000 turns. LEGO and JGA25 geometries are bit-for-bit unchanged.
- **Simulator:** the JGA25-370 now reports its real control class, EV3 Large (it said EV3 Medium).

## 0.2.40 (2026-09-26)
- **The board's data logs and storage in the *Board* view.** *Files on the board* now starts with a **Storage** row (`Storage · 10.6 MB free of 11.0 MB (96 %)`; the tooltip gives the bytes in use and how much of that is data logs). When less than a tenth of the file system or less than 256 kB is free, the row and *Files on the board* show a warning with "- low", and one message offers **Download all data logs**: a recording `evn.DataLog` cannot save when the program ends is lost. Under it the **data** folder (the board's `/data`, where `DataLog.save()` and the autosave write) lists the logs newest first with their sizes (`data · 3 data logs, 412 kB`). Click a log, or its cloud button, to download it into the **Data** folder of your projects folder, where a `.csv` opens in the data viewer at once (*Replace* / *Keep both* when the name is taken, the copy becoming `name (2).csv`); every file in the board root has the same button. The **data** row downloads all logs with one button and deletes them all from its right-click menu (confirmed once); each log has its own delete button. It works over the live console, with a progress notification of the bytes, or over mpremote when the console is off and the port is free, and the list is re-read after every download or delete.
- **Firmware (needs the firmware of this release): a run of identical samples is two rows.** A sample bit-identical to its reading's previous row no longer adds a row: the run's first row stays and its last row's time stamp moves forward to the newest sample (the owner's rule: "any n data points from 1 source get compressed into 2 if data unchanged"). The file and the chart show the value flat over that window, and every sample in it was taken and compared: it is not a dead-band, and a change of one bit is recorded. A motor at rest recorded at max for 1.5 s is now 2 rows of 1284 samples, a button nobody presses 2 rows of 1221, and a motor turning at 300 deg/s keeps about 88 % of its samples as rows (its 0.5° encoder steps repeat between ticks); the sampler costs the same and the motors missed no tick. A streamed reading that does not change costs about one row per heartbeat. `log()` rows are never folded. `DataLog.info()` counts the folded samples per channel in `same`; the file's `# channel:` line ends `| 1081 rows of 1221 samples`; the extension's own recordings end with a `# samples taken: ...` line and the message says "1,290 rows of 2,165 samples over 2.1 s". The data viewer's mean, standard deviation and slope now weight each row by the time it holds, so a flat window counts for its whole span, and its rate is the typical gap between rows; halving is unchanged, and a reading's memory fills more slowly.
- **Console protocol:** `info` carries `data` (the files in `/data` with their sizes), a new `get` command sends a root file or `data/<name>` as base64 `file` lines and a `done` with its size, `rm` accepts `data/<name>`, and the `log` stop's `done` carries `taken` (the samples each channel took); the browser IDE's simulated board does the same and ships a sample log in its `data` folder.
- The 0.2.39 entry was published on the site as "(unreleased)"; it is dated now, and the release tool refuses a changelog heading without a date.

## 0.2.39 (2026-09-26)
- **A data logger.** The graph button on the *Board* view opens it: tick what to record - each motor port's angle, speed, load or stall flag, every identified I2C device's readings, the battery, the user button - choose a rate per source (**max** is every new reading: a motor at the motion engine's 1 kHz tick, an IMU at 200 Hz, a compass at 75 Hz, the battery at 25 Hz; or 1000 Hz to 1 Hz), and press **Record**. Files are long-format CSV (`time_s,device,port,quantity,value,unit,note`) in the **Data** folder of your projects folder, stamped with each source's own microsecond time on the board, and listed under **Data logs** in *My projects*. **Capture point** adds one reading of everything ticked, with a note, to the day's points file. The same page is the viewer: one lane per unit on one time axis, hover values, drag / wheel zoom, an overview strip and the statistics of the span in view; any `.csv` opens in it with **Open in data viewer**. **Add to data logger** on a motor, battery or device row ticks that source. Over Bluetooth every reading is held to 50 Hz.
- **Firmware (needs the firmware of this release): the board records.** The logger is part of the firmware: a sampler on Core 0 that runs after everything else (it never delays the motors or your program), reads what the drivers already hold, and records only new readings, each with its source's own time stamp. Up to 100 values a second stream straight into the file; a heavier set stays in the board's memory while it records, with a preview on the chart, and is fetched after **Stop** once every motor is still (the USB link carries no stream of samples while motors drive). When a reading's share of the memory is full, the board keeps every second sample and halves that reading's rate, so **a recording never stops by itself**: a long run comes back evenly thinned, the file carries a `# rate halved: ...` line where it happened and the page says so once. Measured on the board: the sampler costs about 11-14 µs per poll with one motor reading and about 100 µs with seven readings at max including an IMU; the motors missed no control tick while recording; through the logger a held 1 kHz motor reading keeps about 80 % of the millisecond grid (about 460 Hz with an IMU on the bus, whose reads hold the processor), two motors at max give about 1630 samples a second together, and a 50 Hz streamed reading keeps every sample.
- **Firmware: `evn.DataLog` for your own programs.** Pybricks' `DataLog(*headers, name=, timestamp=, extension=, append=)` and `log(*values)`, plus EVN's `add(source, quantity, rate)` for motors, sensors, the battery and the button, `start()`, `stop()`, `info()`, `save()` and `size=`, `autosave=`, `on_full=`. The rows and samples wait in the board's memory and are written to `/data/<name>_<date>_<time>.csv` (the same CSV, open it in the data viewer) by `save()` or by themselves (`autosave=True`) when `main.py` ends, when a program run with the editor's **Run** finishes, at a soft reboot or when a `with` block ends, once the motors coast; the difference from Pybricks is that the board never writes its flash while a motor drives, so `save()` then raises `OSError(EBUSY)` and writes nothing. Values are in their physical units (deg, deg/s, mNm, mV ...). Documented in the API reference (*DataLog*), `help()`, the stubs and hovers, a snippet (`evn-datalog`), and a new examples folder, `examples/22_data_log/`, with a minimal and a complete program in Python and blocks.
- **Blocks: a *Data log* category.** *set up data log* (a name and your own columns), *data log: record motor ...*, *data log: record* a sensor, the battery or the button at a rate, *start / stop data log*, *data log: add row* and *save data log*: the same Python as the examples.
- The console's heartbeat is now on a fixed grid on both hosts.

## 0.2.38 (2026-09-25)
- **Firmware: a `DriveBase` builds and owns its `Pose`.** `DriveBase(left, right, wheel_diameter=62.4, axle_track=170, imu=3)` (and `compass=`, `declination=`) builds the pose estimator from the base's own geometry: the two motor ports, the wheel diameter and axle track, each motor's `positive_direction` and the motors' gears. The geometry used to be typed twice (the mirrored motor as `Direction.COUNTERCLOCKWISE` on the `Motor` and `reverse_left=True` on the `Pose`, the wheel and the track in both constructors), and `use_gyro(True)` compared only the ports, so a `Pose` built with another axle track closed the loop against an estimate in another scale without a word. `pose=` adopts a `Pose` the program built after checking ports, directions, gears, wheel diameter and axle track (a `ValueError` names what differs). The pose is `robot.pose`, the same `Pose` object as ever (`position()`, `heading()`, `reset()` ...), or `None`.
- **Firmware: `use_gyro(True)` checks the geometry, and the base holds its `Pose`.** With a pose on the base it re-checks that the geometry still agrees; with none it adopts a running `Pose` after the same full check; with no pose anywhere it raises `ValueError("use_gyro needs a pose: DriveBase(..., imu=port) builds one, pose= takes yours")`. The base now keeps a reference to the `Pose`, so the old "keep the Pose object referenced" caveat is gone; a `Pose` closed under the loop turns `use_gyro` off with an `OSError` at the next maneuver. `robot.close()` closes a `Pose` the base built, never one the program built and gave it; a `Pose` an old base built and hands to a new base on the same wheels (`pose=old.pose`) comes with its ownership, so the new base's `close()` closes it. The geometry has one home, the base: a measured axle track goes into `DriveBase(..., axle_track=t_eff, imu=3)` (rebuild the base; it builds its Pose from it). `robot.pose.settings(axle_track=...)` on the base's Pose is refused at the next `use_gyro(True)` (`ValueError`), and if `use_gyro` is already on the next maneuver raises `OSError` and turns it off; `Pose.settings()` stays the recipe for a `Pose` without a base. Migration: the old form (a `Pose` built by the program, then `use_gyro(True)`) still works and is now validated.
- **Blocks: the *robot follows its gyro* block generates the new form.** The *set up robot* line carries `imu=N` and `drive_base.use_gyro(True)` follows; there is no separate `pose = Pose(...)` line, and the pose is `drive_base.pose`. The snippet, the stub, `examples/03_robot/robot_complete.py` and the API reference show the same program.
- **Firmware (internal): the follower reads the pose through an engine seam.** `motion/pose_estimate.h` is the new interface between a pose engine and the chassis follower, so other base types (a car, a holonomic base) and other follower laws can come later on the same seam; nothing a tester sees changes. An engine that stops pushes `reframed` once, and a follower that then finds no estimate stops trimming, so a new `Pose` the program builds after the base's was closed never moves the wheels (the old code trimmed the next Pose's estimate into a still-active follower: the B-010 class).

## 0.2.37 (2026-09-25)
- **Blocks: a computed number in a block that needs a whole number is rounded.** LED matrix *show number* / pixel / brightness, 7-segment and RGB brightness, the RGB LED number, the display's column and row, the servo pulse, the touch pad, the ADC input and the gesture timeout passed a division (`distance / 10`) or a sensor reading (`IMU heading`) straight on, and the board raised `TypeError: can't convert float to int`. They now write `int(round(...))` around anything but a whole-number literal (`npm test`: `test_blocks.js`).
- **Pressing Run (or Open REPL) twice in quick succession no longer loses a terminal.** Both commands used to free the port at the same time and open two EVN terminals, and the extension then tracked only the second: closing the first tab on Windows left its program driving. The commands now take the port one at a time, so the second one ends and coasts the first (`npm test`: `test_repl_leave.js`).
- **Firmware: `DriveBase.drive(speed=, turn_rate=)` and `wait(time=)` take their keywords, as in Pybricks.** Both raised `TypeError: function doesn't take keyword arguments` while the editor showed no error; positional calls are unchanged. `tools/check.py` now fails any stub parameter that could be passed by keyword to a C function that takes none.
- **The Board view's live console stops the board with the same coast as every other stop.** Its *Stop the board's program*, its connect, its raw-paste fallback and its exit wrote a carriage return before the Ctrl-C (desktop and browser), so a line typed ahead at the board's prompt (`m.run(300)`) ran first: on the board the motor was left driving at 302 deg/s. They now write the documented coast (Ctrl-C, 100 ms, Ctrl-C, no carriage return), which stops what such a line started (`npm test`: `test_terminal.js` checks every Ctrl-C the console writes). What a connect does not do: its first step, the probe that tells an idle board from one running its own program, still sends Enter so that program is never interrupted - a line typed ahead at the prompt therefore runs; a blocking one shows the board as busy until *Stop the board's program*.
- **Firmware: after a planar compass calibration, `heading_confidence()` measures the horizontal field.** The planar fit is the horizontal circle, but the confidence compared the whole field - the Earth's vertical part included - against it, so it read 0 at any magnetic inclination above about 37 degrees (Europe, North America, Japan, southern Australia ...) however good the calibration, and `evn.Pose` never used the compass there. The full calibration is judged as before. `field_strength()` after a planar calibration is likewise the horizontal field (it added the uncorrected vertical reading), and `field()` is documented as correcting only x and y then; a compass closed and reopened on another port no longer inherits the planar flag of the one before. Host-tested (`tools/host_tests/run_compass_cal.py`, a field inclined 63 degrees); board check `tools/bench/bounty/F-001_fix_check.py`.
- **Firmware: the JGA25-370 6V 77RPM library motor uses its datasheet figures.** Stall torque 6.2 kgf·cm at 1.8 A (the seller's table for the 6 V / 1:78 unit) in place of the typical 3.5 kgf·cm / 1.3 A the library had guessed: `Motor.load()` on this motor had read about 43 % low and its torque limit sat at the guessed stall. The control loop is unchanged (it runs on what `calibrate()` measured). Not bench-run: no JGA25 on the rig.

## 0.2.36 (2026-09-25)

- **Firmware (needs the firmware of this release): a closed `Bluetooth` or `RGBLED` object is closed for good.** A closed object used to keep acting on the port a newer object had opened, and its second `close()` cut that newer object off; every call on a closed object now raises `ValueError("... is closed")` and `close()` on it does nothing (verified on the board: the live object keeps its port). `Servo.done()` / `profile()` raise after `close()` like every other Servo call; `Servo(port)` straight after `leds.close()` on the same port waits out the strip's hand-back instead of refusing; `Display.draw_pixel(x, y, color=)` and `MatrixLED.pixel(row, column, brightness=)` take keywords, as in Pybricks; `DistanceSensor` and `EnvSensor` waits carry the shared-poll factor like the other sensors (capped, so an unplugged sensor still raises within about its own time plus a second). A second `Compass(port)` keeps the stored calibration together with its axes and `north()` reference (already so since the compass calibration; the docs now say it).
- **The IMU example's calibrations wait for the robot to be still.** Pressing the user button rocks the robot, and a calibration started while it still wobbles is refused ("the IMU moved during the calibration"); `imu_complete.py` now waits for 1.5 s of unbroken stillness after the press, before each pose (found with the owner's hands: both calibrations were refused before the change, both stored after it).
- **The Board view's Serial row works on a board whose boot.py puts the REPL on the module.** *Make it permanent* writes `bt = evn.Bluetooth(2); bt.repl(True)` into boot.py; the live console then asked the firmware for a second `Bluetooth(2)`, which it refuses ("serial port 2 is already open"), so the row showed that error for ever - over USB and over the air. The console now adopts boot.py's own object (found on the owner's rig; the live console was driven against the real board through every command: 17 / 17).
- **Every way the program terminal ends coasts the motors of *its* board.** Ctrl+], closing the tab, pressing Run (or any board command) again, closing or reloading the window all coast the board that terminal was using - also with a second VS Code window on another board. A line half typed at the REPL, or typed ahead while a command was still running, is cleared on the way out, never run. When the board cannot be reached as you leave the REPL, the terminal says so in red and Enter tries again. *Open REPL* on a port another program holds says so instead of claiming the motors could not be coasted.
- **Session-end review fixes.** *Restart Extension Host* and an extension update now coast the board of an open terminal too (VS Code had already shut the terminal service down, so closing it from the extension did nothing), and a terminal that survives them is picked up again (the console leaves its port alone, and closing it coasts). A second hang-up signal can no longer cut the launcher's coast short. On Linux and macOS a port a stale mpremote holds is recognised as held. A run terminal whose record is missing, or another terminal's, is coasted too. A command waiting to free the port for more than a second shows a progress notification. **Closing or reloading the browser tab of the web IDE does not coast the motors** (the browser gives the page no time): press Stop first, or the board's user button.
- **Review fixes (Python setup, hovers, browser developer mode).**
  - *Set up this folder*, *New project* and the projects folder no longer write `.pylintrc` / `.mypy.ini` where Pylint / mypy already read a configuration of yours: ours would have been read *instead of* yours. Each tool's whole search order is followed (checked against pylint 4.0.9 and mypy 2.3.1): the folder (`pylintrc`, `.pylintrc*`, a `pyproject.toml` `[tool.pylint*]` / `[tool.mypy]`, a `setup.cfg` `[pylint.*]` / `[mypy]`, `tox.ini`, `mypy.ini`), its parent folders up to the one holding `.git` / `.hg` (mypy; Pylint only a parent `pyproject.toml`, and the rc files of parent packages), `$PYLINTRC`, `~/.pylintrc`, `~/.config/pylintrc`, `/etc/pylintrc`, `$XDG_CONFIG_HOME/mypy/config`, `~/.config/mypy/config`, `~/.mypy.ini`. What a file *says* is not worked out (it depends on the Python, tomli and tool versions and the locale's encoding): any file there that *could* be a configuration stops the write - a `pylintrc` / `.pylintrc*` / `mypy.ini` / `.mypy.ini` / home or `$XDG_CONFIG_HOME` file with any content, a `pyproject.toml` that mentions `tool.pylint` / `tool.mypy` in any spelling (valid TOML or not, 1.0 or 1.1), a `setup.cfg` / `tox.ini` with a `[pylint...]` / `[mypy...]` section, and any such file that cannot be read, is not UTF-8 or is larger than 256 KB. A file of ours the user deleted is not written again once such a configuration exists. *Check Python setup* names the file and the one line to add, and says when a `.pylintrc` / `.mypy.ini` of ours hides a configuration of yours (make sure yours has the line, then delete ours). Whether a file of yours covers `evn` is not guessed - a byte order mark, `[MYPY]` or a stray `%` makes the tool read a file differently from how it looks: the check names the file and the line to add if the tool reports `evn`. In a folder the extension did not create, the workspace `python.analysis.extraPaths` keeps your global entries and no `extensions.json` (recommending Pylance) is written.
  - *Enable evn autocomplete in every Python file* no longer sets a global `stubPath` (it hid every other project's own `typings/`); it uses `extraPaths`, and a global `stubPath` an earlier version set (exactly the projects folder's `typings`) is taken out when the extension starts. When BasedPyright is installed after it was turned on, it offers once to add BasedPyright's settings too.
  - Hovers: a variable is only taken for a blocks object when it is a name the blocks generator emits (`motor_1`, `touch_5`, `drive_base`, `pose`, `stopwatch` ...) and the file does not assign it itself (`port = 3` is not a Port; also `a, motor_1 = ...`, `else: motor_1 = ...`, `:=`, `for` / `as` targets and parameters - but nothing inside a string or a comment); the regular expressions are linear (a 100k-character line took seconds per hover). Cursor's Pyright counts as a language server for `evn.python.hover: auto`.
  - Browser: `evn.developer.simulatedBoard: false` in your settings really turns the simulator off on a `?evn-dev=sim` page; the simulator is listed last and never auto-selected over a real board; *Flash firmware* on it says there is nothing to flash; closing the program terminal (Ctrl-]) during a run reports an interrupted run, not an error; a board lost under the REPL gives the port back.
  - `.vscode/settings.json`: a file that cannot be read as JSON with comments is left alone *and you are told* (it was only logged); the keys that are added follow the file's line endings (CRLF stays CRLF) and indentation, a UTF-8 byte order mark is kept, and `{}` becomes a formatted object.
  - Linter configuration, closer to the tools (review 8, checked against pylint 4.0.9 / mypy 2.3.1 / Python 3.11 tomllib): a project folder reached through a symbolic link finds the configuration in its *real* parents, as both tools do (on Windows only Pylint resolves the link); the search never throws or stalls the scaffold on a hostile file (every case under 50 ms, none can stop *Set up this folder*); a relative `$XDG_CONFIG_HOME` is relative to the folder; a `\\server\share` folder stops at the share. `.vscode/settings.json`: a comment on the brace's line is kept. Hovers: arguments continued at column 0 are not taken for assignments, `with ... as (a, b)` binds both, and hovering a large file no longer takes quadratic time.
  - Stub: `Port.A`..`D` are plain aliases for ports 1..4; `RGBLED.set` / `show()` say what `show()` does (starts the transfer, waits only for a frame still going out).

- **"evn could not be resolved", found and fixed per tool.** Measured with the real language servers and linters: BasedPyright ignores `python.analysis.*` and shows the stub-only `evn` as an *error* ("could not be resolved from source"), even inside the projects folder; Pylint (E0401) cannot read a `.pyi` at all; mypy needs to be told where the stub is; a `pyrightconfig.json` or a `pyproject.toml` with `[tool.pyright]` makes Pylance ignore every `python.analysis` setting; only the `typings/` at the *workspace root* is read. The projects folder and *New project folder* now also carry a `basedpyright.analysis` override, `.pylintrc` (`ignored-modules=evn`) and `.mypy.ini` (only where missing; nothing of yours is replaced), the folder no longer forces `python.languageServer` to Pylance (it re-enabled Pylance next to BasedPyright), *Enable evn autocomplete in every Python file* also sets `extraPaths` (so a workspace's own stub path does not hide the stubs) and BasedPyright's settings when it is installed, and the one-time offer no longer counts a `typings/` next to the file as enough. **EVN: Check Python setup** explains what applies to the open file and offers the fixes.
- **Hover documentation everywhere.** Hovering an `evn` name (`Motor`, `motor_1.run_angle`, `imu.heading`, `robot.straight`, `evn.battery.voltage` ...) shows its signature and documentation where no Pylance-class server does: the browser IDE, Jedi, examples opened from the *Examples* view, and files the stubs do not reach. It comes from the same stub, generated at build time; `evn.python.hover` (`auto` / `always` / `off`). The stub now documents every method (76 were bare), and passes mypy.
- **Documentation reorganised, and a calibration guide.**
  - **API reference:** one section per object, each laid out the same way: constructor, methods grouped by task, a short example, notes. The order runs board → motor → robot → pose → calibration records → each peripheral → UART and I2C (which now have sections of their own) → files → timing. Bench dates and validation logs moved to an appendix.
  - **Fixed where the reference disagreed with the firmware:**
    - `UART` takes the baud rate positionally (300..3000000); `baudrate=` raised.
    - `reset_angle` is positional-only.
    - The robot section said there was no gyro in the loop, contradicting `use_gyro`.
    - Which motor a port runs now lists the configured motor first.
    - `Motor.calibrate`'s errors, its motion and the encoder direction it measures are now described, and so are the limits of `configure_motor` and `settings`.
    - The board's `errno` has no `EBUSY` (compare with 16).
    - The compass calibration finishes at 75 % coverage in the Board view.
  - **New *Calibrating your robot* guide** (`docs/CALIBRATION.md`, on the site under *Calibration*, and *EVN: Open calibration guide*) for motors, the IMU (one or two poses) and the compass (full or planar, with the coverage map), from the Board view, from Python and from blocks.
  - **Ctrl+F1 fix:** it no longer sends every repeated heading (*Settings*, …) to the first one.
  - **Getting started:** now says six walkthrough steps, not five.
- **Examples: one folder per object, each with a minimal and a complete example.**
  - **Layout:** 21 folders, in the Examples tree and on the site: board and timing, motor, robot, pose, each sensor and output, UART, I2C and files.
  - **Two examples each:** a minimal example (the shortest useful program) and a complete one (a tour of every method, putting back whatever it changes).
  - **Python and blocks:** every folder has the Python pair. The 17 objects with blocks also have a blocks pair, and the minimal Python *is* the Python its blocks generate, so the two are the same program.
  - **The gate:** `scripts/test_examples.js` (in `npm test`) checks:
    - the layout and headlines;
    - that each blocks file opens as it is;
    - the minimal Python matching its blocks;
    - that each complete Python calls every public method of its object, with the exclusions listed with a reason in `examples/folders.json`;
    - that each complete blocks example uses every block of its object;
    - that every example stops the motors it drives.

    It also runs pyright over all 42 Python examples against the `evn` stubs, so a misspelt call or a wrong argument fails the build.
  - **Replaced:** the ten old Python and ten old block examples. The old block programs stay as test fixtures.
  - **Fixed along the way:** the 7-segment *show text* block's default, `EVN`, raised an error (seven segments have no V), and is now `HELP`.
- **Blocks: synced with the Python API.** An audit of every block against the firmware's own bindings found three blocks that did the wrong thing, fixed here:
  - *move servo* raised an error on a continuous servo, which had no block that worked. It now has *run servo at %* (`duty`).
  - *limit motor* always set all three limits, with made-up values, lowering an EV3 Medium's tested speed limit and raising its torque. The new *set motor … speed / acceleration / torque limit to* changes one limit (Pybricks' *configure*). The old block still works in saved files.
  - *colour sensor reflection* was the raw light level, and is now labelled *light level (%)*.

  New blocks and options for the calls a program reaches for, including every calibration step:
  - **Motors:** *calibrate motor … wait* (untick it to start several motors' calibrations at once, then wait for each) and *motor … is calibrated*.
  - **IMU:** *calibrate IMU* (one pose or two), *calibrate at start* in its set-up block, *is ready*, and *set heading to* any angle.
  - **Compass:** *calibration coverage*, *cancel calibrating* and *set heading to* any angle.
  - **Robot:** arcs by distance, accelerations, and gyro off.
  - **Servo:** *sweep … at … deg/s* and *has finished its sweep*.
  - **Other devices:** colour sensor *only reports …* (detectable colours), matrix *show letter*, 7-segment *colon*, LED *set to*, stopwatch *pause/resume*, and a timeout on the Bluetooth receive.

  Blocks saved before this generate the same Python as before. `docs/BLOCKS.md`'s *What has no block* now lists everything that still needs a Python block.
- **Blocks: the toolbox headers stand apart from the items under them.** Top-level categories (Motors, Robot, Sensing, Sensors, Outputs …) are semibold with a colour bar, and the ones that open show a chevron. The sub-categories (Colour sensor, Distance sensor, Display …) are indented behind a guide line, with a smaller regular-weight label and a colour dot. Before this, both levels looked the same.
- **Blocks: a program is now "set up" then "program", as in Pybricks.**
  - **Two fixed start blocks:** every blocks file has one yellow **set up** block and one **program** block, and neither can be deleted.
  - **Set up:** the *set up …* blocks (motor, robot, each sensor and output) snap under **set up** and only there. They are all in a new **Setup** category at the top of the toolbox.
  - **Program:** the program is the stack under **program**. Its play button runs it on the board, like *Run on board*; with no board connected, the button is outlined and pressing it says so.
  - **Loose blocks:** a stack attached to neither block is greyed out and does not run. Function definitions and loose comments are not affected.
  - **Generated Python:** it now opens its sections with Pybricks' own comments, `# Set up all devices.` and `# The main program starts here.`
  - **Older files:** a file from before this opens with its set-ups under **set up** and its stacks chained under **program**, in the order they ran, so it generates the same Python. The file format is now version 2, and the examples are converted (`scripts/upgrade_blocks.js`).
  - **Docs:** `docs/BLOCKS.md` has a *Coming from Pybricks* section on what is the same and what differs (port numbers, per-port blocks, no multitasking yet).
- **Blocks: a comment block.** `# …` goes anywhere, in either section, and becomes a `#` line in the Python. It is in *Setup* and *Advanced*.
- **Blocks: *wait until* and *wait forever*** (Pybricks' Flow blocks), in *Timing*.
- **Blocks editor: dropdown menus are readable in the light scheme.** Blockly's Zelos renderer paints menu text white, which on the white menu of the light scheme left the items invisible; the menu now uses the ink colour in light and the light text in dark.
- **One EVN palette across the project.** `media/theme/evn-palette.json` holds the light and dark colours. The light values were checked against the live edu.coresg.tech: its tan #a8977b, hover and text tan #7f715c, text #3f4245, headings #111518, borders #eaeaec and surfaces #f4f4f5 (the surfaces and borders had been a warm grey that is not CORE's). The dark scheme is the site's, on the brand ink #111518. The Python pane's keywords and the site's "copied" label use the deep tan #6a5e4c, since #7f715c on the #f4f4f5 surface is 4.32:1. The documentation site, the blocks editor (page, Blockly theme, syntax colours), the compass coverage map, the file icon for blocks and the browser IDE's loading page now all use those values. Before this, the site and the blocks editor had drifted apart in both schemes, the blocks file icon was an unrelated blue, and the loading page was VS Code grey. Tan text and the primary button now use the darker tan #7f715c: white on the brand tan is 2.85:1, too faint to read. Every text colour in the blocks editor now reaches 4.5:1: hover and active buttons, the green status line, the Python pane's string, number, comment and function colours, and the context menu's shortcut hints (Blockly's #ccc was 1.6:1). The dropdown's checkmark was black on the dark scheme and now shows. The website's examples page uses the same palette. The *Console* view's strip charts draw in the EVN series colours in place of the theme's `charts.*` (at least 3:1 on VS Code's light panels), while the docked views keep the VS Code theme for everything else. `scripts/test_theme.js` (in `npm test`) fails when any of these copies drifts from the palette.
- **The IMU has a calibration, like the motors.** The IMU's row in the *Board* panel has a pulse button: about 2 s with the robot still on a level surface measures the gyro bias, the accelerometer offsets and which sensor axis points up, and stores them on the board for that I2C port with the date (the row shows *calibrated &lt;date&gt;*; right-click for *Clear calibration*). **Every `IMU(port)` then starts with the stored calibration** — the chip's own offset registers carry it, so the gyro is right from the first sample (`ready()` as soon as the robot is still, instead of 8–25 s later), `tilt()` reads 0 when level, and `evn.Pose` uses it too. `axes()` follows the calibration: the top axis from gravity, the front kept where it still fits (gravity cannot tell forward). In a program: `imu.calibrate()`, `IMU(port, calibrate=True)` (default `False`: use the stored one), `imu.calibration()`, `imu.clear_calibration()`, and `evn.imu_calibration(port)` without building an IMU. Needs the firmware of this release.
- **An IMU calibration off level degrades instead of failing.** Only a robot that moves (or turns) during it is refused. Up to 5° off level (the chip's own error included) everything is calibrated; 5–8° too, with a warning that this pose now reads level (on a sloped table, calibrate again on a level one); 8–30° calibrates the gyro and the up axis and keeps the accelerometer as it was; beyond that, or a module mounted between axes, the gyro alone. `calibration()` says which (`accel_calibrated`, `tilt`, `warning`), and the Board view shows it on the row and as a warning after the run.
- **A live map of the compass calibration's coverage.** While a compass calibrates from the *Board* panel, a panel beside the editor shows every direction the fit wants as a dot (26 for full, 8 on a ring for planar), lit in the EVN tan once covered and jade when all are in, with a ring on where the field points now (the EVN palette and Jost, light and dark) - so it is plain which way to turn the robot next. `Compass.calibrate_directions()` gives the same data to a program.
- **The compass has a stored calibration too, full or planar.** The compass row's pulse button in the *Board* panel asks *Full* (turn the robot through every orientation) or *Planar* (spin it on the floor), then shows a live count of the directions covered and finishes by itself once the fit is accepted (stop early to finish with what was covered, or discard). The hard- and soft-iron fit is stored on the board for that I2C port with the date, and every `Compass(port)` starts with it — until now it was lost at every reset. The row shows *calibrated &lt;date&gt; (full / planar)*; right-click for *Clear calibration*. In a program: `calibrate_stop()` now stores the fit, plus `stored_calibration()`, `clear_calibration()` and `evn.compass_calibration(port)`.
- **Two-pose IMU calibration.** Optional (*Two poses* after the IMU's pulse button, or `imu.calibrate(pose=1)` … `imu.calibrate(pose=2)`): it measures, you turn the robot about half a turn on the same spot, it measures again. The robot turns about its own up axis, so a sloped table turns with it and is left out (up to 20°, reported); only the sensor's own error and its mounting are stored. The one-pose calibration stays the default, with its 8° allowance (owner decision).
- **A calibration shows while it runs.** Calibrating a motor or an IMU from the *Board* panel turns its row's icon into a spinner reading *calibrating... (shaft free)* / *calibrating... keep it still*, next to the progress notification, until the board answers; a second calibration cannot be started meanwhile.
- **Update status, Update and Update and Reload.** The *Start* view has a sixth row that says where the extension stands: *Up to date* (with the time of the last look-up), *Update to 0.2.x*, *Reload to start 0.2.x* once installed, or *Could not check for updates*. On an available update the row's buttons are **Update** (download the VSIX `latest.json` names and install it) and **Update and Reload** (the same, then reload the window so the new version runs); the update toast offers the same two. Clicking *Up to date* checks again. In the browser IDE the page is the published version, so the update is a reload. New commands **EVN: Update the extension** and **EVN: Update the extension and reload the window**. Before installing, the extension checks that the download comes from the documentation site and is this extension at the announced version; `evn.docsUrl` is now a user-only setting, so a project folder's settings cannot point updates elsewhere. The automatic look-up now also fills the row when a window opens (from the last answer when that is under a day old, so still at most one download a day); a version is still announced once, *Remind me later* still a week.
## 0.2.35 (2026-09-25)

- **Firmware: the crystal start-up margin is raised, for boards that did not start from power reliably.** Two field boards (site issue #1) came up at random after a power-button cycle or a press of RESET, LED dark, with the firmware intact in flash and a plain `picotool reboot` always bringing them back; both had run Arduino at 200 MHz without trouble. The SDK trusts the 12 MHz crystal after a fixed delay, not a measurement, and this firmware left that delay at the SDK default of about 6 ms while the Arduino core builds everything with about 64 ms. Both firmware targets now use 64 (`PICO_XOSC_STARTUP_DELAY_MULTIPLIER=64`), the value the hardware reference already recommended for this board's crystal. It costs 58 ms once, at a power-on or RESET boot only; a reboot from software is unchanged. Bench: the owner's board, which never showed the failure, booted on 10 of 10 RESET (RUN-pin) presses and 5 of 5 power-button cycles with the 1 kHz engine reporting zero missed ticks, and passed the 20-cycle USB reboot gate with filesystem writes (zero link errors); the fix itself is confirmed only when the two field boards stop failing. If a board still fails to start, please report what the LED does and whether an `RPI-RP2` drive appears when USB is plugged in afterwards.
- No extension change beyond the version.

## 0.2.34 (2026-09-23)

- **API reference: every standard peripheral has its own section.** The *API* tab used to document the colour sensor method by method and every other peripheral in one crowded row of a table. `ADC`, `EnvSensor`, `DistanceSensor`, `Compass`, `IMU`, `TouchArray`, `GestureSensor`, `MatrixLED` (with the `Icon` list), `SevenSegmentLED`, `Display`, `RGBLED`, `Bluetooth` and `Servo` now each have a section like `ColorSensor`'s: the constructor and one row per method, with defaults, ranges, units, what it returns and what it raises, plus what the device does while unplugged and after `close()`, and its bench validation. Each is in the site's contents list, and **EVN: Open online documentation for the symbol under the cursor** lands on it. The *Standard peripherals* section is now an index that links to them. Everything was written from the firmware's own bindings and checked against them by a second reader. Signatures that take no keywords are marked with `/`.
- **Corrections that came out of it.** API reference: the colour sensor's `thresholds()` persistence (0 on a fresh sensor, 1 when a set leaves it out), its `id()` (also 0x4D), `ranges()`, `wait_time()`; the touch array's proximity-channel thresholds (8 / 5); the Compass and IMU `close()` / unplug rules; `IMU.calibrate_gyro()` with `dmp(True, gyro_cal=False)`; the `RGBLED` / `Bluetooth` constructor argument is `port`; after `RGBLED.close()` a `Servo` on that port needs a few ms; `Bluetooth.factory_reset()` resets the module's baud. The stub (autocomplete) now matches the firmware on `IMU.screen_orientation()` (chip frame), `TouchArray.thresholds(channel=)`, `EnvSensor.forced()` (up to 2 000 000 ms), `ADC.inputs()` timing, `Display` (grey erases; which calls raise while unplugged), `SevenSegmentLED.char()` (digits too), `keys()`, `Bluetooth.ready()` and `Servo.close()`.
- Firmware: no change beyond the version string (`evn.version` 0.2.34).

## 0.2.33 (2026-09-23)

- **Examples and My projects each have a Python and a Blocks folder.** *Examples* used to list the Python examples loose with a *Blocks* folder below them; both kinds now sit in folders of their own. *My projects* is split the same way: **Python** holds your `.py` programs and **Blocks** your `.evnblocks` programs, each row with its own *New ...* button. The split is the view's only: nothing moves on disk, and a sub-folder of yours shows under whichever row holds its programs (both when it has both kinds or none yet). Deleting a folder that also holds the other kind says so before it goes.
- Firmware: no change beyond the version string (`evn.version` 0.2.33).

## 0.2.32 (2026-09-23)

- **The extension shows its version.** The *Start* view's title in the EVN ALPHA side bar carries the extension's version (*v0.2.32*), in VS Code and in the browser IDE, so a tester can say which one they run without opening the Extensions view.
- **Site:** *Open the browser IDE* on evn.coresg.tech opens the IDE in a new tab.
- Firmware: no change beyond the version string (`evn.version` 0.2.32).

## 0.2.31 (2026-09-21)

- **The JGA25-370 6V 77RPM joins the motor library** (the owner's bench unit on port 2: a 25 mm 6 V gearmotor, 1:78, 11 cpr hall encoder = 3432 counts per output revolution). It is in the Board view's motor picker, `evn.configure_motor(port, "JGA25-370 6V 77RPM")` (or `"jga25"`) and `Motor(port, model="jga25")`: the board caps the port at 6 V, 100 % is its 462 deg/s no-load speed, it runs on the EV3 Large control class with a 460 deg/s / 2400 deg/s² profile, and its torque figures (`load()`, `torque_limit`) come from a plant generated by the new `tools/motor_model_gen.py` (from the seller's table and the calibration's tau and friction; the stall torque 3.5 kgf·cm is a typical figure until the owner supplies the datasheet's). Bench: after one calibration every `run_angle` / `run_target` at 150–450 deg/s landed at 0.0° with 0.0° overshoot, `run()` held its speed, and the calibration's no-load speed read 461 deg/s = the seller's 77 rpm exactly. Library figures (geometry, cap, no-load, class, profile) are one table in `motion/motor_models.c` (`evn_motor_spec_t`); `evn.motor_config()` now reports a library motor's `rated_voltage` and `no_load_speed`, and its `control_class` is the class (it said the motor's own name).
- **The calibration finds which way the encoder counts.** A motor whose encoder counts against its drive (this JGA25 on the EVN cable: `dc(+25)` read −692 deg/s) is positive feedback under the loop and used to fail the calibration with *fit out of range*. When all four pulses read against the drive, `calibrate()` now flips the port's decoder, fits the motor and stores the direction with the record (calibration page **version 6**; older pages load, the direction defaults to the wiring convention); at boot the flip comes back with the record before anything moves, and clearing the calibration or changing the motor puts the wiring convention back. `evn.calibration(port)["encoder_reversed"]` says so; the Board view row shows *encoder reversed*; `Motor(port)` on an uncalibrated custom or JGA25 motor warns that the calibration also finds the direction. A 0.2.30 firmware refuses a v6 page whole: every port then runs uncalibrated on the fallback table (the stored motor configurations are unreadable too), and the first `calibrate()` or `configure_motor()` there rewrites the page from empty as v5, discarding the other ports' records and configurations — after a downgrade, configure and calibrate every port again.
- **Board view: Calibrate is an inline button on the motor row** (the pulse icon, next to run / target / time / stop), not only a right-click entry; Clear calibration stays on the right-click menu.
- **Docs:** Getting Started and the README describe the motor gear flow as it is since 0.2.30 — the picker, Custom…, the stored configuration, Calibrate and the calibration status — which 0.2.30 had left as an open item; the console protocol, the API reference, the stub and `help()` name the new motor and the `encoder_reversed` field.

## 0.2.30 (2026-09-21)

- **Custom motors and per-port calibration from the Board view.** The gear on a motor port now really configures the board: EV3 Large / EV3 Medium / NXT, or **Custom…** (name, encoder counts per output revolution, rated voltage, no-load speed) — stored on the board, so a plain `Motor(port)` runs that motor from any host and after every reboot. The row has **Calibrate** (the ~5 s self-calibration, shaft free) and **Clear calibration**; it shows *calibrated 21 Sep 2026 14:02* / *not calibrated* / *calibration is for another motor*. Choosing a different motor for a port clears that port's calibration. The console sets the board's clock at connect so a calibration carries its date. Firmware: `evn.configure_motor()`, `evn.motor_config()`, `evn.calibration()`, `evn.clear_calibration()`; the calibration page is version 5 (older pages load; older firmware refuses a v5 page and a `calibrate()` there rewrites it as version 4, which loses the stored motor configurations: configure the ports again after re-upgrading). The Board view's motor picker used to be a note; the notes it held are replaced by what the board reports.

## 0.2.29 (2026-09-21)

**The overnight bug-bounty tournament's 36 fixes** (`docs/session/2026-09-21_bounty_tournament.md`): 59 findings, 59 confirmed, every one fixed, tested and adversarially reviewed; the two-wheel bar 172/172 and the owner's four hand checks green before this release. Highlights below; the firmware carries them all (`evn.version` 0.2.29).

- **Blocks: a Python block can spell `autostart(True)`** (B-036). The block editor imports a module name into a Python block only when its own list of the module's names holds it, and `autostart` was missing, so the unqualified call raised `NameError` on the board (`evn.autostart(True)` worked) although BLOCKS.md promises that nothing in the module is out of reach. The name is listed; `npm test` and `check.py` now derive the promised names from `evn_module.c`'s own table instead of a second hand-kept list, so the next module name cannot be missed (and the test no longer accepts the ever-present bare `import evn` as the import).
- **Docs and `help()` catch up with the firmware** (B-013, B-015, B-026). The API reference's Pybricks-deviations row says `settings()` returns `(max_voltage, stall_timeout)`, as the method row and the stub do; the pose-closed drive base is documented at its real rate (100 Hz with an IMU - every second DMP packet - 200 Hz on the wheels alone) in the stub, API.md and MICROPYTHON_API.md; `help()` has a `Pose` entry (constructor keywords, `position()`, `heading()`, `state()`, `reset()`, `sources()`, `close()`, the `with` form and `use_gyro`).
- **Firmware: `run_time()` refuses a `time` above 2147483647 ms** (B-035). The engine's deadline is a signed 32-bit compare, so `run_time(0, 10**10)` read as already elapsed: done at once and `then=` fired. A `time` above 24.8 days now raises `ValueError` instead of being clamped; the stub and API reference give the bound.
- **Run: a port another program holds is reported as such, before the run** (B-001-fix). When `mpremote` could not open the port at all (a previous Run terminal, a stale `mpremote`, the "Access is denied" state), the launcher reported "COULD NOT COAST THE MOTORS ... a motor the program left running is still running" for a program that never started. The launcher now probes the port first and, if it cannot be opened, says so, that the program was NOT started and the board untouched, and that the remedy is to close the other program on the PC (`taskkill /F /T` the stale python tree) - a power cycle only if nothing on the PC holds the port.
- **Firmware: `control.target_tolerances()` and `control.stall_tolerances()` read back the floats that were set** (B-032, B-024's sibling). The getters rounded to whole units, so `target_tolerances(position=0.25)` read back `(50, 0)` — a value the setter itself refuses — and 0.5 read 1. Speeds and the position tolerance are now floats; the stall time stays int ms. Stub and API reference updated.
- **Firmware: `Pose.reset()` takes keywords** (B-029). `pose.reset(heading=90)` raised `TypeError` although the docs and `help()` showed the keyword form; the binding took positionals only. `reset(x=, y=, heading=)` now works as documented, positionals unchanged.
- **Firmware: `control.pid()` reads the endpoint deadzone back as a float** (B-024). The getter rounded `integral_deadzone` to a whole degree, so the 0.75 default read as 1 and a legal 0.49 as 0 ("no deadzone"); it is now the float in degrees that was set (the other four values stay ints). Stub and API reference updated.
- **Firmware: a wheel-only `DriveBase` maneuver waits like `Motor` does** (B-005). `done()` / `wait=True` returned 2 s after the profiles ended even without `use_gyro`, while a wheel was still 2-5 deg off its aim (no stall): the 2 s escape written for a pose that never settles applied to the wheel tolerance test on every base. Without `use_gyro` the wait now ends only when both wheels are inside their tolerances (or passive) or on the stall timeout - `Motor.done()`'s meaning, as the docs had said; with `use_gyro` the 2 s escape stays (the trim moves the aims).
- **Firmware: a `Pose` dropped without `close()` no longer blocks every later `Pose(...)`** (B-008). The one-per-robot estimator kept running with no handle after a temporary, a function-local or a re-run cell, and the next constructor raised "a Pose object already exists" until Ctrl-D. The object now has a finaliser (as `Motor` has since the audit): a dropped `Pose` stops its service at the next collection, and the constructor runs one collection before it decides, so `def head(): return Pose(...).heading()` works on every call without a `gc.collect()` (bench 2026-09-21: five calls in a row). A bare temporary in the same statement scope (`Pose(...).heading()` then `Pose(...)`) can survive that one collection and still raise "already exists"; `Pose` is now a context manager - `with Pose(...) as pose:` closes on exit - and that, a function, or `close()` is the way to release it. Keep the object referenced while `DriveBase.use_gyro(True)` is on - the base holds no reference to it and raises at its next maneuver once the Pose is gone (stub and API reference say so).
- **Stub and API reference: `Motor.control.state()`** (B-003). The ADRC observer's 7-tuple (`reference_deg, x1_deg, x2_degs, x3_degs2, applied_mv, hold, assist`) existed in the firmware and the normative doc since 0.2.19 but not in the stub (Pylance flagged a working call) nor in the API reference (which steered testers to `model.state()`, the legacy observer). A host check now compares every evn class's stub with its C method table, and `help()`'s names with the C tables, so this class of gap fails the gate.
- *Make it permanent* (B-002 follow-ups): the confirmation names the variable boot.py really binds the module to (an existing `radio = evn.Bluetooth(2)` keeps its name), and `import evn as x` no longer counts as `import evn` (the added `bt = evn.Bluetooth(n)` would have raised NameError at boot and left the REPL off the module) - `import evn` is added beside it.
- **Firmware + extension: a Bluetooth module left carrying the REPL by `boot.py` can be reached again** (B-002). *Make it permanent* and Getting Started wrote the anonymous `evn.Bluetooth(2).repl(True)`: the driver instance kept the port with no Python handle, so every later `Bluetooth(2)` - a program's, or the Board view's Serial row after each console soft reset - raised `serial port 2 is already open` and the documented `bt.repl(False)` could not be followed. The firmware now keeps a per-port owner slot (set by construction, cleared by `close()`, by the object's finaliser and at soft reset, with one `gc_collect()` before deciding so adoption never depends on GC timing) and a plain `Bluetooth(n)` ADOPTS an attached carrier that no live object owns; two live objects still raise. *Make it permanent* now writes `bt = evn.Bluetooth(2)` / `bt.repl(True)` (an existing binding or the old anonymous form is recognised, not duplicated; `scripts/test_bootpy.js`), Getting Started shows the bound form and how to get the handle, CONSOLE_PROTOCOL.md's claim is true again.
- **`evn.core1_status()` gains a sixth element, `late`** (B-014): loop-body overruns of the 1 kHz engine (a body that ran past its 1 ms so two deadlines were pending when it came back — the count `exec_max_us` alone cannot give; `missed` counts only deadlines the alarm ISR itself skipped). Computed since the 2026-09-19 audit, exported nowhere until now; the console firmware's `Core1:` line ends `missed N, late N` too. The first five elements are unchanged.
- **The flash command verifies the bundled firmware before it reboots the board** (B-025). `EVN: Flash MicroPython firmware` (and the Board view's *Flash the bundled firmware*) showed `firmware/BUILD.txt` and then copied whatever bytes sat at `firmware/EVN_ALPHA_MicroPython.uf2`; a stale, truncated or half-synchronised file (the extension may live under OneDrive) flashed anyway, and a missing one threw after the board was already in BOOTSEL. The file is now checked - present, a whole number of UF2 blocks, the UF2 magic, and its md5 equal to BUILD.txt's `md5:` line - before `evn.bootloader()`; a failure refuses the flash with both hashes named and the board keeps running. `scripts/test_flash.js` drives the check with tampered pairs (in `npm test` and `check.py`).
- **Docs: a file write while a motor drives raises `OSError: [Errno 16] EBUSY`** (B-020). The API reference, Getting Started and the `Flash` stub still said the motion engine pauses for a write; since the 2026-09-19 audit the firmware refuses the write instead. The three surfaces now say what raises, when (a motor in `run()`/`dc()`, an unfinished maneuver or a moving track; holding, braked and coasting motors do not block it), and the idiom (write after the move, or catch and retry).
- **Firmware: `Bluetooth()` on a module that carries the REPL no longer accepts configuration it cannot apply** (B-017). With the REPL on the module (`boot.py`'s `repl(True)`, the standing state after *Make it permanent*) every later `Bluetooth(n, ...)` was attached warm and its `name`, `mode`, `addr`, `stay_in_command` and `baud` were parsed and silently discarded — `configured()` False, `config_errors()` empty, `print(bt)` showing a baud the port did not run. Now a plain `Bluetooth(n)` adopts the module as it stands at the port's own baud (reported truthfully), and any configuration argument raises `ValueError("the module carries the REPL; call repl(False) before changing its configuration")`.
- **Firmware: `Stop.COAST_SMART` follows Pybricks' condition** (B-018). The remembered target is the start of the next relative move only while the shaft (each wheel, for a `DriveBase`) still stands within twice its position tolerance of it; a shaft moved further while coasting — a slope, a hand, an unwinding gearbox — starts from where it is. Until now the aim won unconditionally and the whole displacement was travelled again on top of the next move.
- **`Compass.heading_confidence()` and `field_strength()`; the pose ignores a compass in a cancelled field** (B-011). A heading is an estimate and the owner's rule says it carries a measured confidence: `heading_confidence()` is 0..1 from this sample's |field| against the calibration's fitted radius (1 at the radius, 0 at 25 % off it; without a fitted radius a coarse 0.5 inside the Earth's 0.25..0.65 G, else 0). On the bench the compass 10 cm from the motors read 0.075 G — a quarter of the Earth's field, its direction set by the motors — with a plausible-looking `heading()`; it now reads confidence 0, and `Pose` drops such samples before the filter's gate so a steady stray field can no longer be laundered into the heading. While the field is rejected `Pose.sources()` omits `'compass'` and `Pose._stats()[8]` counts the dropped samples - the heading then has no absolute reference and drifts with the gyro/wheels until the field is the Earth's again.
- **Firmware: `I2C.stats()` `errors` no longer climbs on healthy identifies** (B-012). Every driver identifies its chip by an ID-register read, and on an empty port (or at the other chip's address in the compass's two-chip identify) that read NACKs by design; the layer counted each one as a bus error (+2 per `Compass()`, +1 per constructor on an empty port, and 4/s for as long as an unplugged sensor was re-probed), which the header and the API had promised it would not. Identify transactions now run inside `hal_i2c_identify_begin/end()` in all eleven standard drivers, the compass and the IMU: an address NACK there is not counted; a data NACK, a timeout (still recovered and counted) and any mux failure are.
- **Firmware: `Motor.run_time()` takes `time`, as Pybricks promises** (B-016, with three follow-ups: the profile is compared with the engine's caps in shaft units, `run_time(0, t)` holds the measured angle with a time-only `done()`, keyed on the command so a later move landing on the same angle is still judged by its tolerances). `run_time(0, 1000)` (a timed hold, what the *run motor for ms at speed 0* block generates) returned after ~3 ms: the distance was zero, and a zero-distance profile is complete on its first tick. The engine now has a timed move (`cmd_min_ms`): the move is not `done` and its `then=` does not fire before `time` has passed; `run_time(0, t)` holds the motor **where it is** (never the previous aim, which sent a shaft settled a degree short through the stiction path - once for ten minutes on the bench) and its `done()` is time-only; a non-zero `run_time` sizes its distance to the speed and acceleration the controller will actually allow at the present pack voltage, compared in shaft units so `gears=` are respected, so a limit shortens the distance, never the duration. `then=Stop.NONE` stays untimed (it hands over at speed).
- **Firmware: `Pose.reset()` no longer makes a gyro-following drive base drive off by itself** (B-010). With `DriveBase.use_gyro(True)` a `Pose.reset(x, y, heading)` after a maneuver moved the estimate but left the follower's ideal robot where it was, so the loop drove the wheels up to 98 mm (the trim limit) with no command and `done()` True. A reset is a re-framing, never a command: the pose service now re-anchors the ideal on the new pose exactly as `DriveBase.reset()` does. To close an offset an outside reference revealed, follow the reset with an explicit `straight()`/`turn()` (stub, API reference and MICROPYTHON_API.md say so).
- **Firmware: a Core 0 stall no longer loses the pose its travel, and the pose-closed drive base no longer over-drives after one** (B-009). A stall longer than 100 ms while a maneuver runs (a big-int power, `json.dumps` of a long list, a 16-port `I2C.scan()`) used to make the pose estimator drop that step - the wheels kept turning under Core 1 but their travel never reached the position (154 mm lost over a 379 ms stall at 400 mm/s on the bench) - while `DriveBase.use_gyro(True)`'s follower integrated the same commanded travel into its ideal and then drove the robot 98 mm past its leg with `done()` True. The estimator now integrates a gap's exact encoder travel as one arc (heading from the wheel difference, position along the mean heading), so the two agree; beyond 2 s both re-anchor. `Pose._stats()` gains an eighth counter (gap steps). Host: `test_pose.py` gap checks and a seventh fixture block; `test_drive_follow.py` models the old and the new rule (the old reproduces the 98 mm).
- **The end of a program run from the extension coasts every motor** (B-001). Pybricks ends a program with the motors stopped, and the firmware does the same when `main.py` ends; a program started with **Run** (Ctrl+F5, desktop or browser IDE) is sent through the raw REPL, where the board has no program end - so `m.run(200)` as the last line, a `run_angle(..., wait=False)` still in flight or a traceback half-way through a move left the wheel turning after "program finished" until Ctrl-C, the user button or the pack. Both runners now end the program the way `main.py` ends: the desktop launcher (`scripts/evn_run.py`) writes the same 0x03 emergency stop the Ctrl-C path uses straight to the port the moment `mpremote run` returns, finished or raised, and the web terminal sends `evn.stop_all()` on the raw REPL it still holds - neither is a soft reset, so the REPL that follows still has the program's variables. The terminal says `program finished; the motors are coasting` (or `the motors are coasting` under a traceback); when the board cannot be reached for the coast it says `COULD NOT COAST THE MOTORS` in red and the status bar shows an error instead of a stop that did not happen. Host tests: `tools/host_tests/test_evn_run.py` (the desktop launcher's call order with fakes) and `scripts/test_terminal.js` (the web terminal against a scripted raw-REPL board; part of `npm test` and `check.py`). Also found by that test: the web terminal dropped a program's first output bytes when they arrived in the same read as the raw-paste acknowledgement, and a print-and-exit program could hang the terminal - `RawRepl.exec()` and the runner now keep those bytes.
- **Firmware: the 1 kHz tick never branches into flash, and a gate proves it after every link** (B-004). Two callees of the tick were flash-resident and invisible from the source: `time_us_64()` behind an inline wrapper, fetched on every tick before the exec stopwatch (so `exec_max` never showed it; the tick period read 991/1009 us instead of 1000/1000), and the `memcpy` the compiler emits for two struct copies, whose SDK shim sat in flash. The per-tick body is now its own SRAM function timed with the 32-bit timer word, `PICO_MEM_IN_RAM=1` moves the memcpy shim to SRAM, and `tools/check_tick_veneers.py` walks the tick's whole call graph in the linked ELF after every build (and in `check.py`), failing on any branch out of SRAM.

## 0.2.28 (2026-09-20)

- **The pose-closed drive base reaches every tester surface.** `DriveBase.use_gyro(True)` shipped in 0.2.26 and was floor-accepted in 0.2.27 with only the stub, the API reference and `help()` naming it. Now: the **robot follows its gyro: IMU on port _n_** block (Robot category) builds the `Pose` from the robot's ports and geometry — a mirrored motor becomes `reverse_left=` / `reverse_right=`, the `Pose` line comes after the IMU's — and emits `drive_base.use_gyro(True)`; the `drive_base_gyro` blocks example (the ladder of the floor bench, zero net rotation); `examples/10_drive_base_pose.py` (the whole set-up with the IMU wait, `pose_error()`, `follower()`); the `evn-drivebase-gyro` snippet; BLOCKS.md, the API reference's DriveBase intro and the README's scope say so. Firmware 0.2.28 is 0.2.27 with the version string.

## 0.2.27 (2026-09-20)

- **Firmware: the pose estimator no longer learns a pivot's after-shock as a gyro bias.** With `DriveBase.use_gyro(True)` the estimator's heading had walked 5–8° off the floor within a minute of pivots while the pose reported a fraction of a degree (0.2.26's recorded residual). Untethered over the HC-05, with the DMP's own yaw and the filter's bias logged beside the pose on every maneuver, the cause is measured: the wheel-difference yaw-rate row's bias-prior escape counted rejections accumulated *through* a turn in place (where the wheels scrub and the row is rightly rejected) and fired on the first sample after the stop, so the samples it then trusted at gain 0.76 were the chassis still relaxing on its tyres — a real rotation the wheels cannot see — learnt as 0.44 deg/s of bias in one maneuver. The reject run now counts only rejections near rest; a rejection while turning resets it, so the prior re-opens after a full second of disagreement with the wheels still (a bias step) and never on the heels of a turn. Host: a test that fails on the old line and a fixture block of the same shape; board: the C core equals the reference over 2300 samples; **floor (untethered, the owner reading the mark): five ladders, 40 maneuvers in 60 s, the bias flat at 0.01 deg/s with no escape, the pose closing 2.7 mm / 0.24° with every maneuver settled, the DMP yaw within 0.2°, the robot 6 mm forward / 9 mm left of its mark with no visible heading error** — where 0.2.26 had ended 7° off. `Pose._bias()` (bench diagnostic) reports the bias and its sigma.
- **Floor benches run untethered.** `tools/bench/bt_repl_boot.py` puts the MicroPython REPL on the HC-05 at every power-up (`boot.py`) and finds the module's Bluetooth COM port; `tools/bench/mpy_run.py --port COMxx` then streams a bench over the air with the coast guard intact. The USB tether was the blocker for running the floor test, not the cause of the residuals: untethered, the ~1 mm chassis walk per pivot is unchanged.
- `tools/bench/mpy_pose_synthetic.py` (the C-vs-reference check on the board) could not read the multi-block fixture since 2026-09-19 (`nan` was not a name on the board); fixed, 1.9 ms per full step.

## 0.2.26 (2026-09-20)

- **`DriveBase.use_gyro(True)`: the drive base closes its loop over `evn.Pose`.** Until now a maneuver was two profiled wheel moves, exact in wheel space and open loop over the chassis: the scrub of a turn in place, a dragged cable and the gyro's drift added up over minutes (the floor ended several degrees off after 45 maneuvers). With a `Pose` built on the same two motors, every maneuver and `drive()` is now trimmed at 200 Hz so the *robot* follows the path the program asked for: the base keeps the pose an ideal robot would have (command-exact, continuous across chained maneuvers) and corrects the body-frame error with the RAMSETE law into each wheel's reference (the profiles stay the feedforward, the ADRC the wheel loop). `done()` waits for the pose to settle inside `follower()` tolerances (1 mm, 0.3°). New: `use_gyro()`, `follower(...)` (the loop's knobs: `b` 400, `zeta` 0.7, `k_min` 4, correction bounds, trim limit and slew, tolerances), `pose_error()`. Host model (`tools/pose/test_drive_follow.py`): 40 chained maneuvers with scrub, a 0.5 % wheel mismatch, cable drag and gyro drift close to under 0.5 mm / 0.11° on the estimate for wheel lags up to 60 ms; a 20 mm lateral offset closes to 0.35 mm within one straight. What the pose cannot see (a translation the encoders do not turn for) is not corrected. **Relative moves chain from the aim** (owner, 2026-09-20): `Motor.run_angle` / `run_time` and every `DriveBase` maneuver now count from the exact target the motor is holding after the previous position command — Pybricks' rule, the reference while actively controlled — so ten `run_angle(200, 90)` are 900° and chained maneuvers are exact in wheel space, instead of each inheriting the previous settle's residual inside the 1° `done()` tolerance; a coasted, braked, stalled or hand-forced (> 45°) shaft still starts from where it is. **Two implicit behaviours other stacks give for free** (owner, 2026-09-20): `Motor.settings(stall_timeout=)` (default 1 s) ends a `wait=True` move once the motor has been stalled that long — the hold keeps pushing and `stalled()` is True, the program is no longer stuck on a jammed gripper (0 = wait forever, Pybricks); and `use_gyro(True)` waits for `IMU.ready()` (the DMP's gyro calibration, 8–25 s into stillness) before arming the chassis loop, as a Pybricks hub calibrates its IMU before any program runs. **`color_match() -> (Color, confidence)`** on `ColorSensor` and `GestureSensor` (owner, 2026-09-20: a classification comes with its confidence): the colour `color()` gives plus the margin to the runner-up in `detectable_colors()` — 1.0 on the colour, 0.0 halfway between two — from one reading, so a program can threshold a match. **Floor acceptance, 2026-09-20** (`tools/bench/mpy_drivebase_pose.py`, the owner reading a taped mark, the robot on a USB tether): five 30 cm / ±45° ladders with `use_gyro(True)`, 40 maneuvers in a minute, run twice. On the pose both runs closed within 2.3 mm and 0.2° with every maneuver under 0.8 mm / 0.4°, where one ladder without the loop drifted 4° (the encoders-only baseline) and the trims steered the wheels 13–27° against scrub. On the mark: 8 mm forward / 4 mm left / a fraction of a degree the first time, **17 mm left / 9 mm forward / 5° clockwise the second** — two residuals the loop cannot see and this release does not fix: the chassis walks about 1 mm on every turn in place (the same 20 mm after twenty about-turns at full and at half turn acceleration; the tether drags from the back), and on the second run the estimator's heading itself drifted ~5° from the floor in 57 s while reporting 0.02°, so the loop steered faithfully to a wrong heading. Use `use_gyro(True)` for the heading; expect centimetres, not millimetres, of position over a minute of pivots until an outside reference is in the loop. **The default straight acceleration is now 75 % of the motor limit** (about 1230 mm/s² on two Mediums): at the full 1630 mm/s², five out-and-backs left the robot 8 mm off the mark from tyre slip that neither the encoders nor the pose can see; at 1230 and 820 it came back within 1–3 mm. Turn acceleration is unchanged (the pivot's ~1 mm walk per about-turn is the same at half acceleration: the third contact point and the tether, not slip). Design: `docs/DRIVEBASE_POSE_FOLLOW.md`.

## 0.2.25 (2026-09-20)

- **Firmware 0.2.25: the endpoint hunt is fixed.** A `run_target()` / `track_target()` that came to rest just outside the endpoint deadband could shake for a second at 2–3° either side of the target (a ±2–3° cycle at about 4 Hz; in the overnight endurance run one motor did it on a quarter of its arrivals). The breakaway assist, which pushes a shaft stuck short of its target free, released its push only after 1° of travel at speed — by then a free EV3 Medium was doing ~140 deg/s and coasted 2° past. At a stopped target it now lets go at the first encoder edge of travel (0.4°), and the shaft settles inside the deadband. Behind a moving reference nothing changes. Measured on the bench with the hunt reproduced on demand (`tools/bench/mpy_arrival_trace.py`: 12 hunting moves of 32 → 0 in 128), the free-shaft sweep alternating with 0.2.24 (182 / 174 against 179 / 184 of 192, the run-to-run scatter), `run(0)` settle 0 residuals in 40, a 25-minute four-axis endurance run with zero hunts.
- **Known and recorded**: on a motor whose calibration installed a measured encoder phase table the shaft can rest 0.6–0.7° from its target (inside the 0.75° deadband) and `angle()` then reads ±1; where that happens depends on the target's phase in the encoder cycle, not on the direction. `docs/ADRC_IMPLEMENTATION.md` §6g.

## 0.2.24 (2026-09-20)

- **Firmware 0.2.24: `Display.flip()` repaints again.** The segment re-map (A0h/A1h) only applies to data written after it (SSD1306 §10.1.8), so the 0.2.23 change that skipped the repaint left a live panel upside down *and mirrored* until the next drawing call; `flip()` is back to rewriting the frame (about 30 ms). Owner's eye check pending on the bench (the bench cannot read the panel).
- **`GestureSensor` names gesture mode instead of "not responding".** An APDS-9960 with an object inside its gesture threshold from power-up (a module lying face down) enters gesture mode before its first colour/proximity cycle; `proximity()`, the colour getters and `age()` now raise `OSError("gesture sensor on port N is in gesture mode (...) ... engines(gesture=False)")`, deterministically from the first call; with every engine off `age()` raises a `ValueError` naming the engines.
- **Bench and tools**: `tools/bench/mpy_scan_id.py` identifies every I2C device on the 16 ports by its ID register (run it first; the owner plants decoys); `mpy_mpu6500_axes_settle.py` measures that `IMU.axes()` no longer restarts the DMP (first new-frame packet in 4 ms against 128° of yaw and 19 s of settling for a real restart); `mpy_encoder_max_rpm.py` (encoder at a Medium's no-load maximum, 59/59); `mpy_endurance.py` + `endurance_metrics.py` (a multi-hour four-axis run with one line per move, and a run-down phase); `mpy_run.py --stream`. The 16-case sweep tool builds the harness again (`--build` had been producing the console build since the CMake option restructure) and takes `--axis-models` so any mix of motors on the four ports is judged on its own model's rows.

## 0.2.23 (2026-09-19)

- **Firmware 0.2.23: `main.py` starts from the user button.** After a power-on or reset the board no longer runs `main.py` at once: it waits, LED blinking fast, for a press of the user button, and when the program ends the next press runs it again (the Pybricks way; a robot with a program on it never moves the moment it is switched on, and needs no PC to run again). Anything typed at the port during the wait — the extension connecting, `mpremote`, Enter in a terminal — gives the REPL instead. *Upload and run now* still starts the program immediately (`evn.reset(start=True)`); `evn.autostart(True)` in `boot.py` restores the start-at-power-on for an unattended board; a 2 s hold of the button reboots a running program and the board waits again. New `evn.reset(*, start=False)`, `evn.autostart([on])`, `evn._chip_reset()`.
- **The editor saves before it sends.** The Run and Upload buttons in the editor title, the explorer menu and the Projects view handed the command a file and skipped the save that the palette command did, so the board ran the file as last saved while the editor showed newer text. Every entry point now saves the open document first.
- **One invisible way onto the RPI-RP2 drive closed**: the SDK default that reboots the board into BOOTSEL when a host sets 1200 baud (the Arduino IDE's upload touch) is off; `evn.bootloader()`, the extension's flash command and `picotool` are unaffected. Site issue #1 ("comes back as RPI-RP2 after a power-button off/on with USB attached") is under investigation with `tools/power_cycle_watch.py`; the firmware has no path of its own into BOOTSEL and the owner's bench board does not reproduce it.

## 0.2.22 (2026-09-19)

- **Firmware 0.2.22: `evn.DriveBase`** — two `Motor` objects driven as a robot with the Pybricks `robotics.DriveBase` API: `DriveBase(left, right, wheel_diameter, axle_track)`, `straight(mm)`, `turn(deg)`, `curve(radius, angle)` and `arc(radius, distance= | angle=)` (both Pybricks sign conventions, see the reference), `drive(speed, turn_rate)`, `stop()` / `brake()`, `distance()` / `angle()` / `state()` / `reset()`, `done()` / `stalled()`, `settings(...)`. A maneuver is two profiled moves on one time base (the wheel with the longer travel leads, the other is scaled by the ratio of travels, both started on the same 1 kHz tick), so a straight is straight and an arc is an arc; on the floor every 30 cm out-and-back and every ±45° turn closed within 1.3 mm and 1.3° (gyro-fused `Pose` as the truth), the two wheels' profiles end within 5 ms of each other, endpoints within 1° on 41 of 42. **Defaults are the weaker wheel's `control.limits()`** (about 770 mm/s and 520 deg/s on two Mediums with 62.4 mm wheels: the floor ladder closed as cleanly there as at 40 %); lower them with `settings()` for a heavier robot. A direct `Motor` command on one wheel coasts the other (Pybricks); a new `DriveBase` on the same motors takes them over. `then=Stop.NONE` is refused (use `drive()`); no gyro heading loop yet.
- **Tester surfaces**: a **Robot** block category (set up robot, drive straight, turn, drive an arc, drive at, stop, speeds, reset; *robot distance / angle / is done / is stalled* under Sensing; a Python block that mentions `drive_base` gets it created) with the `drive_base` blocks example, the stub, the API reference (extension docs and `docs/MICROPYTHON_API.md` §6a), the blocks reference, `help()`, two snippets (`evn-drivebase`, `evn-drive`) and `examples/09_drive_base.py`.

## 0.2.21 (2026-09-19)

- **Firmware 0.2.21: the whole-repository audit merged** (198 findings across the motion engine, the ADRC law, the HAL, MicroPython, the extension and the docs; `docs/session/2026-09-19_audit_remediation.md`). What a tester notices: the motor **model** is the base of every gain (`Motor(port, model=...)`, calibration record v4 with the encoder's measured phase tables, so a released axis reports a clean speed); `stalled()` has the **Pybricks meaning** — the drive at its allowed limit and the shaft not turning, so `run_until_stalled(speed, duty_limit=)`'s `duty_limit` is the stall torque and a call without one pushes with the whole pack; after `run(0)` a shaft parked just outside the deadband gets one bounded breakaway nudge (`evn._nudges(port)` counts it); `calibrate()` can be aborted with Ctrl-C or the user button and leaves nothing driven; a flash write during a move raises `OSError: EBUSY` instead of stalling the motion loop; the OLED's `draw_box` no longer hangs on an oversized box; Ctrl-C reaches the board past a full input buffer.
- **Tooling**: `python tools/check.py` is the one host gate (136 checks: the pose reference suite, the host tests, the compiled defaults in their three copies, the NVM page, the metrics, every CLI's `--help`, the extension's Node tests and the four copies of the version with the bundled UF2's md5). New benches `tools/bench/mpy_stall_meaning.py`, `mpy_run0_settle.py`, `mpy_encoder_seed.py`.
- **Public surfaces brought level with the firmware**: the API reference gains the `model=` keyword of `Motor()` and a `Pose` section (the drive-base pose estimator has shipped since 0.2.18 with only the stub and the blocks reference naming it); the stub gains `Pose.settings()` (read or apply a calibrated wheel diameter and effective axle track, added by the audit) and the `Pose._stats()` counters; the public landing page names 0.2.21.
- **Not in this release**: named calibration sets per robot build and a second `Motor()` taking over a busy port are undecided (`docs/OPEN_QUESTIONS.md`).

## 0.2.20 (2026-09-18)

- **Firmware 0.2.20: the pose estimator with an IMU on a real, moving robot.** With wheels and an IMU the prediction is now hybrid — speed from the wheels, yaw rate from the gyro, the gyro bias learned from the wheel difference whenever the robot is not turning. The plan's inertial speed prediction integrated the accelerometer, which under the running drive motors carries 1.4–1.9 m/s² of vibration (peaks 4–9 m/s²) against robot accelerations below 1 m/s²: the estimated speed jumped ±0.5 m/s, half the wheel updates were gated out, and every move ended 30–130 mm off. On the rig's floor moves (90° turns, 20 cm straights, 90° pivots, each returning to its start) every move is now within 6 mm of the encoders and turns in place within 1.2 mm (`docs/POSE_ESTIMATION_DESIGN.md` §6).
- **New `Pose(..., imu_offset=(x_mm, y_mm))`**: where the IMU sits, forward and left of the axle mid-point; a tape-measure value is enough. It removes the centripetal and tangential terms a turning body adds at a lever arm (used by the sets without wheels).
- **Filter robustness**: a wheel update that failed its χ² gate used to stay rejected for ever once the prediction had run away; after ten rejections running the speed prior is dropped and the wheels are taken (as the magnetometer update already did for the heading). The service's and the filter's angle wraps were `while` loops that never end on a huge or infinite heading; both are bounded now. `Pose._stats()` (bench diagnostic) exposes the gate counters.
- **Mounting note**: the filter takes the body frame the `IMU` / `Compass` objects publish, so a module's `axes(top=, front=)` must be set from its silkscreen before the `Pose` is built (the rig's IMU is upside down, `axes(top='-z')`; its compass has the chip's −x on top). A compass within about 10 cm of the motors reads the wheel angles (0.45 G in the heading plane per wheel turn) and cannot be calibrated or used as a heading source.
- **Encoders-only pose benched in the air** (three runs, every sample within 2.1 mm and 0.8° of the dead-reckoned encoders) and **bench scripts** `tools/bench/mpy_pose_wheels.py`, `mpy_pose_imu_offset.py`, `pose_wheels_metrics.py`; samples are kept in RAM and written to the board's flash after the motors coast (a flash write during a move stalls the 1 kHz motion loop for a sector erase).

## 0.2.19 (2026-09-18)

- **Firmware 0.2.19: no standing voltage on a stopped shaft after `run(0)`.** On a wheel-loaded EV3 Medium the breakaway assist could stay armed after a run (it re-armed against the run direction when the breakaway lurch carried the shaft ahead of the ramping reference, and its release only accepted motion in the assist direction) and could arm at the stopped `run(0)` reference; either way it locked out the hold state's rest decay and left 66 mV to 1.8 V on the stationary motor, with `speed()` and `load()` reading motion that was not there. The assist now arms only behind a moving reference, releases when the shaft moves away at speed, and does not arm at all at a stopped speed-mode reference. 12 of 12 `run(0)` settles end in the hold state at 0 to 0.11 V; the 64-move loaded set is unchanged at 64 / 64 within ±1° (`docs/ADRC_IMPLEMENTATION.md` §6e).
- **New `control.state()`**: `(reference_deg, x1_deg, x2_degs, x3_degs2, applied_mv, hold, assist)` — the controller's reference, the ADRC observer's three states, the applied voltage and the two flags, a 1 kHz diagnostic for tuning and benches.
- **MPR121 touch array and ADS1115 ADC re-benched on the board** (the touch module under the running motors): 137 / 137 and 68 / 68 after five stale bench expectations were brought up to the 2026-09-18 audit; no false touch and no ADC pickup through every motor phase. Bench scripts `tools/bench/mpy_touch_excitation.py`, `touch_excitation_metrics.py` and `run0_trace_metrics.py` added.

## 0.2.18 (2026-09-18)

- **Firmware 0.2.18: a `DistanceSensor` setting change during a long range no longer raises.** `timing_budget(1000)` followed by `timing_budget(33)` (or any setter while a long range was in flight) raised `OSError: distance sensor on port n gave no measurement under the new setting`, because the chip finishes the range in progress before it restarts and the wait was sized from the new setting alone. The wait now covers the previous period, so the call returns after about one second instead of failing. Found by re-benching the VL53L0X after the 2026-09-18 audit (45 of 45 checks without a target, 58 of 58 with one). This is also the first packaged firmware with `evn.Pose` (the pose estimator begun in 0.2.16's notes; the 0.2.15 build did not carry it).
- **The loaded rig validated** (two EV3 Medium motors driving wheels off the ground on ports 3 and 4, two free EV3 Large on 1 and 2, the IMU, the compass moved away from the motors, a VL53L0X, a Bluetooth module on Serial 2, LED strips on servo ports 1 and 4; `docs/session/2026-09-18_loaded_rig_validation.md`): the same move set before and after `calibrate()` with the wheels on lands every one of 64 positioning moves within a degree with no overshoot in both runs, so the retune corrects `full_speed()` and the Mediums' `load()` reading but positioning was already at the profile's limit; the rig does not tilt measurably under the motors (the accelerometer sees the wheel motors as vibration of up to 3.5 m/s²); the compass in its new place deviates by at most 0.015 G with the motors running; `mpy_mpu6500.py` 106/106, `mpy_rgbled.py` 76/76 and 77/77 on servo ports 1 and 4 (two of its expectations brought up to the audit: a second `RGBLED` on an open port is refused, an LED re-exposed by a larger `count()` is off until set), `Bluetooth(2)` attaches and is ready. One finding left open: right after `run(0)` a wheel-loaded Medium's `speed()` and `load()` wander for up to half a second while the shaft is still.
- **The browser build's board protocol checked against the real board**: `node scripts/test_protocol.js --port COM7` passes every check (raw REPL, files, the console agent at 4 frames a second with the device list). The browser's own port chooser needs a click; the owner did that step in Edge at <https://evn.coresg.tech/ide/> and saw firmware 0.2.18 and the battery updating live.
- New bench scripts: `tools/bench/mpy_loaded_moves.py` (a positioning and speed-step set sampled with the IMU and compass at 200 Hz) and `tools/bench/loaded_moves_metrics.py` (rise, overshoot, settle, final error, speed-step metrics, IMU and compass deviation, before/after tables).

## 0.2.17 (2026-09-18)

- **The extension runs in a browser.** One code base, two bundles: `dist/node/extension.js` for desktop VS Code and `dist/web/extension.js` for VS Code for the Web, built by `scripts/build.js` with esbuild. Everything that needs a machine now goes through one interface (`src/platform/host.ts`) with a desktop implementation (the old `util.ts` / `flash.ts` / `projectsFolder.ts` / `runStatus.ts` code, moved rather than rewritten, so the desktop behaves exactly as it did) and a browser one. No shared module imports a Node builtin, so the web bundle needs no shims; the manifest declares `virtualWorkspaces` and both entry points.
- **The board over Web Serial.** The helper in `scripts/evn_console.py` ported line for line into TypeScript over an abstract byte stream: the same probe, raw REPL, soft reset that skips `main.py`, the same agent, the same heartbeat and rates (4 a second over USB, `evn.console.bluetoothRate` over Bluetooth), the same `busy` / `gone` / `error` states and the same JSON of `docs/CONSOLE_PROTOCOL.md`, so the live console, the *Board* panel, the *Console* view, the strip chart and the battery warning do not know which host they have. Run, Upload as `main.py` and the REPL come from a pseudoterminal that drives the port directly. **EVN: Select board port** asks the browser for a port (*An EVN ALPHA on USB*, filtered on 2E8A:000A, or *Any serial port* for a Bluetooth link). The agent itself is generated into the web bundle from the Python helper at build time, so both hosts upload the same program to the board. Not yet tried against a real board over Web Serial (the board was unplugged when this was built); the protocol is checked against a scripted mock board.
- **A projects folder in the browser**, the scheme `evn-projects` backed by IndexedDB: the same *My projects* tree, editor, rename, duplicate, delete and *Open my projects folder as the workspace*, kept per browser profile and origin. It has no Recycle Bin, so a delete is final and the question says so, and *Show in the file explorer* is hidden where there is no file explorer.
- **A self-hosted browser IDE.** `node scripts/build_web_ide.js` generates `site-ide/`: VS Code for the Web with this extension built in, opening on the browser's projects folder, configured at load time from the page's own address so the same folder works on localhost and at <https://evn.coresg.tech/ide/>; the publisher copies it to `ide/`. Web Serial needs Chrome, Edge or Opera over https or localhost; flashing the firmware still needs the desktop, because a browser cannot write to the `RPI-RP2` drive. `docs/WEB.md` describes all of it.
- **The web build is tested in a real browser.** `npm run test:web` runs ten tests inside the web extension host through `@vscode/test-web` (activation, commands, views, the bundled examples over `evn-example:`, the blocks editor, the `evn-projects:` round trip, the workspace), and `node scripts/test_protocol.js` checks the board protocol under Node against a scripted mock board, or, with `--port COM7` and `scripts/serial_bridge.py`, read-only against a real board.
- **The public surfaces redesigned.** The documentation site <https://evn.coresg.tech> in the Centre of Robotics Excellence theme (Jost, the warm taupe accent, a dark scheme, product photos), with a home page (downloads from `latest.json`, the peripherals, the story of EVN and its creators), doc pages with a filtered table of contents, copy buttons, *Edit on GitHub* and previous/next links, and `/#/changelog`; the VSIX is served by the site itself (`vsix/`) and `latest.json` points there; the public repository's README and the organisation profile; this README with a banner and badges; the extension has a gallery icon (`media/icon.png`) and banner colour. Credits: EVN is a joint project of Kenneth Chow (Strategic Lead, mentor) and Heng Teng Yi (Technical Lead, mentee).

## 0.2.16 (2026-09-18)

- **The extension has a tab in the activity bar.** *EVN ALPHA* (an ℕ glyph — the double-struck capital N of Cambria Math, U+2115) with three sections (*Board* and *Console* have a container of their own, see below). **Start**: five one-line rows — *New Python program*, *New blocks program*, *Board panel* (brings the board container up), *Documentation* (the online documentation at <https://evn.coresg.tech>) and *Getting started* (the walkthrough) — instead of the page of text it was, so the projects and the examples keep the room. **My projects**: the contents of your projects folder as a tree of folders and `.py` / `.evnblocks` files, following the disk by itself; the folder is created at startup (`EVN Projects` in Documents, or in the home folder when there is no Documents; the new setting `evn.projectsFolder` moves it) and carries `typings/evn.pyi` and a `.vscode/settings.json`, so *Open my projects folder as the workspace* gives Pylance autocomplete for `evn`. A file opens on a click (blocks files in the block editor), has inline *Run on the board* and *Upload as main.py* buttons, and Rename, Duplicate, Delete (to the Recycle Bin / Trash) and *Show in the file explorer* in its right-click menu. **Examples**: the eight bundled Python examples and, under *Blocks*, the eight block examples; they can be opened, edited and run (*Run example on the board*, or Ctrl+F5 in the editor) but never overwritten: a save asks for a name and writes a new program into the projects folder, with the tab switching to it, and *Save a copy to my projects* does that without editing first. Running an example saves nothing. New command *EVN: Open online documentation (evn.coresg.tech)*, which renders the same Markdown as the bundled `docs/`; *New project* is now *EVN: New project folder (examples, autocomplete stubs)* and the old save-dialog blocks command is *EVN: New blocks file here (choose a folder)*, both unchanged otherwise.
- **A *Board* section**, in the **secondary side bar** (its own container *EVN ALPHA Board*, which also holds the *Console* view below, so the board stays in sight next to the program; both views can be dragged anywhere else). **VS Code 1.106 or newer is now required** for it (`engines.vscode` is `^1.106.0`). The rows: the live console (below), the *Command line*, the port (click the row to choose another board), the firmware on the board against the build the extension brings (a warning row with an inline *Flash the firmware* button when the board is older, and a one-time offer to flash it), the battery (the pack is always two cells: the pack voltage and both cell voltages, a warning under 7.2 V and an error under 6.6 V), *Motors*, *Servo ports*, *Serial ports*, *I2C devices*, and *Files on the board* with `main.py` first and an inline delete button on each file. The header carries Send a command to the board, Read the board, REPL and Stop all motors, and in its `...` menu Connect / Pause the live console, Show the console output, Reset the board, Flash MicroPython firmware, List files on the board, Name this board, Collect board diagnostics and Select board port; when `mpremote` is missing the section shows an *Install mpremote* button instead. New commands *EVN: Read the board (firmware, battery, files)*, *EVN: Delete from the board* and *EVN: Configure what is connected to a port* (the tree only).
- **A live console to the board.** Whenever no program is running and the REPL is closed, the extension holds the port open through a small helper (`scripts/evn_console.py`, pyserial, which comes with `mpremote`): raw REPL, a soft reset that skips `main.py`, and a small agent on the board. The *Board* section then shows the motor angles and speeds of ports 1 to 4 four times a second, the pack and cell voltages, the standard peripherals on the I2C ports 1 to 16 identified by their **ID register** (re-scanned about every 5 s; anything else listed by address), the servo ports with what you said is plugged into each (Geekservo 270°, Geekservo continuous, generic 180°, an RGB LED strip, or nothing — the console creates the object, so the port is `s3` or `l3`), the files on the board, and a **Command line** row that runs one line of Python on the board (`m1`..`m4` the motors, `s1`..`s4` the servos, `bt1` / `bt2` and `u1` / `u2` the serial ports, `d5` the device on I2C port 5, `evn` imported; the answer goes to the new *EVN Console* output channel, and the last 20 commands are offered again). **A program the board started by itself from `main.py` is never interrupted**: the console row says the board is running its own program, its output is relayed to the output channel, and only the inline *Stop the board's program and connect* button ends it. The link steps aside by itself when a program runs, the REPL opens, files are uploaded, the board is reset or flashed, and comes back a second after the port is free. New setting `evn.console.enabled` (default on) turns it off; `evn.board.readOnConnect` is gone, because the console makes it unnecessary — *Read the board* still re-reads the firmware, the files and the I2C scan on request. New commands *EVN: Connect the live console*, *EVN: Pause the live console (free the port)*, *EVN: Send a command to the board*, *EVN: Show the console output* and the view-only *Stop the board's program and connect*. The helper's wire protocol is `docs/CONSOLE_PROTOCOL.md` in the repository.
- **A *Console* view under the *Board* tree.** The *EVN ALPHA Board* container now holds two views: the tree, and below it a prompt with a transcript on top of the same live console. Every line typed runs on the board in the live console's namespace, so variables persist from one line to the next and the objects are the ones the tree names (`m1`..`m4` the motors, `s<n>` / `l<n>` the servo ports, `bt<n>` / `u<n>` the serial ports, `d<n>` the device on I2C port n, `evn` imported). Enter sends, **Shift+Enter** adds a line so a small block goes over at once, Up and Down walk the lines sent before, **Ctrl+L** clears the transcript and Esc empties the prompt; while the console is not live the prompt is disabled and says why ("connecting to the board...", "the board is running its own program (main.py)"). The view mirrors the *EVN Console* output panel — the mirroring starts with the extension, so a line written while the view was closed is there when it opens. **It is not the mpremote REPL**: that is still the *REPL* button and its terminal, and *Open REPL* is in this view's title bar. New command *EVN: Clear the console view*.
- **The *Board* rows drive the board.** While the live console is connected, a configured port carries its own buttons, each of them one `call` or `exec` on the console; nothing is on a timer and no button is offered when the console is not live. A **motor port** with a model set on it (the gear: *EV3 Large*, *EV3 Medium*, *NXT*) has *Run this motor at a speed...*, *Run this motor to an angle...* (a speed, then a target; sent with `wait=False`, so the telemetry keeps flowing and the row counts the angle up while the motor turns) and *Stop this motor*. A **servo port** with a profile has *Drive this servo port...* — an angle for the 270° and generic profiles, a duty in percent for the continuous one, a colour pick for an RGB LED strip — and *Stop this servo port*. An **identified I2C device** has *Set a property of this device...* (a pick of that device's settable properties, taken from `stubs/evn.pyi`: the colour sensor's gain 1/4/16/60 or its integration time, the distance sensor's profile, the IMU's ranges, ... , then the value) and *Read this device live...* (a pick of what to read — `hsv`, `rgb`, `lux`, `distance`, `heading`, ... — after which the row shows the value four times a second, riding along with the telemetry; the eye-closed button stops it). A live reading is remembered per board and re-established when the console reconnects, and the last speed, angle or colour a port was driven with comes back prefilled. These commands belong to their row and are not in the command palette.
- **A *Serial ports* section, and the whole extension over Bluetooth.** Serial 1 and Serial 2, each set with the gear to *EVN Bluetooth module*, *UART (raw serial)* or nothing; the live console then creates `bt1` / `bt2` or `u1` / `u2` on the board. **A UART header now carries its baud rate**: after *UART* the gear offers 9600, 19200, 38400, 57600, 115200 (the default), 230400, 460800, 921600 or *Other...* (any whole number from 300 to 3000000), the row reads `UART 9600 · 0 bytes waiting`, and a change reopens the port on the board at the new baud without losing the bytes it had queued. Headers set in an earlier version are read as they were, so nothing has to be set up again. A Bluetooth row shows the module's state, whether the board's REPL is on it and how many bytes are waiting, and carries three buttons: *Put the REPL on this Bluetooth module* (with an offer to *Make it permanent*, which adds `import evn` and `evn.Bluetooth(n).repl(True)` to `boot.py` on the board; only one module carries the REPL at a time), *Pair the Bluetooth module in Windows* (opens the Windows Bluetooth settings — the module shows as HC-05 or EVN Bluetooth, PIN 1234, and Windows then lists an outgoing "Standard Serial over Bluetooth link (COMxx)") and *Use the Bluetooth COM port for the board* (the port picker). With that done the USB cable can come out: the live console reconnects over Bluetooth in about 6 s with the same telemetry, and Run and the REPL work over the air. Verified on the bench over USB and over Bluetooth. New command *EVN: Pair the Bluetooth module in Windows*; the other two are row-only. Getting started §5a now leads with these buttons and keeps the by-hand route as the alternative.
- **The board follows the cable: Bluetooth when it is out, USB when it is in.** *Use the Bluetooth COM port for the board* now remembers that *Standard Serial over Bluetooth link (COMxx)* as the **wireless link** of the board it was picked for (the Bluetooth serial row says which: `link COM11`, or `no wireless link`), and `evn.port` keeps the board's USB serial number rather than a COM name. The 4 s port look then prefers USB every time: unplug the cable and the extension moves to the wireless link by itself (the status bar reads `$(broadcast) EVN: Kenneth's robot (Bluetooth)`, the console row *Live console: connected over Bluetooth* with the COM port, the line above the tree *live over Bluetooth · connected 3 minutes ago*), and plugging the cable back in moves everything to USB again. **Your settings come along**, because the motor and servo models, the serial headers, the live reads and the last values are kept per board serial, and the wireless link is what gives the board's serial to a Bluetooth port that has no USB descriptor. When the link drops (out of range, board switched off) the console row says *the Bluetooth link dropped* and keeps trying by itself; a Bluetooth port stays listed by Windows whether the board is there or not, so nothing else can notice. With no board ever seen on USB, the plug button says so instead of guessing.
- **The wireless link is kept by the module's Bluetooth address, and the failover can be tried with the cable in.** Windows names an outgoing Bluetooth port after the remote module (the twelve hex digits in its `BTHENUM` id), so the link is stored with that address and the serial row reads `link COM11 (98:D3:41:F7:18:02)`: when Windows gives the module another COM number the link follows it by itself, with a line in the output panel, instead of pointing at nothing. The pickers now leave out Windows' *incoming* Bluetooth ports — one per adapter, all-zero address, they can never reach a module — and show the address as the detail of the ones they do offer. New **Switch the board to Bluetooth now (test the wireless link)**, the arrow-swap button on a Bluetooth serial row: the live console moves onto the link although the cable is in, so the wireless side can be tried at the desk. The console row then reads *Live console: connected over Bluetooth (USB ignored)* and the serial row ends `· on the wireless link by choice`; **Switch the board back to USB** ends it, and so does restarting VS Code, because the choice is deliberately never saved — the standing rule is USB whenever it is there. The flag also clears itself if the link's port stops being listed or the console locks out over Bluetooth.
- **Telemetry over the air is 2 updates a second by default.** New setting `evn.console.bluetoothRate` (1, 2 or 4; USB always uses 4): an HC-05 link at 230400 baud is shared with whatever the program sends through the module, and four updates a second of motor angles, battery and device reads left little of it. The helper takes the rate as `--rate N` and the *Board* section's console row reports what is actually in force (`2 updates/s · COM11`) rather than a fixed 4; a change applies the next time the console connects.
- **A battery warning in the status bar.** While the live console is connected and the pack is below `evn.battery.warnVolts` (7.0 V by default — the pack is two cells, so 3.5 V each; 0 turns it off), the status bar shows `$(warning) EVN battery 6.8 V` in the warning colour, with both cell voltages and "charge the pack" in its tooltip; it clears itself 0.2 V above the threshold, and when the console stops being live. It is driven by the telemetry that is already arriving: no timer, and nothing is asked of the board.
- **Run this motor for a time...**, a fourth button on a motor port with a model set on it: a speed, then a number of milliseconds, sent as `run_time(speed, ms, wait=False)` so the telemetry keeps flowing and the row counts the angle up while the motor runs out its time. The speed is the same remembered value the other two run buttons prefill; the time is remembered per port.
- **A strip chart of each live device reading in the *Console* view.** Every device being read live (*Read this device live...*) gets a small canvas between the transcript and the prompt: about the last minute of readings (240 samples), one line per number the reading gives (up to four, in the theme's `charts.blue` / `green` / `orange` / `purple`), the scale at the right edge in the description colour, and the latest value in the header next to the port and the method (`port 5 · lux · 123.4`). A read that raises keeps its curve and turns the header red; a reading that is not a number (`hsv`, which is a dict) gets no chart at all. The rings are kept in the extension, like the transcript, so a view that was closed redraws its whole history when it opens — and nothing at all is posted to the page while the view is off screen, nor is anything extra asked of the board: the charts ride on the telemetry that was already arriving.
- **Boards are identified by their USB serial number, and can be named.** *EVN: Name this board* (also a tag button in the port picker and on the port row) stores a name for that board, and the status bar reads `EVN: Kenneth's robot (COM7)`. The `evn.port` setting now holds the serial number of the chosen EVN ALPHA — so the board is found again whatever COM number Windows gives it, instead of the old `COM7 (not connected)` while it sat on another number — or a port name such as `COM7`, which is what a Bluetooth port needs; empty still auto-detects. When the configured board is absent and exactly one EVN ALPHA is connected, that one is used and the tooltip says so. The port list is refreshed every 4 s and whenever the window regains focus, and the picker has a *Refresh the list* item.
- **A board in UF2 (BOOTSEL) mode is recognised.** With no COM port at all (only the `RPI-RP2` drive) the status bar reads `EVN: BOOTSEL mode — click to flash` and the port row reads *Board in UF2 (BOOTSEL) mode* with an inline *Flash* button; flashing works straight from that state, without a COM port and without Python. Commands that need the port now say the board is in BOOTSEL mode and offer the flash first.
- **Times in the *Board* section are relative**: "read 12 seconds ago", "read 3 minutes ago", and "last read 3 minutes ago, board unplugged", instead of a clock time. While the live console is up the line now reads **"live · connected 3 minutes ago"**: "read ... ago" was a lie there, with the rows being redrawn four times a second.
- **No more repetition in the status bar**: while the REPL is open only the port item and the *REPL* button are shown, because they already say where the prompt is — the run-status item no longer adds `REPL on COMx`.
- **A getting-started walkthrough**: *EVN: Getting started walkthrough*, also linked from the *Start* section, and opened by itself on the very first run when no board is connected. Five steps — install mpremote, flash the firmware, run an example, write your own program, learn more — of which the first two tick off as soon as mpremote is found and the board appears, and the rest when the matching command runs.
- **Autocomplete for `evn` in every Python file.** *EVN: Enable evn autocomplete in every Python file* points Pylance's global stub path at `<projects folder>/typings` (or appends it to the stub path when the user already has one of their own), so `evn` completes outside the projects folder as well. The extension offers it once when a `.py` file that imports `evn` is opened outside a folder that carries the stubs: *Turn it on*, *Not now* (it asks again in 7 days) or *Never*.
- **The status bar follows the running program**: `Running <file>` while it runs (click it to show the terminal), then `finished`, `error` or `stopped`, and a red **Stop** button next to it for as long as the program terminal is open (the same as Ctrl+Shift+F5, and the new *EVN: Show the program terminal* brings the terminal up). A traceback in the terminal is clickable — `File "<stdin>", line N` opens the program at that line — and the terminal's banner is coloured. The program still runs in a real terminal rather than a custom output panel, because the REPL that follows it needs a console.
- **Documentation for the symbol under the cursor.** **Ctrl+F1** in a Python file, or *Open online documentation for the symbol under the cursor* in the editor's right-click menu, opens the online documentation at the API section for the word under the cursor (`Motor`, `run_angle`, `battery`, `StopWatch`). The site is the new `evn.docsUrl` setting (default <https://evn.coresg.tech>), so it can be pointed at a staging copy.
- **An update check.** *EVN: Check for extension and firmware updates* reads `latest.json` from the documentation site and offers the download it names; with the new `evn.updates.check` (default on) the same look-up runs quietly once a day and speaks only when something is newer, announcing a version once ("Remind me later" mutes it for 7 days). Nothing is ever downloaded or installed by itself. Until the public site serves `latest.json` the check will report that it could not check — `docs/PUBLISHING.md` is the publisher's side of that contract.
- **Every example says what hardware it needs.** The *Examples* section shows a line such as "Needs: one motor on port 1, wheels off the ground" in each example's description and tooltip, read from the `Needs:` line at the end of the Python docstring, or from the `needs` field of the blocks file.

- **`evn.Pose` — pose estimation begun (firmware only; the bundled firmware is still the 0.2.15 build).** The differential-drive plan's error-state EKF (`docs/POSE_ESTIMATION_DESIGN.md`): any subset of the two drive encoders, an `IMU` and a `Compass` (eight combinations, a source leaves and rejoins as its driver goes lost / running), `position()` mm East/North, `heading()` clockwise from north, `velocity()`, `covariance()`, `parameters()` (the estimated wheel radii and track), `bounded()`, `sources()`, `reset()`, `close()`. The C core equals its Python reference to 6e-6 over a 400-sample figure-eight on the board; the rig at rest (IMU + compass, no motors) passes 16/16; a full filter step costs 3.7 ms on the RP2040, so the service predicts at 100 Hz and updates at 25–50 Hz (~18 % of Core 0). Motor-driven trajectories are the next phase with the owner. The stub has the class.

## 0.2.15 (2026-09-18)

**Every one of the fifteen EVN Standard Peripherals is now bench-validated** (the per-device dates are in `docs/STANDARD_PERIPHERALS.md` §1). The documentation, the stubs, the snippets, the examples and the board's own `help()` no longer say "not validated on hardware" anywhere, and the stub's signatures were re-derived from the firmware bindings method by method — about a hundred of them disagreed with the C (a keyword the binding does not take, a getter typed as a setter, an `int` where the firmware returns a `float`, an optional argument shown as required).

**The I2C transport recovers by itself.** A transaction that timed out used to leave the RP2040's controller mid-transfer with bytes in its FIFOs, so the next read on that bus returned a stale byte and reported success (on the rig, a colour sensor's ID read 0x00 instead of 0x4D after a forced overrun). The layer now aborts, resets the controller, clocks a held SDA free with nine SCL pulses and a STOP, and re-initialises the bus after every timeout; it drops the multiplexer's channel cache after any failed transaction, so a multiplexer that lost its channel is re-selected instead of never; and it sizes the deadline to the transfer (1 ms + 40 µs per byte, at least 5 ms), so a long transfer no longer times out for being long. The three outcomes are now distinguishable from Python: `OSError(ENODEV)` — nothing answered at that address; `OSError(EIO)` — the device answered but refused a byte; `OSError(ETIMEDOUT)` — the bus was held and has been reset. `evn.I2C(port).stats()` reports `((errors, recoveries, stuck), (...))` per bus.

- **`evn.I2C`**: `scan()` never lists 0x70; 0x70 (the board's two multiplexers, which answer on every port) is refused on every port and 0x6A on port 16 (the battery charger) with `ValueError` — a stray write to either would have re-routed the whole bus or reprogrammed charging. `writeto()` takes 1..4096 bytes. New `stats()`. `_deadline(us)` is a private bench hook, documented as such.
- **`Compass`**: new `calibrate_cancel()` — a refused `calibrate_stop()` raises `ValueError` and **keeps collecting**, so a program can turn the sensor further and stop again, or give up cleanly. New `overrun()` (the QMC5883L's dropped-measurement flag) and `self_test(negative=False, raw=False)` (HMC5883L, at the gain the datasheet prescribes). `data_rate()` and `range()` return floats on both chips. `bias()` is refused below 4.0 Ga, where the strap saturates. The closed-object message is now `"Compass is closed"`, and a second `Compass(port)` on an open port keeps the calibration and the `north()` reference.
- **`Bluetooth` and `UART`**: new `readline(timeout=5000)` on both — the next line without its trailing `b"\n"` and without a `b"\r"` in front of it, or `None` on timeout; only the line leaves the receive buffer, so bytes that arrived behind it stay for the next `read()`. `timeout=0` never waits, a negative timeout raises `ValueError`, and a line longer than 255 bytes never completes: `readline()` times out and `overflow()` counts what was dropped. New `overflow()` on both (read-and-clear), and `UART.repl()` was missing from the stub.
- **`ColorSensor`**: `gain()`, `integration_time()`, `wait_time()` and `thresholds()` now return only once a sample measured under the new setting exists. `interrupt()` documented as `True` at the default persistence of 0 ("every cycle") — pass 1 or more for a flag that means "the clear count left the window".
- **`GestureSensor`**: `read_gesture(timeout=5000)` accepts the keyword the docs always promised (it raised `TypeError` before); a negative timeout raises `ValueError`. `status()[4]` is the chip's `GCONF4.GMODE` bit. `gesture_detail()`'s first three values are direction names or `None`, not integers.
- **`ADC`**: the default range is **±4.096 V** and the documentation no longer says ±6.144 V. `raw()`, `voltage()`, `read()` and `age()` take the input positionally.
- **`EnvSensor`**: documented that normal mode delivers a reading every measurement time plus the standby (40.5 ms at the defaults, ≈ 24.7 per second), while `measurement_time()` is the datasheet's worst case.
- **`TouchArray`**: the three `thresholds()` forms are documented as the binding implements them — `thresholds()` reads channel 0, `thresholds(3)` reads channel 3, `thresholds(12, 6)` sets every channel **including the proximity channel 12**, and `thresholds(3, channel=2)` raises `TypeError`. `overcurrent()` reports a fault seen since the object was opened, because the driver recovers from it by itself.
- **`Display`**: `text(col, row, s, invert=False)` accepts the keyword and returns the number of characters written; `on(enable=True)`, `zoom(enable=True)` and `all_on(enable=True)` take the argument optionally; `flip()` and `invert()` are getters as well as setters. Documented: the panel's RAM is not written while a hardware scroll runs (the first drawing call stops it and repaints, a new `scroll()` sends the stop first), `flip()` does not repaint, the constructor can take up to ≈ 740 ms on a freshly plugged panel, and `mirror()` is dropped by Ctrl-D.
- **`MatrixLED` / `SevenSegmentLED`**: `addr=None` picks the class default (0x71 / 0x74) and `addr=0x70` is refused with `"addr must be 0x71..0x77 (0x70 is the board's I2C multiplexer)"`. `SevenSegmentLED.number()` refuses an int outside −999..9999 and NaN / infinity instead of showing a saturated value; `MatrixLED.text(on=0)` is refused. The closed-object message names the class (`"MatrixLED is closed"`, `"SevenSegmentLED is closed"`) and a full pool says `"port %d: no free LED display slot (at most 4)"`.
- **`IMU`**: `tilt()` is documented with its real range, (−180, 180] on both axes, so an upside-down module is not read as level; `screen_orientation()` reports each event once; `dmp(rate=None)` keeps the rate in force; `stationary()` and `ready()` raise while the module is out; `settings(heading_correction=)` is clamped to 1..3600. The gyro filter values 250 Hz and 3600 Hz are refused (they select the chip's 8 kHz internal rate and break the DMP's time base), and an `evn.I2C` scan of the IMU's port pops one FIFO byte, which the driver heals.
- **`Servo.close()` and `UART.close()` are new.** A `Servo` object used to hold its channel until the next soft reset, so a program could not hand a servo port to an `RGBLED` strip (or re-open it with another profile) without Ctrl-D; a `UART` object held its serial port the same way. `close()` releases the claim on both — the servo's pulse stops and its pin goes low, the serial port keeps running and keeps its queued bytes — and every later call on the closed object raises `ValueError("Servo is closed")` / `ValueError("UART is closed")`. A second `UART` on a port an open object holds now says so (`OSError("serial port %d is already open")`), and a `Servo` constructor waits up to 10 ms for a just-closed strip to hand the channel back. `evn.I2C.scan()` also stops on a port whose probe timed out, instead of carrying the rest of the scan out against the bare bus.
- **`Servo` / `RGBLED`**: the servo channel has one owner — `RGBLED(n)` raises while a `Servo` object holds the port and the other way round; a servo port pulses nothing until the first `Servo` object is built; `disable()` is sticky but a new object drives its port again. `RGBLED`'s `invert` is keyword-only, and a blink or animate step below 2 ms is refused (the pattern is stepped by the 1 kHz poll).
- **Documentation and tooling**: `docs/API.md` and the README no longer describe the peripherals as pending a bench check; every peripheral snippet imports what it uses on its first line, and there are new snippets for the ADC, environment sensor, touch array, gesture sensor, LED matrix, seven-segment display, Bluetooth module and UART. `examples/08_standard_peripherals.py` was read against the bindings and every call that would have raised is fixed (`read_gesture(timeout=)`, `text(invert=)`, a seven-segment `text()` of letters the chip has no glyph for, an unguarded `calibrate_stop()`). The board's `help()` lists every class with its methods. The four block examples — `colour_line`, `spirit_level`, `compass_lights` and `bluetooth_grabber` — are named in the README and the getting-started guide, which also say that every peripheral has blocks.

## 0.2.14 (2026-09-18)

- **Owner decisions after the last bench** (all nine open items settled): `ADC` default range is now **±4.096 V** (the 3.3 V module's inputs never exceed 3.6 V; 1.5× the resolution of 6.144 V); `Servo(port)` now defaults to the **Geekservo 270°** profile (the kit's servo, as the Arduino `EVNServo`) — a 180° hobby servo is `Servo(port, "generic")`. Everything else confirmed as it was (BME280 Table-9 sampling, compass 1.3 Ga, touch thresholds and `events()` masks, IMU units, Bluetooth `AT+RESET`). Firmware rebuilt.

## 0.2.13 (2026-09-18)

- **`MatrixLED` (EVN 8×8, HT16K33) bench-validated**: every drawing call verified on the chip against the Arduino mapping, the seven eye steps read right (pixels, `-42`, `HI`, the arrow after `orientation(Side.RIGHT)`, dim / bright, the heart), hot-plug. One fix for both HT16K33 classes: an idle display was never noticed missing and a replugged one stayed dark — the state is now re-sent with every frame and the RAM is read every 100 ms while idle (a forced reset is healed in 107 ms). Firmware rebuilt.

## 0.2.12 (2026-09-18)

- **`ADC` (ADS1115) bench-validated**: identity against decoys, 0 V / 3.3 V / ±3.3 V differential at every range with the clips, a servo-pulse average as a mid-scale signal, hot-plug. Three fixes: a conversion cost three service polls (4.2 ms at 860 SPS) and now costs one; every setter returned before a sample under the new setting existed (a getter straight after `inputs([...])` raised); the conversion wait is learnt per data rate because the chip converts ~20 % slower than 1/DR. `Servo`: a new object drives its port even after `disable()` on an earlier one. Firmware rebuilt.

## 0.2.11 (2026-09-18)

- **`IMU` hand half bench-validated** with the owner turning the rig: heading clockwise-positive and unwrapped past 360°, pitch / roll signs, `up()` on every side, the Android orientation, single and double taps, hot-plug. Two fixes: `heading()` and `stationary()` kept answering with the module unplugged (they now raise like every other getter, and the heading carries over a replug without a jump); tap / orientation events were lost when a poll came late (a display write between polls was enough) — every waiting DMP packet is now read. Firmware rebuilt.

## 0.2.10 (2026-09-18)

- **`TouchArray` bench-validated** on the EVN touch module (single and multiple pads, a hold without chatter, taps through `events()`, proximity, hot-plug; a bare finger is about 500 counts against the 12/6 thresholds). Three fixes: every setter now returns with the first sample under the new setting instead of leaving the next getter raising for a status period; `charge()` had no effect because auto-configuration's per-electrode values survived it being turned off; `autoconfig(False)` now turns re-configuration off too (`reconfig=True` keeps it). Firmware rebuilt.

## 0.2.9 (2026-09-18)

- **`RGBLED` bench-validated** on the EVN RGB LED module (colour order, LED 0 at the connector end, `invert`, brightness, `count`, blink / animate confirmed by eye). The bench found every frame waiting one extra poll before the strip latched it (about 2 ms per frame instead of 0.6 ms); frames now go out at the wire time and `show()` returns as soon as the strip has the frame. Firmware rebuilt.

## 0.2.8 (2026-09-17)

- **`IMU` works on the MicroPython image.** The MPU-6500 bench found that `IMU(port)` timed out before the DMP finished loading (the constructor now takes about 0.5 s), that `ready()` could be True at once or after a fixed 8 s while the DMP calibrates its gyro 8..25 s into stillness (it is now measured), that `acceleration()` / `linear_acceleration()` / `up()` stayed in the chip frame after `axes()` (the DMP orients its gyro but not its raw accel; the driver does it now), that `age()` could reach 1.5 packet periods, and that `dmp(False)` kept the DMP's 2 g range instead of the 16 g raw-mode default. A module mounted upside down needs `axes(top='-z')`. Firmware rebuilt.

## 0.2.7 (2026-09-17)

- Geekservo continuous-rotation profile bench-validated against a coupled motor encoder (no creep at the stop pulse, duty 50 / 75 / 100 → about 185 / 315 / 450 deg/s both ways, starts in ~100 ms, stops in ~150 ms, `disable()` stops it, `enable()` resumes). Stub docstring updated; firmware unchanged from 0.2.6.

## 0.2.6 (2026-09-17)

- **Servos work.** Every release before this one sent a servo one pulse per `angle()` / `pulse()` / sweep step and then went silent, so a servo twitched at most and never held a position (found on the first bench with a Geekservo coupled to a motor encoder). The signal now repeats on its own, a write reaches the servo within one 20 ms frame, and `disable()` really stops the pulses. Geekservo 270° profile validated: 277–281° of travel over 600..2400 µs, sweeps followed at the commanded rate.

## 0.2.5 (2026-09-17)

- REPL over Bluetooth: `Bluetooth(port).repl(True)` puts the board's prompt on the EVN Bluetooth module as well as USB; choose the module's *Standard Serial over Bluetooth* COM port in the status bar (marked with a broadcast icon) and the REPL button, Run and Stop all motors work without the cable (Getting started §5a). `UART(n).repl(True)` does the same for a USB-serial adapter on a serial header.
- A program that constructs `Bluetooth(port)` while that module carries the REPL no longer re-probes it (no garbage in the terminal, no lost output).

## 0.2.4 (2026-09-17)

- `Bluetooth(port)` bench-validated on the EVN Bluetooth module (HC-05, firmware 3.0-20170601) with a PC as the peer: pairing, echo, 64 KiB streams, 96 KB of single-write bursts, reconnect, and the button-held configuration path (name, baud, `address()`, `version()`).
- Default baud is now **230400**, the highest the module sustains without flow control (at 1382400 a single write loses data past ~3.5 KB inside the module). A module still at another baud: `Bluetooth(port, baud=...)`, or hold its button at power-on so the constructor reprograms it.
- `Bluetooth.write()` and `UART.write()` never drop data: every byte is queued in a 1 KiB transmit queue drained under interrupt; the call waits only while the queue is full.
- Serial ports no longer see a spurious null byte at open (the UART was enabled before its pins were muxed); bytes with framing errors are dropped.
- `version()` works with HC-05 firmware 3.0, which answers without the `+` prefix; `config_errors()` names any configuration command the module refused.
- Two EVN Bluetooth modules link to each other: `Bluetooth(1, mode="host", addr=<the other's address()>)` on one board, bench-validated (link up 0.3 s, 12.9 KB/s, 40 ms round trip).

## 0.2.3 (2026-09-17)

- Firmware: the OLED console (`Display.mirror()`, `print()`) honours the REPL's real editing sequences — backspace erases on the panel (readline sends `` then `ESC[K`, not ` `), cursor-back and erase-to-end-of-line work mid-line and across a wrapped row.

## 0.2.2 (2026-09-17)

- Firmware in this package: the 2026-09-17 build (standard peripherals branch merged with the block editor). Every standard peripheral is compiled in; `ColorSensor`, `DistanceSensor`, `GestureSensor`, `EnvSensor`, `Compass` (HMC5883L), `SevenSegmentLED` and `Display` are bench-validated on EVN modules, the rest (`ADC`, `TouchArray`, `IMU`, `MatrixLED`, `RGBLED`, `Bluetooth`, the Geekservo profiles) are audited but have not been on hardware yet.
- A `REPL` button in the status bar (next to the board port) and a terminal icon next to Run in the editor title open the board's prompt; the command was palette-only before.
- `ColorSensor(port)`: the TCS34725 RGBC colour sensor as the first EVN Standard Peripheral, on any I2C port 1..16 over SDA/SCL alone. Pybricks colour detection: `color()` returns the nearest of `detectable_colors()` (default RED, YELLOW, GREEN, BLUE, WHITE, NONE; set your own) using Pybricks' own matcher, `hsv()` returns a `Color`, and `evn.Color` is the Pybricks `Color` type with its named constants. Every function of the EVN Arduino `EVNColourSensor` and its defaults (2.4 ms, 16×): `raw()`, `read()` (waits for the next reading), `percent()`, `rgb()`, `hsv(normalized=False)`, `ambient()`, `lux()`, `color_temperature()`, `age()`, calibration `ranges()` / `normalized()`, `gain()`, `integration_time()`, plus the chip's `wait_time()`, `thresholds()`/`interrupt()`/`clear_interrupt()`, `id()`, `close()`; the firmware keeps the reading fresh in the background (one 9-byte read per sensor cycle, 4.8 ms at the defaults) and re-attaches a sensor after an unplug. Stub, `docs/API.md` section, example `07_color_sensor.py`, snippet `evn-color`. Firmware in this package not yet rebuilt with it: the driver builds but has not been on a sensor.

- Eleven more EVN Standard Peripherals, every one on any I2C port over SDA/SCL alone unless noted: `ADC` (ADS1115), `EnvSensor` (BME280), `Compass` (QMC5883L / HMC5883L, with hard/soft-iron calibration done on the board: `calibrate()` … `calibrate_stop()`), `TouchArray` (MPR121, with the AN3893 proximity electrode), `GestureSensor` (APDS-9960: gestures, proximity, colour with the same `color()`/`hsv()` as `ColorSensor`), `DistanceSensor` (VL53L0X, `distance()` in mm), `IMU` (MPU-6500 with the InvenSense DMP: `heading()`, `tilt()`, `quaternion()`, taps), `MatrixLED` and `SevenSegmentLED` (the EVN HT16K33 boards), `Display` (the EVN OLED, text grid + pixels), `RGBLED` (the EVN RGB LED module on a servo port, DMA-fed) and `Bluetooth` (the EVN HC-05 module on Serial 1/2, programmed by the constructor). `Servo` gained profiles for the Geekservo 270° and continuous-rotation servos (`Servo(port, "geekservo_270")` with `move(angle, speed)` sweeps, `Servo(port, "geekservo_cr")` with `duty()`). Stubs, `docs/API.md` table, example `08_standard_peripherals.py`, snippets `evn-distance`, `evn-imu`, `evn-compass`, `evn-display`, `evn-rgbled`, `evn-geekservo`. None of these has been on hardware yet; the packaged firmware does not include them until the bench check.

- `ColorSensor` bench-validated on three TCS34725 sensors at once (2026-09-17): every setting, timing and derived value as the datasheet says; the packaged firmware will include it from the next build. Found and fixed on the way, for every peripheral: a program running a long line of sensor calls or `print()`s could read values 16–45 ms stale because the background service only ran between Python loop iterations; it now also runs inside every `print()` and every sensor getter, so a reading is never older than one sensor cycle plus a millisecond per attached sensor that is due at the same moment (three at the 2.4 ms default: up to 5 ms). A host program that stops reading the serial port costs a running program one 0.5 s pause, after which prints are dropped until the host catches up, as before. Three sensors at the 2.4 ms default cost ≈ 20 % of the processor for their reads, which shows as slower prints; `integration_time(24)` cuts that ten-fold when 200 readings a second are not needed. Example 07 no longer stops with an error when the white/black calibration readings are identical.
- `DistanceSensor` bench-validated on three VL53L0X sensors at once (2026-09-17): every setting, the four profiles and the timing as the ST documentation says; the packaged firmware will include it from the next build. Two fixes: a sensor re-opened after `close()` (or after a board reboot following a `close()`) returned no distance and a nonsense ambient rate until it was unplugged and replugged — the firmware now resets the chip when it opens it; and a setting change that timed out once could leave the `DistanceSensor` object unusable — it now raises `OSError` and the object keeps working.
- `GestureSensor` bench-validated on the EVN APDS-9960 module (2026-09-17): colour, proximity, every setting and the gestures with a hand; the packaged firmware will include it from the next build. Gesture names are now the direction the hand moved with the module's label upright (`'up'` = bottom edge to top edge, as the EVN Arduino library names them; the datasheet's diode labels are mirrored on this module). A setter no longer leaves the object answering "not responding" until the next sample (every setter waits for its first reading under the new setting). Documented limit: a hand held still over the sensor keeps the chip in gesture mode and `proximity()` / `raw()` stop updating until it moves away (`age()` grows, `status()[4]` is `True`); use `engines(gesture=False)` to track a stationary object.
- `EnvSensor` bench-validated on the EVN BME280 module (2026-09-17): temperature, pressure and humidity with every setting, forced mode and the datasheet's noise figures; the packaged firmware will include it from the next build. Two fixes: a setter no longer leaves the object answering "not responding" until the next measurement (it returns once the first reading under the new setting exists, about two measurement times), and a negative value given to a keyword setting (`oversampling(humidity=-1)`) is refused with `ValueError` instead of being silently ignored — the same silent ignore was in `GestureSensor.gain()` / `led(boost=)` / `gesture_config()` / `photodiodes()`, `IMU.ranges()` / `filter()` and `TouchArray.thresholds()` / `electrodes()`, all fixed.
- `Compass` bench-validated on the EVN HMC5883L module (2026-09-17): every setting, the heading sign with a hand (clockwise viewed from above increases it), the on-board calibration with a 25 s tumble (residual 3.7 %, 22 of 26 directions) and its store/restore through `calibration()`; the packaged firmware will include it from the next build. Two fixes: `calibrate_stop()` on a sensor that was never moved used to *succeed* and install a nonsense calibration (its noise counted as coverage) — it now reports coverage 0 and raises `ValueError`, keeping the old calibration; and the HMC5883L delivered only 66 readings a second at its 75 Hz setting (one in eight skipped) — now every sample. A setter returns once the first reading under the new setting exists (two periods: ~30 ms at 75 Hz). Documented: the calibration corrects the sensor, not the room — the field changes as the module is carried past the EV3 motors' magnets; keep the compass at one place on the robot away from motors. The QMC5883L variant has not been on hardware yet.
- `SevenSegmentLED` bench-validated on the EVN seven-segment board (2026-09-17): every number, text and segment call checked against the chip's own memory and read by eye, unplug / replug with the number restored; the packaged firmware will include it from the next build. Three fixes: `SevenSegmentLED(port)` looked for the board at the wrong I2C address (0x71, the matrix's) and would never have found it — it now uses the board's 0x74 (`addr=` still overrides); `addr=0x70` (the board's own I2C multiplexer) is refused; `keys()` would have returned garbage because this chip mis-sequences a repeated-start read. A negative integer larger than 999 now shows `-999` instead of losing its sign. `MatrixLED` (the 8×8 board) has not been on hardware yet.
- `Display` bench-validated on the EVN OLED (2026-09-17; the panel is an SSD1315): every text and drawing call checked in the frame, the panel read by eye (logo, text grid, flip, invert, contrast, shapes, console scroll, hardware scroll, blink, zoom), unplug / replug with the picture restored by itself; the packaged firmware will include it from the next build. Four fixes: the display's setup sequence was never sent (a byte too long for the driver's buffer), so `Display(port)` could not have started any panel; an unplugged display was never noticed and a replugged one stayed dark — the driver now reads the panel's status every 100 ms, re-runs the setup when the panel was reset, and gives a freshly plugged panel time to wake up before configuring it; `print()` never used the bottom row (it scrolled a line early); `command()` takes up to 32 bytes. New: `Display.mirror(True)` copies the board's stdout — the REPL, every `print()`, tracebacks — to the panel, with or without a USB host.
- Second-pass audit of all twelve standard-peripheral drivers (2026-09-17): `DistanceSensor.raw()` now reports the signal and ambient rates the right way round and no longer calls a "no update" range a "sigma fail"; `EnvSensor` setting changes are applied once the chip is idle (they could be ignored by the chip before); `GestureSensor` powers the chip on before enabling its engines; `IMU` no longer times out during its ~360 ms DMP load on a busy bus and drops a raw-mode gyro bias when switched to the DMP; `RGBLED.blink()` requires `[on, off, ...]` pairs. Bench-check guidelines per device in `docs/STANDARD_PERIPHERALS.md` §18.

## 0.2.1 (2026-09-17)

- Block editor restyled in the CORE colour scheme (edu.coresg.tech: white page, ink text, tan accent, Jost typeface, bundled) with a matching dark scheme; it follows the VS Code colour theme, and the scheme button in the toolbar (setting `evn.blocks.theme`: `auto` / `light` / `dark`) forces one. Block colours are one palette across every category (tan motors, cyan sensing, terracotta timing, jade board, graphite advanced), the toolbox, flyout, menus and tooltips use the same tokens, and the generated Python is syntax-coloured. No change to the blocks or the Python they generate.

## 0.2.0 (2026-09-17)

- **Block editor.** `.evnblocks` files open in a Blockly workspace (Blockly 13.3, the Raspberry Pi Foundation's maintained library) with EVN blocks for the motors (moves with `then`/`wait`, run, stop/brake/hold, run until stalled, wait until done, set angle, stop all, per-port set-up for direction and percent speeds), sensing (angle, speed, load, full speed, done, stalled, button, battery, stopwatch), timing, the LED, and an Advanced set (calibrate, limits, duty, track target, control law, raw Python line/expression) next to Blockly's Logic / Loops / Math / Text / Variables / Functions. The generated MicroPython is shown beside the blocks; **Run on board**, **Stop motors**, **Upload as main.py** and **Export Python** in the editor's toolbar. Commands *EVN: New blocks program*, *Run blocks program on the board* (Ctrl+F5), *Upload blocks program as main.py*, *Export blocks program as Python*, *Open blocks reference*; settings `evn.blocks.renderer`, `evn.blocks.showCode`. Four examples in `examples/blocks/` (copied by *New project*); `docs/BLOCKS.md` lists every block with the Python it generates. Firmware unchanged.

## 0.1.4 (2026-09-16)

- Firmware: a motor holding position now pushes back against a load until it is back on target (before, a load could leave it standing several degrees off with nothing left to push with); a move whose shaft is held back waits for the obstruction instead of letting its reference run ahead, so `run()` no longer sprints to catch up when the load is removed (Pybricks behaviour: a blocked `run_angle(wait=True)` waits). Verified on two coupled motors of each model and on the free-shaft sweep.

## 0.1.3 (2026-09-16)

- Firmware rebuilt with the ADRC control law as the default (active disturbance rejection; self-calibrating, no per-motor tuning), `control.law()` to read or switch it (`"adrc"` / `"pid"`), and the observer at half bandwidth while holding at the endpoint (no more endpoint hunting on the EV3 Medium).
- Default limits at the fastest validated moves: acceleration 2400 deg/s² (EV3 Large) / 3000 deg/s² (EV3 Medium); a calibrated port's speed limit is its measured no-load speed when that is higher, so `run(100)` in percent mode is not clamped. The firmware caps every move at what the motor can do at the present battery voltage.
- `calibrate(wait=False)` starts a port without blocking; a later `calibrate()` on that port joins it, so several ports calibrate from one call.
- `done()` is true within 1° (was about 11°); `stalled()` / `load()` come from the ADRC's disturbance estimate (a calibrated unknown motor gets a working stall flag).
- `calibrate()` measures the motor's no-load speed as well (two-amplitude pulse test, about 4.5 s) and returns `(b0, tau_ms, v_break_mv, v_f_mv)`; a calibrated port's `full_speed()` is that measurement. `calibrate_speed()` removed (it duplicated `calibrate()`).

## 0.1.2 (2026-09-16)

- Speeds in percent: `Motor(port, speed_unit=SpeedUnit.PERCENT)` / `speed_unit()`, `full_speed()` (100 % = the motor's no-load speed at the present battery voltage, model estimate) and `calibrate_speed()` (measures it on your motor). Example `06_percent_speed.py`, snippet `evn-percent`.

## 0.1.1 (2026-09-16)

- No `pybricks` imports anywhere in the package: `wait` and `StopWatch` come from `evn` (firmware addition), examples, snippets, stubs and docs use `evn` only.
- Firmware rebuilt from the same engine with `evn.wait` / `evn.StopWatch`; a settings getter called straight after a setter now returns the new value (the setter waits for the 1 kHz engine to apply it, at most 5 ms).

## 0.1.0 (2026-09-16) — first early-access build

- Bundled firmware `EVN_ALPHA_MicroPython.uf2` (source commit b5c47a6, MicroPython v1.26.1).
- Flash through the RPI-RP2 drive (reboots a MicroPython board into BOOTSEL by itself).
- Run current file, upload as `main.py`, REPL, stop all motors, list files, remove `main.py`, reset, diagnostics.
- Port auto-detection (USB 2e8a:000a) with a status-bar item.
- Autocomplete stubs for `evn`, Python snippets, five examples, tester docs.
