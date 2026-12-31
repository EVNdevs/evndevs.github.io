# A program that starts from the user button

Put a program on the board as `main.py` and the robot runs it at a press of the user button, with no computer attached.

## Uploading it

**EVN: Upload current file as main.py** copies the open file to the board as `main.py`. *My projects* and the block editor have an **Upload as main.py** button too.

![A program in My projects with its two buttons: Run on the board, and Upload as main.py, the cloud with an arrow](images/programs-my-projects.png)

Choose *Upload and run now* to restart the board and start the program at once, this one time. After a run, its **Stop** button stops the program. The message after the upload offers to remember your answer (setting `evn.uploadMain.then`: *Ask every time*, *Upload and run now* or *Upload only*).

### A program in more than one file

Your program can import a module of your own that sits beside it in the same folder (`import drive` with `drive.py` next to it). **Upload as main.py** then writes `drive.py` to the board first and `main.py` after it, so the program finds it after every power-on. **Run** copies it before the program starts too. Each `.py` file beside the program that it, or one of those modules, imports goes with it, at most 16 files and 256 KB in all (over that, nothing is sent and the message says why). An open file with unsaved changes is saved first.

Not copied:

- a module in a sub-folder or a package folder;
- `boot.py`, and a second `main.py`. A **Run** whose files do `import main` or `from main import ...` stops with a message, because the board would use the old `main.py` it has: put what the files share in a file of its own (say `settings.py`);
- a file named like one of the board's own modules (`evn.py`, `pybricks.py`, `time.py`, `random.py`, `math.py`, `json.py` and the others): the board uses its own;
- a file that is a shortcut (a symbolic link) to somewhere else.

The copies stay on the board. A **Run** of another program that has its own `drive.py` writes over the one your `main.py` uses, so upload `main.py` again after such a Run. A module you delete on your computer stays on the board until you delete it there (in the *Board* view, right-click it and choose **Delete from the board**).

## Starting it

1. Switch the board on, or press RESET.
2. Wait until the user LED double-blinks (two short flashes, once a second): the board is waiting for the button. A press made before the double blink starts is not counted.
3. **Press the user button.** The program starts.

