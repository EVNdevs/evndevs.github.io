# Accessibility in the EVN ALPHA extension

EVN aims at WCAG 2.2 AA as a target. This page says what works today, as best effort; nothing here has been audited
yet. Each part below is added the day it arrives.

## Hints under an error

When a program you run stops with an error, the terminal shows the error as the board or the simulator prints it (with
your file's name), and then one more line that starts `Hint:`. The hint names the line and says where to look. For example:

```
Traceback (most recent call last):
  File "square.py", line 3, in <module>
NameError: name 'prnt' isn't defined
Hint: Line 3: look at 'prnt' here, at the first lines of the program, and at each line above with = or def.
```

- A hint points; it never says what the error means. Working that out stays with the learner. One hint says more: where a
  program uses a name that the simulator's Python has and the robot's does not (`statistics`, `math.hypot`), it says so.
- Hints come with the errors learners meet most: `SyntaxError`, `IndentationError`, `NameError`, `ImportError`,
  `AttributeError`, `TypeError` (in a call, a name in a call, two values with a sign between them, `None` used as a
  value, quote marks round a number, brackets left off a call, a number with a dot, a value called like a function),
  `ZeroDivisionError`, calls inside calls that never end, `IndexError`, `KeyError`, `ValueError` (a number out of its
  range, a `Stop` value, `int()` and `float()`, how many values a line fills), a motor, servo or IMU made twice, and
  `OSError` (a device). Any other error shows with no hint.
- An error inside a library shows with no hint: the line is not the learner's.
- A program you stop (Ctrl-C in the terminal) gets no hint: stopping is not an error.
- A challenge check's result shows the same hint, for an error the check did not expect.
- The hint is one ordinary line of the terminal, so a screen reader reads it with the error. In VS Code, the terminal's
  accessible view (Alt+F2, on a Mac Option+F2, with a screen reader on) shows the whole run as text.
- In the simulator, one more line of text says the values the failing line's names held.
- The hints are in English.

**Turning them off.** Set `evn.python.errorHints` to `off` (Settings, search "error hints"). It applies from the next
run. Hints show again with `on`, the default. A teacher who wants learners to read errors with no help can turn them
off on the class computers.

## The running line and the error line

- While a program runs in the simulator, the editor marks the line where it last called the robot (a motor, a sensor,
  a `wait` or a stopwatch): a background, a mark in the scroll bar, and the words `last robot call` at the line's end,
  so it never shows by colour alone. It moves at most ten times a second, and the editor never scrolls to follow it. If
  it stays on one line while the robot does nothing, the program may be in a loop that never calls the robot.
- **Reduced motion.** With VS Code's `workbench.reduceMotion` on (or `auto`, following the system's setting), the mark
  moves at most once a second.
- **A screen reader.** *EVN: Say where the program is* (in the Command Palette) says that line, for example
  "square.py is running; it last called the robot at line 7: robot.straight(200)", or, after an error, "square.py
  stopped at line 7: NameError: ...". A program running on the board, or with the mark off, is named as running too.
- **Contrast.** The words at the line's end are in the editor's own text colour, so they read as the code does.
- **After an error** the line is listed in *Problems*, which a screen reader announces and F8 reaches, and the last red
  line of the terminal names the file, the line and the error, next to the prompt. Stopping a program marks nothing.
- **In the blocks editor** the same two marks are on the block: the last robot call's has a thick outline and an arrow,
  the one an error stopped at a dashed outline, a **!** and the reason, so neither shows by colour alone. The error is
  also in the toolbar's status line, which a screen reader announces. The blocks move only to bring an error's block
  into view.
- The settings `evn.python.runningLine` and `evn.python.errorLine` (`on` by default) turn them off.

## The blocks editor by keyboard

The blocks editor works with the keyboard alone, and a screen reader reads each block by name. The keys come from
Blockly, the library the editor is built on; EVN changes one of them (below).

