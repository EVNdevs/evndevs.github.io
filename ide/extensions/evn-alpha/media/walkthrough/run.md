![The Examples section of the side bar, one row for each part. In the Motor row the Run button, a triangle near the right end, is marked.](examples.png)

## Ready-made programs

Open the **EVN ALPHA** tab in the activity bar (the ℕ icon on the far left). Its **Examples**
section holds short programs that already work, one row for each part (Motor, Robot, the colour sensor,
the standard peripherals, ...). Opening one asks which program: Minimal or Complete, in Python or Blocks.

Click an example to read it. Press the **Run** button next to its name - or **Ctrl+F5** (on a Mac,
**Ctrl+Cmd+R**) while it is open - and it runs on the board.

## Before you press Run

**Put the wheels off the ground.** Stand the robot on a box or hold it. The first example turns a motor
on port 1 a full turn, and a robot on the table will drive off it.

Plug a motor into **port 1** and switch the board on with its two cells in (**ON/OFF**: the red light); the motors run from the cells, not from USB.

## While it runs

The program's output appears in the **EVN ALPHA** terminal. When the program ends - finished, or stopped
by an error - **every motor coasts**, as at the end of a Pybricks program (the terminal says `program
finished; the motors are coasting`), and the terminal stays attached to the board's prompt, so you can
type a line like `motor_1.angle()` and press Enter to see what the motor did. **Ctrl+]** leaves that prompt,
and the text stays in the terminal for you to read.

## Stopping

- **Ctrl+C** in the terminal, or
- **Ctrl+Shift+F5** (on a Mac, **Cmd+Shift+F5**) anywhere but a debug session (*EVN: Stop all motors*), or
- the **user button** on the board, with no computer involved.

All three interrupt the program and let every motor coast.

## Editing an example

You can change an example and run it, but **an example is never overwritten**. Saving asks for a name
and the result becomes a program of your own in your projects folder, listed under *My projects*. The
original stays as it is for the next person.