When the program ends, the next press runs it again. If it stopped with an error, the LED shows [one long flash and one short flash](#if-mainpy-stopped-with-an-error) instead of the double blink. The button works the same.

After *Upload and run now* the button works the same too: once the program has ended, a press runs it again, with or without the cable.

**With VS Code connected**, the button works too. The live console sees the board waiting and sends it nothing (the console row reads *Board is waiting for the user button (main.py)*). A press starts the program with the console listening, and every line it prints shows in the **Console** view.

- *Start now* on that row starts `main.py` from VS Code (the board resets into it, as *Upload and run now* does).
- *Connect instead* on that row ends the wait without starting `main.py` and connects the console.
- A paused console (**EVN: Pause the live console (keep listening)**) still reads the port and sends nothing. A program you start with the button shows its output too, with the status bar's `main.py running on the board` and **Stop**.
- **EVN: Disconnect the live console (free the port)** lets go of the port altogether, for another tool.

**Over Bluetooth**, the console often cannot see that the board is waiting. Connecting then ends the wait: the button does nothing. The console says so and offers **Start main.py**. It starts the program from its first line, with every print in the **Console** view.

When the console finds `main.py` already running, it never interrupts it. The **Console** view comes up with the program's output. The status bar shows `main.py running on the board` with the red **Stop**, as *Upload and run now* does.

<details>
<summary>Older firmware, and a program that prints at once</summary>

A board on firmware 0.2.69 or older does not show its wait to a console that connects late. There the console's first word ends the wait, so use *Upload and run now*.

A program that prints right away is never typed into: the console listens first and only speaks to a board that is silent.

</details>

**At a terminal** (*Open REPL*, a serial monitor), press **Enter** first for the prompt. Only Enter or a REPL control key (Ctrl-A to Ctrl-E) ends the wait; any other key is ignored, so text typed during the wait is dropped, never run. An Enter typed while the program still runs does not count: press it again when the board says it is waiting.

**To start without a press**, for a board that must run unattended, put `import evn; evn.autostart(True)` in a `boot.py` on the board. A `main.py` that then ends with `sys.exit()` starts again by itself, over and over; one that just ends, or that you stop with the button, waits for the button.

## What a button run keeps

Between two button runs there is no soft reset, unless `main.py` ended with `sys.exit()`. A module your `main.py` imports (say `robot.py`, with your `IMU`, `DriveBase` and `Pose`) is kept and does not run again. Its objects carry over, with their settings, and each starts the new run fresh:

- an `IMU` at `heading()` 0, warm (no wait for `ready()`);
- a `DriveBase` at `distance()` and `angle()` 0;
- its `Pose` at x, y and heading 0, as its `reset()` does;
- a `Motor` at `angle()` 0 if it was made with `reset_angle=True` (the default). With `reset_angle=False` it keeps its count.

The lists, tuples, dictionaries, arrays, texts and `DataLog`s under your `main.py`'s own names are let go at the next press, so a long log has room again. After a run the prompt still shows them. A number keeps its name, and so does a list with a motor or a sensor in it. So make your lists anew at the top of each run, not only on the first one. To carry a list over to the next run, keep it in a file or in a module you import.

A log inside an object of your own (`self.log`) or in a module stays, and so does one under a name to which your `boot.py` gave a list or another object. It takes its memory into the next run. Set it to `None` at the end of your program.

A `UART`, a `Bluetooth` or an `RGBLED` that your `main.py` makes keeps its port after the run. Call `close()` on it at the end of the program, or the next press can stop with `OSError` (`serial port 1 is already open`, `servo port 1 already has an RGBLED strip`). A program that stops with an error does not get to its end: put the `close()` in a `finally:`.

A `Pose(...)` your `main.py` makes again on the same sources takes the last run's over. A setting one run changes is still in force in the next, so set what the program needs at its start.

**Run** from the editor starts with a soft reset instead (so does Ctrl-D). Every Python object goes with it: your program, its modules and their objects start from nothing. But the sensors that are slow to start are kept ready, as on a button run:

- an `IMU` (no DMP reload, no wait for `ready()`, its gyro calibration kept; `heading()` 0);
- a `VL53L1X`;
- a `HuskyLens`;
- the colour sensors (`ColorSensor`, `TCS3430`, the HiTechnic colour sensors).

A kept sensor does nothing until your program opens it: a program that never uses it runs as fast as with the sensor switched off. The next program's `IMU(port)`, `VL53L1X(port)` and so on then starts in exactly the state a first start would give it, only sooner. That is the default settings and the port's stored calibration.

These start again from scratch:

- a sensor the last program re-configured (another rate, timing budget or exposure);
- one that was unplugged or swapped;
- one no program has used through a whole run.

Motors, servos, displays, LED strips and every other device start fresh, and the motors coast at every program's end as before. `close()` still switches a sensor off.

## If main.py stopped with an error

The robot stops on the floor, and the user LED shows **one long flash and one short flash**, again and again. The program did not finish: an error stopped it. (With a low battery you see the battery's three short flashes instead.)

Leave the board switched on and connect the USB cable. The **Console** view, or any serial terminal, shows what happened:

```text
main.py: the last run stopped with this error:
Traceback (most recent call last):
  File "/main.py", line 5, in <module>
  File "/main.py", line 3, in leg
IndexError: list index out of range
```

- The last `File` line names the file and the line where it stopped. The last line of the error says why.
- A long error shows only its end, after a line with `...`.
- The board keeps the error until `main.py` starts again, until a soft reset (Ctrl-D), or until it is reset or switched off. So connect the cable first, before you press the button again. *Start now* and *Connect instead* also end the wait.
- An error that a computer already read while the program ran is not shown a second time. The LED still shows it.
- A program that ends by itself, with the stop button, with Ctrl-C or with `SystemExit` leaves no error.
- A Bluetooth console, or a display with `mirror(True)`, shows the error only at the moment it happens.

## If the program misbehaves

- Hold the **user button for 2 s** while it runs. The motors coast and the board restarts. Your finger is usually still on the button then, so neither `boot.py` nor `main.py` runs (see the next point). Switch the board off and on to start the program with the button again.
  <details>
  <summary>If the button is the program's input</summary>

  A program that uses the button as an input (`evn.set_stop_button(None)`) turns this off while it runs: then use one of the next two, or Ctrl-C. If that program also catches every error (a bare `except:` in its loop), Ctrl-C does not end it either. Then switch the board off and on with the button held.

  </details>
- Hold the **user button while switching on**, and let go when the blue light blinks. The board then runs neither `boot.py` nor `main.py`, so a program that starts by itself, or a `boot.py` that stops the board from answering, has a way out. Connect the USB cable. In the *Board* view, right-click the file and choose **Delete from the board**.
  <details>
  <summary>What is different until the next restart</summary>

  - `boot.py` stays off, also when VS Code connects or runs a program. A Bluetooth console that `boot.py` sets up is not there: use the USB cable. `evn.autostart(True)` in `boot.py` is not seen either.
  - `main.py` never starts by itself. After a soft reset (Ctrl-D) it waits for a press of the button again. If the start was a watchdog restart, it stays off until the next restart.
  - The light blinks evenly, once a second (five times a second once a computer has the port open), not the double blink (or the long and short flash) of a board that waits for its button. (Without a `main.py` a board never waits: it always blinks evenly.) A board with a low battery shows its three flashes instead.
  - A terminal shows `boot.py skipped until the next reset: user button held at boot`.

  To delete the file by hand, open **EVN: Open REPL** and type `import os; os.remove('/boot.py')`. Do it before you restart the board: *Upload and run now* restarts it too, and an old `boot.py` then runs again.

  Switch the board off and on, without the button, to run both files again.

  On firmware before 0.2.85, `boot.py` still runs and only `main.py` is skipped.

  </details>
- **EVN: Stop all motors** stops it from VS Code.
- The *Board* view's console row says when the board runs its own program. Its stop button, **Stop the board's program and connect**, ends it and hands the board back to you. Nothing else the extension does interrupts it.
- **EVN: Remove main.py from the board** deletes it.
- After a watchdog restart (a program that froze the board), `main.py` is skipped by itself.
