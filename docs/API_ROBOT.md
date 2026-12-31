# The board, the motors, the drive base and the pose

Part 1 of the [EVN ALPHA MicroPython API reference](API.md), which has the units, the port numbers and the differences from Pybricks. Previous: [API reference](API.md) · Next: [Standard peripherals: sensors](API_SENSORS.md).

The board itself (`battery`, `button`, `led`, `clock`), the motors on ports 1–4 (`Motor`), two of them as a robot (`DriveBase`), where that robot is (`Pose`), controllers for your own loops (`PID`, `ADRC`) and the calibration records the board keeps.

## Board: `battery`, `button`, `led` and `clock`

These are parts of the `evn` module (`import evn`, or `from evn import battery, button, led`). You do not construct them.

### Battery, button and LED

| Call | Returns / does |
| :--- | :--- |
| `evn.battery.voltage()` | the pack voltage in mV; **0** when the board's charger chip gives no reading. With no pack in, the number means nothing |
| `evn.battery.cells()` | `(cell1, cell2)` mV (the pack is always two cells); `None` when the board's charger chip gives no reading |
| `evn.battery.age()` | ms since the battery reading was taken; `None` when the board's charger chip gives no reading |
| `evn.battery.present()` | `True` when the board's charger chip answers and has given a reading. It does not say that a pack is in |
| `evn.battery.low(threshold=6600)` | `True` when the pack is low: its mean over about the last second of readings is below `threshold` mV (a float is rounded to the nearest mV), or its weaker cell is below half of it. Once `True` it stays `True` until the pack is back 150 mV above the threshold **and** the weaker cell at half of that, so a motor's sag or the readings' noise does not make it flicker. (details below the table) |
| `evn.button.pressed()` | `True` while the user button is pressed (it is also the emergency stop, see [Safety](API.md#safety-behaviour)): a program that reads it calls `evn.set_stop_button(None)` first. One press reads as one press: the value changes once the button has been down, or up, for 20 ms, and a shorter tap is not seen. The press that starts `main.py` is over before the program begins; in a program that you start from the computer with the button held down it reads `True` until you let go |
| `evn.led.on()`, `.off()`, `.toggle()`, `.set(bool)` | the board LED. Until a program touches it, it is the board's heartbeat; once a program has touched it, the heartbeat stays off until the next reboot (Ctrl-D does not bring it back) |
| `evn.stop_all()` | coast every motor |
| `evn.set_stop_button(button)` | as Pybricks' `hub.system.set_stop_button`: `None` turns the user button's stop off for this program (a press no longer coasts the motors or ends the program: it is an input for `evn.button.pressed()`), `evn.button` turns it on again (a press already held then counts once the button has been released). A tuple of buttons, as in Pybricks, is on; `()` is off. Every program starts with the stop on, and it is on again when the program ends; at the REPL, and in the extension's console, a call lasts for its line. Ctrl-C and `evn.stop_all()` still work; holding the button 2 s reboots the board only while the stop is on (with it off the button is the program's input: Ctrl-C, the program's end or a power cycle with the button held are the ways back) |

**`evn.battery.low()` in detail**

- The cell usually decides first (the pack reads a little more than its two cells together). So `low()` can be `True` while `voltage()` still reads slightly above the threshold, and a pack whose cells have drifted apart stays low with a healthy-looking total. Each threshold keeps its own state (up to four), so a program can warn at one level and stop at another.
- `False` until the charger chip has given its first reading, and when it reads under 3 V; a negative or NaN threshold raises `ValueError`.
- **Why 6600:** on a full run-down (four motors at ±800 deg/s) the pack fell about 200 mV an hour to 6.6 V, then dropped off a cliff. Its own protection switched the board off at about 6.14 V with no warning. The default tripped about half an hour before that cut (35 minutes on the weaker cell; the pack total crossed 6.6 V 30 minutes before, 6.4 V only 10).

### Clock, version and restarts

| Call | Returns / does |
| :--- | :--- |
| `evn.version` | the firmware's API version string |
| `evn.clock()`, `evn.clock(seconds)` | the board's wall clock as seconds since 1970 UTC, 0 until a host sets it (there is no battery-backed clock); with an argument it is set first, to a date in 2025..2105 (`ValueError` otherwise, `TypeError` for anything but an int). The extension's console sets it at every connect; calibration records carry it as their date. `time.localtime()` / `time.gmtime()` are not in the build: turn the seconds into a date yourself |
| `evn.reset(*, start=False)` | coast the motors and reboot; `start=True` makes that one boot run `main.py` at once instead of waiting for the user button |
| `evn.bootloader()` | coast the motors and reboot into the RPI-RP2 drive, for flashing |
| `evn.autostart()`, `evn.autostart(on)` | whether `main.py` starts at boot without the user-button press (default `False`, reset at every boot and soft reboot). It is read once, after `boot.py`: set it in `boot.py` — set in a program it does not change the boot already running. A `main.py` that ends with `sys.exit()` then starts again by itself; one that just ends, or that you stop with the button, waits for the button |
| `evn.reset_cause()` | `"watchdog"` after a watchdog reboot (a frozen board, one huge integer calculation or the printing of a huge number over about 30 s, or another single operation over 3 s without a wait: [Known limitations](TROUBLESHOOTING.md#known-limitations-of-this-build)), else `"normal"` |
| `evn.core1_status()` | the motion engine's health counters (a diagnostic, see the [appendix](API_SYSTEM.md#diagnostics)) |

**Example**

```python
import evn
if evn.battery.low():
    evn.led.on()                     # a low pack (below 6.6 V): light the LED, about half an hour of driving left
print(evn.version, evn.battery.voltage(), evn.battery.cells())
```

More in `examples/01_board/`.

## Motor

An EV3, NXT or other encoder motor on a motor port. The motor **model** (EV3 Large, EV3 Medium, NXT, JGA25-370, Pololu 25D, CHR-GM16-030PA, CM22-2230 or a custom motor) is the base of every gain and limit; a short self-calibration (`calibrate()`) then refines them for your motor. More in `examples/02_motor/`.

![Four motors on an EVN ALPHA: an EV3 Large on motor port 1, an EV3 Medium on 2 and an NXT motor on 3, each by its LEGO cable, and a Pololu 25D gearmotor on motor port 4's pins](images/ports-motors.jpg)

**Constructor**

```python
Motor(port, positive_direction=Direction.CLOCKWISE, gears=None, reset_angle=True, profile=None, speed_unit=SpeedUnit.DEG_S, *, model=None)
```

| Parameter | Default | Meaning |
| :--- | :--- | :--- |
| `port` | — | motor port **1–4** (M1–M4); `Port.A`–`Port.D` are the same integers. A port outside 1..4 raises `ValueError`. A second `Motor(port)` while an older object holds the port **takes it over**: the motor coasts, a `calibrate(wait=False)` the older object started stops, a `DriveBase` the older object belongs to is closed, and every call on the older object raises `RuntimeError("Motor(n) was replaced by a newer Motor(n)")` while its `close()` does nothing - so a re-run cell simply works |
| `positive_direction` | `Direction.CLOCKWISE` | `CLOCKWISE` is physically clockwise looking at the shaft; `COUNTERCLOCKWISE` flips angle, speed, load, duty and targets |
| `gears` | `None` | `[12, 36]` or `[[12, 36], [20, 16, 40]]`; every value is then in output degrees and the limits are divided by `control.scale` |
| `reset_angle` | `True` | `True` zeroes `angle()` at construction - and again at the start of each program run from the user button, for a `Motor` an imported module keeps (Python does not run the module again); `False` keeps the count accumulated since power-on |
| `profile` | `None` (1°) | position tolerance in degrees for `done()`, must be positive; the default is two encoder edges and at least 1° (the controller lands inside its own 1.5-edge deadband): 1° on a LEGO motor, the JGA25, the CHR-GM16 or the CM22-2230; on a motor whose rotor cogs (a library motor with detents, or a custom motor whose `calibrate()` measured them) it is half the detent pitch plus a quarter edge, 3.3° on the Pololu 25D, whose shaft rests in the detent nearest its target (the controller no longer fights the detents at the endpoint; since 0.2.60 it brings the shaft into the target's detent rather than letting it settle into the one it happened to be nearest) |
| `speed_unit` | `SpeedUnit.DEG_S` | or `SpeedUnit.PERCENT`: the unit of every speed this motor takes or reports (see [Speed in percent](#speed-in-percent)) |
| `model` | `None` | keyword-only: `"EV3 Large"`, `"EV3 Medium"`, `"NXT"`, `"JGA25-370 6V 77RPM"`, `"Pololu 25D 9.7:1 HP 12V"`, `"CHR-GM16-030PA 9V 1:63"` or `"CM22-2230 12V 1:49"` (`"large"`, `"medium"`, `"nxt"`, `"jga25"`, `"pololu25d_9_7"`, `"chr16_63"`, `"cm22_49"` also work; an unknown name is `ValueError`). `None` runs the motor the port is set up for (below) |

**Keep the object in a variable** for as long as the motor is to run. A `Motor` or `DriveBase` that no name holds any more (one made inside a function that has ended) coasts and gives its ports back when the memory is next tidied, which can be in the next `wait()`.

**Which motor a port runs.** With `model=None` the port runs, in this order:

1. the motor it was **configured** for (`evn.configure_motor()` or the gear button in the extension's Board view, stored on the board: a library model or a custom motor);
2. else the model its stored calibration was made for;
3. else the firmware's fallback — EV3 Large on ports 1–2, EV3 Medium on 3–4.

Naming another model with `model=` switches the port to that model's compiled defaults until the next reboot (`evn.motor_config(port)["session"]` is then `True`). It also prints a `WARNING` that the stored calibration, made for the other model, is not applied until `calibrate()` runs again. `print(m)` shows the model: `Motor(1, EV3 Large)`, `Motor(3, custom)`.

Constants: `Port.A..D` = 1..4, `Direction.CLOCKWISE=0 / COUNTERCLOCKWISE=1`, `Stop.COAST=0 / BRAKE=1 / HOLD=2 / NONE=3 / COAST_SMART=4`, `SpeedUnit.DEG_S=0 / PERCENT=1`.

### Measuring

| Method | Returns |
| :--- | :--- |
| `angle()` | deg, 64-bit, never wraps. **On a port with no motor plugged in it drifts** (and `speed()` follows it; only `angle()` was measured): measured at 100 to 155°/s, forwards on one board and backwards on another (on one of them most likely mains pickup on the empty encoder inputs), whatever the port is driven with. This is not a fault; plug the motor in before a program or `calibrate()` uses the port |
| `reset_angle()`, `reset_angle(angle)` | makes the current position read `angle`; with no argument (or `None`) it becomes the **0 reference** every later move counts from. `angle` is positional only: `reset_angle(90)`, not `reset_angle(angle=90)` (`TypeError`) |
| `speed()` | deg/s, the controller's own estimate |
| `load(*, output=False)` | mNm at the motor, the torque the calibrated motor does not account for; positive opposes the motor in the positive direction; `output=True` (keyword-only) at the output of the gears |
| `stalled()` | `True` while the motor pushes as hard as it is allowed to (the voltage cap, or the `duty_limit` of `run_until_stalled`) and the shaft does not turn, for `control.stall_tolerances()` (the Pybricks meaning) |
| `done()` | `True` when the motor is passive, or a profiled move has finished with the shaft within `control.target_tolerances()`; `False` while the motor runs at a constant speed. It is also `True` while `dc()` drives the motor. On a motor whose rotor cogs (the Pololu 25D) also when the shaft rests in the detent the controller aims at - the one nearest the target: within 2.5 encoder edges (1.9°) of it, up to about 5.2° from the target - unless `target_tolerances()` set a tighter position than the default |

### Moving

| Method | Does |
| :--- | :--- |
| `run(speed)` | run at a constant speed until the next command, ramped at the acceleration limit (and the deceleration limit when slowing) |
| `dc(duty)` | open loop, −100..100 % (a value outside this range is clamped to it) |
| `run_time(speed, time, then=Stop.HOLD, wait=True)` | a timed move: it takes `time` ms, then does `then` (Pybricks). `time` is 0..2147483647 ms (24.8 days), else `ValueError` |
| `run_angle(speed, rotation_angle, then=Stop.HOLD, wait=True)` | a relative move by `rotation_angle` degrees; a negative `speed` reverses |
| `run_target(speed, target_angle, then=Stop.HOLD, wait=True)` | an absolute move to `target_angle`; the sign of `speed` is ignored |
| `run_until_stalled(speed, then=Stop.COAST, duty_limit=None)` | run until the shaft is blocked, then return the angle; `duty_limit` (%) is how hard it pushes. `then=Stop.NONE` is a `ValueError` (as in Pybricks: the motor cannot keep running after the stall) |
| `track_target(target_angle)` | unprofiled position servo: the reference jumps to the target |

`then` is carried out by the motion engine when the profile completes, so it works with `wait=False` too:

| `then` | At the end of the profile |
| :--- | :--- |
| `Stop.HOLD` | keep regulating at the target (default) |
| `Stop.COAST` | release |
| `Stop.BRAKE` | passive brake |
| `Stop.NONE` | no deceleration phase: reach the target at speed and keep running until the next command; `done()` is `True` from the target on |
| `Stop.COAST_SMART` | release, and start the next relative move from this target — only while the shaft still stands within twice the position tolerance (`control.target_tolerances()`: 2° by default on a LEGO motor) of it, as in Pybricks; a shaft moved further while coasting (a slope, a hand, an unwinding gearbox) starts from where it is |

**How the moves count.**

- `run_angle` counts from the aim the motor is holding, so chained relative moves are exact (ten `run_angle(200, 90)` are 900°); after a coast or a brake it counts from the measured angle. So it does after a stall, but not always when the shaft stopped less than 45° before its target: call `stop()` first to count from where the shaft is.
- `run_time` covers the distance a trapezoid of `speed` covers in `time`. It uses the speed and acceleration the controller will actually allow at the present pack voltage. So a limit shortens the distance, never the duration. `speed` 0 is a timed hold of the measured angle (`done()` is `False` until `time` has passed). A float `time` is exact only below about 2147483520 (32-bit floats: `2147483647.0` rounds up and is refused, and the message says why).
- When something holds the shaft of a `run_time` back, `Stop.COAST`, `Stop.BRAKE` and `Stop.NONE` still come when the time is up, and the shaft has gone less far. `Stop.HOLD`, the default, keeps pushing toward its target: against an end stop, use `Stop.COAST` or `Stop.BRAKE`.
- `run_until_stalled` is `run(speed)` with the voltage capped at `duty_limit` % of `settings()`. It returns the angle once `stalled()` is true, ignoring the first 150 ms (the breakaway). A `duty_limit` below 0 counts as 0, one above 100 as 100.
- **`duty_limit` is the stall force**: the motor pushes up to that cap before the stall is reported. Without one it pushes with the whole pack (an EV3 Large gripper closes hard — pass `duty_limit=30` or so for a gentle grip).
- `run_until_stalled` needs a real obstruction: an unloaded shaft creeps and the call does not return (Ctrl-C aborts). A `duty_limit` below the breakaway returns at once, where the shaft stands.
- **A streamed target** (a new target every few ms, from a sensor or a joystick): `track_target(r)` hands each jump to the controller whole, so a big step drives the motor flat out. For a ramped stream call `run_target(speed, r, wait=False)` at each sample instead: each call re-plans the move from the present one's speed, within `control.limits()`, so the motor never sees a step. Each plan ends at rest on the latest sample, so it trails a moving target a little more than `track_target` does.
- `wait=True` polls every 2 ms; Ctrl-C and the user button keep working while a program waits.

### Stopping

| Method | Does |
| :--- | :--- |
| `stop()` | coast; returns once the motor has taken the command (at most 2 ms), so a file write straight after it is not refused |
| `brake()` | passive brake; returns once the motor has taken it, as `stop()` |
| `hold()` | actively hold the current angle. A load the motor was already holding once the arm had settled (an arm's weight) stays compensated, so the shaft does not sag. (details below the table) |

**`hold()` in detail**

- An arm light enough for friction to hold (under about 85 % of the motor's breakaway) is held with no push. One close to the breakaway is held with a push just beyond it, so it cannot slip. That is more than friction alone needs, so it draws current, and its next move starts with that push (after a slow, jerky lift the push that lifted it is kept instead).
- An arm still settling at its target after a slow move can sag until the motor has learned its weight again. The motor cannot feel a load taken away while it holds still (a weight lifted off, an arm lowered onto a rest): it keeps that push, drawing current, and the next command starts with it.
- A push beyond the breakaway turns a freed shaft on its own until the motor catches up. An arm just over its breakaway, or one held close to it, can jump a few degrees (about 5° on an EV3 Medium, modelled). Some motors can keep a small back-and-forth while they hold ([known limitations](KNOWN_LIMITATIONS.md#motors)). Use `stop()` when the motor need not hold.
- A `DriveBase`'s wheels start each command afresh instead (what they learn is a turn's scrub, not a load)

### Speed in percent

With `speed_unit=SpeedUnit.PERCENT` (constructor) or `speed_unit(SpeedUnit.PERCENT)` (any time), every speed argument and result of that motor is a percentage of `full_speed()`: `run`, `run_time`, `run_angle`, `run_target`, `run_until_stalled`, `speed()`, the speed in `control.limits`, `control.target_tolerances` and `control.stall_tolerances`. Accelerations stay in deg/s², `dc()` stays % duty.

| Method | Does |
| :--- | :--- |
| `speed_unit()`, `speed_unit(unit)` | read or switch the unit; switching converts nothing, it changes how numbers are read and reported |
| `full_speed()`, `full_speed(deg_s)` | what 100 % means in deg/s **at the present battery voltage**. Default: the motor model's rated no-load speed scaled by the pack voltage (the theoretical full speed), or the no-load speed `calibrate()` measured on this motor. Setting it stores deg/s per volt, so 100 % keeps tracking the battery |

The speed limit still applies, but a calibrated motor's default limit is its measured no-load speed when that is above the model's default, so `run(100)` is not clamped (`control.limits` reads 100 % on such a port).

### Calibrating the motor (`calibrate`)

| Method | Does |
| :--- | :--- |
| `calibrate()`, `calibrate(wait=True)` | the self-calibration of this port: about 12–13 s per port (a breakaway that has to be re-measured adds about 0.8 s each time, at most four times; one port drives at a time, so several ports take about the sum; the Board view waits up to 75 s per port, above the theoretical bound with every internal timeout hit, about 74 s; every calibration seen on the bench is under 15 s) with the shaft free to turn (it moves up to about a turn and a half each way and ends near where it started). Returns `(b0, tau_ms, v_break_mv, v_f_mv)` |
| `calibrate(wait=False)` | start it and return `None` at once; a later `calibrate()` on the same port waits for it and returns its result - at once if the run has already finished. A command that moves, holds or stops the motor (or its DriveBase, `close()`, a take-over, `evn.stop_all()`) ends a run that still goes on and drops its result; reads and settings do not - after a drop, `calibrate()` measures afresh |

**What it measures:**

- `b0` (deg/s² per volt: how strongly the motor accelerates), `tau_ms` (its time constant), `v_break_mv` (the voltage that breaks the shaft free) and `v_f_mv` (the running-friction voltage);
- the motor's no-load speed and the direction its encoder counts;
- the encoder's phase widths in each direction of turning (these keep `speed()`, `Pose.velocity()` and the position between two encoder steps exact);
- whether the rotor **cogs**. A detent survey at the end (20 short kicks, the shaft resting after each) finds a rotor that always comes to rest in a magnetic detent. It also finds the detent period in encoder edges (the Pololu 25D: every 8 edges).

**What it changes:**

- The result drives the port at once, is stored in the board's flash for that port and comes back at every boot.
- The measured no-load speed becomes this motor's 100 % (`full_speed()`). When higher than the model's default, it also becomes its speed limit — on the open `Motor` object too.
- An encoder found counting against the drive is flipped (a non-LEGO motor wired the other way round, such as the JGA25 on the EVN cable). `evn.calibration(port)["encoder_reversed"]` says so.
- A **custom** motor whose rotor cogs gets what a library motor with detents has, from the measured period (`evn.calibration(port)["cogging_edges"]`). That is the cogging feed-forward (its amplitude is the breakaway voltage minus the running friction). It is also the detent rest at the end of a move (half a detent pitch plus a quarter edge of endpoint band and `done()` tolerance).
- A library motor keeps its library figure; the measurement only checks it (`cogging_note` says when they disagree).
- On a port with the cogging feed-forward (the Pololu 25D), `calibrate()` returns once the coasted shaft has rested 0.3 s after the calibration (at most 0.6 s more). The feed-forward's detent phase is taken from that rest, so the first move after `calibrate()` runs with it.

**When it is in flash:**

- A waiting `calibrate()` returns once the record is written (at once or up to about 0.15 s after the run; `evn.calibration(port)["stored"]` is then `True`). So the board may be switched off straight after it — not during it: power lost during the write loses the stored records of all four ports.
- The firmware never writes the flash while a motor drives. With another motor running, `calibrate()` returns 0.25 s after the run with the result in force and prints `WARNING: Motor(n): calibration in force, not stored yet: it is written to the flash once no motor drives`. The record is written once every motor has stopped (`["stored"]` turns `True`).
- A write that fails prints `WARNING: Motor(n): calibration in force, not stored: the flash write failed` (the result lasts until the board is reset).
- While another port's `calibrate(wait=False)` is still running, the port's record is written together with that one's when it ends. The last waiting `calibrate()` waits for that write.
- (Until 0.2.71 `calibrate()` could return up to about 0.1 s before its record reached the flash.)

**Several motors at once:**

- `calibrate(wait=False)` starts a port and returns at once. The motion engine measures the started ports one after another while the program waits, so the program writes one loop instead of four.
- Then `[m.calibrate() for m in motors]` collects the results: a port still running is joined, a port that has already finished hands over its result at once.
- A command that moves, holds or stops the motor in between ends the run and drops its result, and that `calibrate()` measures again. Such a command is `m.run()`, or its DriveBase, `close()`, a take-over, `evn.stop_all()`. Reads and settings such as `m.angle()` or `m.reset_angle()` do not drop it.
- Or wait with `evn.calibration(port)["busy"]`: `for m in motors: m.calibrate(wait=False)`, then `while any(evn.calibration(p)["busy"] for p in (1, 2, 3, 4)): wait(50)`. That loop ends when the runs do, before the records are in flash: wait for `["stored"]` too before switching off.

**Errors:**

- `RuntimeError("calibration failed: …")` when no controller could run on what was measured (the reason is also in `evn.calibration(port)["error"]`). Nothing is applied or stored and the port keeps the calibration it had.
- `RuntimeError("port cannot calibrate: …")` when it cannot start. The reason is no motor model, the battery below 6.0 V, or the motor derated by `control.thermal()`'s limit, with the seconds left. It can also ask you to let the shaft come to rest first.
- `MemoryError("port cannot calibrate: not enough free memory …")` when the program has less than 5,600 bytes free in one piece. The motor has not moved. Free some memory (`del` a large list or buffer, then `gc.collect()`) and calibrate again.
- Ctrl-C or the user button stops it: the motor coasts and the program ends (`KeyboardInterrupt` for Ctrl-C, `SystemExit` for the button).

<details>
<summary>The reasons a calibration fails</summary>

- *no breakaway at 0.80 duty*, *no breakaway at the high pulse* or *no breakaway below the ramp's top voltage* (0.90 duty, or the port's voltage cap): the motor cannot turn what is on it.
- *no valid fit: the four pulses disagree on the motor's response time, no three within 2x*: nothing steady to measure, something rubbed or caught.
- *positive pulse fit failed* / *negative pulse fit failed* (no fit, and under 20 deg/s by the end of the pulse), *no response*, *fit out of range*, *high pulse not faster than low pulse*: the shaft did not answer the drive.

Free the shaft, check the port's motor, and calibrate again.

</details>

**Under a load:** a wheel, an arm or a gear train may stay on the shaft.

- A steady load is measured as part of the motor. The record is kept and used, and `calibrate()` returns it and prints `WARNING: Motor(n): …` once.
- `evn.calibration(port)["warning"]` holds the text until the next power-up (a soft reboot keeps it). After a power-up the record runs with no warning unless the model's band says so.
- A light drag is not reported. A clean motor's own friction varies too much for a program to use `["warning"]` as a load detector.
- A kept record says one of the three notes below, in that order (a spread note leaves a load out, and says the friction may be off). The model's band and the drift stand beside it, joined by *Also:*.

<details>
<summary>The three load notes</summary>

- *running friction well above this motor model's*: the numbers are right for the motor with its load, its `full_speed()` is lower, and `load()` reads only what is added on top. Calibrate again when the load changes: with the load gone the record overdrives.
  - The note needs a friction over the model's figure by 0.3 V, or 0.75 of the figure where that is more. It applies on a port whose motor was chosen with the gear or `evn.configure_motor`, or named in `Motor(port, model=)` as another model than the port's default.
  - Naming the port's default on an unconfigured board does not count. After a power-up on a port with no stored motor, the port takes the record's model and naming it then does not count.
  - An NXT, a custom motor and a port nobody set have no such line.
- *the four pulses disagree on the motor's response time*: something rubbed or caught, or a mechanism has play and a heavy load.
  - It means the slowest pulse took over three times as long as the fastest to reach its speed, or one fit none, and three of them agree within 2x.
  - The response time comes from the pulses that agree and the rest from all four. So `b0` and the friction may be off and moves may hunt: if they do, free the shaft or take the play out and calibrate again.
- *running friction far below this motor model's*: a load that grows with its speed (a fan, a propeller; its `b0` is about right), a rub, or the port is set to another motor.
  - It applies on a port set to a CHR-GM16 or an EV3 Medium: under 0.3 of the model's figure, never under 0.15 V, while everything else looked like that motor.

A first pulse that alone disagrees (gear play it took up, a touch only it met early in its record) draws no note. It takes the time constant of the calibration's repeat of it, and its speed from the second half of its own record, after the play. The drift check still runs, and the running-friction test is not applied to that calibration. A touch it met late, in that second half, stays in the result and reads as a drift.

</details>

**Warnings:**

- A result outside the range the port's motor model is known for is stored and drives the port. The warning is `stored b0 is not plausible for this motor model`, or its tau / no-load twins. It is usually a motor of another kind on the port, such as an EV3 Large on a port set to EV3 Medium.
- `calibrate()` prints that warning at once, as `Motor(n)` does at every boot (the Board view shows it beside its "calibrated" message).
- A result the drift check does not trust still drives the port. The check distrusts a mechanism that ran more than 3 % faster or slower at the end of the calibration than at its start (a gear train warming up). `calibrate()` prints `WARNING: Motor(n): … calibrate again after a minute of running` once (it is also `evn.calibration(port)["warning"]`).
- When both apply, one note names both; after `calibrate(wait=False)` the next `Motor(n)` prints it.

**When:** calibrate once per motor and port, and again after you swap the motor. Choosing a different motor for the port (`evn.configure_motor()` or the Board view's gear) clears the port's calibration. The step-by-step guide, including the Board view's pulse button, is [Calibrating your robot](CALIBRATION.md#motors); the stored record is `evn.calibration(port)` ([Calibration records](#calibration-records-evncalibration)).

### Settings and control

| Method | Does |
| :--- | :--- |
| `settings(max_voltage, stall_timeout=)`, `settings()` | `max_voltage`: the voltage cap in mV applied to every command, 0..12000 (default 9000, above any 2S pack, so no effect until lowered; a value that rounds to 0 becomes the smallest cap, not "no cap"). `stall_timeout` (keyword-only, ms, 0 or 1..60000, default 1000): a `wait=True` move returns once the motor has been stalled this long — the hold keeps pushing and `stalled()` is `True`, but the program is not stuck on a gripper closed on a brick; 0 waits forever (Pybricks). The getter returns `(max_voltage, stall_timeout)` |
| `close()` | coast and free the port, returning once the coast has landed. While its port is closed, the board may not count a shaft that turns: a later `Motor(port, reset_angle=False)` can go on from the old angle. Later calls raise `RuntimeError("motor closed; create a new Motor")`. `with Motor(1) as m:` closes on exit. On an object a newer `Motor(port)` took the port over from, nothing |
| `control.limits(speed, acceleration, torque)`, `control.limits()` | `speed` caps every speed argument. `acceleration` is a number or an `(accel, decel)` tuple in deg/s²: the profiler honours the two independently (ramp up at `accel`, down at `decel`; `run()` ramps at `decel` whenever the speed magnitude shrinks); the getter returns the tuple when they differ. `torque` (mNm) becomes an equivalent voltage cap through the motor model. New limits apply to the next command; a non-positive limit is `ValueError` |
| `control.target_tolerances(speed, position)`, `control.target_tolerances()` | the `done()` criterion; defaults 50 deg/s, 1° (3.3° on the Pololu 25D, which rests in the detent nearest its target; at the default, or a looser position, `done()` also takes the shaft resting in that detent). Both read back as the floats that were set |
| `control.stall_tolerances(speed, time)`, `control.stall_tolerances()` | stall detection below `speed` for `time` ms (0..10000); defaults 50 deg/s, 50 ms. The speed reads back as a float, the time as int ms. A soft reset (Ctrl-D) restores the defaults on every port, with `model.settings()`; the port's `calibrate()` record and its model are kept. Within a boot (later button runs included) a new `Motor(port)` keeps what the port was set to |
| `control.thermal(on)`, `control.thermal()` | an **opt-in, best-effort** guard against holding a motor stalled at full drive, **off by default** (every `Motor(port)` starts with it off) and only for the **CM22-2230** and the **Pololu 25D** (`ValueError` on any other motor). (details below the table) |
| `control.pid()`, `control.evn()`, `control.law()` | not in this firmware: every motor runs the self-calibrated ADRC law (the older PID law and these three, which set it up, were removed). Tune a motor with `calibrate()`, `control.limits()` and `settings(max_voltage=...)` |
| `control.scale` | motor degrees per output degree (from `gears`; read-only) |
| `control.done()`, `control.stalled()`, `control.load()` | the same as the motor methods |
| `control.state()`, `model.state()`, `model.settings()` | controller and observer internals for tuning: see [Diagnostics](API_SYSTEM.md#diagnostics) |

**`control.thermal()` in detail**

- It is an estimate: these motors have no thermal data, the board measures no motor current or temperature, and the figures are a seller's table (CM22) or a stand-in (Pololu gives no rated current).
- On, a stall at full drive for 2 s lowers the drive to a safe hold (1.58 V / 2.10 V) while it stays stalled. The full drive is back 56 s (CM22) / 30 s (25D) after the shaft is freed, so squaring on a wall for over 2 s with it on costs that wheel 56 s / 30 s.
- `control.thermal()` reads `(on, derated, heat_ms, limit_ms, hold_mv, cool_ratio)`; `settings()` keeps reading your own cap; `calibrate()` is refused while derated. A stall while it is off is not counted, and turning it back on before the count has cooled resumes the derate. Never counted: `dc()` under 100 %, a hold or move below the cap, a shaft creeping just above the stall speed

Default limits, at the motor shaft:

| | EV3 Large | EV3 Medium |
| :--- | :--- | :--- |
| speed limit | 1000 deg/s (or the calibrated no-load speed when higher) | 1400 deg/s (or the calibrated no-load speed when higher) |
| acceleration limit | 2400 deg/s² | 3000 deg/s² |
| torque limit | 449 mNm | 206 mNm |

Every library motor's default `control.limits()` speed and acceleration (the speed rises to the calibrated no-load speed when that is higher):

| | EV3 Large | EV3 Medium | NXT | JGA25-370 6V 77RPM | Pololu 25D 9.7:1 HP 12V | CHR-GM16-030PA 9V 1:63 | CM22-2230 12V 1:49 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| speed limit | 1000 deg/s | 1400 deg/s | 1000 deg/s | its no-load speed at the voltage it runs on (about 600 deg/s on the pack, 462 at `settings(max_voltage=6000)`) | 3000 deg/s | 900 deg/s | 700 deg/s |
| acceleration limit | 2400 deg/s² | 3000 deg/s² | 2400 deg/s² | 2400 deg/s² | 20000 deg/s² | 10000 deg/s² | 5000 deg/s² |

The rated no-load speeds behind `full_speed()`, scaled by the voltage the motor sees (the pack, or its cap):

- EV3 Large 1050, EV3 Medium 1560 and NXT 1020 deg/s at 9 V;
- the JGA25 462 deg/s at its 6 V rating;
- the Pololu 25D 6000 deg/s at 12 V;
- the CHR-GM16 1290 deg/s at 9 V;
- the CM22-2230 1110 deg/s at 12 V.

The firmware also caps every move at what the calibrated motor can do at the present battery voltage, so a program never asks for a speed the battery cannot deliver. Higher limits are accepted but are outside the tested range.

### Motor configuration (`configure_motor`)

Tell the board once which motor is on a port. Then every `Motor(port)` — in any program, from any computer, after every reboot — runs that motor. The Board view's gear button does the same.

> **Warning: swapping a motor? Tell the board before you run it.** A port whose calibration found the encoder counting against the drive (`evn.calibration(port)["encoder_reversed"]` is `True`; the Board view's row ends in *encoder reversed*) keeps that flip for the motor calibrated there. Plug in another motor (a LEGO motor, say) without `evn.configure_motor()` or the gear, and it can **run away at full speed** as soon as a program moves it; the runaway guard may not catch it.
>
> Choosing a different motor clears the port's calibration, the flip included. Another motor of the same model keeps the record and its flip (choosing the model the port already has changes nothing): clear it with `evn.clear_calibration(port)` or the Board view's *Clear calibration*. Then calibrate the new motor ([Calibrating the motor](#calibrating-the-motor-calibrate)).

| Call | Does |
| :--- | :--- |
| `evn.configure_motor(port, model, *, counts_per_rev=None, rated_voltage=0, no_load_speed=None)` | store on the board which motor is on port 1..4; `model=None` removes the configuration (back to the fallback) |
| `evn.motor_config(port)` | what the port runs now, as a dict (below) |

| `configure_motor` argument | Meaning |
| :--- | :--- |
| `model` | a library motor — `"EV3 Large"`, `"EV3 Medium"`, `"NXT"`, `"JGA25-370 6V 77RPM"`, `"Pololu 25D 9.7:1 HP 12V"`, `"CHR-GM16-030PA 9V 1:63"`, `"CM22-2230 12V 1:49"` — or `"custom"` for any other DC motor with a quadrature encoder, or `None` (details below the table) |
| `counts_per_rev` | custom only, **required**: encoder edges per **output** revolution (one channel's pulses × 4 × the gear ratio; a LEGO motor is 720) |
| `rated_voltage` | custom only: mV, 1000..12000, the port's voltage cap (0 = no cap) |
| `no_load_speed` | custom only: deg/s at the rated voltage (left out or 0 = not known). It is the speed limit, 100 % and the control's first guess until `calibrate()` measures the motor; a custom motor runs on the EV3 Large control class, or the EV3 Medium class from 1300 deg/s |

- The three custom arguments with a library model raise `ValueError("counts_per_rev, rated_voltage and no_load_speed are for model='custom'")`; a custom motor without `counts_per_rev` raises `ValueError`.
- **A change to a different motor clears the port's calibration** — the old motor's numbers must not run the new one — so `calibrate()` afterwards.
- Until a custom, JGA25, Pololu 25D, CHR-GM16 or CM22-2230 motor is calibrated, the firmware only knows the wiring convention for its encoder direction. So calibrate before the first closed-loop move; the constructor warns once that a custom motor is not calibrated.
- Nothing moves. The port must be free (`OSError(EBUSY)` while a `Motor` holds it) and every motor stopped (it is a flash write).
- `RuntimeError` says why a refusal changed nothing, `ValueError` what was wrong with the model or the numbers. The model and numbers are checked before the port: a wrong spec raises `ValueError` even while a `Motor` holds the port.

**The `model` argument in detail**

- `"JGA25-370 6V 77RPM"` (`"jga25"`): a 6 V, 77 rpm, 1:78 gearmotor with an 11 cpr hall encoder, 3432 counts per revolution. It is rated 6 V but not capped: it runs on the pack like the other motors (`m.settings(max_voltage=6000)` holds it to its rating). EV3 Large control class. Limits: its no-load speed at the voltage it runs on (about 600 deg/s on the pack, 462 at 6 V) and 2400 deg/s².
- `"Pololu 25D 9.7:1 HP 12V"` (`"pololu25d_9_7"`): Pololu #4842, a 12 V high-power 9.68:1 gearmotor with a 48 CPR encoder, 464.64 counts per revolution. 1000 rpm = 6000 deg/s no-load at 12 V, about 3500 deg/s on the pack; its 12 V rating is above the pack, so no cap binds. EV3 Medium control class, limits 3000 deg/s and 20000 deg/s². Its stall current is above the port's 3 A rating, so never hold it stalled.
- `"CHR-GM16-030PA 9V 1:63"` (`"chr16_63"`): a 16 mm 9 V gearmotor, 1:63, with a 7 ppr hall encoder on the motor shaft, 1764 counts per revolution. 215 rpm = 1290 deg/s no-load at 9 V. Its 9 V rating is above the 2S pack, so no cap binds. EV3 Large control class, limits 900 deg/s and 10000 deg/s². The family runs 1:10 to 1:360, and another ratio is a custom motor with 7 × 4 × the ratio counts.
- `"CM22-2230 12V 1:49"` (`"cm22_49"`): a 22 mm 12 V planetary gearmotor, 1:49, with a 16 ppr hall encoder on the motor shaft, 3136 counts per revolution. 185 rpm = 1110 deg/s no-load at 12 V, about 760 deg/s on the pack; its 12 V rating is above the pack, so no cap binds. EV3 Large control class, limits 700 deg/s and 5000 deg/s².
  - Do not hold it stalled: on a full pack its stall reaches the gearbox's 8.5 kg·cm maximum and about 5× its rated current.
  - Its figures were measured on two bare motors and its 1:49 checked by turning the shaft against a mark.
  - The family runs 1:3.5 to 1:510, and another ratio is a custom motor with 16 × 4 × the ratio counts.

`evn.motor_config(port)` returns `{"port", "model", "custom", "control_class", "counts_per_rev", "rated_voltage", "no_load_speed", "stored", "session"}`:

- `model` is `'EV3 Large'`, `'EV3 Medium'`, `'NXT'`, `'JGA25-370 6V 77RPM'`, `'Pololu 25D 9.7:1 HP 12V'`, `'CHR-GM16-030PA 9V 1:63'`, `'CM22-2230 12V 1:49'` or `'custom'`.
- `control_class` is the standard model the control starts from: a custom motor's, or a library motor's own. The JGA25, the CHR-GM16 and the CM22-2230 run the EV3 Large class, the Pololu 25D the EV3 Medium class.
- `rated_voltage` is the motor's rating: a custom motor's rated voltage, which is also its voltage cap. It is the JGA25's 6000, the CHR-GM16's 9000, the Pololu 25D's and the CM22-2230's 12000 (no library motor is capped at its rating), and 0 for a LEGO motor.
- `no_load_speed` is at that voltage (at 9 V when uncapped); `stored` is whether it is in flash.
- `session` is whether a program's `Motor(port, model=)` runs a library model in its place until the next reboot.

**Example**

```python
from evn import Motor, Stop, wait
m = Motor(1)
m.run_angle(500, 360)                   # one turn at 500 deg/s, then hold
m.run_target(500, 0, then=Stop.COAST)   # back to 0, then release
m.run(300); wait(1000); m.stop()
print(m.angle(), m.speed(), m.load())
```

**Notes.** Every call after `close()` raises `RuntimeError`. Setters of `control` return once the motion engine has applied the value (at most 5 ms), so a getter straight after a setter reads the new value. A direct `Motor` command on a wheel that belongs to a `DriveBase` ends the base's maneuver. What happens at the end of a program, Ctrl-C and the user button: [Safety behaviour](API.md#safety-behaviour).

**A port with no motor stops the program with an error.** Such a port can count by itself, so a move on it would never end. When the count has run against the motor's full voltage for the `stall_timeout` of `settings()` (1 s), the board lowers the voltage for 0.15 s. A real motor then turns at another speed. An empty port counts on as before:

- A move that waits (`run_angle()`, `run_target()`, `run_time()`, or a `DriveBase` move) raises `RuntimeError("Motor(3) does not answer: is a motor plugged in on port 3? Check the plug and the port number")`. A `DriveBase` coasts both wheels first.
- When the port counts the way the motor should turn, the error comes only after the count has passed the target. The move can also end there without an error, above all when the port counts slowly.
- `run_until_stalled()` raises it too, but not when the port counts the way you asked and no faster than you asked. With a low `duty_limit` (or `max_voltage` in `settings()`), about a third or less of the battery, there may be no error either.
- `run()`, `dc()`, moves with `wait=False` and `done()` do not look for it. With `stall_timeout=0` there is no error.
- A motor that holds, lifts or stalls is never tested. A motor that something has turned back for that long, against its full voltage, is made weaker for 0.15 s, at most twice in a move, and then drives on. A stronger robot or machine that turns the wheel back at one steady speed looks like an empty port, and so can a very heavy robot: then you get the error although the motor is plugged in.

**A motor that runs against its own drive is coasted (the runaway guard).** A motor whose encoder counts the other way from its drive runs away under every closed-loop command. Examples are a JGA25 or a Pololu 25D on the EVN cable before `calibrate()` has found and flipped it, or the port's own motor rewired after its calibration.

- The motion engine watches for it. Once the drive has sat at the motor's full voltage with the shaft turning against it for 192 ms, at 0.75 of the motor's free speed or more and not slowing down, it coasts the motor.
- The waiting call raises `RuntimeError("Motor(n) ran against its own drive at full voltage (its encoder counts backwards?) and was coasted: run calibrate() with the shaft free")` — once per event. That is a move with `wait=True`, `run_until_stalled`, or a `DriveBase` move, which coasts both wheels.
- With no waiting call, the next motion command on that port raises it (`run…`, `dc`, `hold`, `track_target`, a `DriveBase` command).
- `stop()`, `brake()` and the readings never raise it; `calibrate()` clears it.
- Under a lower voltage cap (`run_until_stalled(duty_limit=…)`, `settings(max_voltage=…)`) the guard stands aside.
- On a `DriveBase` with `wait=False`, a tripped wheel coasts alone until the program's next `done()` or base command. `done()` then coasts the other wheel too and returns `True`, and the next command raises.

<details>
<summary>What the runaway guard misses, and what trips it</summary>

The guard judges the speed in the terms of the motor the port is configured for (its counts per turn, its calibration or rating). So a *different* motor plugged in without telling the gear is generally **not** caught — such as a LEGO motor on a port whose record says *encoder reversed*. Change the motor with the gear first.

A correctly wired motor is coasted by it only if something outside forces it backwards at three quarters of its top speed, against about 1.75 × its stall torque. That force has to last a fifth of a second while it drives at full voltage. A single wrist twist does not trip it. A hard shove of a robot driving at full power, or a stronger pushing robot, can — and so can a strong hand on a slow gearmotor like the JGA25.

</details>

## DriveBase — two motors as a robot

`evn.DriveBase` follows [`pybricks.robotics.DriveBase`](https://docs.pybricks.com/en/latest/robotics.html): two `Motor` objects, the wheel diameter and the axle track in mm. Distances are mm, speeds mm/s, accelerations mm/s²; headings are degrees, deg/s, deg/s², **positive = clockwise seen from above** (the `Pose` / compass convention). More in `examples/03_robot/`.

**Constructor**

```python
DriveBase(left_motor, right_motor, wheel_diameter=None, axle_track=None, *, imu=None, compass=None, declination=None, pose=None, speed_unit=SpeedUnit.DEG_S)
```

| Parameter | Meaning |
| :--- | :--- |
| `left_motor`, `right_motor` | two open `Motor` objects. Each motor's `positive_direction` is its forward direction (a mirrored left motor: `Motor(1, Direction.COUNTERCLOCKWISE)`), and its `gears=` make the values wheel degrees |
| `wheel_diameter` | mm, 1..1000 (`ValueError` otherwise), or the two wheels' `(left, right)`, at most a tenth apart. Left out: the stored one (*Let the robot measure itself* below) |
| `axle_track` | mm, 1..2000 (`ValueError` otherwise), the **effective** track between the tyres' contact patches. `calibrate()` measures it. Left out: the stored one |
| `imu`, `compass` | the I2C ports 1–16 of existing `IMU` / `Compass` objects (keyword-only; `OSError` if no object is on that port). Either one makes the base build and own a `Pose` |
| `declination` | degrees added to the compass heading, east positive; needs `compass=` (`ValueError` without it) |
| `pose` | a `Pose` the program built, adopted by the base after a geometry check (keyword-only; not together with `imu=` / `compass=` / `declination=`) |
| `speed_unit` | `SpeedUnit.DEG_S` (default: mm/s and deg/s) or `SpeedUnit.PERCENT`, as a `Motor`'s (keyword-only): every speed of the robot in % of its full speed - see *Speeds in percent* below |

A new `DriveBase` on a motor that still belongs to one takes the pair over. The old base is closed, and with it its own `Pose` — unless you pass that Pose on as `pose=old.pose`, which hands it over with its ownership. So re-running the `DriveBase(...)` line with the same `Motor` objects works.

Re-running a whole cell works too: its `Motor(port)` lines take the ports over, which closes the old base (and the `Pose` it built). A call on the old base then raises `RuntimeError("drive base closed: Motor(n) was replaced by a newer Motor(n); create a new DriveBase")`.

**The robot's pose.** `DriveBase(left, right, wheel_diameter=62.4, axle_track=178, imu=3)` builds an `evn.Pose` from the base's own geometry, so the geometry is typed once and cannot disagree between the two objects. That geometry is:

- the two motor ports, the wheel diameter and axle track;
- each motor's `positive_direction` (so no `reverse_left` to type);
- the motors' gears as the gear ratio.

`compass=` (with `declination=`) adds the compass the same way. Read the pose as **`robot.pose`** — the same `Pose` object as ever (`position()`, `heading()`, `reset()`, …), or `None` when the base has none.

`pose=` adopts a `Pose` you built instead, after checking it was built on the same physics:

- the same two ports as left and right;
- `reverse_left` / `reverse_right` matching the motors' directions;
- the gear ratio equal to the motors' gears and the same wheel diameter and axle track.

A mismatch raises `ValueError` naming what differs; something that is not a `Pose` raises `TypeError`; a closed one raises `ValueError("pose= is closed")`.

The base holds that `Pose`, so it is never collected under the loop. `robot.close()` closes a `Pose` the base built and leaves one you built and gave it to the program. A `Pose` an old base built and handed over (`pose=old.pose`) comes with its ownership, so the new base's `close()` closes it.

<details>
<summary>If the constructor refuses</summary>

- `OSError("a Pose object already exists: pass it as pose=, or close() it")` when your own `Pose` is already running.
- The two wheels must have the same gears for the base to build one (`ValueError`).
- Everything is checked before an old base on the same wheels is closed (the `declination=` value too: finite, -180..180, else `ValueError`). So a failed constructor leaves the old base working.

</details>

**The geometry has one home, the base.** A measured axle track (or wheel diameter) for a robot with a `DriveBase` goes into `DriveBase(..., axle_track=t_eff, imu=3)`. Rebuild the base, and it builds its `Pose` from it. `robot.calibrate()` does both for you; leave the axle track out of the next program, because a size you type always wins. `robot.pose.settings(axle_track=...)` on the base's Pose is refused at the next `use_gyro(True)`. If `use_gyro` is already on, the next maneuver raises `OSError` and turns it off (below). `Pose.settings()` is for a `Pose` without a base.

### Driving

| Method | Does |
| :--- | :--- |
| `straight(distance, then=Stop.HOLD, wait=True, *, until=None)` | drive `distance` mm (negative = backwards). `then`: `HOLD`, `COAST`, `BRAKE`, `COAST_SMART` (the next relative move counts from this move's aim, unless a wheel rolled away from it; with `use_gyro(True)` from where the wheels are, as after `COAST`); `Stop.NONE` raises `ValueError` (use `drive()`). `wait=False` returns at once — poll `done()`. `until=(eye, level)` stops at the edge of a line and returns `True`, or `False` when there was none within `distance`: see [lines and walls](#lines-and-walls) |
| `turn(angle, then=Stop.HOLD, wait=True)` | turn in place by `angle` degrees, clockwise positive |
| `arc(radius, distance=None, angle=None, then=Stop.HOLD, wait=True)` | drive along a circle of \|`radius`\| mm on the right (positive radius) or left (negative) for `distance` mm of path **or** `angle` degrees of heading (one of the two); negative = backwards |
| `curve(radius, angle, then=Stop.HOLD, wait=True)` | the same circle with the older Pybricks signs: the angle's sign picks the side (positive = right), the radius's sign the direction (negative = backwards), so `curve(-r, a)` retraces `curve(r, a)` |
| `drive(speed, turn_rate)` | mm/s along the path and deg/s of heading until the next command (positional, or `speed=` / `turn_rate=` as in Pybricks); both wheels ramp together from the speeds they are at (the path during the ramp is the steady-state arc), also when you call it again before the ramp ends, and the same call repeated in a loop drives exactly the path of one call (with `use_gyro(True)` too: the pose correction carries on from call to call, so a line follower's or a gyro-straight loop is corrected); if a wheel would exceed the weaker motor's speed limit both are scaled so the radius is kept, and if its ramp would exceed that motor's acceleration limit both ramps are slowed together |
| `drive(speed, steering)` with `speed_unit=SpeedUnit.PERCENT` | drive like LEGO's move steering until the next command, both in % (-100..100, clamped). `speed` is the faster wheel's % of the robot's full speed (the slower motor's `full_speed()`, negative = backwards); `steering` sets the slower wheel to `speed × (1 − 2 × |steering| / 100)`: 0 straight, 50 pivots on the inner wheel, 100 spins in place, positive = right - the same steering gives the same path at any speed. It drives through `drive()`: the same ramps, the same scaling when a wheel cannot go that fast, the same `use_gyro` behaviour. By keyword the name says the unit: `turn_rate=` here, or `steering=` on a robot in mm/s, raises `TypeError` |
| `stop()`, `brake()` | coast / brake both wheels; return once the wheels have taken it (at most 2 ms), so a file write straight after is not refused |
| `hold()` | stop the robot and actively hold it in place (Pybricks): both wheels are held where they are, until the next command. A moving robot brakes as hard as its motors can (it can skid; use `straight()` / `turn()` or `drive(0, 0)` for a gentle stop) and the wheels are pulled back to where they were at the call. A robot already holding after a `then=Stop.HOLD` move is left exactly where it holds. With `use_gyro(True)` its place and heading are held. Returns once the wheels have taken it, as `stop()` |

**`Motor(3) does not answer`?** The robot moved in a curve or stood still for about a second, and then the program stopped. No motor is plugged into that port, its plug is loose, or the port number in your program is wrong. More under [Motor](#motor).

### Measuring

| Method | Returns |
| :--- | :--- |
| `distance()`, `angle()` | mm driven and degrees turned since `reset()`, from the two encoders (ints) |
| `state()` | `(distance, drive_speed, angle, turn_rate)` as floats (the two speeds in % with `SpeedUnit.PERCENT`) |
| `reset(distance=0, angle=0)` | start the readings again from these values. The arguments go by position or by keyword: `reset(100, 0)`, `reset(distance=100)`, `reset(angle=90)`. A program run again from the user button does it by itself to a base an imported module kept (Python does not run the module again): the run starts at `distance()` / `angle()` 0 with no maneuver in force, the base's `settings()`, `follower()`, `use_gyro()` and `pose` kept, its `Pose` re-framed as `Pose.reset()` says (as Pybricks starts a program afresh; a kept `Motor` reads `angle()` 0 again if it was built with `reset_angle=True`, the default) |
| `done()` | `True` when both wheels have finished — `Motor.done()`'s meaning: profile complete and inside `control.target_tolerances()` — or are passive. A stalled wheel is not finished: `stalled()` tells you. With `use_gyro(True)` the wheels are judged against target + trim, and `done()` also waits for the pose to settle (or the trim to reach its bound, or 2 s after the profiles). After `drive()` it stays `False` until the next command, with or without `use_gyro`. A wheel coasted by the runaway guard during a `wait=False` maneuver: `done()` coasts the other wheel too and returns `True`; the base's next command raises the wheel's `RuntimeError` |
| `stalled()` | `True` while either wheel is stalled; like `Motor`, a `wait=True` maneuver on a stalled robot returns on the stall timeout (the shorter of the two wheels' `settings()` timeouts) |

### Let the robot measure itself (`calibrate`)

A tyre is never exactly what is printed on it, and the axle track that counts is where the tyres touch the floor. So the robot measures both and the board keeps them. You need a base with an IMU, a charged pack, no cable, and about 1 m of clear floor:

```python
from evn import Motor, Direction, DriveBase, IMU

left, right = Motor(1, Direction.COUNTERCLOCKWISE), Motor(2)
imu = IMU(3)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178, imu=3)   # roughly right
robot.calibrate()                 # turns, drives out and back, ends where it began: about 25 s
```

Turns are now right and straights are straight. The IMU cannot see how *long* a straight is, so measure one with a tape. Drive it:

```python
robot.reset()
robot.straight(1000)
```

Measure how far the robot went. Then type what the tape says, in mm:

```python
robot.calibrate_distance(997)
```

From then on a program needs no sizes: `robot = DriveBase(left, right)`. A size you type still wins over the stored one.

It does not even need the motors. The board keeps their ports and directions and the IMU's port too, so this is a whole program:

```python
from evn import *
robot = DriveBase.stored()
robot.straight(300)
```

No IMU, or no room? Type the sizes once and keep them with `robot.store()`. To look at what `calibrate()` finds before you keep it, use `robot.calibrate(store=False)`, then `robot.store()`.

```python
from evn import Motor, Direction, DriveBase

left_motor, right_motor = Motor(1, Direction.COUNTERCLOCKWISE), Motor(2)
robot = DriveBase(left_motor, right_motor, 62.4, 178)   # typed once
robot.store()                                           # now the board keeps them
robot = DriveBase(left_motor, right_motor)              # and no size is typed any more
print(robot.calibration())                              # what the board keeps
```

`robot.clear_calibration()` makes the board forget them. When it gives `True`, `DriveBase(left, right)` raises `OSError` until you store a robot again.

| Method | Does |
| :--- | :--- |
| `calibrate(distance=None, turns=2, *, store=True)` | `turns` full turns each way (1 to 10), then `distance` mm out and back, slowly: 800 by default (more for wheels over 88 mm), up to 3000, and at least 9 wheel diameters (560 mm with 62.4 mm wheels), else `ValueError` at once: the wheels go on as they were. Finds the axle track and the difference between the two wheels, uses them from then on and stores them. Both wheels coast at the end, `distance()` and `angle()` are 0, your `settings()` and `use_gyro()` stay. Returns `calibration()`. It raises `RuntimeError` and changes nothing if a wheel slips or stalls or the two ways disagree. The same if the IMU does not follow the wheels: check each motor's `Direction` and `imu.axes()`. The same if the program stops the robot meanwhile. No IMU: `ValueError`. An IMU not ready in 35 s: `OSError`. `store=False` only uses the sizes: `store()` keeps them |
| `calibrate_distance(distance, *, store=True)` | the mm the robot really went since `reset()`, driven straight, the robot now standing still. `distance()` must say 300 or more, forwards or backwards, and your number must be within a tenth of it (negative after a drive backwards). Too short, too far off or turned: `ValueError`; still moving: `RuntimeError`. Corrects both wheel diameters and stores them. A track `calibrate()` measured is corrected with them. Works without an IMU |
| `store()` | keep this robot: the two motor ports, their directions and motor models, the IMU's port and the sizes in use, typed or measured. Nothing moves; both wheels coast. Returns `calibration()`. A moving robot: `RuntimeError`. Wheels outside 10–200 mm or a track outside 30–500 mm: `ValueError`. Another motor is driving: a WARNING, `stored` is `False` and `pending` `True`; stop that motor and call `calibration()`, which writes it. It could not be written at all: `OSError` |
| `square_up(duty=40, *, distance=200)` | drive into a wall until both wheels stand against it: the robot is then square to the wall. `True`: held there. `False`: no wall within `distance` mm (10..2000), or a wheel still turns after 3 s; both wheels coast. `duty` 1..100 %, negative for backwards. If a wheel does not turn, both wheels get 30 more, once: 40 becomes 70. Wheels that cannot turn at all look like a wall and give `True` too: check that both motors are plugged in. Another command to a wheel meanwhile: `RuntimeError`. Then tell the Pose: [lines and walls](#lines-and-walls) |
| `DriveBase.stored()` | the robot the board keeps, with nothing typed: its motors, its IMU and its sizes. An IMU your program already opened is used as it is. Nothing stored, or the IMU not plugged in: `OSError`. A robot stored with another kind of IMU, or with a motor this firmware does not know: `RuntimeError`. Motors with `gears=`: `RuntimeError`, build those yourself with the direction and `gears=` they had, then `DriveBase(left, right, imu=port)`, without `imu=` if the robot has no IMU. Set the IMU's `axes()` or `heading_correction` first, if it had one. An IMU that was turned with `imu.axes()`, or given a `heading_correction`: `RuntimeError` until your program has built that `IMU` and set it the same way. If you calibrated the IMU since, `store()` the robot again. A `Pose` of your own is open: `OSError`, close it first. Your `settings()`, a `speed_unit` and a compass are not kept: set them again |
| `calibration()` | a dict of what is stored for these two motors, or of what `calibrate(store=False)` just measured (`stored` is then `False`): `calibrated`, `stored`, `pending` (another motor is driving: stop it and call this again), `wheel_diameter` `(left, right)`, `axle_track`, `gyro_calibrated`, `distance_calibrated`, `track_spread` and `wheel_spread` (how far apart the two ways were, in %) |
| `clear_calibration()` | forget it. The base keeps the sizes it runs on. `False` while a motor drives, the robot's own wheels too: stop it and call `calibration()` |

Calibrate from the stored sizes (`DriveBase(left, right, imu=3)`) to keep the length the tape gave; from typed sizes, use the tape again. If the board could not store the result, `OSError` says so: the sizes are in use until the program ends.

The board keeps one robot, the last one stored. Store it again after changing a motor. Calibrate again after changing the wheels or the frame, and on a very different floor. The gyro's own scale is the limit. If `turn(360 * 5)` still misses a line on the floor by some degrees, correct the gyro with `imu.settings(heading_correction=...)` before `calibrate()` and calibrate again: the board keeps the sizes. The correction itself belongs in every program, on its `IMU`, before `DriveBase.stored()`.

In the browser simulator the robot starts with the sizes shown in its robot panel stored, and what a program stores lasts until the simulated board restarts.

### Following the gyro (`use_gyro`)

| Method | Does |
| :--- | :--- |
| `use_gyro(True, wait=True, timeout=35000)`, `use_gyro(False)`, `use_gyro()` | close the loop over the base's `Pose` (`robot.pose`: built from `imu=` / `compass=` or given as `pose=`): the robot itself follows the path the program asked for — scrub on a turn, a dragged cable and the gyro's drift are corrected as they happen, at the pose rate (100 Hz with the IMU, 200 Hz on the wheels alone). (details below the table) |
| `follower(...)`, `follower()` | the loop's knobs, one set per robot (shared by every `DriveBase` object), keyword-only: `b` (400), `zeta` (0.7), `k_min` (4), `correction_speed` (150 mm/s), `correction_rate` (90 deg/s), `trim_limit` (180°), `trim_slew` (600 deg/s), `position_tolerance` (1 mm), `heading_tolerance` (0.3°), `settle_time` (100 ms). Every value must be positive and `zeta` in (0, 1), else `ValueError` |
| `pose_error()` | `(forward mm, left mm, heading deg, settled, trim_left, trim_right)`: where the ideal robot is, seen from the pose; `ValueError("use_gyro(True) first")` without the loop |

- With a pose on the base, `use_gyro(True)` re-checks that its geometry still agrees with the base's: a `Pose.settings()` since the base took it raises `ValueError("use_gyro: the Pose's wheel_diameter and axle_track must equal the base's (rebuild the DriveBase with the measured values; it builds its Pose from them)")`. One made while `use_gyro` is on makes the next maneuver raise `OSError("use_gyro: the Pose's geometry no longer matches the base's (use_gyro is now off; rebuild the DriveBase with the measured wheel_diameter / axle_track - it builds its Pose from them)")`, with `use_gyro` turned off and nothing moved.
- With no pose on the base but a `Pose` your program built running, `use_gyro(True)` adopts that one after the full check (ports, directions, gears, wheel diameter and axle track; a `ValueError` names what differs). It holds it from then on, so `robot.pose` returns it. The older form `pose = Pose(...)`, `robot = DriveBase(...)`, `robot.use_gyro(True)` keeps working and is now validated.
- With no pose anywhere it raises `ValueError("use_gyro needs a pose: DriveBase(..., imu=port) builds one, pose= takes yours")`. When the motor core has stopped on a fault it raises `RuntimeError("the motor core stopped on a fault (every motor coasted): evn.reset()")`.
- With an IMU in the `Pose`, `use_gyro(True)` first waits (up to 35 s) until the gyro has calibrated, else raises `OSError`. The IMU's `axes()` names the face that is up: the `Pose` turns about the body's z axis (see `imu.axes()` in [the IMU section](API_SENSORS.md)).
- To be ready (`IMU.ready()`), keep the robot still, and in raw mode or with `dmp(True, gyro_cal=False)` its motors stopped too ([heading and motion](API_SENSORS.md#heading-and-motion-heading-reset_heading)). A calibrated IMU ([Calibrating your robot](CALIBRATION.md#imu)) is ready as soon as the robot is still.
- To wait out the IMU's own gyro calibration too (8–25 s still), wait for `IMU.heading_confidence()` to reach 1, with a time limit, before `use_gyro(True)`. With a stored calibration the heading can creep a fraction of a degree until it lands.
- What the pose cannot see (a robot pushed sideways) is not corrected.
- The base holds its `Pose`, so it is never collected under the loop. If that `Pose` is closed (or replaced by another) while `use_gyro(True)` is on, the next maneuver raises `OSError` and `use_gyro` is off. The loop never trims on an estimate that is not its own.
- `robot.close()` closes a `Pose` the base built (or was handed by the base it replaced, `pose=old.pose`), never one you built and gave it or it adopted.
- `examples/03_robot/` is the whole set-up; the **robot follows its gyro** block does the same in blocks.

**`use_gyro()` in detail**

- An IMU on the pose gives the heading. `use_gyro(False)` drops the corrections accumulated so far, so a holding robot's wheels move back to their uncorrected targets (a small motion). `use_gyro(True)` again while it is on only re-checks the setup: nothing moves. Another robot's `stop()` / `brake()` leaves this robot's correction alone.
- **Waiting for the IMU:** with an IMU on the pose, `use_gyro(True)` first waits for `IMU.ready()` (about a second of stillness with a stored IMU calibration, up to ~27 s without one). It raises `OSError` after `timeout` ms (35000; `timeout=0` looks once).
- `use_gyro(True, wait=False)` does not wait: the robot drives on its wheels alone until the IMU is ready. The loop turns on at the first maneuver, `drive()` or `hold()` of a robot not already holding after that (`use_gyro()` reads `True` from then). Turning on while moving leaves the robot about 10 ms of travel short (about 5 mm at 600 mm/s), as `use_gyro(True)` mid-move does.
- By default `IMU.ready()` needs the robot at rest, so a program that never rests may never turn it on: `use_gyro()` staying `False` is the only sign

### Settings

| Method | Does |
| :--- | :--- |
| `settings(straight_speed, straight_acceleration, turn_rate, turn_acceleration)`, `settings()` | mm/s, mm/s², deg/s, deg/s²; an acceleration may be `(accel, decel)`. **Defaults: the weaker motor's `control.limits()`** — about 770 mm/s, 1630 mm/s², 520 deg/s, 1100 deg/s² on two EV3 Mediums with 62.4 mm wheels 170 mm apart. (details below the table) |
| `speed_unit()`, `speed_unit(unit)` | read / switch the robot's speed unit, as `Motor.speed_unit()`; switching converts nothing |
| `close()` | coast both wheels and release them (the `Motor` objects stay open); returns once the coasts have landed. `with DriveBase(...) as robot:` closes on exit |

**DriveBase `settings()` in detail**

- A robot whose tyres slip lowers the straight acceleration (that is where slip starts: `robot.settings(straight_acceleration=1230)`, 75 %, was clean on the test robot);
  - a wheel held back during the acceleration puts the robot up to about twice as far off its line as at 75 %, and once at speed it makes no difference;
  - the full acceleration also lowers the top cruise a little (host model: about 2 % on EV3 Medium, 4 % on EV3 Large), so a very long straight (past about 5 m / 1.6 m) gets there slightly later;
- lower the rest for a heavier robot or a slick floor;
- a value above the motor's limit is clamped to it (with `SpeedUnit.PERCENT` the two speeds in %, the accelerations unchanged)

**Example**

```python
from evn import Motor, Direction, DriveBase
left, right = Motor(1, Direction.COUNTERCLOCKWISE), Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.straight(300); robot.turn(45); robot.arc(-150, angle=90)
robot.drive(200, 30)                     # until the next command
robot.hold()                             # stop and keep the place (stop() coasts, brake() brakes)
```

**Speeds in percent.** `DriveBase(left, right, 62.4, 178, speed_unit=SpeedUnit.PERCENT)` - the same keyword as a
`Motor`'s - makes every speed of the robot a % of its full speed. That full speed is the slower motor's `full_speed()`
at the present battery voltage, so two motors that differ still drive straight.

- `drive(speed, steering)` is LEGO's move steering.
- `settings()`' straight speed (100 % = that full speed along the path) and turn rate (100 % = a spin with both wheels
  at full speed) are % too, and so are `state()`'s two speeds and `follower()`'s three.
- Accelerations stay mm/s² and deg/s².
- A speed set with `settings()` keeps its mm/s as the battery runs down and reads back as a % of the present full speed.

The top of the range is held at what both motors can drive under control at the present battery. The two wheels are
scaled together (the same path, slower). On two calibrated EV3 Mediums at 7.4 V, `drive(100, …)` drives at about 87 %
of full speed at every steering (measured on the bench), so `drive(90, …)` to `drive(100, …)` drive alike.

```python
from evn import Motor, Direction, DriveBase, SpeedUnit
robot = DriveBase(Motor(1, Direction.COUNTERCLOCKWISE), Motor(2), 62.4, 178, speed_unit=SpeedUnit.PERCENT)
robot.drive(50, 25)                      # 50 % speed, steering 25 % right (the right wheel at 25 %)
```

**How it drives.** A maneuver is two profiled moves on one time base, both started on the same 1 kHz tick. The wheel with the longer travel gets the maneuver's speed and acceleration, the other the same numbers scaled by the ratio of the travels. So a straight is straight and an arc is an arc, and each wheel then tracks its own reference with the calibrated controller.

The two moves keep **one clock**. When a wheel is held back (blocked, or loaded more than it can drive) and its move has to wait, the other wheel's waits with it. So the robot pauses on its path and carries on when the wheel is free, instead of turning about the held wheel. The same holds for `drive()`, also when your program calls it over and over in a loop. A wheel the runaway guard coasts stops the other where it is.

By default the wheels follow their encoders only: `imu=` (or `pose=`) gives the base a `Pose`, `robot.pose` gives you its position and heading, and `use_gyro(True)` puts that pose (and its gyro) into the loop. A direct `Motor` command on one wheel while a maneuver runs coasts the other wheel (Pybricks). A maneuver started while the robot is still moving lets each wheel blend from its own speed for one ramp; the endpoints stay exact.

## Pose — where the robot is

`evn.Pose` estimates the robot's position and heading on the floor from any subset of the two drive encoders, an `IMU` and a `Compass`. All eight combinations work; the sources not attached are simply left out.

One object per robot. A second `Pose(...)` on the same sources (the same wheel ports in the same order, IMU port and compass port) takes the running one over. The older object then raises `ValueError("Pose was replaced by a newer Pose on the same sources")`. One on other sources raises `OSError` until the running one is closed. More in `examples/04_pose/`; in blocks, the **Pose** category ([blocks reference](BLOCKS.md#pose-where-the-robot-is)).

**Constructor**

```python
Pose(left=None, right=None, wheel_diameter=None, axle_track=None, *, gear_ratio=1.0, imu=None, compass=None, reverse_left=False, reverse_right=False, declination=0.0, imu_offset=None)
```

| Parameter | Default | Meaning |
| :--- | :--- | :--- |
| `left`, `right` | `None` | motor ports 1–4 of the two drive wheels; both or neither |
| `wheel_diameter`, `axle_track` | `None` | mm, both or neither, with the ports. `wheel_diameter` may be the two wheels' `(left, right)`, at most a tenth apart: a robot that drifts off a straight by the difference of its tyres then keeps its heading without an IMU: `Pose(1, 2, (62.4, 62.1), 178, reverse_left=True)`. A `DriveBase` gives its own two to the pose it builds. The axle track that matters is the **effective** one (between the two contact patches as the robot really turns), see `settings()` |
| `gear_ratio` | 1.0 | motor turns per wheel turn |
| `imu`, `compass` | `None` | the I2C ports of existing `IMU` / `Compass` objects (`OSError` if no object is on that port; the compass counts once a calibration is installed). Set the module's `axes(top=, front=)` from its silkscreen **before** building the `Pose` — the filter takes the body frame those objects publish |
| `reverse_left`, `reverse_right` | `False` | that motor's positive direction is backwards (a mirrored mount) |
| `declination` | 0.0 | degrees added to the compass heading, -180..180 (`ValueError` otherwise) |
| `imu_offset` | `None` | `(x_mm, y_mm)`: where the IMU sits, forward and left of the axle mid-point (`(-50, 60)` is 50 mm behind, 60 mm left), each within ±1000 mm; a tape-measure value is enough. Needs `imu=` and **no motor ports** (`ValueError` with wheels: the accelerometer is not used then) |

Frames: `x` East / `y` North in mm (without a compass, `x` is +90° from the heading at `reset()`), heading clockwise from north in degrees, speed mm/s, yaw rate deg/s clockwise. **With a compass** the heading is the compass's from the moment it joins (its `north()` reference plus `declination`; the position so far is turned with it). It stays so until `reset()` chooses another frame. After a `reset()` the compass keeps the heading's drift bounded in the new frame, to its local accuracy.

### Reading the pose

| Method | Returns |
| :--- | :--- |
| `position()` | `(x, y)` in mm |
| `heading()` | degrees clockwise from north, 0..360 |
| `velocity()` | `(speed, yaw_rate)`: mm/s, deg/s clockwise |
| `state()` | `(x, y, heading, speed, yaw_rate)`: the above in one call |
| `covariance()` | `(sigma_x, sigma_y, sigma_heading)`: mm, mm, degrees, the filter's own uncertainty |
| `parameters()` | `(r_left, r_right, track)` in mm: the wheel geometry the filter runs on, starting from the geometry the pose was given (the constructor's, the `DriveBase`'s or `settings()`). With the wheels and a compass **without** an IMU the compass heading refines it as the robot drives. With an IMU it stays as given, except that a compass can nudge it slightly after a time gap (a program that stalled) or while the IMU is silent, the steps where the wheels carry the heading. Without a compass only `correct()` can change it, and only on the wheels alone or while the IMU is silent |
| `bounded()` | `False` while the live sources cannot bound the position (IMU alone, IMU + compass, none) |
| `sources()` | the sources contributing right now: a subset of `('wheels', 'imu', 'compass')`. `'compass'` is absent while it contributes nothing: its field rejected, before its first reading, while its frame is being measured after it joins or after a `reset()`, and once a disagreement has been held for about 0.8 s (below) |
| `configured()` | the sources the object was built with |
| `noise()` | the filter's noise figures in force: `(gyro_noise, compass_noise, accel_noise, lateral_noise, gyro_bias_walk, accel_bias_walk)`, the defaults until `settings()` changes one (below) |

### Setting it up

| Method | Does |
| :--- | :--- |
| `reset(x=0, y=0, heading=0)` | set the pose (mm, mm, degrees clockwise from north); biases and wheel parameters are kept. An argument left out is 0, as in `DriveBase.reset()`: `reset(heading=90)` also puts x and y at 0. A re-framing, never a command: a `DriveBase` with `use_gyro(True)` re-anchors its ideal on the new pose and nothing moves — to have the robot drive out an offset an outside reference revealed, use `correct()`. (details below the table) |
| `correct(x=None, y=None, heading=None, *, position_error=1.0, heading_error=0.5, at=None, point=None)` | correct the pose from a fix outside the robot's own sensors: a wall at a known distance, a line edge at a known place, a square-up against a wall. Same units and frame as `position()` / `heading()`; a coordinate left at `None` is not measured. `position_error` (mm, 0.01..10000) and `heading_error` (degrees, 0.01..180) say how far the fix is trusted; `at` is when the reading was taken (`None`: now). `point=(forward, left)`: `x` and `y` are where that point of the robot is, in mm from the middle of the axle. Not a re-framing: a `DriveBase` with `use_gyro(True)` drives the robot back to its path. (details below the table) |
| `correct_line(eye, *, x= or y=, point, level=50, edge="dark")` | correct the pose when a `ColorSensor` crosses the edge of a known line. Returns the error in mm, or `None` while there is no edge. See [lines and walls](#lines-and-walls) |
| `correct_wall(sonic, *, x= or y=, point, facing=0, position_error=None)` | correct the pose from a `DistanceSensor`'s range to a known wall. Returns the error in mm, or `None` without a new reading or a target. See [lines and walls](#lines-and-walls) |
| `settings()`, `settings(wheel_diameter=, axle_track=)` | read or apply a calibrated geometry in mm (1..1000 / 1..2000), keyword-only; `wheel_diameter` one number or `(left, right)`. `settings()` reads the mean of two different wheels, `parameters()` each. Measure the effective track with one commanded 360° turn against a floor mark: `t_eff = t * turned_by_the_encoders / 360`. This is the recipe for a `Pose` **without** a base: with a `DriveBase`, rebuild the base with `axle_track=t_eff` (it builds its Pose from it) — `settings()` on the base's Pose is refused at the next `use_gyro(True)` (see [Following the gyro](#following-the-gyro-use_gyro)). The pose, the heading and the gyro bias are kept; the wheel estimates (`parameters()` and their uncertainty) restart at every call. **Not stored**: a program sets it at start-up. The setter raises `ValueError` without motor ports or for a value out of range, and `OSError` (EIO) when the motor core does not answer (below) |
| `settings(gyro_noise=, compass_noise=, accel_noise=, lateral_noise=, gyro_bias_walk=, accel_bias_walk=)` | set what the filter trusts each source by, keyword-only, any subset: `gyro_noise` deg/s (0.001..10, default 0.1), `compass_noise` deg (0.01..90, default 2), `accel_noise` and `lateral_noise` mm/s² (1..100000, defaults 1800 and 1500), `gyro_bias_walk` deg/s per √s (0..1, default 0.000573) and `accel_bias_walk` mm/s² per √s (0..10000, default 0.1). Live from the filter's next step, **not stored** (a new `Pose` starts on the defaults); all are checked before any is applied, so a `ValueError` changes nothing; allowed on a `DriveBase`'s Pose too. Each acts only where its source is used: the gyro figures with an IMU, `compass_noise` with a compass, the three accelerometer figures only on a Pose with an IMU and no wheels. `noise()` reads them back |
| `close()` | stop the estimator so another `Pose` can start. `with Pose(...) as pose:` closes on exit; use this form |

**Pose `reset()` in detail**

- With a compass the new frame is kept: the compass is re-referenced to it from up to 16 readings taken while the heading is still the reset's and the robot stands still. Still is 0.3 s with its wheels not commanded to move and within about one encoder step of where they were (a motor holding its position and hunting a step back and forth counts as still). The compass is re-referenced at once from the readings taken before the reset (a turn may follow at once, and a straight driven since does not spoil them),
  - else from the next ones (about 1 s after the robot stops).
- A robot that never stands still that long takes the readings it took cruising straight at a steady speed after 5 s, and `sources()` leaves `'compass'` out until then.
- Only when the robot turns before any such reading are the ones it took cruising straight at a steady speed used instead. A drive motor's field, if it reaches the compass, is then in the frame: let the robot stand still for a second before or after `reset()`. A robot that turns before any reading at all waits for its heading to come back, 5 s at most, then takes them where it is, the gyro's error on that turn in the frame.
- The compass then corrects the heading's drift in the frame, so `reset(heading=0)` at the start of a program gives a heading that starts at 0 and stays within the compass's local accuracy of it. Reset where the compass reads the Earth's field (away from steel): a disturbance there is taken into the frame.
- A new compass frame under a running `Pose` (`Compass.north()`, a calibration installed or finished) leaves a frame `reset()` chose alone. To move only the origin and keep the compass's north, `reset(x, y, pose.heading())`.
- A program run again from the user button does `reset()` by itself to a `Pose` an imported module kept (its own, or a `DriveBase`'s). It sets x, y and the heading 0, with a compass among the sources too (the compass then keeps the new frame, as above). Its sources, settings and what it has learnt are kept.

**Pose `correct()` in detail**

- A coordinate left at `None` is not measured, but it can still move, because the errors go together. A robot found 20 mm to the right after driving 400 mm was also heading about 3 degrees to the right. `correct(x=...)` puts both right.
- **Known limit:** do not call `correct()` while the IMU's plug is out (`'imu'` is not in `sources()`). When the plug is back, the pose can drift away, up to a few metres. `reset()` does not mend that: start the program again.
- Each value is weighed against the pose's own uncertainty with its 1-sigma error, as the filter weighs its own sensors. It is never refused for being far off. A fix the pose is already sure of moves it little; a sure fix on an unsure pose moves it almost all the way. Each call is one more measurement: correct once per independent reading, since the same reading given twice counts twice.
- `at` is the `time.ticks_us()` the reading was taken at, not `time.ticks_ms()`. A reading is already a few milliseconds old when the program acts on it (10 mm at 500 mm/s after 20 ms). So it is compared with where the pose was at that instant, and the change is carried to the pose now. The Pose remembers at least the last 70 ms (16 steps), until a `reset()`: read the sensor, then call `correct()` at once. The sensor's `sample_time()` gives that time:

  ```python
  from evn import Motor, Direction, DriveBase, IMU, DistanceSensor

  imu, sonic = IMU(3), DistanceSensor(2)        # the sensor looks ahead, 60 mm in front of the axle
  robot = DriveBase(Motor(1, Direction.COUNTERCLOCKWISE), Motor(2), 62.4, 178, imu=3)
  robot.straight(600, wait=False)
  while not robot.done():
      mm = sonic.read()                         # waits for a new reading
      if mm is not None:                        # a wall at y = 1200
          robot.pose.correct(y=1200 - 60 - mm, position_error=10, at=sonic.sample_time())
  ```

  This is the arithmetic that [`correct_wall()`](#lines-and-walls) does for you.
- `ValueError` for a value not finite, an error outside its range, or `point=` without `x` or `y`. Also for `at` in the future, older than the Pose remembers or from before a `reset()` or a compass re-framing, and for more than four corrections since `at`.
- `reset()` sets the pose and nothing moves; `correct()` tells the pose where it really is, and a `DriveBase` following the gyro steers the difference out from its next step. An error to the side goes on the next move that drives forward: a standing robot stays beside its line. One move takes out about 100 mm at most; the next moves take the rest.

### Lines and walls

A field has lines and walls whose places you know. These calls use them to put the pose right, so your program does not need the arithmetic.

```python
from evn import Motor, DriveBase, IMU, ColorSensor, DistanceSensor, Direction

imu, eye, sonic = IMU(3), ColorSensor(5), DistanceSensor(2)
robot = DriveBase(Motor(1, positive_direction=Direction.COUNTERCLOCKWISE), Motor(2), 62.4, 178, imu=3)
pose = robot.pose

if robot.straight(900, until=(eye, 50)):                     # stop at the line
    pose.correct_line(eye, y=600, point=(60, 20))            # its near edge is at y = 600
robot.straight(1050 - pose.position()[1])                    # to y = 1050, near the wall
pose.correct_wall(sonic, y=1200, point=(60, 0))              # the wall is at y = 1200
if robot.square_up():
    pose.correct(y=1200, heading=0, point=(70, 0))           # the front bumper touches the wall
```

- `point=(forward, left)` is where the sensor (or bumper) is on the robot, in mm from the middle of the wheel axle: `(60, 20)` is 60 mm ahead and 20 mm to the left.
- Give `y=` for a line or wall that runs east to west and `x=` for one that runs north to south, in the frame of `position()`: one of them, not both. For a line it is the place of the edge that `edge=` names: with `"dark"` the one the sensor meets first, with `"light"` the far one. Each number of `point` is at most 1000, and `facing` is -360 to 360, else `ValueError`.
- Both return the error of the correction in mm: small is sure. `None` means nothing was corrected.

**`straight(until=)`**

- `until=(eye, level)` ends the drive where the `ColorSensor` passes from light onto dark. `until=(eye, level, "light")` waits for dark onto light, `"any"` for either. `level` is a number, 20 to 80: `until=(eye, "dark")` is a `TypeError`. It needs `wait=True`: with `wait=False` it is a `ValueError`.
- Calibrate the sensor first with `calibrate_black()` and `calibrate_white()`. Without them it is a `ValueError`, and the robot does not move. The same if `integration_time()` and `wait_time()` are over 20 ms together.
- `True` means the edge was there. `False` means it was not within the distance, or a wheel stalled before it. A callback that moves the robot before the line ends the watch: `False` too. A sensor that stops answering: the robot holds where it is, and `OSError`.
- At full speed a line as thin as 20 mm can be missed when your program is held up for 40 ms, by a long callback for example. Then the answer is `False`, and the robot drives on to the end of the distance.
- If something blocks the robot after it passed the edge, the answer is still `True`. Then do not call `correct()` until the way is free: the robot may move by the error it corrects.
- The robot brakes gently, so it stops past the edge: 10 to 20 cm at full speed, less than 2 cm at 200 mm/s. For a short stop, lower `straight_speed` in `settings()` first.
- Call `correct_line()` once right after it, with the same `level` and `edge`. It uses the edge the robot stopped at, not the place where it stands. It returns `None` when the robot turned while it stopped: one wheel went 5 mm farther than the other (15 mm with `use_gyro(True)`, which steers back to its line).

**`correct_line()`**

- Calibrate the sensor first with `calibrate_black()` and `calibrate_white()`; without them it raises `ValueError`.
- To correct while driving on, call it in the loop of a `straight(900, wait=False)`, every few milliseconds. The longer between two calls, the larger the error; over about 70 ms the edge is not used.
- `edge`: `"dark"` is from light onto dark, `"light"` the other way, `"any"` both. `level` (20..80) is how white the edge is, in percent.
- The ground must read at least 10 above `level` and the line at least 10 below. Put `level` half way between the two.
- Use one `correct_line()` for each sensor in a loop. A second one with another `edge` or `level` does not get the edge that the first has seen.
- `integration_time()` and `wait_time()` must be 20 ms or less together, or the sensor is too slow to place the edge (`ValueError`).
- The edge's own instant is worked out from the samples before and after it. So the speed does not shift it.

**`correct_wall()`**

- Each reading of the sensor is used once. Point the sensor at the wall nearly square; `facing` says which way it looks, in degrees clockwise from the robot's front (90: to the right).
- The error is 5 mm and 4 % of the distance, more while the robot drives. `position_error=` sets your own.
- `timing_budget()` must be 40 ms or less: a slower reading is too old for the pose.

**`square_up()`**

- Start close to the wall, facing it, and keep the duty low so that the tyres do not slip.
- It squares the robot to the wall. The pose does not know that yet: tell it with `correct()`, as above.

**Example**

```python
from evn import Pose, IMU
imu = IMU(3)
with Pose(1, 2, 62.4, 178, reverse_left=True, imu=3) as pose:   # the standard robot: left motor 1 mirrored, right 2
    print(pose.position(), pose.heading(), pose.sources())
```

**Notes**

- A second `Pose` on other sources raises `OSError` until the first is closed (one on the same sources takes it over, above); every call after `close()` raises `ValueError("Pose is closed")`.
- The estimator runs on the board's second core, the motor core, beside the motors. If that core has stopped on a fault (every motor coasted; `evn.core1_status()` reads `None`), the readings and `Pose(...)` raise `RuntimeError`, and `reset()`, `correct()` and `settings(...)` raise `OSError` (the motor core did not answer) instead of waiting; `evn.reset()` starts it again.
- **The position moves while the robot stands still?** A motor port with nothing plugged in counts by itself ([`angle()`](#measuring) says more). The `Pose` takes that for a wheel that rolls: in a second it can move a few cm and turn by tens of degrees. The board cannot tell such a port from a wheel you turn by hand, so there is no error. Push both motor plugs fully in and check the two port numbers, then call `reset()`.
- A `Pose` dropped without `close()` (a function-local, a re-run cell) is stopped at the next garbage collection. The next `Pose(...)` runs one collection before it decides, so a Pose dropped inside a function is released at once (no `gc.collect()` needed). A bare temporary in the same statement scope (`Pose(...).heading()` then `Pose(...)`) can survive that one collection: a `Pose(...)` on the same sources then takes it over, one on other sources raises "already exists" — use a function, `with`, or `close()`.
- A `DriveBase` holds the `Pose` it built (`imu=` / `compass=`), was given (`pose=`) or adopted (`use_gyro(True)`), so you need not keep your own reference to it (see [DriveBase](#following-the-gyro-use_gyro)). A robot with a `DriveBase` normally does not build a `Pose` at all: `DriveBase(..., imu=port)` builds it, and `robot.pose` is it.
- The `Pose` reads the IMU and the compass through their **ports**, not through the objects. A second `IMU(port)` takes the running IMU over ([IMU](API_SENSORS.md)). It leaves the Pose - and a `DriveBase`'s - running with its IMU and its heading, without a gap. `IMU(port, calibrate=True)` starts the chip again, and the IMU then leaves `sources()` and rejoins as below.
- A source whose driver is lost leaves `sources()` by itself and rejoins when running. `'compass'` is also absent while the compass's field is being rejected (`Compass.heading_confidence()` 0: a motor's magnets, a steel table). **The heading then has no absolute reference and drifts with the gyro/wheels** until the field is the Earth's again.
- The compass counts only once it is calibrated, and a calibrated IMU starts with its gyro corrected: [Calibrating your robot](CALIBRATION.md).

**When the compass joins.** The compass joins when the `Pose` is built, when its field becomes the Earth's again after being rejected from the start, or when it is calibrated under the `Pose`.

- The heading becomes the compass's at once, and the position so far is turned with it. That is outside a turn faster than 30°/s, where the compass's and the gyro's lags would be in the frame.
- The frame is then refined onto the mean of up to 16 readings taken while the heading is still the join's and the robot stands still. That takes about 0.6 s once it has stood still for 0.3 s.
- If it turns first, the frame takes the join's own reading when the robot stood still then, else the readings it took cruising straight, a drive motor's field in them. A robot that never stands still takes those after 5 s, `sources()` without `'compass'` until then.
- Nothing moves either time. At the join a `DriveBase` with `use_gyro(True)` re-anchors on the new heading as for a `reset()`. The refinement turns its ideal robot with the frame, so it lands correctly even in the middle of a turn.
- With the wheels, readings taken while the speed changes wait for a steady speed, the frame's and the drift corrections' alike. The chassis pitches then, and the compass has no tilt correction.
- A new compass frame under a running `Pose` (`Compass.north()`, a new calibration) moves the pose's frame with it unless a `reset()` chose the frame, which then stays.

**A compass that disagrees.** Keep the part of the robot that carries the compass away from steel and from the drive motors.

- With the IMU and the wheels (a drive base's set) the gyro sees every real turn. So a compass reading beyond about 5° from the heading that appears with no turning behind it is **held** as a local disturbance.
- Such a disagreement can be a steel table leg the robot drives up to, or rebar in the floor. It can be a drive motor's field while driving, or something magnetic brought near the robot standing still, even slowly. `sources()` drops `'compass'` once it has lasted about 0.8 s.
- One within about 5°, or the part of a slow one before it passes 5°, pulls the heading through the compass's ordinary corrections. An 8° disturbance that builds up over 10 s at rest moves the heading about 6.6°. So does a drive motor's field under 5° while the robot cruises (pulled back at the next stop).
- Without the IMU (a wheel slip the wheels cannot see) or without the wheels, a disagreement lasting about 0.8 s is taken as right.

<details>
<summary>When a held disagreement is taken as right</summary>

With the IMU and the wheels, a held disagreement is taken as right, and the drive base turns the robot back to it, only:

- after a break in the gyro's record (a long pause whose readings were lost), or
- when the gyro can have made the error. The disagreement is then within the gyro's scale error and steady for 0.8 s at rest. It is also where the compass last agreed, or at a second place 20 cm on.

The scale error is 5 % of the turning since the compass last agreed within its noise (the MPU-6500's is ±3 %). A disagreement already there, held at rest, before a turn is not the turn's. The second place counts because a disturbance tied to a place changes along the way; one the robot brings while driving is gone at rest.

For the frame of the join or a `reset()`, where the compass last agreed is where the readings it was measured from were taken standing still, at one place. Readings taken driving straight are no one place.

- A robot that stood still for 0.3 s or more before it drove off, before the frame was measured, has it measured from the readings where it stood. Its next stop's are ordinary corrections.
- One that drives off at once has it measured from its next stop's, and a disturbance there - a steel table leg - goes into the frame. Let the robot stand still for a second after building the `Pose` or `reset()`, before it drives off.

So a turn in place with a gyro that reads a few % high is corrected at the next stop. After driving with the compass's reading refused (a drive motor's field reaching it), the first stop is not where it last agreed. A turn's error found there is held, the robot off its command by it, until the next stop 20 cm or more away.

</details>

**More notes**

- **A busy moment** (a long `print`, a big calculation, an I2C scan) does not lose the robot's motion. The wheels carry the travel over it: the estimator runs on the motor core and keeps stepping on the wheels every 5 ms meanwhile.
- With an `IMU` in its default DMP mode, the heading over a busy moment is the gyro's once the readings the IMU kept (up to 140 ms of them) are read. It is not the wheel difference, which a turning robot's scrubbing tyres would put into the heading (about 1° per 0.1 s pause in a fast turn). After a longer pause, or with the IMU in raw mode (`IMU.dmp(False)`, which keeps no readings), the heading over it comes from the wheels.
- **The pose's sources are read ahead of every other I2C device**, so a busy bus does not make them late. They are the IMU in DMP mode (its default), the compass, and an IMU in raw mode (`IMU.dmp(False)`) while a `Pose` reads it.
- A raw-mode IMU no `Pose` reads takes its turn with the other devices like any of them, and goes back to that when the `Pose` is closed. A raw IMU read first at its default 1000 Hz costs the program much of the board's time with many devices open (as on 0.2.59-0.2.62). `IMU.sample_rate()` lowers it. The DMP (200 Hz, with the readings kept through a busy moment) is the mode the pose is built for.
- Bench diagnostics (`_stats()`, `_bias()`, `_step()`): see [Diagnostics](API_SYSTEM.md#diagnostics).

## PID — a controller for your own loops

`evn.PID` is a controller your program builds for a loop of its own: a line follower, a speed you keep with `dc()`. It computes in C on the board (several times faster than the same loop written in Python). It never moves anything itself: `update()` returns a number, and you send it where you like (a motor's `dc()` or `run()`, the robot's `drive()`, a servo). You can read every term.

A program can build any number of them; a PID has no port and no `close()`. More in `examples/23_controllers/`; in blocks, the **Controllers** category ([blocks reference](BLOCKS.md#controllers)). Pybricks has no such class: this is EVN's own. The other controller, [ADRC](#adrc--disturbance-rejection-for-your-own-loops), takes a plant gain and a bandwidth instead of three gains and estimates what else pushes on the loop.

Units: time in **ms** (`dt`, `filter`, `dt_max`, like `wait()`); `ki` is output per unit of error per **second**, `kd` output per (unit of error per second).

**Constructor**

```python
PID(kp, ki=0, kd=0, *, filter=20, limits=None, integral_limit=None, dt_max=200)
```

| Parameter | Default | Meaning |
| :--- | :--- | :--- |
| `kp`, `ki`, `kd` | —, 0, 0 | the gains, any sign (a negative set makes a reverse-acting loop: the output falls as the measurement rises) |
| `filter` | 20 | ms: the first-order filter on the derivative (0 = none). It smooths a sensor's flicker before `kd` multiplies it |
| `limits` | `None` | the output's range: `None` / `False` (none), a number `x` (`-x..x`) or `(low, high)`. **Set it to what the actuator accepts** (`dc()`: 100; `drive()`: its turn rate): the PID stops adding up its integral there |
| `integral_limit` | `None` | the largest the I term may grow, in output units (> 0) |
| `dt_max` | 200 | ms: a measured pause longer than this is a restart (below) |

**Methods and attributes**

| Call | Does / returns |
| :--- | :--- |
| `update(setpoint, measurement, dt=None)` | one step of the loop: the output, after the limits. The board measures the time since the previous update; `dt=` (ms) gives your own interval instead |
| `reset()` | forget the state (the integral, the derivative filter, the last sample); the settings stay. The next `update()` only seeds |
| `settings()` | `(kp, ki, kd, filter, limits, integral_limit, dt_max)`, `limits` as `(low, high)` or `None` |
| `settings(...)` | the constructor's keywords: changes only what you give (`None` keeps a value, `limits=False` / `integral_limit=False` remove them). `kp`, `ki` and `kd` are checked together and set only if all are valid; then the others in the order listed, stopping at the first invalid one; the state is kept |
| `p`, `i`, `d` | the three terms of the last update, in output units (`p + i + d` is the output before the limits) |
| `output`, `error`, `saturated`, `restarted` | the last output, `setpoint - measurement`, whether the output sat on a limit, whether the last update was a restart |

All attributes are read-only.

**Example: a line follower**

```python
from evn import Motor, Direction, DriveBase, ColorSensor, PID, wait, stop_all

sensor = ColorSensor(2)                         # facing the floor, a few mm up
base = DriveBase(Motor(1, Direction.COUNTERCLOCKWISE), Motor(2), wheel_diameter=62.4, axle_track=178)
edge = 34                                       # half way between the line's and the floor's hsv().v
pid = PID(kp=1.5, ki=0.2, kd=0.08, limits=120)  # the output is a turn rate, deg/s
try:
    while True:
        base.drive(120, pid.update(edge, sensor.hsv().v))   # negate kp, ki and kd for the other edge
        wait(10)
finally:
    stop_all()
```

Print `pid.p, pid.i, pid.d` every 200 ms and watch the I term grow on a long curve; set `kd=0` and see the wobble; set `limits=40` and watch the robot lose a sharp corner while `pid.saturated` is True.

**Notes**

- **The first update after construction or `reset()` only seeds** (P acts; no derivative, no integral step), whether `dt` is given or measured: no kick at the start.
- **A pause.** A measured gap longer than `dt_max` is a restart: the PID keeps its integral and starts its derivative afresh; `restarted` is True. A given `dt` larger than `dt_max` raises `ValueError("dt exceeds dt_max")`.
- **Two restarts in a row** mean the loop itself is slower than `dt_max`: `ValueError("updates further apart than dt_max: raise dt_max")`. A loop with `wait(500)` sets `dt_max=1000` (`settings(dt_max=)` after the error works from the next call).
- Set `dt_max` well above your loop's longest pass (twice its period). A loop that sometimes takes a little more than `dt_max` and sometimes a little less restarts every other pass without an error. Its integral and derivative then do half their work.
- **Errors** raise `ValueError`. The object is unchanged, except after the slow-loop error above, which restarts it, and after `settings(...)`, which keeps what it set before the invalid value. A store to an attribute raises `AttributeError`. The `ValueError` cases:
  - `kp`, `ki`, `kd`, `filter`, `dt_max`, `integral_limit` or a limit that is NaN or infinite ("... must be a number");
  - `dt_max`, `integral_limit` or a `limits` number not positive; `filter` negative; `limits` with `low >= high`;
  - a `setpoint` or `measurement` that is NaN or infinite; a `dt` that is not a positive number of ms.
- A PID allocates nothing after construction except the values it hands back (`update()`'s output, an attribute, `settings()`) and the exception an error raises. It touches nothing on the motor core: the board's own motor control is unaffected by how many you run.

## ADRC — disturbance rejection for your own loops

`evn.ADRC` is a controller your program builds for a loop of its own: a heading hold, a speed you keep with `dc()`, a position. You give it how strongly the output moves what you measure (`b0`) and how fast the loop should settle (`wc`). It estimates everything else pushing on the loop — friction, a load, your hand — and cancels it, and lets you read that estimate (`disturbance`).

It computes in C on the board (several times faster than the same loop written in Python). It never moves anything itself: `update()` returns a number, and you send it where you like (a motor's `dc()` or `run()`, the robot's `drive()`, a servo).

A program can build any number of them; an ADRC has no port and no `close()`. More in `examples/23_controllers/`; in blocks, the **Controllers** category ([blocks reference](BLOCKS.md#controllers)). Pybricks has no such class: this is EVN's own. The other controller is [PID](#pid--a-controller-for-your-own-loops).

Units: time in **ms** (`dt`, `dt_max`, like `wait()`); `wc` / `wo` in **rad/s** (a loop settles in about 4 / `wc` seconds at order 1, 6 / `wc` at order 2).

**Constructor**

```python
ADRC(b0, wc, *, order=1, wo=None, limits=None, dt_max=200)
```

| Parameter | Default | Meaning |
| :--- | :--- | :--- |
| `b0` | — | the plant gain: how many measurement units per s (order 1) or per s² (order 2) one unit of output gives. A heading driven through `drive(speed, turn_rate)`: `b0=1`. Not 0; either sign |
| `wc` | — | the bandwidth, rad/s, > 0 |
| `order` | 1 | 1: `y' = b0 u + f` (a speed, a heading through a turn rate, a temperature); 2: `y'' = b0 u + f` (a position) |
| `wo` | `4 * wc` | the observer's bandwidth, rad/s; it follows `wc` until you set it |
| `limits` | `None` | the output's range: `None` / `False` (none), a number `x` (`-x..x`) or `(low, high)`. **Set it to what the actuator accepts** (`dc()`: 100; `drive()`: its turn rate): the observer assumes the plant saw the clamped output |
| `dt_max` | 200 | ms: a measured pause longer than this is a restart (below) |

**Methods and attributes**

| Call | Does / returns |
| :--- | :--- |
| `update(setpoint, measurement, dt=None)` | one step of the loop: the output, after the limits. The board measures the time since the previous update; `dt=` (ms) gives your own interval instead |
| `reset()` | forget the estimates (the disturbance too); the settings stay. The next `update()` only seeds |
| `settings()` | `(b0, wc, wo, order, limits, dt_max)`, `limits` as `(low, high)` or `None` |
| `settings(...)` | the constructor's keywords but `order`: changes only what you give (`None` keeps a value, `limits=False` removes them). `b0`, `wc` and `wo` are checked together and set only if all are valid; then `limits` and `dt_max`, stopping at the first invalid one; the state is kept |
| `estimate`, `rate`, `disturbance` | the observer's estimate of the measurement, of its rate (order 2; 0.0 for order 1), and of everything else pushing on the plant (`f`: friction, a load, your hand), in measurement units per s^order |
| `output`, `error`, `saturated`, `restarted` | the last output, `setpoint - measurement`, whether the output sat on a limit, whether the last update was a restart |

All attributes are read-only.

**Example: a heading hold**

```python
from evn import Motor, Direction, DriveBase, IMU, ADRC, wait, stop_all

imu = IMU(1)
base = DriveBase(Motor(1, Direction.COUNTERCLOCKWISE), Motor(2), wheel_diameter=62.4, axle_track=178)
while not imu.ready():
    wait(10)
hold = ADRC(b0=1, wc=6, limits=180)             # heading' = 1 * turn_rate + f; wo = 24 rad/s
try:
    while True:
        base.drive(0, hold.update(0, imu.heading()))   # push the robot: hold.disturbance is the push, deg/s
        wait(10)
finally:
    stop_all()
```

`wc=20` is stiff, `wc=2` is lazy; `wo` below `2 * wc` lets a push through for longer.

**Notes**

- **The first update after construction or `reset()` only seeds** (the estimate starts at the measurement), whether `dt` is given or measured: no kick at the start.
- **A pause.** A measured gap longer than `dt_max` is a restart: the ADRC re-seeds its estimate (the disturbance kept); `restarted` is True. A given `dt` larger than `dt_max` raises `ValueError("dt exceeds dt_max")`.
- **Two restarts in a row** mean the loop itself is slower than `dt_max`: `ValueError("updates further apart than dt_max: raise dt_max")`. A loop with `wait(500)` sets `dt_max=1000` (`settings(dt_max=)` after the error works from the next call).
- Set `dt_max` well above your loop's longest pass (twice its period). A loop that sometimes takes a little more than `dt_max` and sometimes a little less restarts every other pass without an error. Its observer then corrects its estimates on only half the passes (at order 2 its rate also restarts at 0 on the others).
- **Choosing the numbers.** With a loop period of `T` seconds keep `wo * T <= 1` and `wc * T <= 0.3` (at 10 ms: `wc` up to 30, `wo` up to 100). An actuator that ramps (`run()`, `drive()`) is part of your loop: keep `wc` under about a third of its ramp's speed (`DriveBase.settings(turn_acceleration=)` raises the base's); `dc()` does not ramp.
- **Errors** raise `ValueError`. The object is unchanged, except after the slow-loop error above, which restarts it, and after `settings(...)`, which keeps what it set before the invalid value. A store to an attribute raises `AttributeError`. The `ValueError` cases:
  - `b0`, `wc`, `wo`, `dt_max` or a limit that is NaN or infinite ("... must be a number"); `b0` 0;
  - `wc`, `wo`, `dt_max` or a `limits` number not positive; `limits` with `low >= high`; `order` not 1 or 2;
  - a `setpoint` or `measurement` that is NaN or infinite; a `dt` that is not a positive number of ms.
- An ADRC allocates nothing after construction except the values it hands back (`update()`'s output, an attribute, `settings()`) and the exception an error raises. It touches nothing on the motor core: the board's own motor control is unaffected by how many you run.

## Calibration records (evn.calibration)

Four things on a robot are calibrated once and remembered by the board, per port, with the date: each **motor** (`Motor.calibrate()`), the **IMU** (`IMU.calibrate()`), the **compass** (`Compass.calibrate()` … `calibrate_stop()`) and the **colour sensors** (`ColorSensor` / `GestureSensor` `calibrate_black()` / `calibrate_white()`). [Calibrating your robot](CALIBRATION.md) is the step-by-step guide (from the extension's Board view, from Python and from blocks). These module functions read and clear the stored records without opening the device:

| Call | Returns / does |
| :--- | :--- |
| `evn.calibration(port)` | the calibration motor port 1..4 runs, as a dict (below) |
| `evn.clear_calibration(port)` | forget motor port 1..4's calibration (record and running numbers): back to the motor's compiled defaults as if `calibrate()` had never run. Nothing moves; the port must be free (`OSError(EBUSY)` while a `Motor` holds it) and every motor stopped; `RuntimeError` says why a refusal changed nothing |
| `evn.imu_calibration(port)` | the stored IMU calibration of I2C port 1..16, the same dict as [`IMU.calibration()`](API_SENSORS.md#imu-calibration) |
| `evn.compass_calibration(port)` | the stored compass calibration of I2C port 1..16, the same dict as [`Compass.stored_calibration()`](API_SENSORS.md#compass-calibration) |
| `evn.color_calibration(port)` | the stored colour calibration (black / white) of I2C port 1..16, the same dict as [`ColorSensor.stored_calibration()`](API_SENSORS.md#colorsensor--colour-sensor-tcs34725) / `GestureSensor.stored_calibration()` / [`TCS3430.stored_calibration()`](API_EXTENDED.md#tcs3430--xyz-colour-and-ambient-light-sensor) (`"chip"` says whose; the TCS3430's black / white are `(X, Y, Z)`) |
| `evn.vl53l1x_calibration(port)` | the stored offset / crosstalk calibration of a VL53L1X (an extended peripheral) on I2C port 1..16, the same dict as [`VL53L1X.stored_calibration()`](API_EXTENDED.md#vl53l1x--time-of-flight-distance-sensor-up-to-4-m) |
| `evn.clock()` | the date source of every record's `stamp` ([Board](#clock-version-and-restarts)) |

`evn.calibration(port)` returns `{"port", "calibrated", "busy", "stored", "stamp", "b0", "tau_ms", "v_break_mv", "v_f_mv", "no_load_speed", "vbus_mv", "encoder_reversed", "cogging_edges", "cogging_measured", "cogging_confidence", "cogging_note", "drift", "warning", "error"}`:

- `calibrated`: a `calibrate()` result drives the port; `busy`: a `calibrate(wait=False)` is running on it; `stored`: it is in flash.
- `stamp`: seconds since 1970 UTC when it was made; 0 when the board's clock was not set then. The extension's console sets the clock at connect, so a calibration run from the Board view carries its date; a bare program's `calibrate()` does not.
- `b0` (deg/s² per V), `tau_ms`, `v_break_mv`, `v_f_mv`: what `calibrate()` returned; `no_load_speed`: deg/s at 9 V, or at the motor's rated voltage; `vbus_mv`: the pack during the calibration.
- `encoder_reversed`: `True` when the calibration found the encoder counting **against** the drive and flipped the port's decoder. The flip is stored with the record, comes back at boot, and goes when the record is cleared or the motor changed.
  - It belongs to the port's record, not to the motor. Swapping a LEGO motor onto a port whose record says *reversed* without changing the port's configuration would run it flipped. That is positive feedback, and the runaway guard, judging it as the configured motor, generally misses it.
  - So change the motor in the Board view (which clears the record) or `clear_calibration(port)` first.
- `cogging_edges`: the rotor's detent period the port runs on, in encoder edges (0 = none). It is the library motor's figure (8 on the Pololu 25D), or the period `calibrate()` measured on a custom motor.
  - Non-zero widens the endpoint band and the `done()` tolerance to half a detent pitch plus a quarter edge.
  - When the calibration's breakaway voltage is above its running friction (it is on the Pololu), non-zero also turns on the cogging feed-forward and the detent hold.
- `cogging_measured`: what the calibration's detent survey found. 0 = the rotor did not rest in detents; `None` = a record older than the survey (calibrate again), or a survey that was abandoned.
- `cogging_confidence`: how sure it was, 0–1 (how tightly the 20 rests line up at that period; `None` after a reboot, it is not stored).
- `cogging_note`: `None`, or why the measurement and the motor library disagree (the library figure is kept), or why the survey was abandoned. A survey is abandoned for a kick that did not cover its travel within a second, or a shaft that did not come to rest: no cogging assumed. A slow motor with a coarse encoder, whose kicks of 25–63 edges are long turns, ends here.
- `drift`: how much the mechanism changed while it was calibrated. The calibration runs its first pulse once more at the end. `drift` is the repeat's speed per volt over the first's, minus 1 (+0.04 = the mechanism ran 4 % faster at the end, usually because it warmed up).
  - Beyond ±3 % the record carries a `warning`: run the mechanism for a minute and calibrate again. If the warning comes back, something may have touched the shaft during the first pulse: free it and calibrate again.
  - A change that goes away again before the repeat is not seen. `None` after a power-up (it is not stored; a soft reset keeps it).
  - The pulses run in an order (low +, high −, high +, low −) that keeps a friction changing steadily during the calibration from tilting the result. Below the warning, a friction that only rises or only falls while it is measured moves the stored result by at most about 2.4 % of its speed per volt and 126 mV of `v_f_mv` (a JGA25 under a gear train). That is about as far apart as two warm calibrations.
- `warning`: what is wrong with the record, else `None`:
  - made for another motor: refused;
  - implausible for the model: applied anyway;
  - the mechanism drifted more than 3 % during the calibration: *calibrate again after a minute of running*;
  - taken under a load, kept and used: *running friction well above this motor model's*, *the four pulses disagree on the motor's response time*, *running friction far below this motor model's*.
- `error`: why the last `calibrate()` on this port failed or was refused (*no breakaway ...*, *no valid fit ...*: nothing was stored), else `None`.