- **Getting in.** Tab moves through the toolbar buttons, then into the toolbox (the list of categories on the left),
  then the blocks themselves. Inside the editor, T jumps to the toolbox and W to the blocks.
- **Taking a block.** In the toolbox, the up and down arrows choose a category, the right arrow opens it, the up and
  down arrows choose a block, and Enter takes it.
- **Putting it in place.** The arrow keys move the block from one place it can go to the next; the screen reader says
  where ("Moving after set up"). Enter puts it there; Escape puts it back. M starts the same move for a block already
  in the program.
- **The rules hold.** A set-up block goes only under "set up", and the program's blocks only under "program", as when
  you drag them: a keyboard move never offers the other place.
- **Changing a value.** The right arrow moves to the block's values; Enter opens one to type in, and Enter again keeps
  it.
- **Finding your way.** N and B jump to the next and previous stack of blocks, I reads where you are, and Alt+J shows
  the block's tip. (In Blockly the tip is Ctrl+J, on a Mac Cmd+J, which in VS Code also opens and closes the panel, so
  EVN moved it.)
- **The Python pane.** Tab reaches the line between the blocks and the Python; the left and right arrows widen and
  narrow the Python pane, and Home and End give it its narrowest and widest. Tab then reaches the Python itself, so a
  screen reader can read the program the blocks make.
- **Messages.** What the editor says in its toolbar ("Python copied to the clipboard", a file that did not open) is
  read out by a screen reader as it appears.
- Ctrl+F5 (on a Mac, Ctrl+Cmd+R) runs the program and Ctrl+Shift+F5 (on a Mac, Cmd+Shift+F5) stops the motors from anywhere in the editor, as in the rest of VS Code.
  While a debug session runs, Ctrl+Shift+F5 is VS Code's Debug: Restart; the Stop button still stops the motors.

This has been checked by automated tests only, in two browser engines; no one has yet tried it with a screen reader.

## Results of a simulator run without the panel

The Simulator panel says the challenge card's lines to a screen reader (a live region), and **EVN: Say the robot's
position** (Ctrl+Alt+P, on a Mac Cmd+Alt+P, in the panel) says where the robot is. A learner who cannot see the panel also gets a run's
results in two other ways:

- **The program prints them**, for example `print(robot.distance(), robot.angle())` for a drive base. After a Run in the simulator,
  **EVN: Show the program terminal** opens the terminal (so does **Show all** in the panel). Its
  accessible view (Alt+F2, on a Mac Option+F2) reads them.
- **A reader:** an adult at the keyboard reads the panel to the learner.

## On the lessons site

The lesson pages are built to work with the keyboard alone and with a screen reader. Automated tests check them; a
person's check with a screen reader is still to come.

- **Skip to the lesson.** The first press of Tab on a page shows a *Skip to the lesson* link. Enter moves past the top
  bar to the lesson itself.
- **Reading** (a button on each lesson) opens *Reading settings*: read the page or its code aloud, and choose the text
  size, line width, colours, movement, letters and spacing. *Also say where each part ends* names the end of each loop,
  function or `if` when code is read aloud.
- **Where the focus is.** Whatever Tab reaches (a link, a button, a code block, a folded part) shows a clear outline.
- **Code blocks.** Tab reaches each code block. The arrow keys then scroll a long line sideways. A screen reader names
  each block by its length, for example "Code, 6 lines".
- **Tables.** A screen reader names each table and reads each cell with its column or row heading.
- **Text size.** The pages follow the browser's text size and zoom. At 200 % zoom, or on a narrow screen, the page does
  not scroll sideways; only a long code line does, inside its block.
- **Colours.** Text and the edges of boxes stand out from the page in the light and the dark theme. Windows contrast
  themes keep the outlines and box edges.

## VS Code's own features

The editor, the terminal, the suggestion list and the notebook are VS Code's. VS Code's own accessibility features
(screen reader mode, the accessible views, high contrast themes, zoom) work with EVN as with any other extension.
