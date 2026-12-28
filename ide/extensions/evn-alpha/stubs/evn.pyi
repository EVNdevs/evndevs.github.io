"""The parts of your robot, for your program: motors, sensors, the battery, the light and the button. The program's
first line brings in the names that you use.

Example::

    from evn import Motor, wait

    arm = Motor(3)
    arm.run_angle(200, 90)  # a quarter turn
    wait(500)               # half a second

EVN ALPHA MicroPython API (autocomplete stub).

Everything a program needs is in this module:

    from evn import Motor, Port, Stop, Direction, SpeedUnit, wait, StopWatch

Ports are the EVN numbers 1..4 (`Port.A..D` are the same integers); I2C ports are 1..16,
servo ports 1..4, serial ports 1..2.

Units: angle deg, speed deg/s, acceleration deg/s^2, time ms, duty %, torque mNm, voltage mV.

Signatures follow the firmware's own bindings. A parameter written
before ``/`` is positional-only: the binding takes no keywords for it. A parameter written
after ``*`` is keyword-only.
"""
from typing import Iterator, List, Optional, Sequence, Set, Tuple, Type, Union, overload

version: str
"""The version of the board's EVN program, as text.

Example::

    import evn

    print(evn.version)
"""


class Port:
    """Port names as integers: A..D are the EVN port numbers 1..4 (M1..M4)."""
    A: int  # = 1  motor port 1 (M1)
    B: int  # = 2  motor port 2 (M2)
    C: int  # = 3  motor port 3 (M3)
    D: int  # = 4  motor port 4 (M4)


class Direction:
    """Which way a motor counts up. On most robots the left wheel's motor is built in the other way round: give that
    one ``Direction.COUNTERCLOCKWISE``, and both wheels drive forward. If the robot drives backwards, give it to the
    other motor instead.

    Example::

        from evn import Motor, Direction

        left = Motor(1, Direction.COUNTERCLOCKWISE)
        right = Motor(2)

    The positive direction of a ``Motor`` (``Motor(port, positive_direction=...)``)."""
    CLOCKWISE: int  # = 0  clockwise counts up, seen from the shaft's end (what a motor does by itself)
    COUNTERCLOCKWISE: int  # = 1  the other way counts up: for the motor that is built in the other way round. It flips angle, speed, load, duty and targets


class Stop:
    """What a motor does when its move ends. Give it as ``then=``: ``Stop.HOLD`` keeps it there, ``Stop.BRAKE`` brakes
    it, ``Stop.COAST`` lets it go.

    Example::

        from evn import Motor, Stop

        arm = Motor(3)
        arm.run_angle(200, 90, then=Stop.COAST)

    What a motor does at the end of a maneuver (the ``then=`` argument of ``run_angle()``, ``straight()`` ...)."""
    COAST: int  # = 0  let go: release the motor, and it rolls to a stop
    BRAKE: int  # = 1  brake: it stops sooner and is hard to turn, but does not go back to its place
    HOLD: int  # = 2  stay at the target and push back (what a move does when you say nothing)
    NONE: int  # = 3   no deceleration: reach the target at speed and keep running
    COAST_SMART: int  # = 4  coast, and start the next relative move from the remembered target - only while the
                      #       shaft still stands within twice the position tolerance of it (Pybricks), else from where it is;
                      #       a DriveBase with use_gyro(True) starts from where it is (its pose loop keeps the path)


class SpeedUnit:
    """Unit of every speed value a Motor or a DriveBase takes or reports (``Motor(..., speed_unit=)`` /
    ``motor.speed_unit()``, ``DriveBase(..., speed_unit=)`` / ``robot.speed_unit()``)."""
    DEG_S: int  # = 0  degrees per second (default; a DriveBase: mm/s and deg/s)
    PERCENT: int  # = 1  percent of ``full_speed()``, the no-load speed at the present battery voltage (a DriveBase: of its slower wheel's)


_Then = int
_Gears = Union[Sequence[int], Sequence[Sequence[int]], None]


class Control:
    """Per-motor controller settings (``motor.control``).

    Every method raises ``RuntimeError`` after the motor's ``close()`` ("motor closed; create a
    new Motor") and ``RuntimeError`` when the motion engine is not running. Out-of-range values
    raise ``ValueError``. Setters block until Core 1 has applied the value (at most 5 ms), so a
    getter called straight after a setter reads the new value.
    """

    scale: float
    """Motor degrees per output degree (from ``gears``). Read-only."""

    @overload
    def limits(self) -> Tuple[int, Union[int, Tuple[int, int]], int]: ...
    @overload
    # units: speed deg/s|%; acceleration deg/s^2; torque mNm (the turning force)
    def limits(self, speed: Optional[float] = None, acceleration: Union[float, Tuple[float, float], None] = None,
               torque: Optional[float] = None) -> None:
        """With no numbers it gives (speed, acceleration, torque). With names it sets them: the top ``speed`` in
        degrees a second, how much the speed may change in each second (``acceleration``), and ``torque``, the turning
        force, in mNm.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.control.limits(speed=300, acceleration=600)
            print(arm.control.limits())

        Set the speed (deg/s), acceleration (deg/s^2, or an ``(accel, decel)`` tuple) and torque (mNm) limits.

        Acceleration and deceleration are honoured independently by the profiler. The getter
        returns ``(speed, acceleration, torque)``; ``acceleration`` is a tuple when the two differ.
        Defaults (EV3 Large / Medium): speed 1000 / 1400 (or the calibrated no-load speed when higher),
        acceleration 2400 / 3000, torque 449 / 206; the NXT runs the Large's speed and acceleration, the
        JGA25-370 its no-load speed at the cap in force (about 600 on the pack, 462 at max_voltage 6000) and
        2400, the Pololu 25D 3000 and 20000, the CHR-GM16 900 and 10000, the CM22-2230 700 and 5000. A
        non-positive limit raises ``ValueError``;
        an acceleration sequence that is not two values raises ``ValueError``.
        """

    @overload
    def target_tolerances(self) -> Tuple[float, float]: ...
    @overload
    # units: speed deg/s|%; position deg
    def target_tolerances(self, speed: Optional[float] = None, position: Optional[float] = None) -> None:
        """How close to its target a move must end to be done: ``position`` in degrees, and ``speed`` in degrees a
        second. With no numbers it gives both, as (speed, position).

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.control.target_tolerances(position=3)
            print(arm.control.target_tolerances())

        The ``done()`` criterion: speed (deg/s, default 50) and position (deg, default two encoder edges and at
        least 1, or half the detent pitch plus a quarter edge on a motor whose rotor cogs - a library motor with detents, or a custom
        motor whose calibrate() measured them: 1 on a LEGO motor, 3.3 on the Pololu 25D,
        which rests in the detent nearest its target) tolerance. Both read back as the floats they were set to
        (``position=0.25`` reads 0.25; a LEGO encoder edge is 0.5 deg). A position below the controller's own
        endpoint band can leave a move that stops inside it never reporting done. On a motor that cogs, at the default
        position or a looser one, ``done()`` also takes the shaft resting in the detent the controller aims at (the one
        nearest the target): within 2.5 encoder edges of it (1.9 deg on the Pololu 25D), up to about 5.2 deg from the
        target."""

    @overload
    def stall_tolerances(self) -> Tuple[float, int]: ...
    @overload
    # units: speed deg/s|%; time ms
    def stall_tolerances(self, speed: Optional[float] = None, time: Optional[int] = None) -> None:
        """Stall detection: below ``speed`` deg/s for ``time`` ms, 0..10000 (defaults 50, 50; a soft reset
        restores them, a new ``Motor(port)`` within a boot keeps the port's values). The speed reads back as the float it was set to, the time as int ms."""

    def done(self) -> bool:
        """Same as ``Motor.done()``: the last profiled move is complete and the shaft is within ``target_tolerances()``."""
    def stalled(self) -> bool:
        """Same as ``Motor.stalled()``: at the allowed limit and not turning, for ``stall_tolerances()``."""
    @overload
    def thermal(self) -> Tuple[bool, bool, int, int, int, int]: ...
    @overload
    def thermal(self, on: bool, /) -> None:
        """An opt-in, best-effort electrothermal limit (EVN's own), off by default: ``thermal(True)`` turns it on for
        this motor, ``thermal()`` reads ``(on, derated, heat_ms, limit_ms, hold_mv, cool_ratio)``. Every ``Motor(port)``
        starts with it off; only the CM22-2230 and the Pololu 25D have figures for it (``ValueError`` on any other
        motor). An estimate, not a measurement: no thermal data exists for these motors, the board measures no motor
        current or temperature, and the figures are a seller's table (CM22) or a proxy (Pololu gives no rated
        current). On, a stall at the cap in force for 2 s derates the drive to ``hold_mv`` (1584 / 2100 mV) while the
        shaft stays stalled; the whole drive is back ``heat_ms * cool_ratio`` ms after it is freed - 56 s (CM22) / 30 s
        (25D) after a full 2 s, so squaring on a wall at full drive for over 2 s costs that wheel 56 s / 30 s.
        ``settings()`` keeps reading the program's cap; ``calibrate()`` is refused while derated. Turned back on
        before the count has cooled, a derate resumes; a stall while off is not counted. Never counted:
        ``dc()`` under 100 %, a hold or move below the cap, creeping just above the stall speed at the cap, the PID
        law."""
    def load(self, *, output: bool = False) -> int:
        """Same as ``Motor.load()``: the torque the calibrated motor does not account for, in mNm at the motor
        (positive = opposing a positive turn); ``output=True`` gives it at the output of the gears."""
    def state(self) -> Tuple[float, float, float, float, int, bool, bool]:
        """What the motor's controller works with now. First the angle it wants, then the angle and the speed it
        believes in (degrees, degrees a second), the push it works against (as a change of speed, in degrees a second
        each second) and the voltage it gives (mV). Then two for experts: is it holding, and is it helping a start.

        Example::

            from evn import Motor

            arm = Motor(3)
            wanted, angle, speed, push, mv, hold, start = arm.control.state()
            print(wanted, angle)

        ``(reference_deg, x1_deg, x2_degs, x3_degs2, applied_mv, hold, assist)``: the controller's position
        reference, the ADRC extended-state observer's position / speed / total-disturbance estimates (output
        units; ``x3`` is the unmodelled acceleration the observer is cancelling - ``load()`` is it through the
        motor's torque constant), the voltage applied last tick (mV, signed in the user's direction), and whether
        the observer is at its hold bandwidth / the breakaway assist is armed. A 1 kHz diagnostic for tuning and
        benches; live while the axis is engaged, the shaft angle otherwise. (``model.state()`` is the legacy
        Luenberger observer, not this estimator.)"""


class Model:
    """Observer (motor model) estimates (``motor.model``). ``RuntimeError`` after ``close()``."""

    def state(self) -> Tuple[float, float, float, bool]:
        """``(angle deg, speed deg/s, current mA, stalled)`` as estimated by the observer. The angle is the
        estimate for the observer's next 5 ms step: while the shaft turns it runs on average speed x 3 ms ahead
        of ``angle()``."""

    @overload
    def settings(self) -> Tuple[int, int, int, int, int, int, int, int]: ...
    @overload
    def settings(self, values: Sequence[int], /) -> None:
        """Observer settings in firmware units; only the first four can be written (the four gain
        constants must be passed back unchanged or ``ValueError`` is raised). Debug use."""


class Motor:
    """An EV3/NXT motor, or another that EVN knows, on motor port 1 to 4. Angles are in degrees (360 is one turn),
    speeds in degrees a second.

    Example::

        from evn import Motor

        arm = Motor(3)
        arm.run_angle(200, 90)  # a quarter turn
        print(arm.angle())

    An EV3/NXT motor on EVN port ``port`` (1..4). ``Port.A..D`` are the same numbers.

    The motor model (EV3 Large / EV3 Medium / NXT / JGA25-370 6V 77RPM / Pololu 25D 9.7:1 HP 12V / CHR-GM16-030PA 9V 1:63 /
    CM22-2230 12V 1:49, or a custom motor) is the one the port was configured for
    (``evn.configure_motor()`` / the extension's Board view, stored on the board), else the one its stored
    calibration was made for, else the firmware's fallback table; ``model=`` names a standard one for this
    session (below). A custom motor's no-load speed is its speed limit and 100 %, its rated voltage its cap.
    A second ``Motor(port)`` while an older object holds the port takes the port over: the axis coasts, a
    ``calibrate(wait=False)`` the older object started there stops, a ``DriveBase`` it is a wheel of closes (its
    Pose with it), and every call on the older object raises ``RuntimeError("Motor(n) was replaced by a newer
    Motor(n)")`` while its ``close()`` does nothing - so a re-run cell simply works. The new object starts as it
    would after a ``close()`` of the older one. A port outside 1..4 raises ``ValueError``. Every call after
    ``close()`` raises ``RuntimeError("motor closed; create a new Motor")``.

    Runaway guard: a motor whose encoder counts against its drive (a JGA25 or Pololu 25D on the EVN cable
    before ``calibrate()`` flipped it) runs away under any closed-loop command. The motion engine coasts it
    once the drive has sat at the motor's full voltage with the shaft turning against it for 192 ms at 0.75
    of its free speed or more, not slowing down; the waiting call, or else the next motion command on the
    port (``run*``, ``dc``, ``hold``, ``track_target``, a DriveBase command), raises ``RuntimeError("Motor(n)
    ran against its own drive at full voltage (its encoder counts backwards?) and was coasted: run
    calibrate() with the shaft free")`` once. ``stop()`` / ``brake()`` never raise it, ``calibrate()`` clears
    it. Under a lower voltage cap (``duty_limit``, ``settings(max_voltage=)``) the guard stands aside. It
    judges the speed as the port's configured motor's: a different motor plugged in without telling the
    gear (a LEGO motor on a port whose record says reversed) is generally not caught.
    """

    control: Control
    """The motor's limits: its top speed, how fast it speeds up, and how close to its target counts as done.

    Example::

        from evn import Motor

        arm = Motor(3)
        arm.control.limits(speed=300)  # never faster than 300 degrees a second

    The controller settings of this motor: ``motor.control.limits()``, ``target_tolerances()``, ``stall_tolerances()``, ``state()`` ... (see ``Control``)."""
    model: Model
    """The observer (motor model) estimates of this motor (see ``Model``)."""

    # units: profile deg (how close to its target counts as done)
    def __init__(self, port: int, positive_direction: int = Direction.CLOCKWISE, gears: _Gears = None,
                 reset_angle: bool = True, profile: Optional[float] = None, speed_unit: int = SpeedUnit.DEG_S,
                 *, model: Optional[str] = None) -> None:
        """``positive_direction``: which way counts up. ``gears=[12, 36]``: the teeth from the motor to the arm, and
        every angle and speed is then the arm's. ``reset_angle=False`` goes on from the old count; without it the
        angle starts at 0. ``model``: the motor's name, when it is not the one the board was set to.

        ``gears``: ``[12, 36]`` or ``[[12, 36], [20, 16, 40]]``; values are then in output degrees.
        ``reset_angle=True`` zeroes ``angle()`` at construction, and again at each program run from the user
        button for a Motor an imported module keeps (``False`` keeps the count). ``profile``: position tolerance (deg)
        for ``done()``, must be positive; by default two encoder edges and at least 1 deg, or half the detent
        pitch plus a quarter edge on a motor whose rotor cogs (1 deg on a LEGO motor, 3.3 deg on the Pololu 25D, which rests in the
        detent nearest its target). ``speed_unit=SpeedUnit.PERCENT`` makes every speed a
        percentage of ``full_speed()``.

        ``model``: the motor on the port, ``"EV3 Large"``, ``"EV3 Medium"``, ``"NXT"``,
        ``"JGA25-370 6V 77RPM"``, ``"Pololu 25D 9.7:1 HP 12V"``, ``"CHR-GM16-030PA 9V 1:63"`` or ``"CM22-2230 12V 1:49"``
        (``"large"``, ``"medium"``, ``"nxt"``, ``"jga25"``, ``"pololu25d_9_7"``, ``"chr16_63"``, ``"cm22_49"`` also work; the JGA25 is a 6 V
        gearmotor, 3432 counts per revolution, not capped - ``settings(max_voltage=6000)`` holds it to its rating; the Pololu 25D is a 12 V high-power
        gearmotor, 9.7:1, 464.64 counts per revolution, EV3 Medium control class; the CHR-GM16 is a 16 mm 9 V
        gearmotor, 1:63, 1764 counts per revolution, not capped (9 V is above the 2S pack),
        EV3 Large control class; the CM22-2230 is a 22 mm 12 V planetary gearmotor, 1:49, 3136 counts per
        revolution, not capped (12 V is above the pack), EV3 Large control class). Every gain and limit starts from the model's compiled
        defaults; ``calibrate()`` refines them for this motor and stores the result with the model.
        ``None`` keeps the motor the port runs: the one it was configured for (``evn.configure_motor()`` or
        the Board view's gear, stored on the board), else the one its stored calibration was made for, else
        the firmware's fallback table (EV3 Large on ports 1-2, EV3 Medium on 3-4). Naming another model
        switches the port to that model's defaults until the next reboot and prints a WARNING that its stored calibration
        (made for the other model) is not applied until ``calibrate()`` runs again. ``ValueError`` for
        an unknown name; ``RuntimeError`` if the port is moving.

        A soft reset (Ctrl-D) returns every port's ``control.stall_tolerances()`` and ``model.settings()`` to the
        defaults; the port's ``calibrate()`` record and the motor model are kept. Within a boot (later button runs included) a new ``Motor(port)`` keeps what the
        port was set to (a module that set up the motor keeps its setup); the limits, tolerances and ``settings()``
        start from its arguments.
        """

    # measuring
    def angle(self) -> int:
        """How far the shaft has turned, in whole degrees. 360 is one turn, and it goes on counting after that. It is
        0 where the program made the motor, or where you called ``reset_angle()``.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.run_angle(200, 90)
            print(arm.angle())  # about 90

        Angle in degrees (64-bit, never wraps)."""
    # units: angle deg
    def reset_angle(self, angle: Optional[float] = None, /) -> None:
        """Make the place where the shaft is now read 0, or the ``angle`` you give, in degrees. The motor does not
        move.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.reset_angle()
            print(arm.angle())  # 0

        Make the current position read ``angle``; with no argument (or ``None``) it becomes the 0 reference."""
    def speed(self) -> int:
        """How fast the shaft turns now, in degrees a second: 360 is one turn a second. Below 0 it turns the other
        way.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(500)
            print(arm.speed())  # about 200
            arm.stop()

        Speed in deg/s (the controller's own estimate). Pybricks' ``window`` argument is not
        offered: ``speed(100)`` raises ``TypeError``."""
    def load(self, *, output: bool = False) -> int:
        """How hard something works against the motor now, in mNm (a thousandth of a newton metre). Above 0 it works
        against a turn that counts up.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(500)
            print(arm.load())
            arm.stop()

        Load torque in mNm, at the motor (as ``control.limits()[2]`` and the torque limit): the controller's
        disturbance estimate, the torque the CALIBRATED motor does not account for (its own friction as
        calibrated is not load). ``output=True`` gives it at the output of the gears (x the ratio). Positive =
        a torque opposing a positive turn, whichever way the shaft turns; in a hold it is the holding voltage
        as torque. A motor calibrated with its mechanism attached reads about zero driving that mechanism and
        shows only what is added; what remains is the calibrated line's error at that speed (a JGA25 under a
        gear train calibrated cold: -25 mNm at 100 deg/s, -7 at 400, mirrored the other way; calibrated warm,
        within a few mNm)."""
    def stalled(self) -> bool:
        """``True`` while the motor pushes as hard as it may and the shaft still does not turn: something holds it.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(500)
            if arm.stalled():
                print("something is in the way")
            arm.stop()

        True when the motor is pushing as hard as it is allowed to and the shaft still does not turn, for
        ``control.stall_tolerances()`` (Pybricks meaning): the applied voltage at the cap in force
        (``settings(max_voltage)``, or the ``duty_limit`` of ``run_until_stalled``), the speed below the stall
        speed and the load estimate absorbing the push. Works on any calibrated motor, also during ``dc()``
        (at full duty). A hold pushed to its limit by a load reads stalled too."""
    def done(self) -> bool:
        """``True`` when the last move has ended. Ask it after a move with ``wait=False``, which lets the program go
        on meanwhile.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run_angle(200, 90, wait=False)
            while not arm.done():
                wait(10)

        True when the last profiled move is complete and the shaft is within the target tolerances (on a motor that
        cogs, or resting in the detent the controller aims at: ``control.target_tolerances()``)."""

    # stopping
    def stop(self) -> None:
        """Let the motor go. It rolls to a stop, and then you can turn it by hand.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(1000)
            arm.stop()

        Coast (release the motor). Returns once the motor has taken the command (at most 2 ms), so a file
        write straight after it is not refused."""
    def brake(self) -> None:
        """Stop by braking. The motor stops sooner than with ``stop()`` and is hard to turn, but it does not go back
        to its place when something pushes it.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(1000)
            arm.brake()
            wait(3000)  # try to turn it

        Passive brake. Returns once the motor has taken it (at most 2 ms), as ``stop()``."""
    def hold(self) -> None:
        """Stop and hold this angle: when something pushes the shaft, the motor pushes back. It lets go at ``stop()``
        or at the program's end.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(1000)
            arm.hold()
            wait(3000)  # try to turn it

        Actively hold the current angle. A load the motor was already holding once settled (an arm's weight)
        stays compensated, so the shaft does not sag; an arm close to the motor's breakaway is held with a push
        just beyond it, which draws current. The motor cannot feel a load taken off while it holds (a weight
        lifted, an arm lowered onto a rest): it keeps the push, the next command starts with it, and a push beyond
        the breakaway turns the freed shaft until the motor catches up. Use ``stop()`` when the motor need not
        hold; a ``DriveBase``'s wheels start each command afresh."""

    # running
    # units: speed deg/s|%
    def run(self, speed: float, /) -> None:
        """Turn at ``speed`` degrees a second until the next command: 360 is one turn a second. The program goes on at
        once. A speed below 0 turns the other way.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(1000)
            arm.stop()

        Run at ``speed`` deg/s until the next command (ramped at the acceleration limit)."""
    # units: duty % (of full power)
    def dc(self, duty: float, /) -> None:
        """Push the motor with ``duty`` % of its full power, from -100 to 100, until the next command. It holds no
        speed: a load slows it down.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.dc(50)
            wait(1000)
            arm.stop()

        Open-loop duty cycle, clamped to -100..100 %."""
    # units: speed deg/s|%; time ms (1000 ms is 1 second)
    def run_time(self, speed: float, time: float, then: _Then = Stop.HOLD, wait: bool = True) -> None:
        """Turn at ``speed`` degrees a second for ``time`` milliseconds, then stop and hold: 1000 is one second.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.run_time(200, 1000)  # for one second

        Run at ``speed`` for ``time`` ms, then ``then``: the maneuver takes ``time`` (Pybricks). The distance is
        what a trapezoid of ``speed`` covers in ``time`` at the speed and acceleration the controller will actually
        allow at the present pack voltage, so a limit shortens the distance, never the duration; ``speed`` 0 is a
        timed hold of the measured angle (``done()`` stays False until ``time`` has passed). With
        ``then=Stop.NONE`` the motor is at ``speed`` when ``time`` is up and keeps running (``speed`` 0: it keeps
        holding). ``time`` is 0 to 2147483647 ms (24.8 days); a negative or longer ``time`` raises ``ValueError``. The exact bound holds for an
        int; a float ``time`` is exact only below about 2147483520 (this port's floats are 32-bit, so 2147483647.0
        rounds to 2147483648 and is refused - the message says so)."""
    # units: speed deg/s|%; rotation_angle deg (how far to turn: 360 is one turn)
    def run_angle(self, speed: float, rotation_angle: float, then: _Then = Stop.HOLD, wait: bool = True) -> None:
        """Turn by ``rotation_angle`` degrees at ``speed`` degrees a second, then stop and hold there: 360 is one
        turn. An angle below 0 turns the other way. With ``wait=False`` the program goes on at once.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.run_angle(200, 90)   # a quarter turn
            arm.run_angle(200, -90)  # and back

        Turn by ``rotation_angle`` degrees at ``speed``. Counts from the aim the motor is holding after a
        completed position command (Pybricks: the reference while actively controlled), so chained relative
        moves are exact - ten ``run_angle(200, 90)`` are 900 degrees - and from the measured angle after a
        coast, a brake, a stall or a shaft forced more than 45 degrees off its hold. A ``Stop.COAST_SMART``
        aim counts the same way for a coasting shaft. A negative speed reverses."""
    # units: speed deg/s|%; target_angle deg (where to stop, on the count angle() gives)
    def run_target(self, speed: float, target_angle: float, then: _Then = Stop.HOLD, wait: bool = True) -> None:
        """Turn until ``angle()`` reads ``target_angle`` degrees, then stop and hold there. ``speed`` is in degrees a
        second; the target decides which way it turns.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.run_target(200, 90)  # to 90 degrees
            arm.run_target(200, 0)   # back to where it started

        Turn to the absolute ``target_angle`` at ``speed`` (the sign of ``speed`` is ignored)."""
    # units: speed deg/s|%; duty_limit % (of full power: how hard it pushes)
    def run_until_stalled(self, speed: float, then: _Then = Stop.COAST, duty_limit: Optional[float] = None) -> int:
        """Turn at ``speed`` degrees a second until something stops the shaft, then let go, and give the angle
        reached, in degrees. ``duty_limit`` is how hard it pushes, in % of full power. With nothing in the way it goes
        on turning.

        Example::

            from evn import Motor

            claw = Motor(4)
            # until the claw closes on something
            closed = claw.run_until_stalled(200, duty_limit=30)
            print(closed)

        Run until the motor stalls (``stalled()`` after the first 150 ms); returns the angle reached.
        ``then=Stop.NONE`` raises ``ValueError`` (the motor cannot keep running after the stall, as in Pybricks).

        **``duty_limit`` IS the stall force** (% of ``settings()`` max_voltage): the motor pushes up to that
        cap against the obstruction before the stall is reported, and without one it pushes with the whole
        pack (an EV3 Large gripper closes hard: pass ``duty_limit=30`` or so for a gentle grip). An unloaded
        shaft creeps instead of stalling, so this does not return without a real obstruction (Ctrl-C aborts);
        a ``duty_limit`` below the motor's breakaway returns at once, where it stands. ``then`` outside
        ``Stop``, or ``Stop.NONE`` (the motor cannot keep running after the stall, as in Pybricks), raises
        ``ValueError``.
        """
    # units: target_angle deg
    def track_target(self, target_angle: float, /) -> None:
        """Go to ``target_angle`` degrees as fast as it can, and let the program go on at once. Call it again and
        again to follow a target that moves.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            for angle in range(0, 90, 2):
                arm.track_target(angle)
                wait(10)

        Unprofiled position servo: jump the reference straight to ``target_angle``."""

    # speed unit
    @overload
    def speed_unit(self) -> int: ...
    @overload
    def speed_unit(self, unit: int, /) -> None:
        """``SpeedUnit.DEG_S`` or ``SpeedUnit.PERCENT`` for every speed argument and result of this motor
        (run*, speed(), control.limits speed, target/stall speed tolerances). Accelerations stay deg/s^2,
        dc() stays % duty. Any other value raises ``ValueError``."""
    @overload
    def full_speed(self) -> int: ...
    @overload
    # units: deg_s deg/s
    def full_speed(self, deg_s: float, /) -> None:
        """The fastest the motor can turn with nothing on it, in degrees a second, with the battery as it is now.

        Example::

            from evn import Motor

            arm = Motor(3)
            print(arm.full_speed())

        What 100 % means, in deg/s, at the present battery voltage: the no-load speed measured by
        ``calibrate()`` (stored in flash per port), or until then the motor model's rated no-load speed
        (EV3 Large 1050, EV3 Medium 1560, NXT 1020 deg/s at 9 V; JGA25 462 deg/s at its 6 V rating; Pololu 6000 deg/s at 12 V; CHR-GM16 1290 deg/s at 9 V;
        CM22-2230 1110 deg/s at 12 V) scaled
        by the voltage the motor sees (the pack, or its cap).
        Setting it stores deg/s per volt, so it keeps tracking the battery; a non-positive value raises
        ``ValueError``."""
    @overload
    def calibrate(self) -> Tuple[int, int, int, int]: ...
    @overload
    def calibrate(self, wait: bool = True) -> Optional[Tuple[int, int, int, int]]:
        """Let the board measure this motor. It takes about 13 seconds, and the shaft turns up to a turn and a half
        each way, so it must be free to turn. The board keeps the result for this motor port: do it once for each
        port, and again when you put another motor on it.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.calibrate()

        Self-calibration of this port (about 12-13 s; a breakaway that has to be re-measured adds
        about 0.8 s each time, at most four times; the Board view waits up to 75 s, above the theoretical bound
        with every internal timeout hit, about 74 s - every calibration seen on the bench is under 15 s; one port drives at a time, so several ports take about the sum; the shaft must be free to turn, it moves up to about a
        turn and a half each way and ends near where it started). Returns (b0 in deg/s^2 per volt, time constant in ms,
        breakaway voltage in mV, kinetic friction voltage in mV); the result is stored in flash, loaded at
        every boot, and sets this port's ``full_speed()``. Re-run after swapping the motor.
        ``wait=False`` starts it and returns None; a later ``calibrate()`` on the same port joins it and
        returns the result, so several ports can calibrate together - and once that run has finished, the
        next ``calibrate()`` returns its result at once instead of measuring again. A command that moves,
        holds or stops the motor (or its DriveBase, ``close()``, a take-over, ``evn.stop_all()``) drops it;
        reads and settings do not - after a drop, ``calibrate()`` measures afresh. One stored record per port.
        ``RuntimeError`` only when no controller could run on what was measured - nothing is applied or stored
        and the port keeps its previous calibration: no breakaway (at 0.80 duty, the high pulse or the ramp's
        top), "no valid fit: the four pulses disagree on the motor's response time, no three within 2x", a pulse
        with no fit under 20 deg/s ("positive pulse fit failed"), "no response", "fit out of range", "high
        pulse not faster than low pulse". A wheel, an arm or a gear train may stay on: a load is measured with
        the motor and the record is kept and used, with a warning - "running friction well above this motor model's"
        (the load is in the numbers, ``full_speed()`` is lower: calibrate again when it changes; a light load
        draws no note, and an NXT, a custom motor or a port nobody set have no line; naming the port's default
        on an unconfigured board does not set it, nor the model it took from its record at a power-up),
        "the four pulses disagree on the motor's response time" (the slowest over 3x the fastest,
        or one fit none, three agreeing within 2x: something rubbed or caught, or a mechanism has play; the
        response time from those three, the rest from all four, so b0 may be off; a first pulse that alone disagrees takes the time constant of the
        calibration's repeat of it instead, and its speed from the second half of its own record, without a
        note), or "running friction far below this motor model's" (a port set to a CHR-GM16 or an EV3 Medium,
        whose result otherwise looks like that motor: a load grows with the speed - a fan -, something rubbed
        or caught, or the port is set to another motor; not applied when the repeat lent the first pulse its
        time constant). One of these, then the band's and the drift's, joined by "Also:" (a spread note leaves
        a load out); the text lasts until the next power-up. Any other
        warning (outside the range the port's motor model is known for, "... is not plausible for this motor
        model" - stored and used; or the drift check: the mechanism ran more than 3 % faster or slower at the
        end than at the start - calibrate again after a minute of running; or one note naming both) prints
        ``WARNING: Motor(n): ...`` once (``evn.calibration(port)["warning"]`` holds it). The
        calibration also measures the port's encoder phase tables
        (the four quadrature phase widths, one table per direction of turning: a Hall sensor's edges sit
        at slightly different angles each way) and installs and stores them with the record, which is
        what keeps ``speed()``, ``Pose.velocity()`` and the position between two encoder steps exact
        (``evn.calibration(port)["calibrated"]`` / ``["stored"]`` say the record they belong to is in force
        and in flash). It ends with a detent survey (20 short kicks, the shaft resting after each):
        a motor whose rotor cogs (magnetic detents, like the Pololu 25D's every 8 encoder edges) always comes
        to rest in a detent, so the rests line up with the detent period, and the calibration measures that
        period. A custom motor that cogs then gets what a library motor with detents has: the cogging
        feed-forward (amplitude = breakaway minus running friction) and the detent rest at the end of a move
        (half a detent pitch plus a quarter edge of tolerance); a library motor keeps its library figure and the measurement only
        checks it. ``evn.calibration(port)["cogging_edges"]`` says what the port runs on. On a port with the
        cogging feed-forward the waiting call returns once the coasted shaft has rested 0.3 s after the
        calibration (the feed-forward's detent phase is taken from that rest; at most 0.6 s more), so the
        first move after it runs with the feed-forward.
        The waiting call returns once the record is in flash (at once or up to about 0.15 s after the run; ``["stored"]`` is
        then True), so the board may be switched off straight after it - not during it: power lost during the
        write loses the stored records of all four ports. The firmware never writes the flash while a motor
        drives: with another motor running, the call returns 0.25 s after the run with the result in force,
        prints ``WARNING: Motor(n): calibration in force, not stored yet: ...`` and the record is written once
        every motor has stopped (``evn.calibration(port)["stored"]`` turns True). While another port's
        calibration still runs (``wait=False``), its last waiting ``calibrate()`` stores both."""

    # settings
    @overload
    def settings(self) -> Tuple[int, int]: ...
    @overload
    # units: max_voltage mV (1000 mV is 1 volt); stall_timeout ms
    def settings(self, max_voltage: Optional[float] = None, *, stall_timeout: Optional[float] = None) -> None:
        """With no numbers: how hard the motor may push (``max_voltage``, in mV) and how long a blocked move waits
        before the program goes on (``stall_timeout``, in ms). With names it sets them.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.settings(max_voltage=5000)  # a gentler motor
            print(arm.settings())

        ``(max_voltage mV, stall_timeout ms)``. ``max_voltage``: the voltage cap, 0..12000 (default 9000, above any
        2S pack, so no effect until lowered). ``stall_timeout`` (default 1000): a ``wait=True`` move returns once
        the motor has been stalled this long - the hold keeps pushing, ``stalled()`` is True and the program goes
        on instead of hanging on a gripper closed on a brick (an industrial drive's following-error fault; ROS
        actions time out); 0 waits forever as Pybricks does. A ``DriveBase`` wait uses the shorter of its two
        wheels' timeouts."""
    def close(self) -> None:
        """Coast, free the port, and return once the coast has landed (a file write next is not refused).
        Every later call raises ``RuntimeError``. On an object a newer ``Motor(port)`` took the port over
        from, nothing (the port is the newer one's)."""
    def __enter__(self) -> "Motor": ...
    def __exit__(self, *args: object) -> None: ...



class DriveBase:
    """Two motors that drive the robot together. ``wheel_diameter`` is how wide a wheel is, ``axle_track`` the
    distance between the two wheels, both in mm. Then it drives in mm and turns in degrees.

    Example::

        from evn import Motor, DriveBase, Direction

        left = Motor(1, Direction.COUNTERCLOCKWISE)
        right = Motor(2)
        robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
        robot.straight(200)
        robot.turn(90)

    Two ``Motor`` objects driven as a differential drive, the Pybricks ``robotics.DriveBase`` API.

    ``DriveBase(left_motor, right_motor, wheel_diameter, axle_track, *, imu=None, compass=None, declination=None,
    pose=None, speed_unit=SpeedUnit.DEG_S)``: the wheel diameter and the axle track in mm. A motor's forward direction is its ``positive_direction`` (a mirrored left motor:
    ``Motor(1, Direction.COUNTERCLOCKWISE)``); its ``gears=`` make the values wheel degrees. Units: mm, mm/s,
    mm/s^2 for distances, degrees, deg/s, deg/s^2 for the heading; a positive angle is a clockwise turn seen
    from above (the ``Pose`` / compass convention). The axle track that matters is the effective one between
    the two contact patches (measure it with one ``turn(360)`` against a floor mark). ``wheel_diameter`` may be
    the pair ``(left, right)``, each wheel's rolling diameter, at most a tenth apart: the base runs on their mean
    (``distance()``, the Pose it builds) and turns each wheel by its own, so a straight is straight with the gyro
    off; one number is both wheels.

    Each maneuver is two profiled moves on one time base: the wheel with the longer travel gets the
    maneuver's speed and acceleration, the other the same numbers scaled by the ratio of the travels, both
    started on the same 1 kHz tick, so the wheels stay proportional and a straight is straight. The two
    keep one clock: when a wheel is held back (blocked, or loaded more than it can drive) its move waits and
    the other wheel's waits with it, so the robot pauses on its path instead of turning about the held wheel
    (``drive()`` too). A direct ``Motor`` command on one wheel while a maneuver is in
    force coasts the other wheel (Pybricks).
    A motor that already belongs to a DriveBase is taken over (that base is closed), so re-running the
    ``DriveBase(...)`` line with the same ``Motor`` objects works, and so does a whole re-run cell: a new
    ``Motor(port)`` on a wheel's port closes the base the old Motor belonged to (its next call raises
    ``RuntimeError("drive base closed: Motor(n) was replaced by a newer Motor(n); create a new DriveBase")``).
    ``ValueError`` for a motor used twice or a geometry outside 1..1000 / 1..2000 mm; ``RuntimeError`` after
    ``close()``.

    **The base's pose.** ``imu=`` / ``compass=`` (the I2C ports 1..16 of existing ``IMU`` / ``Compass`` objects)
    make the base build and own an ``evn.Pose`` from its own geometry: the two motor ports, ``wheel_diameter``,
    ``axle_track``, each motor's ``positive_direction`` (no ``reverse_left`` to type) and the motors' gears as the
    gear ratio, so the geometry is typed once. ``declination=`` (degrees, east positive) goes with ``compass=``.
    ``pose=`` adopts a ``Pose`` the program built instead, after checking it was built on the same physics (the
    same two ports as left and right, ``reverse_left`` / ``reverse_right`` matching the motors' directions, the
    gear ratio equal to the motors' gears, the wheel diameter and axle track equal to the base's). ``robot.pose``
    is that ``Pose`` (or ``None``); the base holds it, so it is never collected under the loop. ``close()``
    closes a Pose the base built, never one the program built and gave it; a Pose an old base built and handed
    over (``pose=old.pose``) comes with its ownership, so the new base's ``close()`` closes it. The geometry has
    one home, the base: a measured axle track goes into ``DriveBase(..., axle_track=t_eff, imu=3)`` (rebuild the
    base; it builds its Pose from it), never into ``robot.pose.settings()``. Errors: ``OSError`` when no ``IMU`` / ``Compass``
    object is on that port or another ``Pose`` is already running (pass it as ``pose=``, or ``close()`` it);
    ``ValueError`` for a port outside 1..16, ``declination=`` without ``compass=`` or outside -180..180, two wheels with different
    gears, ``pose=`` together with ``imu=`` / ``compass=`` / ``declination=``, a closed ``pose=`` or one whose
    geometry differs (the message names what); ``TypeError`` when ``pose=`` is not an ``evn.Pose``. Everything
    is checked before an old base on the same wheels is closed.

    **Closing the loop over the pose** (``use_gyro(True)``, Pybricks' name): with a ``Pose`` on the base (built
    from ``imu=`` / ``compass=``, given as ``pose=``, or adopted by ``use_gyro``), every maneuver is trimmed at the pose rate (100 Hz with the IMU, every second
    DMP packet; 200 Hz on the wheels alone) so the ROBOT - not just the wheels -
    follows the path the program asked for: the base keeps the pose an ideal robot would have (integrated from
    the wheel references, anchored at ``reset()`` and at the first maneuver after a stop, continuous across
    chained maneuvers) and corrects the body-frame error with the RAMSETE law, so scrub on a turn, a dragged
    cable and the gyro's drift are taken out as they happen instead of adding up over minutes. ``done()`` then
    also waits for the pose to settle inside ``follower()`` tolerances. What it cannot fix is what the pose
    cannot see: a translation the encoders do not turn for (a robot pushed sideways while turning in place)
    goes uncorrected until an outside reference (a wall, a line) resets the pose.

    **Speeds in percent** (``speed_unit=SpeedUnit.PERCENT``, as a
    ``Motor``'s). ``drive(speed, steering)`` then takes both in %, LEGO's move steering: the
    faster wheel at ``speed`` % of the robot's full speed, the slower at ``speed * (1 - 2 * |steering| / 100)`` (0
    straight, 50 pivots on the inner wheel, 100 spins in place, at any speed). 100 % is the SLOWER wheel's
    ``Motor.full_speed()`` at the present battery voltage, so both wheels can reach it and a mismatched pair drives
    straight at steering 0. Every other speed of the base is a % too: ``settings()``' straight speed (100 % =
    that full speed along the path, ``full * pi * wheel_diameter / 360`` mm/s) and turn rate (100 % = a spin with
    both wheels at full speed, ``full * wheel_diameter / axle_track`` deg/s), ``state()``'s two speeds and
    ``follower()``'s ``correction_speed`` / ``correction_rate`` (the same two) and ``trim_slew`` (% of a wheel's).
    So ``drive(100, 0)`` asks for 100 % straight speed, and at steady state ``drive(s, t)`` reads ``state()`` speeds
    ``(s * (1 - |t| / 100), s * t / 100)`` - below the top of the range, which ``drive()``'s authority cap holds at
    what both motors can drive under control at the present battery, the two wheels scaled together (the same
    path, slower): on two calibrated EV3 Mediums at 7.4 V ``drive(100, t)`` drives at about 87 % of full speed for
    every t (measured), so ``drive(90, t)`` to ``drive(100, t)`` drive alike. Accelerations stay mm/s^2 / deg/s^2, distances and angles mm / deg.
    A speed set through ``settings()`` / ``follower()`` is kept in mm/s and deg/s from the call (a straight keeps
    its pace as the battery runs down) and read back in % of the present full speed, as a ``Motor``'s
    ``control.limits()``; a ``drive()`` keeps the wheel speeds of its call. The unit belongs to the object, as a
    ``Motor``'s: set on construction or by ``speed_unit()``; switching converts nothing."""
    pose: Optional["Pose"]
    """Where the robot believes it is on the floor (a ``Pose``: its place and which way it faces). It is ``None`` for
    a robot made without ``imu=``, ``compass=`` or ``pose=``.

    Example::

        from evn import Motor, DriveBase, Direction

        left = Motor(1, Direction.COUNTERCLOCKWISE)
        right = Motor(2)
        robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
        print(robot.pose)  # None: this one has no IMU

    The base's ``Pose`` (read-only): the one it built from ``imu=`` / ``compass=``, was given as ``pose=`` or
    adopted at ``use_gyro(True)``, or ``None`` when the base has no pose (wheel-space maneuvers only)."""
    # units: wheel_diameter mm (across one wheel); axle_track mm (between the two wheels, middle to middle)
    # units: declination deg
    def __init__(self, left_motor: Motor, right_motor: Motor, wheel_diameter: Union[float, Tuple[float, float]],
                 axle_track: float, *,
                 imu: Optional[int] = None, compass: Optional[int] = None, declination: Optional[float] = None,
                 pose: Optional["Pose"] = None, speed_unit: int = SpeedUnit.DEG_S) -> None: ...
    # units: distance mm (below 0: backwards)
    def straight(self, distance: float, then: int = Stop.HOLD, wait: bool = True) -> None:
        """Drive straight for ``distance`` mm, then stop and hold: 100 mm is 10 cm. A distance below 0 drives
        backwards. With ``wait=False`` the program goes on at once.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.straight(200)   # 20 cm forward
            robot.straight(-200)  # and back

        Drive straight ``distance`` mm (negative = backwards), then hold / coast / brake. ``then=Stop.NONE``
        raises ``ValueError`` (use ``drive()``); ``Stop.COAST_SMART`` counts the next relative move from this
        move's aim (with ``use_gyro(True)`` from where the wheels are, as after ``Stop.COAST``: the pose loop keeps
        the path). ``wait=False`` returns at once; poll ``done()``."""
    # units: angle deg (above 0: to the right)
    def turn(self, angle: float, then: int = Stop.HOLD, wait: bool = True) -> None:
        """Turn on the spot by ``angle`` degrees, then stop and hold: 90 is a square corner. Above 0 it turns to the
        right, below 0 to the left.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.turn(90)   # to the right
            robot.turn(-90)  # and back

        Turn in place by ``angle`` degrees, clockwise positive."""
    # units: radius mm (of the circle it drives on); angle deg (how much of the circle: 360 is all of it)
    def curve(self, radius: float, angle: float, then: int = Stop.HOLD, wait: bool = True) -> None:
        """Drive part of a circle: ``radius`` is the circle's, in mm, and ``angle`` how much of it, in degrees. An
        angle below 0 curves to the left; a radius below 0 drives backwards.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.curve(150, 90)  # a quarter of a circle, to the right

        Drive an arc of ``|radius|`` mm through ``|angle|`` degrees, the Pybricks ``curve()`` convention: the
        angle's sign picks the side of the circle (positive = clockwise, to the right), the radius's sign the
        direction of travel (negative = backwards), so ``curve(-r, a)`` retraces ``curve(r, a)``.
        ``radius = axle_track / 2`` pivots on one wheel. See ``arc()`` for the other convention."""
    # units: radius mm (of the circle it drives on); distance mm; angle deg (how much of the circle: 360 is all of it)
    def arc(self, radius: float, distance: Optional[float] = None, angle: Optional[float] = None,
            then: int = Stop.HOLD, wait: bool = True) -> None:
        """Drive along a circle of ``radius`` mm: to the right, or to the left with a radius below 0. Say how far in
        one of two ways: ``distance`` in mm along the circle, or ``angle`` in degrees.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.arc(150, angle=90)  # a quarter of a circle, to the right

        Drive along a circle of ``|radius|`` mm to the right (positive radius) or left (negative) for
        ``distance`` mm of path or ``angle`` degrees of heading (exactly one of the two); a negative value drives
        backwards. Pybricks ``arc()``."""
    @overload
    # units: speed mm/s|%; turn_rate deg/s|% (above 0: to the right)
    def drive(self, speed: float, turn_rate: float) -> None:
        """Drive at ``speed`` mm a second and turn at ``turn_rate`` degrees a second (above 0: to the right), until
        the next command. The program goes on at once, so a loop can call it again and again to steer.

        Example::

            from evn import Motor, DriveBase, Direction, wait

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.drive(100, 0)  # straight on, 10 cm a second
            wait(1000)
            robot.stop()

        ``speed`` mm/s and ``turn_rate`` deg/s - with ``speed_unit=SpeedUnit.PERCENT`` the second argument is the
        steering in %, LEGO's move steering (the class docstring's *Speeds in percent*).

        Drive at ``speed`` mm/s along the path and ``turn_rate`` deg/s (clockwise positive) until the next
        command; both wheels ramp from the speeds they are at to their new speeds together, also when called
        again before the last ramp has ended, and the same call repeated in a loop keeps the ramp it started
        (the path of one call; with ``use_gyro(True)`` too: a call onto the robot's own ``drive()`` keeps the pose
        correction in force, so a loop - a line follower's, a gyro-straight drive - is corrected as one call is). If
        one wheel would exceed the weaker wheel's speed limit both are scaled so the
        radius is kept; if its ramp would exceed that wheel's acceleration limit both ramps are slowed
        together.

        In ``SpeedUnit.PERCENT``: ``drive(speed, steering)``, both in % (-100..100, clamped). ``speed`` (negative
        backwards) is the outer wheel's share of the robot's full speed - the slower wheel's ``Motor.full_speed()``
        at the present battery voltage, so both can reach it; ``steering`` (positive steers right: the right wheel
        is the inner one) sets the inner wheel to ``speed * (1 - 2 * |steering| / 100)``: 0 drives straight, 50
        pivots on the inner wheel, 100 spins in place, at any speed - the path's radius,
        ``axle_track / 2 * (100 - |steering|) / |steering|``, depends on the steering alone. Both wheels ramp and
        scale as above. The keyword names the unit: ``turn_rate=`` in PERCENT or ``steering=`` in DEG_S raises
        ``TypeError``; ``ValueError`` for a value that is not a finite number."""
    @overload
    # units: speed mm/s|%; steering % (0 straight, 100 spins, above 0 to the right)
    def drive(self, speed: float, *, steering: float) -> None:
        """LEGO's move steering in ``SpeedUnit.PERCENT``: ``speed`` % of the robot's full speed, ``steering`` %
        (0 straight, 50 pivots, 100 spins; positive = right). ``TypeError`` in ``SpeedUnit.DEG_S``."""
    def stop(self) -> None:
        """Let both wheels go. The robot rolls to a stop.

        Example::

            from evn import Motor, DriveBase, Direction, wait

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.drive(100, 0)
            wait(1000)
            robot.stop()

        Coast both wheels; returns once they have taken it (at most 2 ms: a file write next is not refused)."""
    def brake(self) -> None:
        """Stop by braking both wheels. The robot stops sooner than with ``stop()``, but it does not go back when
        something pushes it.

        Example::

            from evn import Motor, DriveBase, Direction, wait

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.drive(100, 0)
            wait(1000)
            robot.brake()
            wait(3000)  # try to push it

        Passive brake on both wheels; returns once they have taken it, as ``stop()``."""
    def hold(self) -> None:
        """Stop here and hold this place: when something pushes the robot, its wheels push back.

        Example::

            from evn import Motor, DriveBase, Direction, wait

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.drive(100, 0)
            wait(1000)
            robot.hold()
            wait(3000)  # try to push it

        Stop the robot and actively hold it in place (Pybricks): both wheels are held where they are at the call,
        on the same tick, until the next command - a moving robot brakes as hard as its motors can (it can skid),
        then each wheel is pulled back to where it was. A robot already holding after a ``then=Stop.HOLD`` move is
        left exactly where it holds, so the next move still counts from its aim. With ``use_gyro(True)`` the robot's
        place and heading are held. Returns once the wheels have taken it (at most 2 ms), as ``stop()``; a direct
        ``Motor`` command on one wheel ends the hold and coasts the other."""
    def distance(self) -> int:
        """How far the robot has driven since the program made it or called ``reset()``, in mm. Driving backwards
        counts down. The wheels count it, so a wheel that slips counts too.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.straight(200)
            print(robot.distance())  # about 200

        mm driven since ``reset()`` (the mean of the two wheels, from the encoders)."""
    def angle(self) -> int:
        """How far the robot has turned since the program made it or called ``reset()``, in degrees: above 0 is to the
        right. The wheels count it, so a wheel that slips counts too.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.turn(90)
            print(robot.angle())  # about 90

        Degrees turned since ``reset()``, clockwise positive (from the encoders)."""
    def state(self) -> Tuple[float, float, float, float]:
        """Four numbers at once: the distance in mm, the speed in mm a second, the angle in degrees and the turn rate
        in degrees a second.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            distance, speed, angle, turn_rate = robot.state()
            print(distance, angle)

        (distance mm, drive speed mm/s, angle deg, turn rate deg/s); in ``SpeedUnit.PERCENT`` the two speeds are
        % of the robot's full speed (the class docstring): ``drive(s, t)`` reads ``(s * (1 - |t| / 100), s * t / 100)``
        - the motion, not the (speed, steering) pair."""
    # units: distance mm; angle deg
    def reset(self, distance: float = 0, angle: float = 0) -> None:
        """Make ``distance()`` and ``angle()`` count from 0 again, or from the numbers you give (mm and degrees). The
        robot does not move.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.straight(100)
            robot.reset()
            print(robot.distance())  # 0

        Start ``distance()`` and ``angle()`` again from these values, by position or by keyword (``reset(100)``,
        ``reset(angle=90)``). A program run again from the user
        button does this by itself to a base an imported module kept (Python does not run the module again):
        the new run starts at ``distance()`` and ``angle()`` 0 with no maneuver in force, its ``settings()``,
        ``follower()``, ``use_gyro()`` and ``pose`` kept, and its ``Pose`` re-framed as ``Pose.reset()``
        describes. A kept ``Motor`` reads ``angle()`` 0 again if it was built with ``reset_angle=True``."""
    def done(self) -> bool:
        """``True`` when the last move has ended. Ask it after a move with ``wait=False``. After ``drive()`` it stays
        ``False``: that has no end of its own.

        Example::

            from evn import Motor, DriveBase, Direction, wait

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.straight(200, wait=False)
            while not robot.done():
                wait(10)

        True when both wheels have completed their maneuver - ``Motor.done()``'s meaning: profile complete AND
        inside ``control.target_tolerances()`` - or are passive; like ``Motor``, the only other way a ``wait=True``
        maneuver returns is the stall timeout (``Motor.settings(stall_timeout=)``). With ``use_gyro(True)`` the
        wheels are judged against their target plus the trim and ``done()`` also waits for the pose error to
        settle inside ``follower()`` tolerances - or the trim at its bound, or 2 s after the profiles ended (a pose
        that never settles must not hang the program); that 2 s escape exists only under ``use_gyro``, and never
        for ``drive()``, which is not done until the next command, with ``use_gyro`` as without. A wheel
        coasted by the runaway guard during a ``wait=False`` maneuver: ``done()`` coasts the other wheel too and
        returns True, and the base's next command raises the wheel's ``RuntimeError``."""
    def stalled(self) -> bool:
        """``True`` while a wheel pushes as hard as it may and still does not turn: the robot is against something.

        Example::

            from evn import Motor, DriveBase, Direction, wait

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.drive(100, 0)
            wait(1000)
            if robot.stalled():
                print("against a wall")
            robot.stop()

        True when either wheel is stalled (``Motor.stalled()``: at its allowed limit and not turning)."""
    @overload
    def use_gyro(self) -> bool: ...
    @overload
    # units: timeout ms
    def use_gyro(self, use_gyro: bool, *, wait: bool = True, timeout: int = 35000) -> None:
        """Close the chassis loop over the base's ``Pose`` (see the class docstring). With a pose on the base
        (``imu=`` / ``compass=`` / ``pose=``) it re-checks that the geometry still agrees (a ``Pose.settings()``
        since the bind raises ``ValueError`` "use_gyro: the Pose's wheel_diameter and axle_track must equal the
        base's (rebuild the DriveBase with the measured values; it builds its Pose from them)"; one made while
        ``use_gyro`` is on makes the next maneuver raise ``OSError`` "use_gyro: the Pose's geometry no longer
        matches the base's ..." and turns ``use_gyro`` off). With no pose on the base but a ``Pose`` the program built running,
        it adopts that one after the full check (ports, directions, gears, wheel diameter and axle track: a
        ``ValueError`` names what differs) and holds it from then on, so ``robot.pose`` returns it. With no pose
        anywhere: ``ValueError`` ("DriveBase(..., imu=port) builds one, pose= takes yours"). With an IMU on the Pose (its ``axes()``
        naming the face that is up, see ``IMU``) it first waits (up to ``timeout`` ms, 35000 by default; 0 looks once) for ``IMU.ready()`` - about a second of stillness with a stored IMU calibration,
        8..25 s while the DMP learns its gyro bias without one and the orientation settles a second or two after - and a
        loop armed before that would correct toward a drifting heading (Pybricks calibrates the hub IMU before any
        program runs, so its users never see this); ``OSError`` if it never comes (the robot was moving, or stands on
        a vibrating surface). ``wait=False`` (EVN's own) returns at once instead: until ``IMU.ready()`` the
        robot drives on its wheels alone, exactly as with ``use_gyro(False)``, and the loop turns on at the first
        maneuver, ``drive()`` or ``hold()`` (of a robot not already holding) started after it (``use_gyro()`` reads ``True`` from then; a maneuver
        already running is not corrected until the next one); ``use_gyro(False)`` withdraws it, and so does a later
        ``use_gyro(True)`` that raises (no pose, a geometry mismatch, the IMU not ready within ``timeout``, no estimate
        yet, a Ctrl-C in the wait): the robot stays on its wheels and no later maneuver turns the loop on. Turning on while moving (here, or
        ``use_gyro(True)`` mid-move) starts the loop on the path the wheels are commanded at its first step: the robot
        ends short only by the pose's age at that step (the estimate is read a little after it is made), not by a
        whole pose period. By default ``IMU.ready()`` needs rest, so
        a program that never rests may never turn it on: ``use_gyro()`` staying ``False`` is the only sign. ``wait`` and
        ``timeout`` go with ``use_gyro=True`` only, ``timeout`` with ``wait=True`` only (``TypeError`` otherwise). ``OSError`` also when the pose has no estimate yet, and from the next maneuver if the base's ``Pose`` was closed or replaced meanwhile
        (``use_gyro`` is then off; the loop never trims on a stranger's estimate). Called again while it is on, on
        the same ``Pose``, it re-checks the geometry and changes nothing else, at once, without waiting for
        ``IMU.ready()``: the correction in force is kept (a robot holding after a maneuver does not move). The loop belongs to this robot: another ``DriveBase``'s
        ``stop()`` / ``brake()`` leaves it alone. ``use_gyro(False)`` drops the trims (the wheels move back to their untrimmed references,
        up to the trim limit at the trim slew) and returns to wheel-only maneuvers. With it on, each maneuver
        counts from the aim the wheel holds INCLUDING its trim, so a correction is kept, not undone; a maneuver
        ended with ``Stop.COAST`` / ``BRAKE`` keeps the reference path too (the next one corrects any roll)."""
    @overload
    def follower(self) -> Tuple[float, float, float, int, int, int, int, float, float, int]: ...
    @overload
    # units: correction_speed mm/s|%; correction_rate deg/s|%; trim_limit deg; trim_slew deg/s|%
    # units: position_tolerance mm; heading_tolerance deg; settle_time ms
    def follower(self, *, b: Optional[float] = None, zeta: Optional[float] = None, k_min: Optional[float] = None,
                 correction_speed: Optional[float] = None, correction_rate: Optional[float] = None,
                 trim_limit: Optional[float] = None, trim_slew: Optional[float] = None,
                 position_tolerance: Optional[float] = None, heading_tolerance: Optional[float] = None,
                 settle_time: Optional[float] = None) -> None:
        """The pose loop's knobs: ``b`` (1/m^2, convergence; 400 - the RAMSETE gain scales with 1/length^2, so
        WPILib's 2.0 for a field-sized robot is far too soft here), ``zeta`` (damping, 0.7), ``k_min`` (1/s, the
        pull-in gain once the profile has stopped, 4), ``correction_speed`` (mm/s the loop may add along the path,
        150), ``correction_rate`` (deg/s it may add to the heading, 90), ``trim_limit`` (wheel degrees of
        correction per wheel, 180), ``trim_slew`` (the most a wheel's reference moves toward its trim, wheel deg/s,
        600), ``position_tolerance`` (mm, 1) and ``heading_tolerance`` (deg, 0.3) that ``done()`` waits for, held
        for ``settle_time`` (ms, 100). Every value > 0, ``zeta`` in (0, 1). Gains only: a change mid-maneuver keeps
        the correction in force; the robot's geometry comes from the base that has ``use_gyro`` on. In
        ``SpeedUnit.PERCENT`` ``correction_speed``, ``correction_rate`` and ``trim_slew`` are % of the robot's full
        speed (the class docstring), kept in mm/s / deg/s from the call and read back as whole % (a 1 % step:
        ``follower(*follower())`` round-trips to within 0.5 %)."""
    def pose_error(self) -> Tuple[float, float, float, bool, float, float]:
        """``(forward mm, left mm, heading deg, settled, trim_left deg, trim_right deg)``: where the ideal robot
        is, seen from the estimate, and the wheel trims asked of the engine (it slews toward them).
        ``ValueError`` without ``use_gyro(True)``."""
    @overload
    def settings(self) -> Tuple[int, Union[int, Tuple[int, int]], int, Union[int, Tuple[int, int]]]: ...
    @overload
    # units: straight_speed mm/s|%; straight_acceleration mm/s^2; turn_rate deg/s|%; turn_acceleration deg/s^2
    def settings(self, straight_speed: Optional[float] = None, straight_acceleration: Union[None, float, Tuple[float, float]] = None,
                 turn_rate: Optional[float] = None, turn_acceleration: Union[None, float, Tuple[float, float]] = None) -> None:
        """How fast its moves are. With no numbers it gives the four settings, with names it sets them:
        ``straight_speed`` in mm a second, ``turn_rate`` in degrees a second, and for each how much it may change in a
        second (``straight_acceleration``, ``turn_acceleration``).

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.settings(straight_speed=150, turn_rate=90)
            robot.straight(200)

        ``settings()`` -> (straight_speed mm/s, straight_acceleration mm/s^2, turn_rate deg/s, turn_acceleration
        deg/s^2); an acceleration may be ``(accel, decel)``. Defaults: the weaker wheel's ``control.limits()``
        (about 770 mm/s, 1630 mm/s^2, 520 deg/s, 1100 deg/s^2 on two Mediums with 62.4 mm wheels 170 mm apart). A
        robot whose tyres slip lowers the straight acceleration (``settings(straight_acceleration=1230)``, 75 %, was
        clean on the test robot, where the full 1630 mm/s^2 slipped about 1.5 mm per 30 cm out-and-back, invisible to
        the encoders). A wheel held back during the acceleration puts the robot up to about twice as far off its line as
        at 75 %; once at speed it makes no difference. The full acceleration also lowers the top cruise a little (host
        model: about 2 % on EV3 Medium, 4 % on EV3 Large), so a straight past about 5 m / 1.6 m arrives slightly later
        than at 75 %. Lower the rest for a heavier robot or a slick floor. A value above what the
        weaker wheel can do is clamped to it and the getter reports the clamped value. In ``SpeedUnit.PERCENT`` the
        two speeds are % of the robot's full speed (straight: of ``full * pi * wheel_diameter / 360`` mm/s; turn: of
        ``full * wheel_diameter / axle_track`` deg/s), kept in mm/s / deg/s from the call and read back as whole % of
        the present full speed (the defaults read about 100 %); the accelerations stay mm/s^2 / deg/s^2."""
    @overload
    def speed_unit(self) -> int: ...
    @overload
    def speed_unit(self, unit: int, /) -> None:
        """``SpeedUnit.DEG_S`` (mm/s and deg/s) or ``SpeedUnit.PERCENT`` (% of the robot's full speed, the class
        docstring) for every speed argument and result of this base (``drive()``, ``settings()``, ``state()``,
        ``follower()``), as ``Motor.speed_unit()``. Switching converts nothing: the speeds ``settings()`` and
        ``follower()`` hold stay what they were. Any other value raises ``ValueError``."""
    def close(self) -> None:
        """Coast both wheels and release them (the ``Motor`` objects stay open; a new DriveBase can use them).
        Closes a ``Pose`` the base built (``imu=`` / ``compass=``), and one an old base built and handed over
        (``pose=old.pose``: the ownership comes with it); a Pose the program built and gave it (``pose=``) or
        left for ``use_gyro`` to adopt stays the program's. Returns once the coasts have landed."""
    def __enter__(self) -> DriveBase: ...
    def __exit__(self, *args: object) -> None: ...
    def _wheels(self) -> Tuple[float, float, float, float]:
        """Bench diagnostic: (left deg, right deg, left deg/s, right deg/s) since ``reset()``, wheel degrees."""

class PID:
    """Works out how hard to steer, from how far off you are. ``kp`` answers the error now, ``ki`` one that stays,
    ``kd`` how fast it changes. It moves nothing itself: you give its answer to a motor or to ``drive()``.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        answer = pid.update(50, 30, dt=10)  # want 50, have 30
        print(answer)

    A PID controller for a loop the program runs itself (EVN's own; Pybricks has no such class): the maths runs
    compiled in the firmware on Core 0, several times faster (estimated) than the same loop written in Python, the terms
    readable for teaching. Nothing in it touches the motors: ``update()`` returns a number the program sends
    where it likes - ``Motor.dc()``, ``Motor.run()``, ``DriveBase.drive()``, a servo.

    ``PID(kp, ki=0, kd=0, *, filter=20, limits=None, integral_limit=None, dt_max=200)``. Units: time in ms (``dt``, ``filter``, ``dt_max``: the unit of ``wait()``); ``ki`` is output per unit of
    error per second and ``kd`` output per (unit of error per second) - the class converts, there is no 0.001 to
    type. Gains of either sign (a negative set is a reverse-acting loop: the output falls
    as the measurement rises). Parallel form; the
    derivative is taken on the measurement (a setpoint step never kicks the output) through a first-order filter
    of ``filter`` ms (0 = unfiltered); the integral stops adding while the output sits on a limit in the
    direction it would push (clamping anti-windup) and is bounded by
    ``integral_limit`` (output units) when one is given. ``limits``: ``None`` / ``False`` (none), a number ``x``
    (``(-x, x)``) or ``(low, high)``; set them to what the actuator accepts (``dc()``: 100).

    ``update(setpoint, measurement)`` measures the time since the previous update on the board's microsecond
    clock; ``update(..., dt=ms)`` takes the program's own interval instead. The first update after construction
    or ``reset()`` only seeds (P acts, no derivative, no integral step), whether ``dt`` is given or measured. A
    measured pause longer than ``dt_max`` is a restart (the integral kept, the derivative re-seeded,
    ``restarted`` True); two in a row mean the loop itself is slower than ``dt_max`` and raise
    ``ValueError("updates further apart than dt_max: raise dt_max")`` - a loop at ``wait(500)`` sets
    ``dt_max=1000`` (``settings(dt_max=)`` after the error works from the next call; set ``dt_max`` well above the
    longest pass: a loop that straddles it skips integral steps without raising). Errors (``ValueError``): a gain,
    ``filter``, ``dt_max`` or a limit NaN / inf ("... must be a number"); ``filter`` < 0, ``dt_max``,
    ``integral_limit`` or a ``limits`` number <= 0 ("... must be positive"); ``limits`` with ``low >= high``; ``setpoint`` /
    ``measurement`` NaN or inf; a given ``dt`` <= 0 / NaN ("dt must be a positive number of ms") or > ``dt_max``
    ("dt exceeds dt_max"). The state is unchanged by a call that raises, but the slow-loop error (it re-seeds as a
    restart does and starts the next interval).

    Example (a line follower: the turn rate from a colour sensor)::

        pid = PID(kp=1.5, ki=0.2, kd=0.08, limits=120)
        while True:
            base.drive(120, pid.update(34, sensor.hsv().v))
            wait(10)
    """
    p: float
    """The part of the last answer that ``kp`` made: it answers the error now.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        pid.update(50, 30, dt=10)
        print(pid.p)  # 2 * (50 - 30) = 40

    The P term of the last update (output units). Read-only."""
    i: float
    """The part of the answer that ``ki`` made: it grows for as long as an error stays.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        pid.update(50, 30, dt=10)
        pid.update(50, 30, dt=10)
        print(pid.i)

    The integral term as it stands (output units). Read-only."""
    d: float
    """The part of the last answer that ``kd`` made: it answers how fast the measurement changes, and slows the robot
    before it goes too far.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        pid.update(50, 30, dt=10)
        pid.update(50, 32, dt=10)
        print(pid.d)  # below 0: it holds back

    The filtered derivative term of the last update (output units). Read-only."""
    output: float
    """The last answer of ``update()``, kept inside the limits.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        pid.update(50, 30, dt=10)
        print(pid.output)

    The last output, after the limits. Read-only."""
    error: float
    """``setpoint - measurement`` of the last update. Read-only."""
    saturated: bool
    """``True`` when the last answer was cut off at a limit: the error asked for more.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        pid.update(500, 0, dt=10)
        print(pid.saturated)  # True

    The last output sat on a limit. Read-only."""
    restarted: bool
    """The last update was a restart after a measured pause longer than ``dt_max``. Read-only."""
    # units: filter ms; dt_max ms
    def __init__(self, kp: float, ki: float = 0, kd: float = 0, *, filter: float = 20,
                 limits: Union[None, bool, float, Tuple[float, float]] = None,
                 integral_limit: Union[None, bool, float] = None, dt_max: float = 200) -> None: ...
    # units: dt ms
    def update(self, setpoint: float, measurement: float, dt: Optional[float] = None) -> float:
        """One step: give what you want (``setpoint``) and what you measured. It gives back how much to steer, kept
        inside ``limits`` when you gave them. ``dt`` is the time since the last step in ms; without it the board
        measures that.

        Example::

            from evn import PID

            pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
            answer = pid.update(50, 30, dt=10)  # want 50, have 30
            print(answer)

        One step of the loop: the output (after the limits). ``dt`` in ms, else measured since the previous
        update. Allocates only the returned float."""
    def reset(self) -> None:
        """Forget the earlier steps, before a new try. ``kp``, ``ki`` and ``kd`` stay.

        Example::

            from evn import PID

            pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
            pid.update(50, 30, dt=10)
            pid.reset()
            print(pid.i)

        Clear the integral, the derivative filter and the previous sample (the settings stay); the next
        ``update()`` is a first one."""
    @overload
    def settings(self) -> Tuple[float, float, float, float, Optional[Tuple[float, float]], Optional[float], float]: ...
    @overload
    # units: filter ms; dt_max ms
    def settings(self, kp: Optional[float] = None, ki: Optional[float] = None, kd: Optional[float] = None, *,
                 filter: Optional[float] = None, limits: Union[None, bool, float, Tuple[float, float]] = None,
                 integral_limit: Union[None, bool, float] = None, dt_max: Optional[float] = None) -> None:
        """``settings()`` -> ``(kp, ki, kd, filter, limits, integral_limit, dt_max)`` (``limits`` as ``(low, high)``
        or ``None``). With arguments: changes only what is given (``None`` keeps a value; ``limits=False`` /
        ``integral_limit=False`` remove them), applied in that order and stopping at the first invalid one; the
        state is kept (a gain changed mid-run acts from the next update)."""


class ADRC:
    """Works out how hard to steer, as ``PID`` does, but it also estimates what pushes the robot off (friction, a
    slope, a hand) and works against it. It moves nothing itself: you give its answer to a motor or to ``drive()``.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, limits=100)
        answer = hold.update(0, 5, dt=10)  # want 0, have 5
        print(answer)

    An active disturbance rejection controller (linear ADRC) for a loop the program runs itself: an
    extended-state observer estimates the measurement, its rate (order 2) and everything else acting on the
    plant (the "disturbance": friction, a load, a push, a model error), and the control law cancels it. The
    maths runs compiled in the firmware on Core 0 (order 2's observer gains are the board's own motor law's). Nothing
    in it touches the motors.

    ``ADRC(b0, wc, *, order=1, wo=None, limits=None, dt_max=200)``. The plant it assumes: order 1,
    ``y' = b0 u + f`` (a speed, a heading through a turn rate, a temperature); order 2, ``y'' = b0 u + f`` (a
    position through a force or a duty). ``b0``: the plant's gain, measurement units per s^order per unit of output
    (a heading through ``DriveBase.drive(speed, turn_rate)``: ``b0=1``), either sign, not 0. ``wc``: the loop's
    bandwidth in rad/s (it settles in about 4 / ``wc`` s); ``wo``: the observer's, default ``4 * wc`` (following
    ``wc`` until set). Rule of thumb at a loop period ``T`` s: ``wo * T <= 1`` and ``wc * T <= 0.3`` (at 10 ms:
    ``wc`` up to 30, ``wo`` up to 100). The observer is fed the output after the limits, so it never winds up
    against them - while the limits are what the actuator really accepts (``dc()``: 100; ``drive()``: its turn
    rate): set them. An actuator that ramps (``run()``, ``drive()``) is inside the loop: keep ``wc`` under about a
    third of its ramp's bandwidth (``dc()`` does not ramp). ``update()``, ``dt``, ``dt_max``, ``restarted``,
    ``reset()`` and the errors as ``PID`` (``b0`` 0: "b0 must not be 0"; ``order`` not 1 or 2: "order must be 1
    or 2"); a restart re-seeds the estimate at the measurement and the rate at 0, the disturbance kept.

    Example (hold a heading with the IMU; push the robot and read the push)::

        hold = ADRC(b0=1, wc=6, limits=180)
        while True:
            base.drive(0, hold.update(0, imu.heading()))
            wait(10)
    """
    estimate: float
    """What it takes the measurement to be, with the noise smoothed out.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, limits=100)
        hold.update(0, 5, dt=10)
        print(hold.estimate)

    The observer's estimate of the measurement. Read-only."""
    rate: float
    """Order 2: the estimated rate of the measurement (per s); order 1: 0.0. Read-only."""
    disturbance: float
    """What it estimates as pushing against it: 0 when nothing does.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, limits=100)
        hold.update(0, 5, dt=10)
        print(hold.disturbance)

    The estimated disturbance f, in measurement units per s^order. Read-only."""
    output: float
    """The last output, after the limits (what the observer is fed). Read-only."""
    error: float
    """``setpoint - measurement`` of the last update. Read-only."""
    saturated: bool
    """The last output sat on a limit. Read-only."""
    restarted: bool
    """The last update was a restart after a measured pause longer than ``dt_max``. Read-only."""
    # units: wc rad/s; wo rad/s; dt_max ms
    def __init__(self, b0: float, wc: float, *, order: int = 1, wo: Optional[float] = None,
                 limits: Union[None, bool, float, Tuple[float, float]] = None, dt_max: float = 200) -> None: ...
    # units: dt ms
    def update(self, setpoint: float, measurement: float, dt: Optional[float] = None) -> float:
        """One step: give what you want (``setpoint``) and what you measured. It gives back how much to steer, kept
        inside ``limits`` when you gave them. ``dt`` is the time since the last step in ms; without it the board
        measures that.

        Example::

            from evn import ADRC

            hold = ADRC(b0=1, wc=6, limits=100)
            print(hold.update(0, 5, dt=10))

        One step: predict over the time since the last update, correct with the measurement, apply the law.
        Returns the output (after the limits). ``dt`` in ms, else measured."""
    def reset(self) -> None:
        """Clear the estimates (the disturbance too); the next ``update()`` seeds at the measurement."""
    @overload
    def settings(self) -> Tuple[float, float, float, int, Optional[Tuple[float, float]], float]: ...
    @overload
    # units: wc rad/s; wo rad/s; dt_max ms
    def settings(self, b0: Optional[float] = None, wc: Optional[float] = None, wo: Optional[float] = None, *,
                 limits: Union[None, bool, float, Tuple[float, float]] = None, dt_max: Optional[float] = None) -> None:
        """``settings()`` -> ``(b0, wc, wo, order, limits, dt_max)``. With arguments: changes only what is given
        (``limits=False`` removes them), in that order, stopping at the first invalid one; the state is kept (a
        new ``b0`` changes what the disturbance estimate means from then on)."""


class battery:
    """The battery: its voltage, and whether it is nearly empty.

    Example::

        import evn

        print(evn.battery.voltage())

    Battery readings (a module-like object: ``evn.battery.voltage()``)."""
    @staticmethod
    def voltage() -> int:
        """The battery's voltage in mV: 7400 is 7.4 V. It is 0 with no battery in.

        Example::

            import evn

            print(evn.battery.voltage() / 1000, "V")
        """
    @staticmethod
    def cells() -> Optional[Tuple[int, int]]:
        """Cell voltages in mV ``(top, bottom)``, or ``None`` when no pack is present; a cell reading 0 has no reading."""
    @staticmethod
    def age() -> Optional[int]:
        """Age of the reading in ms, or ``None`` when no pack is present."""
    @staticmethod
    def present() -> bool:
        """True when a battery pack is connected and read (``voltage()`` is 0 and ``cells()`` / ``age()`` are ``None`` otherwise)."""
    @staticmethod
    # units: threshold mV (1000 mV is 1 volt)
    def low(threshold: float = 6600) -> bool:
        """``True`` when the battery is nearly empty: charge it. That is below 6600 mV, or below the ``threshold`` you
        give.

        Example::

            import evn

            if evn.battery.low():
                print("charge the battery")

        True when the pack is low: its mean over about the last second of readings is below
        ``threshold`` mV (like ``voltage()``; a float is rounded to the nearest mV), or its weaker
        cell is below half of it. Once True it stays True until the pack is back 150 mV above the
        threshold and the weaker cell at half of that, so a motor's sag or the readings' noise does
        not make it flicker. The cell usually decides first (the pack reads a little more than its
        two cells together), so ``low()`` can be True while ``voltage()`` still reads slightly above
        the threshold, and a pack whose cells have drifted apart stays low with a healthy-looking
        total. The default 6600 mV is where the pack's run-down drops off a cliff: about 30 minutes
        of four motors at full speed before the pack's own protection switches the board off (at
        about 6.14 V). The board warns by itself from the same 6600 mV, whether or not a program
        calls ``low()``: the REPL's soft reset (Ctrl-D) prints a ``WARNING: battery low`` line, and
        its LED flashes three times every 2 s, except while ``main.py`` waits for its button (the
        double blink) and once a program has used ``evn.led`` (until the board restarts). Each threshold keeps
        its own state (up to four), so a program can warn at one level and stop at another.
        ``False`` when no pack is present; a negative threshold raises ``ValueError``."""


class button:
    """The button on the board. A press stops the program; ``set_stop_button(None)`` gives it to your program instead.

    Example::

        import evn

        print(evn.button.pressed())

    The board's user button (a module-like object: ``evn.button.pressed()``)."""
    @staticmethod
    def pressed() -> bool:
        """``True`` while the button on the board is pressed. A press also stops the program: call
        ``evn.set_stop_button(None)`` first if your program is to use it.

        Example::

            import evn

            evn.set_stop_button(None)
            if evn.button.pressed():
                print("pressed")

        User button state (the button is also the emergency stop: a press coasts every motor and ends a running program,
        unless the program called ``evn.set_stop_button(None)`` - then it is an input only)."""


class led:
    """The light on the board. It blinks by itself until a program uses it.

    Example::

        import evn

        evn.led.on()
        evn.wait(1000)
        evn.led.off()

    The board LED (a module-like object: ``evn.led.on()``). Until a program uses it, it blinks as the board's heartbeat (faster while a computer has the USB port open)."""
    @staticmethod
    def on() -> None:
        """Switch the board's light on.

        Example::

            import evn

            evn.led.on()
            evn.wait(1000)

        Light the board LED. The first call takes the LED over from the heartbeat blink."""
    @staticmethod
    def off() -> None:
        """Switch the board's light off.

        Example::

            import evn

            evn.led.on()
            evn.wait(1000)
            evn.led.off()

        Turn the board LED off (the heartbeat blink stops once the program uses the LED)."""
    @staticmethod
    def toggle() -> None:
        """Switch the board LED to the other state."""
    @staticmethod
    def set(value: object, /) -> None:
        """Switch the board's light on with ``True`` and off with ``False``.

        Example::

            import evn

            evn.led.set(evn.battery.low())  # on when the battery is nearly empty
        """


class Servo:
    """A servo on servo port 1 to 4: it turns to the angle you name, in degrees, and stays there. The kit's servo
    takes 0 to 270, and goes to its middle, 135, as soon as the program makes it.

    Example::

        from evn import Servo

        claw = Servo(1)
        claw.angle(90)

    Hobby servo on servo port 1..4 (PIO, 50 Hz).

    ``profile``: ``"geekservo_270"`` (the kit's Geekservo 270-degree servo and **the default**:
    600..2400 us, starts at 135 degrees, sweeps up to 500 deg/s), ``"generic"`` (180 degrees,
    500..2500 us), ``"geekservo_360"`` (the grey Geekservo 2KG: 360 degrees over 500..2500 us,
    starts at 180, sweeps up to 400 deg/s) or ``"geekservo_cr"`` (the Geekservo continuous-rotation
    servo: ``duty()`` -100..100 %). ``reverse=True`` mirrors the direction; the keyword arguments override any
    profile field, and ``range=R`` without ``start=`` starts at R/2.

    The object owns the channel while it lives: ``RGBLED(n)`` on the same port raises ``OSError``,
    and a servo port pulses nothing until the first ``Servo`` object is built. While an
    ``RGBLED`` holds the port every call raises ``OSError("servo port %d is used by an RGBLED strip")``.
    ``close()`` and a soft reset (Ctrl-D) drop the claim. A new object drives its port even after
    ``disable()`` on an earlier one, and the constructor waits up to 10 ms for a just-closed strip
    to hand the channel back (its dark frame goes out first); a strip that is still open raises at once.
    A second ``Servo(n)`` while an older object lives takes the port over: the pulse is the new object's
    from its first frame, every call on the older one raises ``ValueError("Servo(n) was replaced by a newer
    Servo(n)")`` and its ``close()`` does nothing.

    Raises: ``ValueError`` for a port outside 1..4, an unknown profile name, a pulse range outside
    ``200 <= min_us < max_us <= 2800``, a range outside 0..3600, a start outside the range, a
    ``max_dps`` below 1, a non-finite number; ``ValueError("Servo is closed")`` from every call
    after ``close()``; ``TypeError`` for ``duty()`` on a fixed-range profile or ``angle()`` /
    ``move()`` on a continuous one; ``OSError`` when the port is not available.

    Measured against an encoder: 270-degree 277..281 degrees of travel; continuous-rotation
    no creep at duty 0, duty 50 / 75 / 100 about 185 / 315 / 450 deg/s, starts in ~100 ms, stops in
    ~150 ms (under a heavy load the servo is torque-limited below duty ~50).
    """
    # units: range deg; min_us us; max_us us; start deg; max_dps deg/s
    def __init__(self, port: int, profile: Optional[str] = None, reverse: bool = False, *,
                 range: Optional[int] = None, min_us: Optional[int] = None, max_us: Optional[int] = None,
                 start: Optional[float] = None, max_dps: Optional[float] = None) -> None: ...
    @overload
    def pulse(self) -> int: ...
    @overload
    # units: us us
    def pulse(self, us: int, /) -> None:
        """How long the signal is that tells the servo where to go, in microseconds (µs, a millionth of a second). The
        kit's servo takes 600 to 2400: do not go outside that. With no number it gives the one in use.

        Example::

            from evn import Servo

            claw = Servo(1)
            claw.pulse(1500)  # about the middle
            print(claw.pulse())

        Pulse width in microseconds, 200..2800."""
    @overload
    def angle(self) -> float:
        """With a number: send the servo to that angle at once, in degrees. With none: the angle it was sent to. The
        servo itself measures nothing.

        Example::

            from evn import Servo, wait

            claw = Servo(1)
            claw.angle(90)
            wait(500)  # time to get there
            print(claw.angle())

        The tracked position in degrees (fixed-range profiles)."""
    @overload
    # units: degrees deg
    def angle(self, degrees: float, reverse: bool = False, /) -> None:
        """Jump to ``degrees`` (0..range). ``reverse=True`` mirrors this one pulse, but the servo still
        records ``degrees`` as its position, so a following ``move()`` starts from the wrong place."""
    # units: angle deg; speed deg/s
    def move(self, angle: float, speed: Optional[float] = None, wait: bool = True) -> None:
        """Turn to ``angle`` degrees at ``speed`` degrees a second. The program waits until it is there; with
        ``wait=False`` it goes on at once.

        Example::

            from evn import Servo

            claw = Servo(1)
            claw.move(90, 60)  # slowly

        Sweep to ``angle`` at ``speed`` deg/s (default the profile's maximum); blocks until there when
        ``wait``. ``speed=0`` raises ``ValueError`` (use ``angle()`` to jump)."""
    def done(self) -> bool:
        """True when no sweep is in progress."""
    @overload
    def duty(self) -> float: ...
    @overload
    # units: percent %
    def duty(self, percent: float, /) -> None:
        """Continuous-rotation profile: -100..100 %, 0 stops."""
    def stop(self) -> None:
        """Continuous: stop pulse; fixed-range: cancel the sweep."""
    def profile(self) -> Tuple[str, int, int, int, float, float, bool]:
        """``(name, range, min_us, max_us, start, max_dps, reverse)``."""
    # units: min_us us; max_us us
    def set_range(self, min_us: int, max_us: int, /) -> None:
        """The shortest and the longest signal this servo takes, in microseconds (µs): they are the two ends of its
        turn.

        Example::

            from evn import Servo

            claw = Servo(1)
            claw.set_range(600, 2400)
            claw.angle(90)

        New pulse range, ``200 <= min_us < max_us <= 2800``."""
    def enable(self) -> None:
        """Start the pulses again after ``disable()``."""
    def disable(self) -> None:
        """Stop the pulses and drive the pin low (sticky until ``enable()`` or a new ``Servo`` object)."""
    def close(self) -> None:
        """Give the channel back (the pulse stops, the pin goes low) so an ``RGBLED`` strip or a new
        ``Servo`` object can take the port without a soft reset. Idempotent; every other method then
        raises ``ValueError("Servo is closed")``, ``done()`` and ``profile()`` included. On an object a
        newer ``Servo(n)`` took the port over from, nothing."""


class I2C:
    """Raw I2C on port 1..16, through the board's two TCA9548A multiplexers.

    The layer recovers by itself: a transaction that times out aborts, resets the controller, clocks a held
    SDA free and re-initialises the bus, and the multiplexer channel cache is dropped after any
    failed transaction. A call's deadline is the object's ``timeout`` (50 ms by default, as ``machine.I2C``),
    never shorter than the transfer's own wire time (1 ms + 40 us per byte at 400 kHz, more at a slower
    clock), so a long transfer never times out by being long.

    Addresses the board itself uses are refused with ``ValueError``: **0x70** (the multiplexers,
    which answer on every port) everywhere, and **0x6A on port 16** (the battery charger).
    ``scan()`` never lists 0x70.

    Errors: ``OSError(ENODEV)`` nothing answered at that address; ``OSError(EIO)`` the device
    answered but refused a byte; ``OSError(ETIMEDOUT)`` the bus was held and has been reset
    (``stats()`` counts it). A bus still held after its reset (``stats()``'s ``stuck``) raises
    ``OSError(ETIMEDOUT)`` at once, without waiting out the deadline; the reset is tried again as
    soon as the lines are free, else about every 130 ms. ``stats()``'s ``errors`` are failed transactions since boot; the expected NACK of
    a probe, of a constructor's ID-register identify on an empty port or of a driver's re-probe of an unplugged
    device is not one, so a climbing count means a real fault. ``ValueError`` for a port outside 1..16, an address outside
    0x01..0x77 (0x01..0x07 reach NXT-era sensors: 0x01 is the NXT's 8-bit address 0x02; 0x00, the
    general call, stays refused), a ``memaddr`` that does not fit ``addrsize`` (0..255 at the default
    8 bits), a ``timeout`` outside 1..2000000 us or a length outside the limits below (1..4096 bytes;
    on a slowed port what fits one second of the bus, ``freq // 9`` bytes).

    Every port has its own clock: 400 kHz unless ``I2C(port, freq=...)`` or an extended peripheral
    (``HiTechnicColorSensor``, ``HiTechnicCompass``: 100 kHz) slowed it; the other ports keep theirs.
    The clock period is exactly 1 / rate before the lines' own rise time adds to it, so a port never
    runs faster than its rate.
    The soft reset at the end of a program puts every port back at 400 kHz.

    A scan of a port that carries an ``IMU`` pops one byte of the chip's FIFO (the driver heals it
    with a FIFO reset).

    The transfer methods are MicroPython's ``machine.I2C`` ones, with its signatures, so a stock
    MicroPython driver that is handed an ``I2C`` object runs unmodified; ``stop`` is positional-only,
    as there (``writeto(addr, buf, False)``). ``stop=False`` on ``writeto()`` / ``writevto()`` holds
    the write (at most 4 writes / 32 bytes) and sends it at the head of this object's next transfer,
    which ends with the STOP: the bus cannot stay open between two calls, so the held bytes reach the
    wire with that next call. An error in them is raised by the object's next call, whichever driver
    makes it, and that call's own transfer is not sent (one ``I2C`` object per driver keeps each
    error with its driver). The board asks for no STOP between them and the call's own transfer (a
    repeated start, as ``readfrom_mem()``); a bus capture proving it on the wire is still owed. A read
    always ends with a STOP: ``stop=False`` on a read raises ``ValueError``. A refused byte raises
    ``OSError(EIO)`` (``machine.I2C.writeto`` would return the short count), the first byte after the
    address ``OSError(ENODEV)``, as an absent device (the controller reports both as nothing sent).
    Nothing at the address is ``OSError(ENODEV)``, as ``SoftI2C``; the Pico's ``machine.I2C`` raises
    ``OSError(EIO)`` for every failure but a timeout, so a driver testing for ``EIO`` should accept
    ``ENODEV`` too. A zero-byte transfer (``writeto(addr, b'')``, ``writevto(addr, [])``,
    ``readfrom(addr, 0)``, ``readfrom_mem(addr, reg, 0)``) raises ``ValueError``: test for a chip with
    ``probe(addr)``, not an empty write. ``addrsize=0`` and a ``memaddr`` that does not fit
    ``addrsize`` (a 16-bit register at the default 8, a negative one) raise ``ValueError``, where
    ``machine.I2C`` sends no address or keeps the address's low bytes. ``timeout`` bounds a whole call
    (``machine.I2C``: each message). No ``start()`` / ``stop()`` / ``readinto()`` / ``write()``: MicroPython has those bus
    primitives on ``SoftI2C`` only.
    """
    # units: freq Hz; timeout us
    def __init__(self, port: int, /, *, freq: Optional[int] = None, timeout: int = 50000) -> None:
        """``freq`` sets this port's I2C clock, 10000..400000 Hz (``ValueError`` outside); ``None`` keeps
        the rate the port runs at. The transaction deadline's per-byte allowance scales with the rate.
        ``timeout`` (us, 1..2000000, default 50000 as ``machine.I2C``) is how long one call on this object
        may take - for a chip that stretches the clock while it measures (an Si7021 / HTU21D hold-master
        read, an SHT3x clock-stretched single shot: 10-50 ms); never shorter than the wire time. Past it:
        ``OSError(ETIMEDOUT)`` and the bus is reset. A call holds the board's sensor service (the IMU, the
        compass, ``evn.Pose``, a ``DriveBase``'s ``use_gyro(True)`` correction) for its whole length - a
        clock-stretched read up to ``timeout``, a 4096-byte transfer about 0.1 s at 400 kHz; the motors' own
        control carries on. On a robot driving with ``use_gyro(True)`` keep transfers short: start a
        measurement and read it on a later pass (a chip's no-hold mode), or pass a smaller ``timeout``."""
    def freq(self) -> int:
        """The clock this port runs at, in Hz (400000 unless slowed by ``I2C(port, freq=...)`` or by an
        extended peripheral on the port)."""
    def scan(self) -> List[int]:
        """Every address 0x01..0x77 that ACKs on this port, except 0x70 (the multiplexer). A probe
        that times out resets the bus and drops the multiplexer channel, so the scan of that port is
        abandoned there rather than carried on against the bare bus."""
    def probe(self, addr: int, /) -> bool:
        """True when a device ACKs ``addr`` on this port (a 1-byte read, 1 ms deadline)."""
    def readfrom(self, addr: int, nbytes: int, stop: bool = True, /) -> bytes:
        """Read ``nbytes`` (1..4096) from ``addr``. ``stop=False`` raises ``ValueError`` (a read
        always ends with a STOP)."""
    def readfrom_into(self, addr: int, buf: Union[bytearray, memoryview], stop: bool = True, /) -> None:
        """Read ``len(buf)`` bytes (1..4096) from ``addr`` into ``buf``. ``stop=False`` raises
        ``ValueError`` (a read always ends with a STOP)."""
    def writeto(self, addr: int, buf: Union[bytes, bytearray, memoryview], stop: bool = True, /) -> int:
        """Write ``buf`` (1..4096 bytes) to ``addr``; returns the ACKs received, ``len(buf)``.
        ``stop=False`` (positional: ``writeto(addr, buf, False)``) holds the write for this object's next
        transfer, sent at its head without a STOP (the register-pointer write of a repeated-start read);
        an error in it is raised by that next call."""
    def writevto(self, addr: int, vector: Union[Tuple[Union[bytes, bytearray, memoryview], ...],
                 List[Union[bytes, bytearray, memoryview]]],
                 stop: bool = True, /) -> int:
        """Write the buffers of ``vector`` as ONE write (the address once), 1..4096 bytes in all;
        empty ones add nothing. Returns the ACKs received. ``stop=False`` as ``writeto()``."""
    def readfrom_mem(self, addr: int, memaddr: int, nbytes: int, *, addrsize: int = 8) -> bytes:
        """Read ``nbytes`` (1..4096) from ``addr`` starting at ``memaddr``: the address written, then a
        repeated-start read. ``addrsize`` 8, 16, 24 or 32 bits (the address most significant byte
        first); ``memaddr`` must fit in it."""
    def readfrom_mem_into(self, addr: int, memaddr: int, buf: Union[bytearray, memoryview], *, addrsize: int = 8) -> None:
        """As ``readfrom_mem()``, into ``buf`` (1..4096 bytes)."""
    def writeto_mem(self, addr: int, memaddr: int, buf: Union[bytes, bytearray, memoryview], *, addrsize: int = 8) -> None:
        """Write ``buf`` (0..4096 bytes, e.g. an EEPROM page) to ``addr`` starting at ``memaddr``: the
        address and the data in one write. ``addrsize`` as ``readfrom_mem()``."""
    def stats(self) -> Tuple[Tuple[int, int, bool], Tuple[int, int, bool]]:
        """How often the two lines that the sensor ports share failed since the board was switched on: for ports 1 to
        8, then for 9 to 16, each as (failed messages, restarts, still stuck).

        Example::

            from evn import I2C

            port = I2C(1)
            first, second = port.stats()
            print(first)

        ``((errors, recoveries, stuck), (...))`` for bus 0 (ports 1-8) and bus 1 (ports 9-16):
        failed transactions since boot, timeouts that reset the controller, and whether SDA/SCL were
        still held low after the last reset."""
    def _deadline(self, us: int, /) -> None:
        """Private bench hook (``tools/bench/mpy_i2c_layer.py``): force every transaction deadline to
        exactly ``us`` microseconds, 0..1000000 (0 = the normal length-scaled one), so a transfer can
        be made to time out on purpose and the recovery exercised. Not part of the user API."""


class Side:
    """A side of a device (the Pybricks ``Side`` values): ``IMU.up()``, ``MatrixLED.orientation()``."""
    TOP: int
    BOTTOM: int
    FRONT: int
    BACK: int
    LEFT: int
    RIGHT: int


class Icon:
    """The Pybricks icon set redrawn at 8x8 for ``MatrixLED.icon()`` / ``animate()``.

    Each member is an 8-byte bitmap (one byte per row, top row first, bit 7 = leftmost pixel).
    """
    UP: bytes
    DOWN: bytes
    LEFT: bytes
    RIGHT: bytes
    ARROW_RIGHT_UP: bytes
    ARROW_RIGHT_DOWN: bytes
    ARROW_LEFT_UP: bytes
    ARROW_LEFT_DOWN: bytes
    ARROW_UP: bytes
    ARROW_DOWN: bytes
    ARROW_LEFT: bytes
    ARROW_RIGHT: bytes
    HAPPY: bytes
    SAD: bytes
    EYE_LEFT: bytes
    EYE_RIGHT: bytes
    EYE_LEFT_BLINK: bytes
    EYE_RIGHT_BLINK: bytes
    EYE_LEFT_BROW: bytes
    EYE_RIGHT_BROW: bytes
    EYE_LEFT_BROW_UP: bytes
    EYE_RIGHT_BROW_UP: bytes
    HEART: bytes
    PAUSE: bytes
    EMPTY: bytes
    FULL: bytes
    SQUARE: bytes
    TRIANGLE_RIGHT: bytes
    TRIANGLE_LEFT: bytes
    TRIANGLE_UP: bytes
    TRIANGLE_DOWN: bytes
    CIRCLE: bytes
    CLOCKWISE: bytes
    COUNTERCLOCKWISE: bytes
    TRUE: bytes
    FALSE: bytes


class Color:
    """A colour in three numbers: ``h``, the hue, is which colour, in degrees round a circle of colours (0 red, 120
    green, 240 blue), ``s`` how strong it is (0 to 100) and ``v`` how bright (0 to 100). The common ones have names:
    ``Color.RED``.

    Example::

        from evn import Color

        orange = Color(30, 100, 100)
        print(orange == Color.ORANGE)  # True

    A colour as hue (0..359), saturation (0..100) and value (-100..100), as in Pybricks.

    ``Color(h, s=100, v=100)``. Named constants ``Color.RED`` ... ``Color.NONE``. Colours compare
    by value, ``c >> 30`` / ``c << 30`` shift the hue, ``c * 0.5`` / ``c / 2`` scale the value.
    A value that is one of the named constants is that object, so it prints as ``Color.RED``.
    """
    h: int
    """Hue, 0..359 degrees."""
    s: int
    """How strong the colour is, 0 to 100 %: 0 is a grey.

    Example::

        from evn import Color

        print(Color.RED.s)  # 100
    """
    v: int
    """Value (brightness), -100..100 %."""
    NONE: "Color"     # nothing there, or all dark: hue 0, saturation 0, value 0
    BLACK: "Color"    # black: hue 0, saturation 0, value 10
    GRAY: "Color"     # grey: hue 0, saturation 0, value 50
    WHITE: "Color"    # white: hue 0, saturation 0, value 100
    RED: "Color"      # red: hue 0, saturation 100, value 100
    BROWN: "Color"    # brown: hue 30, saturation 100, value 50
    ORANGE: "Color"   # orange: hue 30, saturation 100, value 100
    YELLOW: "Color"   # yellow: hue 60, saturation 100, value 100
    GREEN: "Color"    # green: hue 120, saturation 100, value 100
    CYAN: "Color"     # cyan (blue-green): hue 180, saturation 100, value 100
    BLUE: "Color"     # blue: hue 240, saturation 100, value 100
    VIOLET: "Color"   # violet: hue 270, saturation 100, value 100
    MAGENTA: "Color"  # magenta (pink-purple): hue 300, saturation 100, value 100
    # units: h deg (the hue: 0 red, 120 green, 240 blue); s % (how strong the colour is); v % (how bright it is)
    def __init__(self, h: int, s: int = 100, v: int = 100) -> None: ...
    def __rshift__(self, degrees: int) -> "Color": ...
    def __lshift__(self, degrees: int) -> "Color": ...
    def __mul__(self, factor: float) -> "Color": ...
    def __rmul__(self, factor: float) -> "Color": ...
    def __truediv__(self, divisor: float) -> "Color": ...


class ColorSensor:
    """A colour sensor on I2C port 1 to 16. It measures how much light comes back from the floor under it: all the
    light, and the red, the green and the blue in it.

    Example::

        from evn import ColorSensor

        sensor = ColorSensor(1)
        print(sensor.percent())
        print(sensor.color())

    TCS34725 RGBC colour sensor (an EVN Standard Peripheral) on I2C port 1..16.

    The constructor checks that a TCS34725
    answers at 0x29 and returns after the first reading (about 12 ms). Readings are served from a
    cache the firmware refreshes once per sensor cycle (4.8 ms at the defaults: 2.4 ms integration,
    gain 16x, as the EVN Arduino library), so reading costs nothing on the I2C bus; ``read()`` waits
    for the next new one. ``gain()``, ``integration_time()``, ``wait_time()`` and ``thresholds()``
    return only once a sample measured **under the new setting** exists.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no TCS34725 on port %d (I2C 0x29)")``
    when nothing answers; ``OSError("no free ColorSensor slot for port %d (%d in use)")`` when all
    8 slots are taken; ``OSError("colour sensor on port %d gave no first sample")`` /
    ``"... gave no sample under the new setting"`` on a timeout; ``OSError("colour sensor on port %d
    not responding")`` while the sensor is unplugged; ``ValueError("colour sensor is closed")`` from
    every call after ``close()``.

    Known limit: at the chip's step tolerance about one ``read()`` in twenty repeats or skips an
    integration. In bright light the defaults saturate (clear = full scale, ``color()`` WHITE):
    lower the gain before judging colours.
    """
    def __init__(self, port: int, /) -> None: ...
    def raw(self) -> Tuple[int, int, int, int]:
        """The newest measurement as the sensor counts it: (clear, red, green, blue). Clear is all the light. More
        light gives a bigger number: up to 1024 as the sensor starts, and more with a longer ``integration_time()``.
        ``percent()`` gives it from 0 to 100.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            clear, red, green, blue = sensor.raw()
            print(clear)

        ``(clear, red, green, blue)`` raw counts of the latest reading (full scale 1024 x integration steps, max 65535)."""
    def read(self) -> Tuple[int, int, int, int]:
        """Wait for a new measurement, then give its counts: (clear, red, green, blue), as ``raw()``.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            clear, red, green, blue = sensor.read()
            print(clear)

        Wait for the next new reading (at most one sensor cycle) and return its ``(clear, red, green, blue)``."""
    def percent(self) -> Tuple[float, float, float, float]:
        """(clear, red, green, blue), each from 0 to 100 %: 100 is the most that the sensor can measure. Clear is all
        the light.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            clear, red, green, blue = sensor.percent()
            print(clear)

        ``(clear, red, green, blue)`` as percentages of full scale at the current integration time."""
    def rgb(self) -> Tuple[int, int, int]:
        """``(r, g, b)`` 0..255, each channel relative to the clear channel."""
    def color(self) -> Optional[Color]:
        """The colour that comes nearest to what the sensor sees, one of ``detectable_colors()``. Compare it with
        ``==``.

        Example::

            from evn import ColorSensor, Color

            sensor = ColorSensor(1)
            if sensor.color() == Color.RED:
                print("red")

        The detectable colour nearest the reading (Pybricks' matcher): one of ``detectable_colors()``,
        or ``None`` when that set is empty.

        The reading is the calibrated (white-adapted) one: call ``calibrate_black()`` and
        ``calibrate_white()`` once where the colours will be read - the calibration is stored for the
        port, so later programs start with it. Uncalibrated, hue matches still work, but a white sheet
        takes the light's colour and ``Color.WHITE`` vs ``Color.NONE`` depends on gain and distance."""
    def color_match(self) -> Tuple[Optional[Color], float]:
        """The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            color, sure = sensor.color_match()
            if sure > 0.6:
                print(color)

        ``(color(), confidence)`` from one reading. The confidence is the margin to the runner-up in
        ``detectable_colors()``: ``1 - d_best / d_second`` in the matcher's own distance, so 1.0 means the
        reading sits on the chosen colour and 0.0 that it is halfway between two (a coin flip); with a single
        detectable colour it is the distance to that one against a fixed scale. Threshold it:
        ``c, p = cs.color_match(); if c == Color.RED and p > 0.6:``. ``(None, 0.0)`` with no detectable colours.
        The confidence says how sure the match is."""
    @overload
    def detectable_colors(self) -> Sequence[Color]: ...
    @overload
    def detectable_colors(self, colors: Sequence[Color], /) -> None:
        """The colours that ``color()`` chooses from. With none given it shows them; give a list and it chooses from
        those alone.

        Example::

            from evn import ColorSensor, Color

            sensor = ColorSensor(1)
            sensor.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
            print(sensor.color())

        The colours ``color()`` chooses from. Default ``(Color.RED, Color.YELLOW, Color.GREEN,
        Color.BLUE, Color.WHITE, Color.NONE)``; any ``Color``, e.g. ``Color(h=348, s=96, v=40)``.
        Anything that is not a ``Color`` raises ``TypeError``."""
    def hsv(self, normalized: bool = True) -> Color:
        """What the sensor sees as hue, saturation and value: ``.h`` is which colour (0 to 359), ``.s`` how strong it
        is (0 to 100) and ``.v`` how bright (0 to 100).

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            seen = sensor.hsv()
            print(seen.h, seen.s, seen.v)

        The reading as a ``Color`` (``.h`` 0..359, ``.s`` 0..100, ``.v`` 0..100), through the black /
        white calibration in force on this sensor when it has one - the port's stored record, or a
        ``ranges()`` the program set - so a calibrated white reads ``s`` 0, ``v`` 100 (the reading
        ``color()`` classifies); with none, each channel as its % of full scale. ``normalized=False`` is
        the raw full-scale reading regardless (value = the strongest channel's % of full scale)."""
    @overload
    def ranges(self) -> Tuple[Optional[Tuple[int, int]], Optional[Tuple[int, int]], Optional[Tuple[int, int]], Optional[Tuple[int, int]]]: ...
    @overload
    def ranges(self, *, clear: Optional[Tuple[int, int]] = None, red: Optional[Tuple[int, int]] = None,
               green: Optional[Tuple[int, int]] = None, blue: Optional[Tuple[int, int]] = None) -> None:
        """Which counts of ``raw()`` are 0 and which are 100 for ``normalized()``, as (low, high) for each colour.
        With none given it shows them. What you set here ends with the program.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.ranges(clear=(100, 900))
            print(sensor.normalized())

        Calibration ``(low, high)`` per channel for ``normalized()``, in C, R, G, B order - the same
        calibration as ``calibrate_black()`` (low) and ``calibrate_white()`` (high), in counts at the gain
        and integration time in force (a channel with only a black reads the full scale as its high, one
        with only a white 0 as its low). A keyword left out keeps that channel's range; an explicit
        ``None`` clears it. A ``ranges()`` change lives in this program only: it is never written to the
        board (the next ``ColorSensor(port)`` starts with the stored calibration; a later
        ``calibrate_black()`` / ``calibrate_white()`` stores what is in force). Every argument is checked
        before any is applied: ``0 <= low < high <= 65535``, else ``ValueError``."""
    def normalized(self) -> Tuple[float, float, float, float]:
        """(clear, red, green, blue), each from 0 to 100: 0 is the black and 100 the white that you calibrated the
        sensor on. Clear is all the light. For one that was never calibrated, 100 is the most that it can measure.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            clear, red, green, blue = sensor.normalized()
            if clear < 50:
                print("dark")

        ``(clear, red, green, blue)`` mapped 0..100 between each channel's calibration low and high
        (channels without a range: % of full scale)."""
    def calibrate_black(self) -> None:
        """Take the current reading as the black on all four channels: nothing in front of the sensor (or
        a black target) where the colours will be read. It is subtracted from every reading
        (``normalized()``, ``hsv()``, ``color()``, ``color_match()``) and sets the lows of
        ``ranges()``. **Stored for the port** (flash, survives a reboot and a re-plug; every later
        ``ColorSensor(port)`` starts with it; the whole calibration in force is stored, a hand-set
        ``ranges()`` included) and valid across ``gain()`` / ``integration_time()`` changes.
        One colour calibration per port: calibrating a ``GestureSensor`` on a port replaces a
        ``ColorSensor``'s record there and the reverse; a record of the other chip is not installed but
        ``stored_calibration()['chip']`` shows it.
        ``ValueError("the black reading is too bright: nothing (or a black target) in front")`` when a
        channel is within 10 % of full scale; ``ValueError("this black is as bright as the white
        reference: the white was cleared, calibrate_white() again")`` when it leaves the white no room
        (the black is taken, the white cleared)."""
    # units: target %; min_rate samples/s; flicker Hz
    def calibrate_white(self, auto: Union[None, bool, str] = None, *, target: Optional[float] = None, min_rate: float = 100,
                        flicker: int = 0) -> Optional[dict]:
        """Take the current reading of a white target as the white on all four channels, so the white
        reads ``s`` 0, ``v`` 100 (white-adapted) and sets the highs of ``ranges()``. Stored for the port
        like ``calibrate_black()``. ``ValueError("the white reading is saturated: lower gain() first")``;
        ``ValueError("the white target is too dark or not brighter than the black reference: hold a white
        sheet in front")`` when the clear channel is under 5 % of full scale or a channel is not 10 %
        above its black.

        ``auto`` (opt-in) meters the white first, so it never clips: a mode of ``auto_exposure()``
        (``"shutter"``, ``"gain"``, ``"program"``; ``True`` = ``"shutter"``; ``"manual"`` keeps the setting in
        force), then the white is the mean of the meter's 16 readings and the white **and** the setting are
        stored together as the port's default (every later ``ColorSensor(port)`` starts at that gain and
        integration time); returns ``auto_exposure()``'s dict, with ``"warning"`` when the white is under 5 %
        of full scale at the chip's default setting (taken, but a white sheet may be missing). Take the black after it, at that setting (a
        dark frame). ``target``, ``min_rate`` and ``flicker`` as ``auto_exposure()``; without ``auto`` they
        raise ``TypeError("target, min_rate and flicker need auto=")``. Without ``auto``: ``None``."""
    # units: target %; min_rate samples/s; flicker Hz
    def exposure(self, mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict:
        """The setting in force and the latest reading against it, without a wait or I2C of its own (cheap
        enough to call in a loop): ``{"gain"`` (1, 4, 16 or 60), ``"gains"`` (the chip's gains),
        ``"integration_time"`` (ms), ``"rate"`` (samples/s), ``"full_scale"`` (counts at this integration),
        ``"levels"`` (C, R, G, B in % of full scale), ``"saturated"``, ``"default"`` (the stored exposure the
        sensor starts at: ``{"gain", "integration_time", "mode"}``, or ``None`` for the chip default),
        ``"gain_steps"`` (the measured multipliers, or ``None``), ``"black_levels"`` / ``"white_levels"`` (the
        stored black and white in force as % of full scale at this setting, in the order of ``"levels"``, so
        they compare with it directly; ``None`` when that end is absent)``}``. With a ``mode`` it adds
        ``"auto"``: what ``auto_exposure(mode, target, min_rate, flicker)`` would pick from this reading
        (``{"gain", "integration_time", "level", "rate"}``, ``level`` ``None`` when the reading clips and the
        pick is the next step down; ``rate`` the readings a second it would give - Program can miss its
        ``min_rate``; or ``{"error": "..."}``), before anything is applied."""
    # units: target %; min_rate samples/s; flicker Hz
    def auto_exposure(self, mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0,
                      samples: int = 16) -> dict:
        """Meter the target in front (meant to be the white sheet) and apply the setting for this program
        (not stored). ``mode``: ``"shutter"`` (shutter priority, the default: the integration time in force
        is held, the highest gain at which the brightest channel sits at or under ``target`` % of full scale
        is picked), ``"gain"`` (the gain in force is held: a white at 25 % of full scale or more keeps the
        integration in force - below 64 cycles a longer one adds counts, not level - and only a dimmer one gets
        an integration past 64 cycles, up to the target), ``"program"``
        (the longest integration ``min_rate`` samples/s allows, then the gain), ``"manual"`` (nothing
        changes; ``target``, ``min_rate`` and ``flicker`` do nothing there). ``target`` 40..90, the white's highest allowed share of full scale (``None``: 85 in Shutter priority
        and Program, 70 in Gain priority), ``min_rate`` 1..400, ``flicker`` 0 / 50 / 60
        Hz (whole mains half-periods, Gain priority and Program), ``samples`` 1..64. Returns ``{"gain",
        "integration_time", "level"`` (% of full scale), ``"noise"`` (the samples' spread, % of the level),
        ``"steps"`` (setting changes made), ``"rate"`` (readings a second at the setting)``}``. A refusal leaves
        the setting it found. ``ValueError`` when no setting fits:
        ``"too bright at the lowest gain: raise the sensor or angle it"``, ``"too dark at the highest gain:
        a longer integration (Program or Gain priority)"``, ``"too bright at this gain: lower the gain
        (below 64 cycles the integration time does not change the level)"``, ``"too dark at the longest
        integration: raise the gain"``."""
    @overload
    def store_exposure(self) -> None: ...
    @overload
    def store_exposure(self, forget: None, /) -> None:
        """Store the gain and integration time in force as the port's default (mode ``"manual"``): every
        later ``ColorSensor(port)`` starts there. ``store_exposure(None)`` forgets it (the chip default
        again). A program's own ``gain()`` / ``integration_time()`` are RAM only until this."""
    def calibrate_gains(self, samples: int = 8) -> Tuple[float, ...]:
        """Measure the module's own gain multipliers, one per entry of ``exposure()["gains"]`` (the first
        1.0), and store them for the port, so a later gain change keeps a calibrated white white: a DARK
        target in front (a black card at the sensor's height), held still. ``ValueError`` "too bright for
        the gain steps: a darker target ..." / "too dark for the gain steps: a lighter target (a grey card)
        ..." / "a gain step is more than 8 % off its nominal value: hold the target still and try again"."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black as ``(clear, red, green, blue)`` counts per 2.4 ms cycle at 1x gain, or ``None``
        unless every channel has one; ``black_reference(None)`` clears it (and the stored one). Any other
        argument raises ``ValueError`` (use ``calibrate_black()``)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The white as ``(clear, red, green, blue)`` counts per 2.4 ms cycle at 1x gain, or ``None``
        unless every channel has one; ``white_reference(None)`` clears it (and the stored one). Any other
        argument raises ``ValueError`` (use ``calibrate_white()``)."""
    def stored_calibration(self) -> dict:
        """This port's stored colour calibration, as ``evn.color_calibration(port)``: ``{"port",
        "calibrated", "chip" ('TCS34725' / 'APDS9960' / 'TCS3430' / 'HiTechnic Color V2' / 'HiTechnic
        Color V1' / None: whose record the port holds, one per port), "stored" (this port's record is in
        flash), "pending" (a running motor kept this port's flash write back), "stamp" (seconds since 1970
        UTC; 0 = the clock was not set), "black", "white" (``(C, R, G, B)`` per cycle at 1x gain, the
        TCS3430's ``(X, Y, Z)``, a HiTechnic record's ``(R, G, B)`` counts, or None), "error" (why the last
        change was not stored, or None; a failed flash write's note goes once the retry at a later read
        writes it), "exposure" (the stored ``{"gain", "integration_time", "mode"}`` every constructor starts
        at, or None), "gain_steps" (the measured multipliers, or None)}``; "calibrated" means a black or a
        white (a record may hold an exposure alone)."""
    def clear_calibration(self) -> bool:
        """Forget the port's stored calibration (the stored exposure and gain steps too), then the one in
        force (every range); ``False`` while a running motor keeps the clear back and this sensor's old record is still in flash (the next
        ``stored_calibration()`` writes it once the motors stop); ``True`` when nothing of this
        sensor's is left in flash - also for a port with nothing stored, whatever another port waits for.
        ``RuntimeError`` when another calibration waits for the flash (a motor is driving): nothing changes.
        ``OSError`` when the flash write fails: cleared all the same (stored and in force), and the next
        ``stored_calibration()`` retries the write."""
    def ambient(self) -> int:
        """Clear channel as a percentage of full scale at the current integration time."""
    def lux(self) -> float:
        """Illuminance estimate (Adafruit linear fit; uncalibrated, depends on gain and integration time)."""
    def color_temperature(self) -> int:
        """Correlated colour temperature estimate in kelvin (McCamy; uncalibrated)."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken."""
    @overload
    def gain(self) -> int: ...
    @overload
    def gain(self, x: int, /) -> None:
        """How many times the sensor strengthens the light it measures: 1, 4, 16 or 60. With no number it gives the
        gain now. More helps in the dark; too much, and bright things all read 100 %.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.gain(4)  # for a bright floor
            print(sensor.percent())

        Analogue gain 1, 4, 16 (default) or 60; anything else raises ``ValueError``. For this program
        only: ``ColorSensor(port)`` starts at the port's stored exposure (``store_exposure()``,
        ``calibrate_white(auto=...)``), else at 16."""
    @overload
    def integration_time(self) -> float: ...
    @overload
    # units: ms ms
    def integration_time(self, ms: float, /) -> float:
        """Integration time 2.4..614.4 ms in 2.4 ms steps (default 2.4); longer = more counts, slower.
        Returns the value actually set. For this program only, as ``gain()``."""
    @overload
    def wait_time(self) -> float: ...
    @overload
    # units: ms ms
    def wait_time(self, ms: float, /) -> float:
        """Pause between integrations, 0 (off, default)..7372.8 ms; returns the value actually set
        (the int ``0`` when off)."""
    @overload
    def thresholds(self) -> Tuple[int, int, int]: ...
    @overload
    def thresholds(self, low: int, high: int, persistence: int = 1, /) -> None:
        """Clear-channel window: below ``low`` or above ``high`` for ``persistence`` cycles
        (0 = every cycle, 1, 2, 3, 5, 10 .. 60) latches ``interrupt()`` until ``clear_interrupt()``.
        ``thresholds(low)`` alone raises ``TypeError``; values outside 0..65535 raise ``ValueError``."""
    def interrupt(self) -> bool:
        """The sensor's latched out-of-window flag (``STATUS.AINT``, read from the chip).

        At the default persistence of 0 ("every cycle") the chip re-asserts the flag on every
        integration whatever the thresholds are, so this reads ``True`` as soon as ``thresholds()``
        has been called: pass a persistence of 1 or more for a flag that means "the clear count left
        the window"."""
    def clear_interrupt(self) -> None:
        """Clear the latched ``interrupt()`` flag on the chip. ``OSError`` while the sensor is unplugged."""
    def id(self) -> int:
        """0x44 (TCS34725 / 34721) or 0x4D (TCS34727 / 34723)."""
    def close(self) -> None:
        """Put the sensor to sleep and release the port."""


class ADC:
    """ADS1115 16-bit ADC (an EVN Standard Peripheral) on I2C port 1..16.

    Inputs: 0..3 = AIN0..AIN3 to ground, 4 = AIN0-AIN1, 5 = AIN0-AIN3, 6 = AIN1-AIN3,
    7 = AIN2-AIN3. Defaults: input 0, **+/-4.096 V** (the 3.3 V module's
    inputs never exceed 3.6 V, so 4.096 V covers them at 1.5x the resolution of 6.144 V),
    860 samples per second. The firmware scans the enabled inputs in the background; readings come
    from its cache. A setter returns once every scanned input has a conversion under the new setting,
    so the first sample after a setter costs one extra conversion (the one in flight is discarded).

    A conversion costs about 3 ms at 860 samples per second
    and 151 ms at 8 (the chip converts ~20 % slower than its nominal rate; the driver learns the
    margin per data rate). Never exceed VDD + 0.3 V (3.6 V) on a pin.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no ADS1115 on port %d (I2C 0x48)")``;
    ``OSError(EIO)`` when all 4 slots are taken, ``OSError(ETIMEDOUT)`` when the first conversion
    does not arrive; ``ValueError("input must be 0..7")``; ``ValueError("input %d is not enabled: see
    inputs()")`` for an input that is not scanned; ``OSError("ADC on port %d not responding")`` while
    unplugged; ``ValueError("ADC is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def raw(self, input: Optional[int] = None, /) -> int:
        """Latest 16-bit code of ``input`` (``None`` = the first enabled one, or the continuous one)."""
    def voltage(self, input: Optional[int] = None, /) -> float:
        """Latest conversion of ``input`` in volts (cached)."""
    def read(self, input: Optional[int] = None, /) -> float:
        """Wait for the next conversion of ``input`` and return it in volts."""
    @overload
    def inputs(self) -> Tuple[int, ...]: ...
    @overload
    def inputs(self, seq: Union[int, Sequence[int]], /) -> None:
        """The inputs scanned in turn (a single int or a sequence; each takes about 1.2/data_rate
        + 0.7 ms, ~3 ms at 860 samples per second).
        An empty set raises ``ValueError("at least one input")``."""
    @overload
    def range(self) -> float: ...
    @overload
    # units: volts V
    def range(self, volts: float, /) -> None:
        """Full scale: 6.144, 4.096 (default), 2.048, 1.024, 0.512 or 0.256 V. Never exceed VDD + 0.3 V on a pin."""
    @overload
    def data_rate(self) -> int: ...
    @overload
    # units: sps samples/s
    def data_rate(self, sps: int, /) -> None:
        """8, 16, 32, 64, 128, 250, 475 or 860 (default) samples per second."""
    @overload
    def continuous(self) -> Optional[int]: ...
    @overload
    def continuous(self, input: Optional[int], /) -> None:
        """Convert one input back to back at the data rate (``None`` returns to scanning). The chip has
        no data-ready flag in this mode, so a read can repeat or skip a conversion."""
    def age(self, input: Optional[int] = None, /) -> int:
        """ms since the cached conversion of ``input``."""
    def close(self) -> None:
        """Put the ADS1115 in power-down and release the port. Idempotent; every other call then raises ``ValueError("ADC is closed")``."""


class EnvSensor:
    """BME280 temperature / pressure / humidity sensor (an EVN Standard Peripheral) on I2C port 1..16.

    Defaults are the datasheet's indoor-navigation setting (pressure x16,
    temperature x2, humidity x1, IIR filter 16, 0.5 ms standby). In normal mode a new measurement
    arrives every measurement time plus the standby (40.5 ms at the defaults, about 24.7 readings a
    second); ``measurement_time()`` reports the datasheet's **worst case** for one measurement, which
    is longer. A setting change returns once the first measurement wholly under the new setting exists
    (about two measurement times, 80 ms at the defaults). Skipping the temperature channel makes all
    three values ``None`` (pressure and humidity compensation need it).

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no BME280 on port %d (I2C 0x76)")``;
    ``OSError(EIO)`` when all 4 slots are taken; ``OSError(ETIMEDOUT)`` when no measurement arrives
    within the budget; ``OSError("environment sensor on port %d not responding")`` while unplugged;
    ``ValueError("environment sensor is closed")`` after ``close()``.

    Known limit: a fingertip (or a mounting) covering the vent hole in the metal can reads about
    100 Pa high until it is lifted.
    """
    def __init__(self, port: int, /) -> None: ...
    def temperature(self) -> Optional[float]:
        """Degrees Celsius (``None`` while the channel is skipped)."""
    def pressure(self) -> Optional[float]:
        """Pascals."""
    def humidity(self) -> Optional[float]:
        """Percent relative humidity."""
    def all(self) -> Tuple[Optional[float], Optional[float], Optional[float]]:
        """``(temperature, pressure, humidity)`` from the same measurement."""
    def read(self) -> Tuple[Optional[float], Optional[float], Optional[float]]:
        """Wait for the next measurement and return ``(temperature, pressure, humidity)``."""
    def raw(self) -> Tuple[int, int, int]:
        """``(adc_t, adc_p, adc_h)`` uncompensated codes."""
    @overload
    def oversampling(self) -> Tuple[int, int, int]: ...
    @overload
    def oversampling(self, *, temperature: Optional[int] = None, pressure: Optional[int] = None,
                     humidity: Optional[int] = None) -> None:
        """0 (skip), 1, 2, 4, 8 or 16 per channel. ``None`` keeps the current value; anything else
        raises ``ValueError``."""
    @overload
    def filter(self) -> int: ...
    @overload
    def filter(self, coefficient: int, /) -> None:
        """IIR filter 0 (off), 2, 4, 8 or 16."""
    @overload
    def standby(self) -> float: ...
    @overload
    # units: ms ms
    def standby(self, ms: float, /) -> None:
        """Normal-mode pause between measurements: 0.5, 10, 20, 62.5, 125, 250, 500 or 1000 ms."""
    @overload
    def forced(self) -> int: ...
    @overload
    # units: interval_ms ms
    def forced(self, interval_ms: int, /) -> None:
        """One host-triggered measurement every ``interval_ms``, 0..2000000 (0 = back to normal mode);
        above that raises ``ValueError("interval must be 0..2000000 ms")``."""
    def measurement_time(self) -> float:
        """Worst-case ms for one measurement at the current oversampling (the datasheet's bound, not
        the typical time the schedule uses)."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Put the BME280 in sleep mode and release the port. Idempotent; every other call then raises ``ValueError("environment sensor is closed")``."""


class Compass:
    """QMC5883L or HMC5883L 3-axis magnetometer (an EVN Standard Peripheral) on I2C port 1..16.

    Body frame: X forward, Y left, Z up (``axes()`` says which sensor axes those are).
    ``heading()`` is 0..360 degrees clockwise from ``north()``. Calibrate once with
    ``calibrate()`` ... ``calibrate_stop()`` while tumbling the sensor (or ``planar=True``
    while spinning a floor robot); ``calibrate_stop()`` stores the result on the board for the port and
    every later ``Compass(port)`` installs it (``evn.compass_calibration(port)`` reads it).
    ``calibrate_stop()`` raises ``ValueError`` when the sensor did not move through enough
    directions (coverage 0 for a still sensor) **and keeps collecting**, so turn some more and stop
    again, or give up with ``calibrate_cancel()``. A flat ring of samples is refused by the 3-D fit;
    a floor robot uses ``calibrate(planar=True)``.
    A calibration corrects the sensor, not the room: keep the compass at one place on the robot,
    away from motors (their magnets change the field as the robot moves).

    A second ``Compass(port)`` on an open port keeps the calibration, the ``axes()`` it was made in
    and the ``north()`` reference; ``close()`` drops them. ``axes()`` set to what it already is is a no-op; a real change clears the
    fit. HMC5883L: 75 Hz, a setter returns after two periods (~30 ms) with the first reading under
    the new setting. The QMC5883L variant has not been tried on a module yet.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no QMC5883L/HMC5883L on port %d ...")``;
    ``OSError(EIO)`` when all 4 slots are taken, ``OSError(ETIMEDOUT)`` for no first sample;
    ``OSError("compass on port %d not responding")`` while unplugged;
    ``ValueError("Compass is closed")`` from every call after ``close()``; ``ValueError`` for a
    setting the chip on the port does not have (``temperature()`` on an HMC, ``bias()`` /
    ``self_test()`` on a QMC) or a value it does not accept.
    """
    def __init__(self, port: int, /) -> None: ...
    def raw(self) -> Tuple[int, int, int]:
        """Sensor-frame counts."""
    def field(self) -> Tuple[float, float, float]:
        """Calibrated field in gauss, body frame. A planar calibration (``calibrate(planar=True)``) corrects x and y
        only: z is then the sensor's own reading, the robot's iron included."""
    def heading(self) -> float:
        """Degrees 0..360 clockwise from north - the direction of the horizontal field, whatever its size.
        ``heading_confidence()`` says how far that field can be trusted as the Earth's; read it beside a heading
        the program acts on."""
    def heading_confidence(self) -> float:
        """0..1, measured from this sample's field strength: 1 when |field| equals the calibration's fitted
        radius, falling to 0 at 25 % off it (a motor's magnets 10 cm away cancelled three quarters of the Earth's
        field on the bench and read 0). After a planar calibration (``calibrate(planar=True)``) the fit is the
        horizontal circle, so the horizontal part of the field is measured against it: the Earth's vertical
        field, which the planar fit does not see, does not count. Without a fitted radius (no ``calibrate()``, or one installed with
        ``calibration(offset, matrix)``, which carries no radius) only a coarse test is possible: 0.5 when |field| is inside the
        Earth's 0.25..0.65 G, else 0. ``Pose`` drops compass samples whose confidence is 0."""
    def field_strength(self) -> float:
        """|field| in gauss (calibrated when a calibration is set). The Earth's field is 0.25..0.65 G. After a planar
        calibration it is the horizontal field only (x and y, what the planar fit calibrates; compare it with
        ``stored_calibration()["field"]``), which is smaller: from about 0.1 G at high latitudes to 0.4 G near the equator."""
    def read(self) -> float:
        """Heading after the next new sample."""
    # units: heading deg
    def north(self, heading: float = 0, /) -> None:
        """The current direction reads as ``heading`` from now on."""
    def temperature(self) -> float:
        """QMC5883L only: relative temperature in degrees Celsius (no factory offset).
        ``ValueError`` on an HMC5883L."""
    def overflow(self) -> bool:
        """The last measurement was out of range for the current ``range()``."""
    def overrun(self) -> bool:
        """A measurement was lost before the last read (the QMC5883L's DOR flag; always ``False`` on
        an HMC5883L, which has no such flag)."""
    def chip(self) -> str:
        """``'QMC5883L'`` or ``'HMC5883L'``."""
    @overload
    def axes(self) -> Tuple[str, str]: ...
    @overload
    def axes(self, *, top: Optional[str] = None, front: Optional[str] = None) -> None:
        """Sensor axes pointing up and forward (``'x'``, ``'y'``, ``'z'``, or ``'-x'`` ...). ``None``
        keeps the current value; two equal axes raise ``ValueError``. Setting the axes to what they
        already are changes nothing; a real change clears the installed calibration."""
    @overload
    def data_rate(self) -> float: ...
    @overload
    # units: hz Hz
    def data_rate(self, hz: float, /) -> None:
        """QMC 10/50/100/200 Hz; HMC 0.75/1.5/3/7.5/15/30/75 Hz. The getter is a float on both chips."""
    @overload
    def range(self) -> float: ...
    @overload
    # units: gauss gauss
    def range(self, gauss: float, /) -> None:
        """QMC 2 or 8 G; HMC 0.88, 1.3 (default), 1.9, 2.5, 4.0, 4.7, 5.6 or 8.1 G. The getter is a
        float on both chips. Lowering an HMC below 4.0 G while a ``bias()`` is set raises ``ValueError``."""
    @overload
    def oversampling(self) -> int: ...
    @overload
    def oversampling(self, n: int, /) -> None:
        """QMC OSR 64/128/256/512; HMC averages 1/2/4/8."""
    @overload
    def bias(self) -> int: ...
    @overload
    def bias(self, mode: int, /) -> None:
        """HMC5883L self-test strap: 0 normal, 1 positive, 2 negative. The strap adds about 1.16 Ga and
        saturates every range under 4.0 G, so a non-zero bias needs ``range(4.0)`` or higher first (else
        ``ValueError``, whose message names ``range(4.0)``) - or use ``self_test()``, which sets the datasheet's gain
        itself."""
    def self_test(self, *, negative: bool = False, raw: bool = False) -> Tuple[object, object, object]:
        """HMC5883L only (``ValueError`` on a QMC): the datasheet's self test, run at the gain the
        datasheet prescribes with the settings put back afterwards. Returns ``(ok_x, ok_y, ok_z)``
        booleans, or the raw strap counts with ``raw=True``; ``negative=True`` uses the negative strap."""
    def calibrate(self, planar: bool = False) -> None:
        """Start collecting samples for the hard/soft-iron fit (``planar=True`` fits the horizontal
        ellipse for a robot that only turns on the floor)."""
    def calibrate_progress(self) -> Tuple[int, float]:
        """``(samples, coverage 0..1)``."""
    def calibrate_directions(self) -> Tuple[int, int, bool]:
        """``(mask, current, planar)``: the directions seen so far as a bit mask (bit n = cx + 3*cy + 9*cz,
        each 0/1/2 for below/inside/above the dead band of that axis of the field around its centre,
        body frame; 26 bits, the 8 with cz = 1 in planar mode), the latest reading's direction (-1 =
        none) and the mode - for a live coverage view. ``ValueError`` when no collection runs."""
    def calibrate_stop(self) -> Tuple[float, float, int]:
        """Fit and install the calibration, and store it in flash for this port with the date (every
        later ``Compass(port)`` with the same axes starts with it); ``(residual, coverage, samples)``. ``ValueError`` when
        ``calibrate()`` was not started, and ``ValueError("calibration refused: ...")`` when there are
        not enough samples or directions - collection then continues, so turn more and call again."""
    def calibrate_cancel(self) -> None:
        """End a collection without fitting (the way out of a refused ``calibrate_stop()``)."""
    def stored_calibration(self) -> dict:
        """This port's stored calibration: ``{"port", "calibrated", "busy", "stored" (this port's record
        is in flash), "pending" (this port's change waits for the flash: a motor was driving; another
        port's waiting write does not count), "stamp", "planar", "coverage" (0..1), "residual", "field"
        (gauss), "samples", "chip", "top", "front", "offset" (gauss), "error" (why the last calibration was
        not stored, or None; a failed flash write's note goes once the retry at a later read writes it)}``."""
    def clear_calibration(self) -> bool:
        """Forget this port's stored calibration and the one in force. ``True`` when nothing of it is
        left in flash (also for a port with nothing stored, or a record that never reached flash);
        ``False`` while a motor drives and the old record is still in flash, its clear waiting (the next
        ``stored_calibration()`` writes it). ``RuntimeError`` when another calibration waits for the
        flash (a motor is driving): nothing changes, a collection in progress goes on. ``OSError`` when the
        flash write fails: cleared all the same, and the next ``stored_calibration()`` retries the write."""
    @overload
    def calibration(self) -> Optional[Tuple[Tuple[float, float, float], Tuple[Tuple[float, float, float], Tuple[float, float, float], Tuple[float, float, float]]]]: ...
    @overload
    def calibration(self, offset: Optional[Sequence[float]], matrix: Optional[Sequence[Sequence[float]]] = None, /) -> None:
        """Install a stored ``(offset, matrix)`` or clear it with ``calibration(None)``. An offset alone
        installs the identity matrix (a hard-iron-only calibration)."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Put the magnetometer in standby and release the port (the calibration in use and the ``north()`` reference go with it). Idempotent; every other call then raises ``ValueError("Compass is closed")``."""


class TouchArray:
    """Twelve touch pads on I2C port 1 to 16, numbered 0 to 11. A pad feels a finger, and so does a wire or a piece of
    foil joined to it.

    Example::

        from evn import TouchArray

        pads = TouchArray(6)
        if pads.read(0):
            print("pad 0 is touched")

    MPR121 12-electrode capacitive touch array (an EVN Standard Peripheral) on I2C port 1..16.

    Touch status every 4 ms, filtered data every 50 ms; auto-configuration sets the charge per
    electrode at every start. A bare finger moves a pad by about 500
    counts against the default 12 / 6 thresholds (lower them for a pad under a cover); a hand 1 cm
    above moves it by at most 6; proximity needs ``electrodes(12, proximity=3)``; hot-plug recovers
    by itself. The constructor takes about 55 ms alone (reset, 76 register writes, auto-configuration,
    two status periods; each start-up step waits its turn among the other I2C devices open, ~0.3 s
    with nine others in the host model); a setter about 52 ms at the 4 ms status period (26 polls of three writes, then
    the restart and its periods; 171 ms at the 64 ms period), and returns with the first sample
    under the new setting.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no MPR121 on port %d (I2C 0x5a)")``;
    ``OSError(EIO)`` when all 4 slots are taken, ``OSError(ETIMEDOUT)`` for no first sample;
    ``OSError("touch array on port %d not responding")`` while unplugged;
    ``ValueError("touch array is closed")`` after ``close()``;
    ``ValueError("channel must be 0..12 (12 = proximity)")`` for a bad channel.
    """
    def __init__(self, port: int, /) -> None: ...
    def touched(self) -> int:
        """All twelve pads in one number: pad 0 adds 1, pad 1 adds 2, pad 2 adds 4, and so on, twice as much each
        time. 0 says that none is touched.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            if pads.touched() == 0:
                print("no pad is touched")

        Bitmask, bit n = electrode n touched (bit 12 = proximity)."""
    def read(self, channel: int, /) -> bool:
        """``True`` while pad ``channel`` is touched (0 to 11).

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            print(pads.read(0))

        True while electrode ``channel`` (0..11, 12 = the proximity channel) is touched. A channel outside 0..12 raises ``ValueError``."""
    def pressed(self) -> bool:
        """Any electrode touched (the proximity channel excluded)."""
    def proximity(self) -> bool:
        """Needs ``electrodes(..., proximity=1|2|3)``."""
    def events(self) -> Tuple[int, int]:
        """Which pads were touched and which were let go since you last asked: two numbers, added up as in
        ``touched()``. Asking clears them.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            touched, let_go = pads.events()
            print(touched, let_go)

        ``(pressed_mask, released_mask)`` accumulated since the previous call (read and clear)."""
    def data(self, channel: int, /) -> Tuple[int, int]:
        """What pad ``channel`` measures now, and what it measures at rest. A touch pulls the first number below the
        second.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            now, rest = pads.data(0)
            print(rest - now)  # grows with a touch

        ``(filtered, baseline)`` 10-bit values, refreshed every 50 ms."""
    @overload
    def thresholds(self) -> Tuple[int, int]:
        """No argument: channel 0's ``(touch, release)`` pair, which an all-channel set applies to
        every channel."""
    @overload
    def thresholds(self, channel: int, /) -> Tuple[int, int]:  # type: ignore[overload-overlap]  # one bare int is the channel (the binding's rule)
        """One bare positional argument is the **channel to read**, not ``touch``: it returns that
        channel's ``(touch, release)``."""
    @overload
    def thresholds(self, *, channel: int) -> Tuple[int, int]:  # type: ignore[overload-overlap]
        """``channel=n`` without ``touch`` / ``release`` is a getter too: that channel's
        ``(touch, release)``."""
    @overload
    def thresholds(self, touch: Optional[int] = None, release: Optional[int] = None, *,
                   channel: Optional[int] = None) -> None:
        """Set the touch / release deltas below the baseline, in counts (0..255). ``channel=None``
        (the default) sets every channel, **including the proximity channel 12**. To set ``touch``
        alone, name it: ``thresholds(touch=3)``. ``thresholds(3, channel=2)`` raises ``TypeError``
        (a bare positional with ``channel=`` is ambiguous)."""
    @overload
    def debounce(self) -> Tuple[int, int]: ...
    @overload
    def debounce(self, touch: int, release: int, /) -> None:
        """0..7 consecutive samples each; one argument alone raises ``TypeError``."""
    @overload
    def electrodes(self) -> Tuple[int, int]: ...
    @overload
    def electrodes(self, count: Optional[int] = None, proximity: Optional[int] = None) -> None:
        """Scan ELE0..count-1 (1..12); proximity 0 off, 1 = ELE0..1, 2 = ELE0..3, 3 = ELE0..11 summed
        as channel 12. ``None`` keeps the current value, so ``electrodes(4)`` keeps the proximity
        setting and ``electrodes(proximity=3)`` keeps the count."""
    @overload
    def sampling(self) -> Tuple[int, int, int]: ...
    @overload
    # units: interval_ms ms
    def sampling(self, first: int, second: int, interval_ms: int, /) -> None:
        """First filter 6/10/18/34 samples, second filter 4/6/10/18, interval 1/2/4/8/16/32/64/128 ms.
        Fewer than three arguments raise ``TypeError``."""
    @overload
    def charge(self) -> Tuple[int, float]: ...
    @overload
    # units: current_uA uA; time_us us
    def charge(self, current_uA: int, time_us: float, /) -> None:
        """Global charge current 0..63 uA and time 0, 0.5, 1, 2, 4, 8, 16 or 32 us. This is what the
        electrodes run at while auto-configuration is off; with it on the chip's own search overrides
        it at every start."""
    @overload
    def autoconfig(self) -> Tuple[bool, bool, int, int, int]: ...
    @overload
    # units: vdd V
    def autoconfig(self, enable: bool, reconfig: Optional[bool] = None, vdd: Optional[float] = None) -> None:
        """Auto-configuration of the charge per electrode at every start (``enable``) and
        re-configuration when an electrode drifts out of range (``reconfig``, follows ``enable``
        unless given). ``vdd`` (1.71..3.6 V) recomputes the USL / TL / LSL levels.
        ``autoconfig(False)`` = the ``charge()`` setting applies to every electrode and nothing
        changes it. The getter returns ``(enabled, reconfig, usl, tl, lsl)``."""
    def out_of_range(self) -> int:
        """Bitmask of channels that failed auto-configuration."""
    def overcurrent(self) -> bool:
        """An over-current fault has been seen since the object was opened or ``clear_overcurrent()``
        was called. The driver recovers from the fault by itself (clear, reset, reconfigure), so a
        fault would otherwise be invisible to a program that was not reading at that instant."""
    def clear_overcurrent(self) -> None:
        """Forget a recorded over-current fault, so ``overcurrent()`` reads False until the next one."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Put the MPR121 in stop mode and release the port. Idempotent; every other call then raises ``ValueError("touch array is closed")``."""


class GestureSensor:
    """APDS-9960 gesture / proximity / colour sensor (an EVN Standard Peripheral) on I2C port 1..16.

    Every setter
    returns with the first sample under the new setting: the first reading of every engine that is on,
    or the gesture-mode report. The constructor returns the same way: ~20-40 ms alone, ~0.1 s with
    eight other I2C devices open in the host model (each start-up step waits its turn).

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no APDS-9960 on port %d (I2C 0x39)")``;
    ``OSError("no free GestureSensor slot for port %d (%d in use)")`` when all 4 slots are taken;
    ``OSError("gesture sensor on port %d gave no first sample")`` / ``"... gave no sample under the
    new setting"`` on a timeout; ``OSError("gesture sensor on port %d not responding")`` while
    unplugged, and from the constructor or a setter once the sensor is found gone (~0.25 s after the
    sensor's next reading finds it: at the call when it was already unplugged, else within one colour /
    proximity cycle + 0.25 s of the pull - not at the end of the wait; a setter within ~0.25 s of a
    replug may raise it too: call it again); ``OSError("gesture sensor on port %d is in gesture mode (an
    object within the gesture threshold): colour and proximity are suspended until it moves away, or
    engines(gesture=False)")``
    from ``proximity()``, the colour getters and ``age()`` when the chip entered gesture mode before
    any reading was taken (a sensor lying face down at power-up, or right after a setter);
    ``ValueError("gesture sensor is closed")`` after ``close()``;
    ``ValueError("colour engine is off: engines(colour=True)")`` /
    ``ValueError("gesture engine is off: engines(gesture=True)")`` with an engine disabled.
    """
    def __init__(self, port: int, /) -> None: ...
    def gesture(self) -> Optional[str]:
        """``'up'``, ``'down'``, ``'left'``, ``'right'`` (each gesture once) or ``None``: the direction the
        hand moved with the module's label upright (``'up'`` = from the bottom edge toward the top edge)."""
    # units: timeout ms (1000 ms is 1 second)
    def read_gesture(self, timeout: Optional[int] = 5000) -> Optional[str]:
        """Wait up to ``timeout`` ms for the next gesture (``None`` keeps the 5000 ms default).
        A negative timeout raises ``ValueError("timeout must be >= 0 ms")``."""
    def gesture_detail(self) -> Tuple[Optional[str], Optional[str], Optional[str], int, int, int, bool]:
        """``(gesture, up_down, left_right, ud_delta, lr_delta, datasets, overflow)`` of the last
        gesture; the first three are direction names or ``None``."""
    def proximity(self) -> int:
        """0..255, higher = closer. While an object is held still inside the gesture entry threshold the
        chip stays in gesture mode and this value (and the colour) stops updating until it moves away;
        ``age()`` grows and ``status()[4]`` is ``True``; use ``engines(gesture=False)`` to track a
        stationary object. With no reading taken yet (the object there from power-up) it raises
        ``OSError("... is in gesture mode ...")`` instead of a stale value."""
    def raw(self) -> Tuple[int, int, int, int]:
        """``(clear, red, green, blue)`` counts (needs the colour engine)."""
    def rgb(self) -> Tuple[int, int, int]:
        """``(r, g, b)`` 0..255, each channel relative to the clear channel (needs the colour engine)."""
    def hsv(self, normalized: bool = True) -> Color:
        """The reading as a ``Color`` (``.h`` 0..359, ``.s`` 0..100, ``.v`` 0..100), through the black /
        white calibration installed on this sensor when it has one (the port's stored record; the
        reading ``color()`` classifies), each channel as its % of full scale with none;
        ``normalized=False`` is the raw full-scale reading regardless (value = the strongest channel),
        as ``ColorSensor.hsv()``."""
    def color(self) -> Optional[Color]:
        """Nearest of ``detectable_colors()`` to the calibrated reading, or ``None`` when that set is
        empty. Call ``calibrate_black()`` and ``calibrate_white()`` once first (stored for the port)."""
    def color_match(self) -> Tuple[Optional[Color], float]:
        """``(color(), confidence)`` from one reading, as ``ColorSensor.color_match()``: the margin to the
        runner-up (1.0 on the colour, 0.0 halfway between two)."""
    def calibrate_black(self) -> None:
        """Take the current colour reading as the black, as ``ColorSensor.calibrate_black()``: stored for
        the port, valid across ``gain()`` / ``integration_time()`` changes, the same ``ValueError`` s.
        The gesture sensor's LED is infrared, so its colour sees the ROOM light and "nothing in front" is
        its brightest reading: the black is the sensor **covered completely** (a hand or a black card on
        it). Call ``engines(gesture=False)`` first: gesture mode freezes the colour reading, and a reading
        taken in gesture mode, or before the chip last left it (until the next colour cycle ends), or
        more than two colour cycles old raises ``ValueError("colour reading is stale:
        engines(gesture=False) first, or move the card")``; a long ``integration_time()`` or
        ``wait_time()`` is fine. One colour calibration per port: calibrating a ``GestureSensor`` on a port replaces a
        ``ColorSensor``'s record there and the reverse; a record of the other chip is not installed but
        ``stored_calibration()['chip']`` shows it. Not yet
        benched (no APDS-9960 on the rig)."""
    # units: target %; min_rate samples/s; flicker Hz
    def calibrate_white(self, auto: Union[None, bool, str] = None, *, target: Optional[float] = None, min_rate: float = 100,
                        flicker: int = 0) -> Optional[dict]:
        """Take the current colour reading of a white sheet a few cm in front, in the room light and not
        shading the module, as the white, as ``ColorSensor.calibrate_white()``: the white then reads
        ``s`` 0, ``v`` 100; stored for the port. ``engines(gesture=False)`` first; a stale reading is
        refused as for ``calibrate_black()``. ``auto`` meters first and stores the setting with the white,
        as ``ColorSensor.calibrate_white(auto=...)`` (in a dim room ``"gain"``: a longer integration)."""
    # units: target %; min_rate samples/s; flicker Hz
    def exposure(self, mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict:
        """The colour setting in force and the latest reading against it, as ``ColorSensor.exposure()``
        (``"gain"`` the colour gain 1, 4, 16 or 64; ``"levels"`` C, R, G, B)."""
    # units: target %; min_rate samples/s; flicker Hz
    def auto_exposure(self, mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0,
                      samples: int = 16) -> dict:
        """Meter the white in front and apply the colour gain / integration for this program, as
        ``ColorSensor.auto_exposure()``. Lit by the room, the white is often dim at one cycle: Gain
        priority (``"gain"``) lengthens the integration past 178 ms to bring it up."""
    @overload
    def store_exposure(self) -> None: ...
    @overload
    def store_exposure(self, forget: None, /) -> None:
        """Store the colour gain and integration time in force as the port's default, as
        ``ColorSensor.store_exposure()``; ``store_exposure(None)`` forgets it."""
    def calibrate_gains(self, samples: int = 8) -> Tuple[float, ...]:
        """Measure the colour gain multipliers on a dark target (a hand cupped over the sensor, not pressed
        on it) and store them for the port, as ``ColorSensor.calibrate_gains()``."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black as ``(clear, red, green, blue)`` counts per 2.78 ms cycle at 1x gain, or ``None``;
        ``black_reference(None)`` clears it (and the stored one)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The white as ``(clear, red, green, blue)`` counts per 2.78 ms cycle at 1x gain, or ``None``;
        ``white_reference(None)`` clears it (and the stored one)."""
    def stored_calibration(self) -> dict:
        """This port's stored colour calibration, the dict of ``evn.color_calibration(port)``: "chip" is whose
        record it is ('APDS9960', 'TCS34725', 'HiTechnic Color V2' / 'V1' or None), "black" / "white" are
        ``(C, R, G, B)`` per cycle at 1x gain - a HiTechnic record's ``(R, G, B)`` counts - or None."""
    def clear_calibration(self) -> bool:
        """Forget the port's stored calibration (the stored exposure and gain steps too), then the one in
        force; ``False`` while a running motor keeps the clear back and this sensor's old record is still in
        flash, ``True`` when nothing of it
        is left in flash (also for a port with nothing stored, whatever another port waits for).
        ``RuntimeError`` (another calibration waits for the flash) changes nothing; ``OSError`` (the flash
        write failed) clears both all the same, and the next ``stored_calibration()`` retries the write."""
    @overload
    def detectable_colors(self) -> Sequence[Color]: ...
    @overload
    def detectable_colors(self, colors: Sequence[Color], /) -> None:
        """The colours ``color()`` chooses from (default: red, yellow, green, blue, white, none); pass a sequence of ``Color`` to change them. Anything that is not a ``Color`` raises ``TypeError``."""
    def ambient(self) -> int:
        """Clear channel as a percentage of full scale."""
    @overload
    def engines(self) -> Tuple[bool, bool, bool]: ...
    @overload
    def engines(self, *, colour: Optional[bool] = None, proximity: Optional[bool] = None,
                gesture: Optional[bool] = None) -> None:
        """``None`` keeps the current state of that engine."""
    @overload
    def gain(self) -> Tuple[int, int, int]: ...
    @overload
    def gain(self, *, colour: Optional[int] = None, proximity: Optional[int] = None,
             gesture: Optional[int] = None) -> None:
        """colour 1/4/16/64, proximity 1/2/4/8, gesture 1/2/4/8; ``None`` keeps the current value."""
    @overload
    def integration_time(self) -> float: ...
    @overload
    # units: ms ms
    def integration_time(self, ms: float, /) -> float:
        """Colour ADC integration 2.78..711.7 ms in 2.78 ms steps; returns the value actually set."""
    @overload
    def led(self) -> Tuple[float, float, int]: ...
    @overload
    # units: proximity mA; gesture mA; boost %
    def led(self, *, proximity: Optional[float] = None, gesture: Optional[float] = None,
            boost: Optional[int] = None) -> None:
        """LED current 100/50/25/12.5 mA per engine, boost 100/150/200/300 %; ``None`` keeps the current
        value. The getter returns ``(proximity_mA, gesture_mA, boost_percent)``."""
    @overload
    def pulses(self) -> Tuple[Tuple[int, int], Tuple[int, int]]: ...
    @overload
    def pulses(self, *, proximity: Optional[Tuple[int, int]] = None,
               gesture: Optional[Tuple[int, int]] = None) -> None:
        """``(count, length_us)`` per engine; count 1..64, length 4/8/16/32 us."""
    @overload
    def gesture_config(self) -> Tuple[int, int, int, int, float, int, int]: ...
    @overload
    # units: wait ms
    def gesture_config(self, *, entry: Optional[int] = None, exit: Optional[int] = None,
                       fifo_threshold: Optional[int] = None, dimensions: Optional[int] = None,
                       wait: Optional[float] = None, exit_mask: Optional[int] = None,
                       exit_persistence: Optional[int] = None) -> None:
        """entry / exit 0..255, fifo_threshold 1/4/8/16 datasets, dimensions 0..3,
        wait 0/2.8/5.6/8.4/14/22.4/30.8/39.2 ms, exit_mask 0..15, exit_persistence 1/2/4/7.
        ``None`` keeps the current value. The getter returns
        ``(entry, exit, fifo_threshold, dimensions, wait_ms, exit_mask, exit_persistence)``."""
    @overload
    def thresholds(self) -> Tuple[int, int, int, int, int, int]: ...
    @overload
    def thresholds(self, *, als: Optional[Tuple[int, int, int]] = None,
                   proximity: Optional[Tuple[int, int, int]] = None) -> None:
        """``(low, high, persistence)`` per engine: ALS 0..65535 with persistence 0, 1, 2, 3, 5, 10 .. 60;
        proximity 0..255 with persistence 0..15. The getter returns the six values in one flat tuple."""
    def status(self) -> Tuple[bool, bool, bool, bool, bool]:
        """``(als_int, prox_int, als_saturated, prox_saturated, in_gesture)``; ``in_gesture`` is the
        chip's ``GCONF4.GMODE`` bit - ``True`` while the chip is decoding a gesture and its proximity
        and colour engines are suspended."""
    def clear_interrupts(self) -> None:
        """Clear the latched ALS and proximity interrupts on the chip (``status()``). ``OSError`` while the sensor is unplugged."""
    @overload
    def offsets(self) -> Tuple[int, int, int, int, int, int]: ...
    @overload
    def offsets(self, prox_ur: int, prox_dl: int, g_up: int, g_down: int, g_left: int, g_right: int, /) -> None:
        """Six sign/magnitude bytes 0..255; any other number of arguments raises ``TypeError``."""
    @overload
    def photodiodes(self) -> Tuple[int, bool]: ...
    @overload
    def photodiodes(self, mask: Optional[int] = None, compensate: Optional[bool] = None) -> None:
        """Proximity diode masking: ``mask`` 0..15 (U D L R bits disable a diode), ``compensate``
        enables the chip's gain compensation. With neither given this is the getter, which returns
        ``(mask, compensate)``."""
    @overload
    def wait_time(self) -> float: ...
    @overload
    # units: ms ms
    def wait_time(self, ms: float, /) -> float:
        """Pause between ALS / proximity cycles, 0..8540 ms (0 = off); returns the value actually set
        (the int ``0`` when off)."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken."""
    def id(self) -> int:
        """0xAB, or 0xA8 on the alternate part the EVN module carries."""
    def close(self) -> None:
        """Put the APDS-9960 to sleep and release the port. Idempotent; every other call then raises ``ValueError("gesture sensor is closed")``."""


class DistanceSensor:
    """A distance sensor on I2C port 1 to 16. It sends out light that you cannot see and measures, in mm, how far away
    the nearest thing in front of it is.

    Example::

        from evn import DistanceSensor

        front = DistanceSensor(5)
        print(front.distance())

    VL53L0X time-of-flight distance sensor (an EVN Standard Peripheral) on I2C port 1..16.

    The constructor runs the ST soft reset and
    initialisation (about 100 ms) and starts continuous ranging; every setter re-runs part of the
    init and returns with the first measurement under the new setting.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no VL53L0X on port %d (I2C 0x29)")``;
    ``OSError("no free DistanceSensor slot for port %d (%d in use)")`` when all 4 slots are taken;
    ``OSError("distance sensor on port %d gave no first measurement")`` / ``"... gave no measurement
    under the new setting"`` on a timeout; ``OSError("distance sensor on port %d not responding")``
    while unplugged; ``ValueError("distance sensor is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def distance(self) -> Optional[int]:
        """How far away the thing in front is, in mm, or ``None`` when the sensor has no good measurement. Often
        nothing is near enough then, but ``None`` does not promise that the way is free. Ask for ``None`` first:
        Python cannot compare it with a number.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            gap = front.distance()
            if gap is not None and gap < 100:
                print("closer than 10 cm")

        Millimetres, or ``None`` when there is no valid target."""
    def read(self) -> Optional[int]:
        """Wait for a new measurement, then give it: the distance in mm, or ``None`` when the measurement was not
        good.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            print(front.read())

        Distance after the next measurement."""
    def raw(self) -> Tuple[int, str, int, float, float, float]:
        """``(range_mm, status_name, device_status, signal_rate_mcps, ambient_rate_mcps, spad_count)``."""
    def status(self) -> str:
        """Was the last measurement good? ``'valid'`` says yes. Every other word says why there is no distance.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            if front.status() != "valid":
                print("no distance:", front.status())

        ``'valid'``, ``'sigma fail'``, ``'signal fail'``, ``'phase fail'``, ``'hardware fail'``,
        ``'min range fail'`` or ``'no update'``."""
    @overload
    def timing_budget(self) -> float: ...
    @overload
    # units: ms ms
    def timing_budget(self, ms: float, /) -> None:
        """20..1000 ms per measurement (longer = more accurate). The getter is a float."""
    @overload
    def signal_rate_limit(self) -> float: ...
    @overload
    def signal_rate_limit(self, mcps: float, /) -> None:
        """0..511.99 MCPS (lower = longer range, more false readings)."""
    @overload
    def vcsel_periods(self) -> Tuple[int, int]: ...
    @overload
    def vcsel_periods(self, pre: int, final: int, /) -> None:
        """``pre`` 12/14/16/18, ``final`` 8/10/12/14 PCLKs; one argument alone raises ``TypeError``."""
    @overload
    def inter_measurement(self) -> int: ...
    @overload
    # units: ms ms
    def inter_measurement(self, ms: int, /) -> None:
        """Pause between ranges, 0..60000 ms (0 = back to back)."""
    def profile(self, name: str, /) -> None:
        """How the sensor measures: ``'default'``, ``'high_speed'`` (sooner, less exact), ``'high_accuracy'`` (later,
        more exact) or ``'long_range'`` (farther).

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            front.profile("high_accuracy")
            print(front.read())

        ``'default'``, ``'high_speed'``, ``'high_accuracy'`` or ``'long_range'`` (setter only)."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            print(front.age())
        """
    def close(self) -> None:
        """Stop ranging (software standby) and release the port. Idempotent; every other call then raises ``ValueError("distance sensor is closed")``."""


class IMU:
    """A motion sensor on I2C port 1 to 16: it knows which way the robot faces and how it leans. Keep the robot still
    until ``ready()`` is ``True``.

    Example::

        from evn import IMU, wait

        imu = IMU(8)
        while not imu.ready():
            wait(10)
        print(imu.heading())

    MPU-6500 6-axis IMU with its DMP (an EVN Standard Peripheral) on I2C port 1..16.

    Body frame X forward, Y left, Z up. The DMP fuses gyro and accelerometer at 200 Hz; yaw is
    relative to start-up (or ``reset_heading()``). The constructor takes
    450..600 ms (DMP load), turning clockwise seen from above raises ``heading()`` (unwrapped past
    360), nose up gives a positive pitch, left side up a positive roll, ``up()`` names the side
    facing up, taps and the Android orientation are reported once each, and a hot-plug into the same
    socket keeps the settings and the heading. The DMP starts from the side the module lies on (it
    reads the accelerometer once at start), so ``tilt()`` and ``up()`` are right from the first reading
    whether the module is mounted upright, upside down or on its side, and so is ``heading()`` once
    ``axes()`` names the face that is up (below). A robot
    started well off level or turned over just after ``IMU()`` takes a few seconds to settle: meanwhile ``heading()`` follows the gyro's turn about the vertical (a turn is kept) and
    ``ready()`` waits. Keep the robot still until ``ready()``: with a stored calibration
    (``calibrate()``) that is about a second; without one the DMP learns its gyro bias 8..25 s into
    stillness (moved early, it may not for a long time - ``dmp(True, gyro_cal=False)`` then lets the
    driver average the bias itself after 1 s still with no motor driving, ``ready()`` in about 2 s; the
    robot moving or a motor driving drops that average and it starts again, see ``ready()``). Once ready, a robot at
    rest keeps its heading: while it is still (and no motor drives) the firmware measures the small gyro
    bias a calibration leaves (its drift with temperature) and takes it off ``heading()`` and
    ``angular_velocity()``, so the heading no longer creeps in the seconds before the DMP's own
    calibration lands - most of it: ``heading_confidence()`` reads 0.5 until that landing and 1 after, for a
    program that waits it out. A bias is taken off only once it stands out of the gyro's noise, so while the
    robot moves what is left is a bias still too small to tell - under about 2.2 degrees a minute right
    after a short rest, 1.4 two seconds after the robot stops, 0.8 from about 2.5 s, 0.6 after four
    (estimated from the gyro's noise) -
    and how far the bias changes after the last rest. With
    ``dmp(True, gyro_cal=False)`` and no stored calibration the driver's bias corrects
    ``angular_velocity()`` but not the orientation, so ``heading()`` drifts at the sensor's raw gyro
    bias (about a degree per 5 s on the bench unit, more on others): ``calibrate()`` once removes it.
    A module mounted upside down needs ``axes(top='-z')`` (``calibrate()`` sets it) for the body
    frame to read upright, and one mounted on its side ``axes(top=...)`` naming the sensor face that is
    up. ``heading()``, a ``Pose`` reading this IMU and ``DriveBase.use_gyro(True)`` need that top: they
    take the turn about the body's z axis. On a side mount without it, ``heading()`` does not follow a
    turn about the vertical, a tilt about the body's z axis goes into it one to one, and a turn past
    +-90 degrees steps it by about 180; a ``Pose`` turns about a horizontal axis. A vibrating surface
    (a running 3D printer on the same table) delays ``ready()``: it waits for 250 ms of stillness.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no MPU-6500 on port %d (I2C 0x68)")``;
    ``OSError(EIO)`` when both slots are taken, ``OSError(ETIMEDOUT)`` for no first sample;
    ``OSError("IMU on port %d not responding")`` from **every** getter while the module is unplugged
    (``heading()``, ``stationary()`` and ``ready()`` included); ``ValueError("IMU is closed")`` after
    ``close()``, and on an older object once the port's IMU is closed (the newer object's ``close()``, or an
    ``IMU(port, calibrate=True)`` whose calibration failed); ``ValueError("IMU(n) was replaced by a newer
    IMU(n)")`` from every call on an object a newer ``IMU(port)`` took over; ``ValueError("orientation needs the DMP: imu.dmp(True)")`` from the
    quaternion-based getters in raw mode.

    A second ``IMU(port)`` while an older object holds the port **takes the running IMU over**: no reset
    and no DMP load (it returns in a few milliseconds), so ``heading()`` with its ``reset_heading()`` zero,
    the learnt gyro bias and ``ready()``, the settings, the rate and the axes all go on as they were, and an
    ``evn.Pose`` (or a ``DriveBase(..., imu=port)``) using the port keeps its IMU without a gap. The older
    object is replaced: every call on it raises ``ValueError("IMU(n) was replaced by a newer IMU(n)")``,
    ``print()`` shows ``replaced``, its ``close()`` does nothing (it can never stop the newer object's
    IMU), and a ``calibrate(wait=False)`` it had running stops with nothing stored. So a re-run cell or a
    helper that builds ``IMU(port)`` again keeps the heading.
    A program run again from the user button keeps its IMU: nothing closes the IMU between two button
    runs, so the new run keeps the running DMP, its learnt gyro bias and ``ready()`` (no restart, no wait)
    and every setting the last run gave it (the rate, ``axes()``, ``dmp()``, ``filter()``, ``ranges()``,
    ``settings()``) - an IMU an imported module set up stays set up, as Python does not run the module
    again - and starts at ``heading()`` 0, as Pybricks resets the heading at a program's start. A
    ``calibrate(wait=False)`` or ``calibrate_gyro()`` the last run left running stops, with nothing stored.
    The run's first ``IMU(port)`` starts at heading 0 too, as on a first run, unless the run has already
    called ``reset_heading()``; a later ``IMU(port)`` in the run keeps the heading. So keep one IMU object
    per port: a module's IMU whose heading the run has not set with ``reset_heading()`` goes to heading 0 at
    the run's first ``IMU(port)``. A setting one run changes is still in force in the next, so set what the
    program needs at its start (a kept ``DriveBase`` and ``Pose`` start the run fresh too: see them). A
    soft reset closes every IMU (a Run from the editor starts with one), so its next ``IMU(port)`` starts
    the chip with the defaults.
    ``IMU(port, calibrate=True)`` still restarts the chip (a Pose drops the IMU while it restarts and takes
    it back, as after an unplug).

    Known limits: the gyro filter values 250 Hz and 3600 Hz are refused - they select the chip's
    8 kHz internal rate, where the sample-rate divider is ignored and the DMP's time base breaks.
    ``evn.I2C(port).scan()`` of this port pops one byte of the FIFO (the driver heals it with a FIFO
    reset). One call can hold the I2C bus for about 1.5 ms (two 32-byte packets). When the board is
    busy for a while - a file write, a display frame, a long ``print``, a big calculation - the waiting
    packets (up to 140 ms of them) are read afterwards and none is lost, so ``heading()`` and the
    quaternion carry on through it. After a longer pause the waiting packets are dropped, and a turn
    made during that pause may be missing from ``heading()``.
    """
    def __init__(self, port: int, *, calibrate: bool = False) -> None:
        """``calibrate=True`` measures the sensor again first: about 2 seconds, with the robot still on a level floor.
        The board keeps the result, so later programs do not need it.

        Start the IMU on I2C port 1..16. The port's stored calibration (``calibrate()``) is applied
        by default: its gyro and accelerometer offsets and its axes. ``calibrate=True`` runs a new one
        first (~2 s, the robot still on a level surface); a failed one raises ``RuntimeError``. On a port
        an older ``IMU`` object holds, it takes that running IMU over instead of starting it again (its
        heading, bias and settings kept; the older object is replaced). A program run again from the
        button keeps the running IMU too, with the settings the last run gave it (its bias and ``ready()``
        kept), but starts at heading 0; ``calibrate=True`` restarts it."""
    def calibrate(self, wait: bool = True, *, pose: int = 0) -> Optional[dict]:
        """About 2 s with the robot still on a level surface: measures the gyro bias, the
        accelerometer offsets and which sensor axis points up, stores them in flash for this port with
        the date and applies them at once (every later ``IMU(port)`` starts with them). On a running IMU
        the gyro bias the DMP had learnt under the old offsets is dropped with them, which should keep
        ``tilt()`` steady and bring ``ready()`` back within about a second of stillness (it used to swing
        ``tilt()`` by up to ~18 degrees and hold ``ready()`` False ~11 s; the board check is still to
        come). ``axes()`` follows: top
        from gravity, front kept where it still fits - check it. Returns ``calibration()``; raises
        ``RuntimeError("IMU calibration failed: ...")`` only when it moved. Off level it calibrates
        what it can - over 8 degrees the gyro and the up axis, over 30 the gyro alone - and says what
        it left out in ``warning``. ``wait=False``
        returns ``None`` at once; ``calibration()`` reports ``busy`` and finishes it. ``pose=1``, then
        turn the robot about half a turn on the same spot on its wheels, then ``pose=2``: the two-pose
        calibration, which leaves a sloped surface out (up to 20 degrees, reported as ``slope``) and
        stores only the sensor's and the mount's error."""
    def calibration(self) -> dict:
        """This port's stored calibration: ``{"port", "calibrated", "busy", "stored", "stamp" (seconds
        since 1970 UTC, 0 = the clock was not set), "gyro" (deg/s bias, sensor axes), "accel" (g error,
        sensor axes), "top", "front", "temperature", "error" (why the last calibration failed or was not
        stored, else None; a failed flash write's note goes once the retry at a later read writes it), "pending" (this port's change waits for the flash: a motor was driving; another port's
        waiting write does not count), "accel_calibrated", "tilt" (degrees
        off level the accelerometer was calibrated at, None when it was not), "warning" (what the last
        calibration left out, or a caution; else None), "two_pose", "slope" (degrees a two-pose
        calibration left out this session, else None), "waiting" (between pose=1 and pose=2)}``."""
    def find_front(self) -> str:
        """Find the front axis from one nose-down tip (the front gravity cannot see on a level robot). Call
        it after ``calibrate()`` on a level surface (the one-click "level + front"): it waits while you tip
        the robot **nose-down** 20-45 degrees (lift its back, the nose stays on the table) and hold it still
        about 2 s, then picks the sensor axis pointing forward, sign included, puts it into force as
        ``axes(front=...)`` and stores it with this port's calibration (when it has one on the same top
        axis; otherwise it stands until ``close()``; while a motor drives it is written to the flash by the
        next ``calibration()`` once no motor drives: ``calibration()["pending"]`` until then; a power-off
        before that loses it). It answers once the robot holds still: a
        tip still changing by more than about 2 degrees a second is waited out, so the answer comes about 2 s
        (at most about 3.5 s) after the robot comes to rest. A finished ``calibrate(wait=False)`` is stored and
        applied first, as ``calibration()`` does; ``ValueError`` while a calibration runs or a ``pose=1``
        waits for its ``pose=2``. Returns the axis (``'x'``, ``'-y'`` ...). Raises
        ``RuntimeError("IMU find_front: ...")`` in plain words: tipped less than 20 degrees ("tip it
        further"), more than 60 ("calibrate() on a level surface first" when the top axis is wrong),
        tipped diagonally ("tip it nose-down, not sideways"), or not held still within 30 s. A tip
        straight sideways, or nose-up, cannot be told apart from gravity alone: it names that side as
        the front - tip it nose-down. Ctrl-C cancels it; nothing changes."""
    def cancel_calibration(self) -> None:
        """Drop a calibration in progress (a ``wait=False`` run, or a first pose waiting for its turn);
        nothing is stored."""
    def clear_calibration(self) -> bool:
        """Forget this port's calibration: back to the factory trim; ``axes()`` stays. ``True`` when
        nothing of it is left in flash (also for a port with nothing stored, or a record that never
        reached flash); ``False`` while a motor drives and the old record is still in flash, its clear
        waiting (the next ``calibration()`` writes it). ``RuntimeError`` when another calibration waits
        for the flash (a motor is driving): nothing changes, a calibration in progress goes on. ``OSError``
        when the flash write fails: cleared all the same, and the next ``calibration()`` retries the write."""
    def quaternion(self) -> Tuple[float, float, float, float]:
        """``(w, x, y, z)``, unit (DMP mode only)."""
    def heading(self) -> float:
        """Which way the robot faces, in degrees. It starts at 0; a turn to the right counts up, a turn to the left
        down, and it goes on past 360. Wait for ``ready()`` first.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            print(imu.heading())

        Heading in degrees, clockwise positive; keeps growing past +/-180 (as Pybricks). Until the
        orientation has settled (at once on a robot standing on its wheels, upright or upside-down module
        alike) it follows the gyro's turn about the vertical instead of the orientation, so a turn made
        meanwhile is kept. Whenever the robot is still and no motor drives, the gyro bias left after the
        calibration is measured and taken off, so the heading of a robot at rest stays put (a steady turn
        slower than 0.5 deg/s by hand would be taken for bias while it lasts). While the robot moves, what
        is left is the change of that bias after the last rest and the measurement's uncertainty (see
        ``IMU``). In raw mode it keeps its value until the driver's own gyro bias has landed: about 2 s with
        the robot still and no motor driving (see ``ready()``), or a ``calibrate_gyro(n)``. It needs
        ``axes()`` whose top is the face that is up (see ``IMU``): mounted on its side without it, the
        heading does not follow turns."""
    # units: angle deg
    def reset_heading(self, angle: float = 0, /) -> None:
        """Make the way that the robot faces now read 0, or the ``angle`` you give, in degrees. The robot does not
        move.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            imu.reset_heading()
            print(imu.heading())  # about 0

        The current pose reads as ``angle``. In a program run again from the button, a later
        ``IMU(port)`` of the same run then keeps the heading, the run's first one included (see ``IMU``)."""
    def up(self) -> int:
        """The ``Side`` that faces up (``Side.TOP`` when level)."""
    def stationary(self) -> bool:
        """True while angular velocity and acceleration vary less than the ``settings()`` thresholds
        over the last 250 ms of readings (as many readings as 250 ms holds at the IMU's rate). A
        raw-mode IMU no ``Pose`` reads is read in turn with the other devices, so with many open those
        readings span longer (about 1.2 s with nine devices at 1 kHz) and ``stationary()`` turns True
        up to about 2.5 s after a motion stops (about 0.6 s otherwise)."""
    def ready(self) -> bool:
        """``True`` once the sensor has settled and ``heading()`` can be trusted. Until then keep the robot still,
        with its motors stopped. With no stored calibration that can take half a minute.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            print("keep still")
            while not imu.ready():
                wait(10)
            print("ready")

        True once the gyro bias has settled and the orientation has converged: stationary, the
        calibrated gyro under the threshold on every axis, and (DMP) the orientation agreeing with the
        accelerometer within 5 degrees (with ``dmp(True, gyro_cal=False)``, whose DMP never learns the
        bias, also once it has settled where the bias holds it). With a stored calibration that is about
        a second of stillness; without one up to 8..25 s
        (the DMP calibrates that far into stillness and the orientation settles a second or two after), or
        at once when the raw gyro bias is under the threshold, while the heading drifts at that bias until
        the DMP has learnt it (``heading_confidence()`` 0.5). Raw mode and ``dmp(True, gyro_cal=False)`` with
        a stored calibration start from it: ``heading()`` integrates from the first reading and ``ready()``
        waits for the orientation alone, motors driving or not (``heading_confidence()`` 0.5); the average below
        still refines the bias at the first rest with no motor driving - then ``heading_confidence()`` reads 1 and,
        in raw mode, ``heading()`` steps once by the stored bias's residual over that rest (taken back; since the
        last ``reset_heading()`` if one came during it). At that first rest the stored calibration is also checked:
        one that does not fit the module (more than the ``settings()`` angular-velocity threshold left) is dropped,
        ``ready()`` goes False and waits for the average as without a calibration - so a robot whose motors then
        drive without a rest never gets ``ready()`` back, and one that never rests with its motors stopped runs on
        the stored calibration, unchecked, at 0.5. Without one, raw mode
        or ``dmp(True, gyro_cal=False)`` averages a second of readings by itself after 1 s still with no
        motor driving (for 2 s at most when no ``Pose`` reads the IMU: a raw-mode one is then read in turn
        with the other devices, so with many open it collects fewer; one a ``Pose`` reads always takes the
        whole second's). The robot moving (``stationary()`` False) or a motor driving drops that average,
        and ``ready()`` waits for it to start again once ``stationary()`` has held 1 s and no motor drives
        (a stillness that lasted through a motor's run counts). A motor drives in ``run()`` at any speed -
        ``run(0)`` and ``DriveBase.drive(0, 0)`` used as a stop included - and ``dc()``, while a command
        has not been taken up yet, and in ``track_target()`` while its shaft moves 1 deg/s or more; one
        holding after a finished move, braked or coasting does not. So ``ready()`` needs about 2 s with the
        robot still and no motor driving: about 2.5-3 s after the motors stop, as they spin down first
        (2.45-3.19 s measured on the bench board), and without a stored calibration a program whose motor drives from
        start to end never reaches it in these modes (raw mode's ``heading()`` keeps its value meanwhile); ``calibrate_gyro(n)`` is the
        explicit way out. Its limit: a turn by hand or on a turntable that reads as still (a steady rate
        from before the average to after it, or speeding up very gently) becomes the bias - keep the robot
        still until ``ready()``. A ``reset_heading()`` once it is True holds. ``heading_confidence()`` says whether the heading can still creep after it.
        A vibrating surface (a running 3D printer on the same table) delays it: it waits for
        ``stationary()``, 250 ms of readings inside the ``settings()`` thresholds."""
    def heading_confidence(self) -> float:
        """How far ``heading()`` can be trusted not to creep, read from the IMU's state: ``0`` not ``ready()``;
        ``0.5`` ``ready()``, but the gyro bias is not measured yet - the DMP has not calibrated its gyro, or raw mode
        runs on a stored calibration until its own average lands at the first rest (the heading may creep); ``1``
        calibrated.

        - ``0`` - not ``ready()`` yet: the heading may still move by degrees;
        - ``0.5`` - ``ready()``, but the gyro bias the heading builds on has not been measured on this module
          since it started: the DMP's own gyro calibration, which lands 8..25 s into stillness (about 14 s on the
          bench), has not come yet. With a stored calibration (``calibrate()``) the heading can still creep by its
          temperature drift until then - a fraction of a degree (0.06..0.26 degrees over 25 s on the bench;
          up to ~1.5 before 0.2.60). Without one, a module whose gyro bias happens to be small reads ``ready()``
          at once and its heading drifts at that bias - degrees in those seconds - until the DMP has learnt it.
          ``dmp(True, gyro_cal=False)`` stays here for good (its DMP never learns a bias);
        - ``1`` - ``ready()`` and the bias measured: the DMP's own calibration has landed (raw mode: once the
          driver's own average has landed - at ``ready()`` without a stored calibration; with one, ``ready()``
          comes on the stored bias at ``0.5`` and ``1`` follows at the first rest's average).

        ``ready()`` stays the ~1 s start; a program that needs the steadiest heading waits
        for 1 with the robot still and a time limit (the DMP needs stillness to calibrate, and a robot handled
        meanwhile may not calibrate for a long time), then calls ``reset_heading()``. It drops back to 0 with
        ``ready()`` (a setter that restarts the DMP, a re-plug) and to 0, then 0.5, after ``calibrate()`` on a
        running IMU (the DMP learns again). How the landing is seen: the IMU's DMP keeps its learnt gyro bias at
        one memory location, which the firmware reads (about 0.5 ms of the I2C bus) in place of every other
        once-a-second temperature reading while the robot is at rest and the landing not yet seen - never while it
        moves or a motor drives, never once seen."""
    @overload
    def settings(self) -> Tuple[float, float, float]: ...
    @overload
    # units: angular_velocity_threshold deg/s; acceleration_threshold mm/s^2; heading_correction deg
    def settings(self, *, angular_velocity_threshold: Optional[float] = None,
                 acceleration_threshold: Optional[float] = None,
                 heading_correction: Optional[float] = None) -> None:
        """``angular_velocity_threshold`` deg/s (2), ``acceleration_threshold`` mm/s^2 (2500) for
        ``stationary()``; ``heading_correction`` = degrees reported per true full turn (360), clamped
        to 1..3600. A non-positive value raises ``ValueError("settings must be positive")``."""
    def tilt(self) -> Tuple[float, float]:
        """How the robot leans, in degrees: (pitch, roll). Pitch is above 0 with the nose up, roll with the left side
        up. Both are 0 on a level floor.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            pitch, roll = imu.tilt()
            print(pitch, roll)

        ``(pitch, roll)`` degrees, both in the range (-180, 180] (roll is ``atan2`` of two gravity
        components, so an upside-down module is distinguishable from a level one). DMP mode only."""
    def euler(self) -> Tuple[float, float, float]:
        """``(yaw, pitch, roll)`` degrees; yaw is the heading wrapped into -180..180. DMP mode only."""
    def acceleration(self) -> Tuple[float, float, float]:
        """How hard the robot is pushed along three lines: (forward, left, up), in mm/s². Standing still on a level
        floor it reads about 9800 up: that is gravity.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            forward, left, up = imu.acceleration()
            print(up)

        mm/s^2 in the body frame."""
    def linear_acceleration(self) -> Tuple[float, float, float]:
        """mm/s^2 with gravity removed (DMP mode only)."""
    def gravity(self) -> Tuple[float, float, float]:
        """Unit vector in the body frame (DMP mode only)."""
    def angular_velocity(self) -> Tuple[float, float, float]:
        """How fast the robot turns round three lines, in degrees a second: (x, y, z). The third is turning on the
        floor: above 0 is to the left.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            x, y, z = imu.angular_velocity()
            print(z)

        deg/s in the body frame. With the DMP's own gyro calibration (the default) the bias left
        about the vertical (z) axis is measured whenever the robot is still and taken off."""
    def raw(self) -> Tuple[Tuple[int, int, int], Tuple[int, int, int]]:
        """``((ax, ay, az), (gx, gy, gz))`` counts."""
    def read(self) -> Union[Tuple[float, float, float], Tuple[Tuple[float, float, float], Tuple[float, float, float]]]:
        """Wait for the next sample: ``(yaw, pitch, roll)`` in DMP mode, ``((ax, ay, az) g,
        (gx, gy, gz) deg/s)`` in raw mode. The rate is the DMP rate (``sample_rate()``)."""
    def temperature(self) -> float:
        """Die temperature in degrees Celsius."""
    def tap(self) -> Optional[Tuple[str, int]]:
        """``(direction, count)`` of a tap not yet returned, e.g. ``('z up', 1)``; a firm tap is
        needed (250 mg/ms), and the DMP counts a double tap (``count`` 2) only when it reads both
        impulses in the same direction within 500 ms. Taps are in the body frame."""
    def screen_orientation(self) -> Optional[str]:
        """``'portrait'``, ``'landscape'``, ``'reverse portrait'`` or ``'reverse landscape'`` of an
        orientation change not yet returned, else ``None`` - each event is reported once, as ``tap()``
        does. **The DMP's own x/y**, which ``axes()`` does not remap (taps are remapped): the sensor's x and y
        for a module that started upright, its x and -y for one that started upside down, and for one that
        started on its side the frame turned up from that side (x up: -z and y; -x up: z and y; y up: x and -z;
        -y up: x and z)."""
    def calibrate_gyro(self, samples: int = 500, /) -> Optional[Tuple[int, int, int]]:
        """Average ``samples`` (1..65535) still readings and subtract the bias; returns the bias in
        counts, or ``None`` while the DMP's own gyro calibration owns the bias (``dmp(True)`` with its
        default ``gyro_cal=True``); with ``dmp(True, gyro_cal=False)`` it measures and returns it. One
        reading per new sample read, so with many devices open a raw IMU collects them more slowly than its
        rate; it waits while readings keep coming and raises ``OSError`` only when none has come for three
        periods plus the other devices' turns plus 0.1 s. Unlike the automatic average of raw mode and
        ``dmp(True, gyro_cal=False)`` (see ``ready()``) it is not judged on motion or motors: the way to a
        bias while a motor has to keep driving - keeping the robot still is then up to you."""
    @overload
    def ranges(self) -> Tuple[int, int]: ...
    @overload
    # units: gyro deg/s; accel g
    def ranges(self, *, gyro: Optional[int] = None, accel: Optional[int] = None) -> None:
        """gyro 250/500/1000/2000 dps, accel 2/4/8/16 g (raw mode). In DMP mode anything but
        2000 dps / 2 g raises ``ValueError``; ``None`` keeps the current value."""
    @overload
    def filter(self) -> Tuple[int, int]: ...
    @overload
    # units: gyro Hz; accel Hz
    def filter(self, *, gyro: Optional[int] = None, accel: Optional[int] = None) -> None:
        """Digital low-pass: gyro 184/92/41/20/10/5 Hz, accel 460/184/92/41/20/10/5 Hz. The gyro's
        250 Hz and 3600 Hz settings are **not** offered (they switch the chip to its 8 kHz internal
        rate and break the DMP's time base). ``None`` keeps the current value."""
    @overload
    def sample_rate(self) -> int: ...
    @overload
    # units: hz Hz
    def sample_rate(self, hz: int, /) -> None:
        """DMP mode 12..200 Hz, raw mode 4..1000 Hz. In DMP mode the change is live: the orientation,
        ``heading()`` and ``ready()`` carry on. The DMP runs at 200 Hz divided by a whole number (200,
        100, 66.7, 50, 40, ... 12.5): another rate runs at the next of these up (150 at 200, 12 at 12.5),
        and ``sample_rate()`` returns the rate asked for. Raw mode asks the chip once a period, in turn with the
        other open devices (the DMP's readings go ahead of them, raw ones only while a ``Pose`` reads the
        IMU): at the default 1000 Hz a busy loop beside the IMU alone kept about 12-14 % of its speed on the
        bench board (12.8 % on 0.2.59). A lower rate gives the time back."""
    @overload
    def dmp(self) -> bool: ...
    @overload
    # units: rate Hz
    def dmp(self, enable: bool, *, rate: Optional[int] = None, tap: bool = True,
            orientation: bool = True, gyro_cal: bool = True) -> None:
        """Is the sensor's own motion processor (the DMP) on? ``dmp(False)`` switches it off: ``heading()`` then adds
        up the turning speed, and there is no ``tilt()``.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            print(imu.dmp())  # True

        Switch the DMP on or off. ``rate=None`` **keeps the rate in force** (12..200 Hz otherwise);
        ``tap`` / ``orientation`` / ``gyro_cal`` select the DMP features. A new ``rate`` with the features
        in force is live, as ``sample_rate()``; the same settings again change nothing; other features
        restart the DMP's configuration (``ready()`` is measured again). ``dmp()`` with no argument
        is the getter."""
    @overload
    def axes(self) -> Tuple[str, str]: ...
    @overload
    def axes(self, *, top: Optional[str] = None, front: Optional[str] = None) -> None:
        """Which chip axes point up and forward (``'x'``, ``'y'``, ``'z'``, ``'-x'`` ...); ``None``
        keeps the current value, two equal axes raise ``ValueError``. On a module mounted upside down
        or on its side, ``top`` must name the face that is up: ``heading()``, a ``Pose`` and
        ``DriveBase.use_gyro(True)`` take the turn about it (see ``IMU``)."""
    def age(self) -> int:
        """Milliseconds since the sensor measured the cached reading (in DMP mode, when the chip produced
        the packet - after a busy moment the queued packets are read a little late and ``age()`` says so)."""
    def close(self) -> None:
        """Put the MPU-6500 to sleep and release the port. Idempotent; every other call then raises ``ValueError("IMU is closed")``.
        On an object a newer ``IMU(port)`` replaced it does nothing: the IMU is the newer object's."""
    def _fifo(self) -> Tuple[int, int, int, int, int, int, int, bool]:
        """Bench hook, not for programs: ``(fifo_resets, dmp_restarts, pkt_index, pkt_epoch, pkt_time_us,
        timestamp_us, dmp_up, attitude_ok)`` - the driver's FIFO resets (``dmp_restarts`` of them escalated to a DMP
        restart), and its packet time base: packets decoded, the epoch (bumped whenever packets were dropped), when
        the newest was produced and when it was read, on the board's microsecond clock; then the sensor axis the
        DMP started from as up (+-1 x, +-2 y, +-3 z: the sensor axis nearest up, 0 = not chosen yet) and whether its
        attitude gate is open (the orientation agreed with the accelerometer, or settled, since the DMP last
        started; ``ready()`` also needs it to agree at that moment unless ``gyro_cal=False``)."""
    def _factory_offsets(self) -> None:
        """Bench hook, not for programs: this object runs as an uncalibrated module from now on (the chip's
        factory trim, no gyro offset) until ``close()``; the port's stored calibration in flash is left alone
        and the next ``IMU()`` after ``close()`` applies it again (a take-over keeps the driver as it runs)."""
    def _skew_offsets(self, x: float, y: float, z: float, /) -> None:
        """Bench hook, not for programs: this object runs on the gyro offsets in force plus ``(x, y, z)`` deg/s in
        the sensor's own axes until ``close()`` (the DMP learns its gyro bias again, so ``heading_confidence()``
        drops and comes back); the port's stored calibration in flash is left alone and the next ``IMU()`` after
        ``close()`` applies it again (a take-over keeps the driver as it runs). ``ValueError`` without a stored calibration."""


class MatrixLED:
    """EVN 8x8 LED matrix (HT16K33, an EVN Standard Peripheral) on I2C port 1..16.

    Drawing changes a frame in the firmware that reaches the board within 10 ms (1.2-3.8 ms
    measured). The EVN matrix answers at I2C address 0x71 (``addr=`` for another HT16K33 board,
    0x71..0x77; **0x70 is the board's I2C multiplexer and is refused**). The chip's state is re-sent
    with every frame and its RAM is read every 100 ms while idle, so a forced reset heals within
    ~107 ms and an unplugged display is noticed. A replug restores the picture, brightness and
    orientation. ``orientation()`` applies to the drawing calls that follow it.

    Raises: ``ValueError("port must be 1..16")``;
    ``ValueError("addr must be 0x71..0x77 (0x70 is the board's I2C multiplexer)")``;
    ``OSError("no HT16K33 on port %d (I2C 0x%02x)")``;
    ``OSError("port %d: no free LED display slot (at most 4)")``; ``OSError(ETIMEDOUT)`` when the
    chip does not come up; ``OSError("LED display on port %d not responding")`` while unplugged;
    ``ValueError("MatrixLED is closed")`` from every call after ``close()``.
    """
    def __init__(self, port: int, addr: Optional[int] = None) -> None:
        """``addr=None`` uses the EVN matrix's 0x71."""
    @overload
    def brightness(self) -> int: ...
    @overload
    def brightness(self, level: int, /) -> None:
        """1..16."""
    @overload
    def blink(self) -> float: ...
    @overload
    # units: hz Hz
    def blink(self, hz: float, /) -> None:
        """0 (off), 2, 1 or 0.5 Hz."""
    def on(self, enable: bool = True, /) -> None:
        """Display enable (the chip's, not the frame)."""
    def off(self) -> None:
        """Display off (the chip's enable; the frame is kept and ``on()`` shows it again)."""
    def clear(self) -> None:
        """Every pixel off."""
    def fill(self) -> None:
        """Every pixel on."""
    def show(self) -> None:
        """Push the frame to the chip now."""
    @overload
    def raw(self) -> bytes:
        """The 16 display-RAM bytes."""
    @overload
    def raw(self, frame: bytes, /) -> None:
        """Write all 16 display-RAM bytes."""
    @overload
    def raw(self, led: int, on: bool, /) -> None:
        """Set one of the 128 LEDs (0..127) directly."""
    @overload
    def keys(self) -> bytes:
        """The six key-scan bytes; ``ValueError("key scan is off: keys(True)")`` until ``keys(True)``,
        and after it until the first scan has completed."""
    @overload
    def keys(self, enable: bool, /) -> None:
        """Turn the chip's key scan on or off."""
    def pixel(self, row: int, column: int, brightness: Union[int, float, bool] = 100) -> None:
        """Pybricks order: row 0..7 from the top, column 0..7 from the left; 0 / 0.0 / False turns the
        pixel off (the chip has one global brightness, so any non-zero value lights it)."""
    def get(self, row: int, column: int, /) -> bool:
        """True when the frame's pixel at ``row``, ``column`` (0..7) is on."""
    def hline(self, row: int, col0: int, col1: int, on: bool = True, /) -> None:
        """Horizontal line on ``row`` from ``col0`` to ``col1`` (0..7); ``on=False`` erases."""
    def vline(self, column: int, row0: int, row1: int, on: bool = True, /) -> None:
        """Vertical line in ``column`` from ``row0`` to ``row1`` (0..7); ``on=False`` erases."""
    def rect(self, row0: int, col0: int, row1: int, col1: int, on: bool = True, /) -> None:
        """Filled rectangle."""
    def bitmap(self, rows: Union[bytes, Sequence[int], Sequence[Sequence[int]]], /) -> None:
        """8 bytes, one per row, bit 7 = leftmost pixel (or 8 rows of 8 values, non-zero = on)."""
    def image(self, matrix: Union[bytes, Sequence[int], Sequence[Sequence[int]]], /) -> None:
        """Same as ``bitmap()`` (the Pybricks name)."""
    def icon(self, icon: bytes, /) -> None:
        """Show an ``Icon`` member (or any 8-row bitmap)."""
    def char(self, char: str, /) -> None:
        """One 8x8 glyph; a string that is not one character raises ``ValueError``."""
    def number(self, number: int, /) -> None:
        """-99..99 in 3x5 digits (a dash / a corner pixel marks negative); outside that raises
        ``ValueError("number must be -99..99")``."""
    # units: on ms; off ms
    def text(self, text: str, on: int = 500, off: int = 50, *, wait: bool = True) -> None:
        """One character at a time, ``on`` ms lit then ``off`` ms blank, blank at the end;
        ``wait=False`` returns at once (``animating()`` tells when it is over). ``on`` below 1 ms
        raises ``ValueError("on must be >= 1 ms")``, a negative ``off`` raises ``ValueError``, and the
        text is limited to 63 characters."""
    # units: interval ms
    def animate(self, matrices: Sequence[Union[bytes, Sequence[int], Sequence[Sequence[int]]]], interval: int, /) -> None:
        """Cycle 1..32 images forever, ``interval`` ms (>= 1) each, in the background; any drawing call
        ends it."""
    def animating(self) -> bool:
        """True while an ``animate()`` or ``text(wait=False)`` sequence is running."""
    def stop(self) -> None:
        """End an animation or text sequence, leaving the frame as it is."""
    @overload
    def orientation(self) -> Union[int, Tuple[bool, bool, bool]]:
        """The ``Side`` that is up, or ``(invert_x, invert_y, swap_xy)`` when the transform is not a
        rotation."""
    @overload
    def orientation(self, up: int, /) -> None:
        """``Side.TOP`` (as wired), ``RIGHT``, ``BOTTOM`` or ``LEFT``: which edge of the matrix is up.
        Any other ``Side`` raises ``ValueError``."""
    @overload
    def orientation(self, *, invert_x: bool = False, invert_y: bool = False, swap_xy: bool = False) -> None:
        """Mirrored mountings."""
    def close(self) -> None:
        """Display and oscillator off (standby) and release the port. Idempotent; every other call then raises ``ValueError("MatrixLED is closed")``."""


class SevenSegmentLED:
    """EVN 4-digit seven-segment display (HT16K33, an EVN Standard Peripheral) on I2C port 1..16.

    The EVN seven-segment board answers at I2C address 0x74 (``addr=`` for another HT16K33 board,
    0x71..0x77; **0x70 is the board's I2C multiplexer and is refused**). The
    chip's state is re-sent with every frame and its RAM read every 100 ms while idle.

    Raises: as ``MatrixLED``, with ``ValueError("SevenSegmentLED is closed")`` after ``close()``.
    """
    def __init__(self, port: int, addr: Optional[int] = None) -> None:
        """``addr=None`` uses the EVN seven-segment board's 0x74."""
    @overload
    def brightness(self) -> int: ...
    @overload
    def brightness(self, level: int, /) -> None:
        """1..16."""
    @overload
    def blink(self) -> float: ...
    @overload
    # units: hz Hz
    def blink(self, hz: float, /) -> None:
        """0 (off), 2, 1 or 0.5 Hz."""
    def on(self, enable: bool = True, /) -> None:
        """Display enable (the chip's, not the frame); ``on(False)`` is ``off()``."""
    def off(self) -> None:
        """Display off (the frame is kept and ``on()`` shows it again)."""
    def clear(self) -> None:
        """Every segment off."""
    def fill(self) -> None:
        """Every segment on."""
    def show(self) -> None:
        """Push the frame to the chip now."""
    @overload
    def raw(self) -> bytes: ...
    @overload
    def raw(self, frame: bytes, /) -> None: ...
    @overload
    def raw(self, led: int, on: bool, /) -> None:
        """Direct display RAM: no argument returns the 16 bytes, ``raw(frame)`` writes all 16, ``raw(led, on)`` sets one of the 128 LEDs (0..127)."""
    @overload
    def keys(self) -> bytes:
        """As ``MatrixLED.keys()``: ``ValueError("key scan is off: keys(True)")`` until ``keys(True)``
        and its first completed scan."""
    @overload
    def keys(self, enable: bool, /) -> None: ...
    def digit(self, position: int, value: int, /) -> None:
        """``position`` 0..3, ``value`` 0..9."""
    def char(self, position: int, letter: str, /) -> None:
        """A character with a seven-segment glyph: a digit 0-9 or A B C D E F G H J L N O P R T U Y
        (upper or lower case, shown the same) - _ space; anything else raises ``ValueError``. Only the
        first character of ``letter`` is used."""
    def text(self, text: str, /) -> None:
        """Up to 4 characters, left aligned; a ``'.'`` after a character lights its point."""
    def number(self, value: Union[int, float], /) -> None:
        """A float with the point after the integer part (the EVN Arduino layout); an int goes to the
        integer layout. Outside -999..9999 an int raises ``ValueError("number must be -999..9999")``
        and NaN / infinity raise ``ValueError("number must be a finite value")``; a float outside the
        range still falls back to the documented layout (99999.0 shows 9999)."""
    def integer(self, value: int, /) -> None:
        """-999..9999, right aligned."""
    def point(self, position: int, on: bool = True, /) -> None:
        """Light (or with ``on=False`` clear) the decimal point of digit ``position`` 0..3."""
    def colon(self, on: bool = True, /) -> None:
        """Light (or with ``on=False`` clear) the colon."""
    def segments(self, position: int, mask: int, /) -> None:
        """Raw segments: a..g = bits 0..6, point = bit 7 (0..255)."""
    def clear_position(self, position: int, clear_point: bool = True, /) -> None:
        """Blank digit ``position`` 0..3, and its decimal point unless ``clear_point=False``."""
    def close(self) -> None:
        """Display and oscillator off (standby) and release the port. Idempotent; every other call then raises ``ValueError("SevenSegmentLED is closed")``."""


class Display:
    """EVN 128x64 OLED (SSD1306 / SSD1315, an EVN Standard Peripheral) on I2C port 1..16.

    Opening it shows the EVN mark (the N of the EVN site's icon, 64x64 in the middle of the panel)
    until the program draws: the first drawing call of any kind (``write()``, ``print()``,
    ``pixel()``, ``clear()``, ...) clears the screen first, then draws. ``contrast()``, ``flip()``,
    ``invert()``, ``on()``, ``off()`` and ``scroll()`` keep the mark (``flip()`` turns it with the
    screen). An empty or control-only ``print()`` output (a bare newline, a cursor move) keeps it, and
    so does ``draw_pixel()`` at a point off the screen, which draws nothing.

    Text is a 16-column x 8-row grid of 8x8 characters. Changes are streamed to the panel in the
    background (a full repaint takes about 30 ms with ``show()``, about 57 ms streamed); a display
    that is unplugged raises ``OSError`` from ``show()``, ``all_on()``, ``scroll()``,
    ``scroll_stop()``, ``fade()``, ``zoom()`` and ``command()``, while ``contrast()``, ``flip()``,
    ``invert()``, ``on()`` and ``off()`` only store the setting; it comes back by itself with its
    picture and those settings when replugged. The constructor's budget covers the settle and
    the confirming re-send and can take up to about 740 ms on a panel that has just been plugged in;
    the confirming setup is re-sent on every attach.
    The EVN OLED is an SSD1315.

    A device at the address whose status byte does not follow the display commands (a panel the
    firmware cannot identify) is opened anyway, about 0.5 s later, and the constructor prints one
    line ``WARNING: Display(n): the device at I2C 0x3c is not identified ...``: it draws as usual,
    but a reset without an unplug (or an unplug shorter than about 0.3 s) leaves it dark until the
    display is opened again; a longer unplug identifies whatever is plugged in afresh.

    **Scrolling**: the panel's RAM may not be written while a hardware scroll runs, so drawing is
    held back until it stops. The first drawing call after ``scroll()`` stops the scroll and repaints
    the frame, and a new ``scroll()`` sends the stop command first. ``flip()`` repaints the frame
    (the segment re-map only affects data written after it, SSD1306 10.1.8).

    Raises: ``ValueError("port must be 1..16")``; ``ValueError("addr must be 0x3C or 0x3D")``;
    ``OSError("no SSD1306 on port %d (I2C 0x%02x)")``;
    ``OSError("port %d: no free display slot (at most 2)")``;
    ``MemoryError("Display(%d): no memory for the display's 1024-byte frame")`` when the heap cannot
    supply the picture's memory (it is taken from the heap at the constructor and given back at
    ``close()`` or the soft reboot); ``OSError(ETIMEDOUT)`` when the panel
    does not come up; ``OSError("display on port %d not responding")`` while unplugged;
    ``ValueError("Display is closed")`` from every call after ``close()``.
    """
    def __init__(self, port: int, addr: int = 0x3C, *, flip: bool = False) -> None: ...
    def write(self, row: int, text: object, /) -> None:
        """A whole row 0..7 (padded to 16 characters); resets the row's label."""
    def label(self, row: int, text: object, /) -> None:
        """The row's prefix; ``data()`` writes after it."""
    def data(self, row: int, value: object, /) -> None:
        """Text after the label; the rest of the row is cleared."""
    def text(self, col: int, row: int, text: object, invert: bool = False) -> int:
        """Characters at a grid position (col 0..15, row 0..7), no padding; returns how many
        characters were written. ``invert`` may be given positionally or as a keyword."""
    def clear(self) -> None:
        """Clear the frame and home the ``print()`` cursor."""
    def clear_row(self, row: int, /) -> None:
        """Clear text row 0..7 and its label."""
    @overload
    def pixel(self, x: int, y: int, /) -> bool: ...
    @overload
    def pixel(self, x: int, y: int, on: bool, /) -> None:
        """``pixel(x, y)`` reads the frame's pixel (x 0..127, y 0..63); ``pixel(x, y, on)`` sets it."""
    def line(self, x0: int, y0: int, x1: int, y1: int, on: bool = True, /) -> None:
        """Every coordinate must be on the screen (x 0..127, y 0..63)."""
    def rect(self, x0: int, y0: int, x1: int, y1: int, on: bool = True, *, fill: bool = False) -> None:
        """Rectangle from ``(x0, y0)`` to ``(x1, y1)`` (on the screen: x 0..127, y 0..63); ``fill=True`` (keyword) fills it, ``on=False`` erases."""
    width: int
    """128 (pixels)."""
    height: int
    """64 (pixels)."""
    def draw_pixel(self, x: int, y: int, color: Union[Color, bool] = True) -> None:
        """EV3 screen names: ``True`` (the default) or ``Color.BLACK`` (the EV3 ink) lights a pixel;
        ``Color.NONE`` (value 0) and any grey with value >= 50 (``Color.WHITE``, ``Color.GRAY``) erase, as does ``False``.
        Coordinates off the screen are clipped, not refused; an off-screen point draws nothing and
        keeps the EVN mark the display opened with."""
    def draw_line(self, x1: int, y1: int, x2: int, y2: int, width: int = 1, color: Union[Color, bool] = True) -> None:
        """``width`` 1..64."""
    def draw_box(self, x1: int, y1: int, x2: int, y2: int, r: int = 0, fill: bool = False,
                 color: Union[Color, bool] = True) -> None:
        """Rectangle with corner radius ``r`` (>= 0)."""
    def draw_circle(self, x: int, y: int, r: int, fill: bool = False, color: Union[Color, bool] = True) -> None:
        """``r`` 0..255."""
    def draw_text(self, x: int, y: int, text: object, text_color: Union[Color, bool] = True,
                  background_color: Union[Color, bool, None] = None) -> None:
        """Text at a pixel position in the font ``set_font()`` chose (8x8 by default, or the small
        4x6); ``background_color=None`` is transparent."""
    def set_font(self, font: str, /) -> None:
        """The font of ``draw_text()``: ``'normal'`` (8x8, 8 pixels a character, the default) or
        ``'small'`` (the 4x6 Tom Thumb font, 4 pixels a character, 6 rows). ``write()``, ``label()``,
        ``data()``, ``text()``, ``print()`` and the mirror stay 8x8 on the 16x8 grid. Opening the
        display again, or a soft reset, puts ``'normal'`` back; the EVN mark stays until the next
        drawing call. Any other font raises ``ValueError``."""
    def print(self, *args: object, sep: str = " ", end: str = "\n") -> None:
        """Like the builtin ``print()`` on the 16x8 text grid: wraps, scrolls up at the bottom;
        ``clear()`` homes the cursor."""
    @overload
    def mirror(self) -> bool: ...
    @overload
    def mirror(self, enable: bool, /) -> None:
        """Copy the board's stdout - the REPL, every print(), tracebacks - to this display's console,
        with or without a USB host. One display at a time; ``mirror(False)``, ``close()`` or a soft
        reset (Ctrl-D) ends it. Each mirrored line costs a scroll of the frame, so a program that
        prints steadily keeps the panel busy. ``mirror(True)`` alone keeps the EVN mark, and so does
        mirrored output with nothing printable in it (a bare newline); the first mirrored printable
        character clears it. On this display ``mirror(True)`` ends ``ports()``."""
    @overload
    def ports(self) -> bool: ...
    @overload
    def ports(self, enable: bool, /) -> None:
        """Show the state of the 16 I2C ports on this display, in a small 4x6 font: ports 1-8 down the
        left half, 9-16 down the right. A plain number means nothing answers on that port; a number in
        a lit box means a device does. Beside it: ``?`` for a device the firmware does not know, the
        name of a known device no program has open (``VL53L0X``, ``VL53L1X``, ``TCS34725``,
        ``TCS34727``, ``TCS3430``, ``APDS9960``, ``HMC5883L``, ``QMC5883L``, ``MPU6500``, ``LSM6DSV``,
        ``OLED``, ``HT COLOR``, ``HT COMPASS``, ``BME280``, ``ADS1115``, ``MPR121``, ``HT16K33``; ``BAT``
        on port 16 is the board's charger; a HuskyLens shows ``?`` until a program opens it), and for a
        device the program has open its newest reading, live, whether or not the program reads it
        (``123 mm``, ``C 1234``, ``px 40``, ``h 271``, ``23.5 C``, ``3.30 V``, ``t 3``, ``# 12``,
        ``obj 2``; ``---`` before the first, ``lost`` when it stops answering); ``I2C`` for a port the
        program uses through ``evn.I2C``. The firmware identifies one port every 0.1 s by its ID
        register (a pass over all 16 takes 1.6 s), never one a program has open, and never waits; while
        the map is on a busy loop runs about 2-2.5 % slower. Reading an ID register writes its register
        number first, so a chip that is not an EVN device but answers at an address an EVN device uses
        receives those bytes about every 1.6 s while the map is on: one byte at 0x01, 0x0D, 0x1E, 0x39,
        0x5A-0x5D, 0x68-0x6B and 0x76-0x77; two (0x02, then 0x03) at 0x48-0x4B; and at 0x29 up to four
        in three writes (0xC0, 0x92, then 0x01 0x0F, which writes 0x0F into register 0x01 of a chip with
        8-bit registers). A port expander takes them as data. One display at a time;
        ``ports(False)``, ``close()`` or a soft reset (Ctrl-D) ends it and blanks the screen;
        ``ports(True)`` again changes nothing, and on this display ``ports(True)`` ends ``mirror()`` and
        the reverse. The map owns the screen: it repaints the whole screen every 0.2 s, so anything
        drawn while it runs is overwritten. ``ports()`` says whether this display shows the map."""
    def _cells(self) -> Tuple[Tuple[bool, str], ...]:
        """Bench hook: ``(boxed, text)`` for ports 1..16, what the port map draws for each now."""
    @overload
    def frame(self) -> bytes: ...
    @overload
    def frame(self, data: bytes, /) -> None:
        """The page-major frame buffer; exactly 1024 bytes."""
    def splash(self) -> None:
        """Show the EVN mark again, as when the display was opened; the next drawing call clears it."""
    def show(self) -> None:
        """Push every pending change now and wait for it (about 30 ms for a whole new picture). While
        an ``IMU`` or a ``Compass`` runs, their reads go between the picture's 16 chunks, so the IMU is
        never left a whole picture behind; the picture then takes a few ms longer."""
    @overload
    def contrast(self) -> int: ...
    @overload
    def contrast(self, value: int, /) -> None:
        """1..255."""
    @overload
    def flip(self) -> bool: ...
    @overload
    def flip(self, enable: bool, /) -> None:
        """Rotate the panel 180 degrees. The frame is repainted (the segment re-map only affects
        data written after it, SSD1306 10.1.8): about 30 ms with ``show()``."""
    @overload
    def invert(self) -> bool: ...
    @overload
    def invert(self, enable: bool, /) -> None:
        """Inverted panel (``True``: unlit pixels light and lit ones go dark) or normal (``False``, default); the frame is untouched."""
    def on(self, enable: bool = True, /) -> None:
        """Panel on (``on(False)`` is ``off()``); the frame is kept."""
    def off(self) -> None:
        """Panel off (sleep); the frame is kept and ``on()`` shows it again."""
    def scroll(self, left: bool = False, rows: Optional[Tuple[int, int]] = None, speed: int = 0,
               vertical: int = 0) -> None:
        """Hardware scroll: ``rows`` ``(first, last)`` of 0..7 ascending (``None`` = the whole screen),
        ``speed`` 0..7 (a frame-interval code), ``vertical`` -63..63. While it runs the frame is not
        written to the panel; the next drawing call stops it and repaints."""
    def scroll_stop(self) -> None:
        """Stop a hardware ``scroll()``; the next drawing call repaints the frame."""
    def fade(self, mode: str, interval: int = 0, /) -> None:
        """``'off'``, ``'fade'`` or ``'blink'`` with the frame-interval code 0..15."""
    def zoom(self, enable: bool = True, /) -> None:
        """The panel's zoom-in mode (SSD1306 command 0xD6): each row shown twice as tall; ``zoom(False)`` ends it."""
    def all_on(self, enable: bool = True, /) -> None:
        """Light every pixel (the panel's entire-display-on command; the frame is untouched)."""
    def command(self, data: bytes, /) -> None:
        """Raw command bytes (1..32) for anything not wrapped."""
    def close(self) -> None:
        """Panel off and release the port (a ``mirror()`` or ``ports()`` on this display ends). Idempotent; every other call then raises ``ValueError("Display is closed")``."""


class RGBLED:
    """WS2812B strip / EVN RGB LED module on servo port 1..4 (an EVN Standard Peripheral).

    The servo channel is borrowed while the object is open: ``Servo(n)`` on that port raises
    ``OSError`` until ``close()``, and ``RGBLED(n)`` raises ``OSError("servo port %d is used by a
    Servo object")`` while a ``Servo`` object holds it. ``close()`` pushes a black frame and hands
    the channel back over the next polls, so the strip is dark about a millisecond later and the
    port stays low unless a ``Servo`` object takes it.

    On the EVN RGB LED module, LED 0 is the LED at the module's connector
    end (``invert=True`` for a module mounted the other way round); a frame reaches the strip within
    a millisecond (30 us per LED + 340 us latch, 0.6 ms for the module), patterns keep time to 1 ms.

    Raises: ``ValueError("servo port must be 1..4")``, ``ValueError("count must be 1..64")``;
    ``OSError("servo port %d is not available for an LED strip")``;
    ``MemoryError("RGBLED(%d): no memory for the strip's 640-byte buffer")`` when the heap cannot
    supply the strip's memory (it is taken from the heap at the constructor and given back at
    ``close()`` or the soft reboot);
    ``ValueError("RGBLED is closed")`` after ``close()``; ``ValueError`` for an LED index out of
    range, a colour component outside 0..255, a pattern step below 2 ms or a pattern longer than 16
    entries; ``OSError(ETIMEDOUT)`` when ``show()`` waits more than 20 ms for the previous frame.
    """
    def __init__(self, port: int, count: int = 8, *, invert: bool = False) -> None:
        """``invert`` is keyword-only."""
    @overload
    def set(self, led: int, r: int, g: int, b: int, /) -> None: ...
    @overload
    def set(self, led: int, color: Union[Color, Tuple[int, int, int]], /) -> None:
        """Colour of LED ``led`` (0..count-1): ``r, g, b`` 0..255, an ``(r, g, b)`` tuple or a ``Color``. The strip is updated at the next poll (about a millisecond), or at once by ``show()``."""
    @overload
    def fill(self, r: int, g: int, b: int, /) -> None: ...
    @overload
    def fill(self, color: Union[Color, Tuple[int, int, int]], /) -> None:
        """Every LED the same colour: ``r, g, b`` 0..255, an ``(r, g, b)`` tuple or a ``Color``."""
    @overload
    def range(self, first: int, last: int, r: int, g: int, b: int, /) -> None: ...
    @overload
    def range(self, first: int, last: int, color: Union[Color, Tuple[int, int, int]], /) -> None:
        """LEDs ``first`` to ``last`` (inclusive) the same colour: ``r, g, b``, an ``(r, g, b)`` tuple or a ``Color``."""
    def clear(self) -> None:
        """Every LED off."""
    def get(self, led: int, /) -> Tuple[int, int, int]:
        """The stored ``(r, g, b)`` of LED ``led`` (before ``brightness()`` scaling)."""
    @overload
    def brightness(self) -> int: ...
    @overload
    def brightness(self, value: int, /) -> None:
        """Global scale 0..255 (the stored colours keep their full values)."""
    @overload
    def count(self) -> int: ...
    @overload
    def count(self, n: int, /) -> None:
        """1..64. Growing the count turns the newly exposed LEDs off until they are set; LEDs beyond a
        smaller count are no longer sent, so they keep showing their last colour (turn them off first).
        ``close()`` blacks out only ``count()`` LEDs."""
    @overload
    def invert(self) -> bool: ...
    @overload
    def invert(self, enable: bool, /) -> None:
        """``True`` numbers the LEDs from the far end (a module mounted the other way round)."""
    def show(self) -> None:
        """Start the transfer now instead of at the next poll. It waits only for a frame still going out
        (at most 20 ms, else ``OSError(ETIMEDOUT)``) and returns once the transfer has started; the strip
        has the frame 30 us per LED + 340 us later."""
    # units: h deg; s %; v %
    def hsv(self, h: int, s: int, v: int, /) -> Tuple[int, int, int]:
        """h (wrapped into 0..359), s and v 0..100 -> ``(r, g, b)``."""
    def on(self, color: Union[Color, Tuple[int, int, int], Sequence[Union[Color, Tuple[int, int, int], None]], None], /) -> None:
        """Every LED the colour (Pybricks ``hub.light.on``), or a list with one colour per LED
        (``ColorLightMatrix``); ``None`` turns the strip off."""
    def off(self) -> None:
        """Every LED off (ends a pattern)."""
    def blink(self, color: Union[Color, Tuple[int, int, int]], durations: Sequence[int], /) -> None:
        """On / off for ``[on1, off1, on2, off2, ...]`` ms, forever, in the background. 2..16 entries,
        an even number of them, each at least 2 ms (the pattern is stepped by the 1 kHz poll)."""
    # units: interval ms
    def animate(self, colors: Sequence[Union[Color, Tuple[int, int, int], None]], interval: int, /) -> None:
        """The colours one after another for ``interval`` ms each (at least 2 ms), forever, in the
        background. 1..16 colours."""
    def pattern(self) -> Optional[str]:
        """``'blink'``, ``'animate'`` or ``None``."""
    def stop(self) -> None:
        """End the pattern, keeping the current colours."""
    def close(self) -> None:
        """Push a black frame and hand the servo channel back (the strip is dark about a millisecond later). Idempotent; every other call then raises ``ValueError("RGBLED is closed")``, even after a new ``RGBLED(n)`` has opened the same port, and a second ``close()`` never touches the new object's strip."""


class Bluetooth:
    """EVN Bluetooth module (HC-05, an EVN Standard Peripheral) on Serial 1 or 2.

    Hold the module's button while powering the board to program it: the constructor then applies
    ``baud``, ``name`` and ``mode`` (``'remote'`` or ``'host'`` bound to ``addr``), reboots the
    module and switches to ``baud``. Otherwise it just opens the port at ``baud``; ``configured()``
    tells which happened. Default 230400 = the highest baud the module sustains (bench 2026-09-17).
    Built in ``boot.py`` after the board is switched on, the constructor keeps asking until the board has
    been up about 2 s, as the module itself is still starting (a module in data mode then opens at about
    2 s of uptime, one being programmed about 1.1 s after it answers; after a reset that did not switch
    the power off, and later at the REPL, a module in data mode opens in 300 ms). Nothing on the header - no answer and nothing driving its receive
    line - raises ``OSError("no Bluetooth module on serial port n")`` instead of opening a port that
    goes nowhere.
    Third case - the module already carries the REPL (``repl(True)``, typically from ``boot.py``): a plain
    ``Bluetooth(n)`` adopts it as it stands, at the port's own baud (``print(bt)`` shows it), sends the module
    nothing and ``configured()`` is False; any configuration argument (``baud`` other than that baud, ``name``,
    ``mode``, ``addr``, ``stay_in_command``) raises ``ValueError("the module carries the REPL; call repl(False)
    before changing its configuration")`` - the carrier cannot be re-programmed under the REPL.

    One LIVE object per serial header: ``Bluetooth(n)`` raises ``OSError("serial port %d is used by a
    UART object")`` while an ``evn.UART`` object holds the port, ``OSError("serial port %d is already
    open")`` while another live ``Bluetooth(n)`` does, and ``UART(n)`` raises the mirror error while this
    object does. A module the REPL is on whose object was dropped without ``close()`` (``boot.py``'s
    ``evn.Bluetooth(2).repl(True)``) is ADOPTED by the next ``Bluetooth(n)`` - the REPL keeps running,
    the new object is the handle - so ``bt = Bluetooth(2); bt.repl(False)`` always has something to act
    on. Dropping an object that does not carry the REPL closes its port (as a dropped ``Motor`` does). A port that is already open keeps its transmit queue; only the
    divisor changes, once the transmitter is idle.

    Raises: ``ValueError("serial port must be 1 or 2")``, ``ValueError("baud must be
    4800..1382400")``, ``ValueError("name must be 1..32 characters")``, ``ValueError("mode must be
    'remote' or 'host'")``, ``ValueError("addr must be 'NAP,UAP,LAP' (up to 20 characters)")``;
    ``OSError(EIO)`` when the port cannot be opened or the module leaves data mode mid-write;
    ``OSError("no Bluetooth module on serial port n")`` when ``wait=True`` and nothing is on the header
    (with ``wait=False``, ``state()`` reads ``'absent'``);
    ``OSError(ETIMEDOUT)`` when ``wait=True`` and the module is not ready within 3 s (after a power-on,
    plus what is left of the first 2 s and one more 300 ms probe);
    ``ValueError("Bluetooth is closed")`` from every call after ``close()``;
    ``OSError("module is not in command mode")`` from the command-mode calls in data mode.
    """
    def __init__(self, port: int, baud: Optional[int] = None, name: Optional[str] = None, mode: Optional[str] = None,
                 addr: Optional[str] = None, *, stay_in_command: bool = False, wait: bool = True,
                 rxbuf: Optional[int] = None) -> None:
        """``None`` means not given. ``baud=None``: 230400, or the port's own baud when the module already carries the
        REPL. When the module is programmed (its button held), ``name=None`` writes "EVN Bluetooth" and ``mode=None``
        writes ``'remote'`` (the name and role are always written, so a module renamed before is renamed back);
        ``addr=None`` sends no binding (a module keeps the address it was bound to). In data mode none of them is sent. ``rxbuf``: ``None`` or up to 255 is the port's
        255-byte receive buffer (about 11 ms of data at 230400 baud); 256..16384 a buffer of that many bytes on the
        heap, freed by ``close()`` (``MemoryError`` when the heap has no room, ``ValueError`` above 16384)."""
    def write(self, data: bytes, /) -> int:
        """Queues every byte (never lossy): returns ``len(data)``; waits only while the port's 1 KiB transmit
        queue is full. Keep the module at 230400 or below so a large single write is not lost inside the
        module. ``OSError(EIO)`` if the module leaves data mode meanwhile."""
    # units: timeout ms (1000 ms is 1 second)
    def read(self, n: int = -1, timeout: Optional[int] = 0) -> bytes:
        """Up to ``n`` bytes (all buffered when -1). ``timeout=0`` returns at once, ``None`` waits for ``n``
        bytes, a value in ms waits at most that long and returns what arrived. A negative timeout raises
        ``ValueError("timeout must be >= 0 ms or None")``."""
    # units: timeout ms (1000 ms is 1 second)
    def readline(self, timeout: int = 5000) -> Optional[bytes]:
        """The next line, without its trailing ``b"\\n"`` and without a ``b"\\r"`` in front of it, or
        ``None`` on timeout (or if the module leaves data mode). Only the line leaves the receive
        buffer, so whatever arrived behind it is still there for ``read()``. ``timeout=0`` returns a
        line only if one is already complete and never waits; a negative timeout raises
        ``ValueError("timeout must be >= 0 ms")``. A line longer than the receive buffer (255 bytes, or
        ``rxbuf``) never completes: this times out and ``overflow()`` counts what was dropped."""
    def read_all(self) -> bytes:
        """Everything buffered, at once."""
    def any(self) -> int:
        """Bytes buffered."""
    def waiting(self) -> int:
        """Bytes buffered (the Pybricks ``UARTDevice`` name of ``any()``)."""
    def overflow(self) -> int:
        """Bytes the port's receive ring (255 bytes, or ``rxbuf``) had to drop since the last call because the program
        read too slowly. Read and clear: zero means nothing was lost."""
    def clear(self) -> None:
        """Drop buffered input."""
    # units: timeout ms (1000 ms is 1 second)
    def wait_until(self, pattern: bytes, timeout: Optional[int] = None) -> bool:
        """Wait for the byte sequence (1..32 bytes), discarding everything up to and including it;
        ``False`` on timeout, ``OSError(EIO)`` if the module leaves data mode."""
    def set_baudrate(self, baud: int, /) -> None:
        """The board port's speed in data mode, 1200..1382400 (the module's own baud is set by the
        constructor). Queued bytes leave at the old speed first; data mode only."""
    def state(self) -> str:
        """``'probing'``, ``'configuring'``, ``'resetting'``, ``'command'``, ``'data'``, ``'absent'`` (nothing on
        the header: no answer and its receive line not driven; ``wait=False`` only, as ``wait=True`` raises) or
        ``'closed'``."""
    def ready(self) -> bool:
        """The port is open and the module is in data mode, or in command mode with no command in
        flight. The module has no STATE line on the header, so this does **not** mean a peer is
        connected."""
    @overload
    def repl(self) -> bool: ...
    @overload
    def repl(self, enable: bool, /) -> None:
        """``repl(True)``: the board's REPL (prompt, print(), tracebacks, Ctrl-C) on this module as well as USB, so a
        PC paired with the module reaches the board through its "Standard Serial over Bluetooth" COM port (mpremote,
        the VS Code extension). ``repl()`` tells whether it is on. Bytes the REPL consumes never reach ``read()``.
        Data mode only (``ValueError("repl needs data mode")`` otherwise).
        Survives a soft reboot; put it in boot.py to have it after a hard reset."""
    def config_errors(self) -> Tuple[str, ...]:
        """The configuration commands the module did not answer OK (``"AT+ROLE"``, ...) followed by its last
        reply (``"ERROR:(n)"``, ``"FAIL"`` or ``""`` for a timeout); empty when everything was accepted."""
    def configured(self) -> bool:
        """True when the module was in command mode and every setting was accepted."""
    def in_command_mode(self) -> bool:
        """True while the module is in AT command mode (it was powered with its button held)."""
    def command(self, cmd: str, /) -> Tuple[bool, str]:
        """Run one AT command (command mode only): ``(ok, payload)``."""
    def address(self) -> Optional[str]:
        """``AT+ADDR?`` (command mode only); ``None`` when the module did not answer."""
    def version(self) -> Optional[str]:
        """``AT+VERSION?`` (command mode only)."""
    def exit_command_mode(self) -> bool:
        """``AT+RESET``, after which the port runs at the data baud."""
    def factory_reset(self) -> bool:
        """``AT+ORGL`` (name "HC-05", 9600 baud, slave)."""
    def startup_time(self) -> int:
        """ms the module took to reach data mode."""
    def close(self) -> None:
        """Release the serial port (the REPL is taken off it if it was on); the port keeps running for an ``evn.UART`` object. Every other call then raises ``ValueError("Bluetooth is closed")``, even after a new ``Bluetooth(n)`` has opened the same port, and a second ``close()`` is a no-op that never touches the new object's module."""


class UART:
    """A cable to another computer: serial port 1 or 2 sends and receives bytes. ``baudrate`` is how many bits go in a
    second, and both ends need the same one.

    Example::

        from evn import UART

        port = UART(1, 115200)
        port.write("hello\\n")

    Raw serial port, MicroPython's ``machine.UART``: 1 = Serial1 (uart0, GP0/GP1), 2 = Serial2
    (uart1, GP8/GP9).

    A stream like ``machine.UART``: ``read()`` / ``readinto()`` / ``readline()`` wait with the object's
    ``timeout`` (ms, for the first byte) and ``timeout_char`` (ms, between bytes; at least one character
    time + 1 ms) and return ``None`` when nothing came; ``for line in uart`` reads lines. Where EVN differs
    from ``machine.UART`` (the API reference has the table): ``write()`` queues every byte and never times
    out; ``init()`` waits for the queued bytes before it changes the port; ``deinit()`` (= ``close()``)
    hands the port back and it keeps running; no ``tx`` / ``rx`` / ``cts`` / ``rts`` / ``flow`` (fixed
    pins, TX and RX only) and no ``irq()``; ``txbuf`` only up to the fixed 1023-byte ring (a smaller size
    is accepted for portability and the ring keeps its full size); ``rxbuf`` up to 255 is the static 255-byte
    ring (no heap), 256..16384 a ring of that many bytes on the heap until ``deinit()`` (255 bytes fill in about
    11 ms at 230400 baud); ``readline(timeout=)`` for one call; ``overflow()``, ``flush_rx()``, ``repl()`` are EVN's.

    One object per header: ``UART(n)`` raises ``OSError("serial port %d is used by a Bluetooth
    object")`` while an ``evn.Bluetooth`` object holds the port, and ``OSError("serial port %d is
    already open")`` while another ``UART`` object holds it (``deinit()`` hands it back; ``machine.UART``
    would re-initialise the same object instead, so keep the object and call ``init()``; one dropped
    without ``deinit()`` holds the port until a soft reset). Opening or
    re-configuring a port that is already open never resets it and never drops queued or received bytes:
    what differs changes once the transmitter is idle.

    Raises: ``ValueError("uart must be 1 (Serial1) or 2 (Serial2)")``, ``ValueError("baudrate out of
    range")`` outside 300..3000000, ``ValueError`` for bits outside 5..8, parity other than None / 0 / 1,
    stop other than 1 / 2, a negative timeout, an inversion mask other than ``INV_TX | INV_RX`` bits, a
    ``txbuf`` above 1023 or an ``rxbuf`` above 16384; ``MemoryError`` when the heap has no room for the ``rxbuf`` ring; ``TypeError`` for ``tx`` / ``rx`` / ``cts`` / ``rts`` /
    ``flow``; ``OSError(ETIMEDOUT)`` when the queued bytes do not leave in time for a change;
    ``ValueError("UART is closed")`` from every call after ``deinit()``.
    """
    INV_TX: int  # = 1  invert the TX line (it idles low)
    INV_RX: int  # = 2  invert the RX line (it idles low; the pad is pulled down)

    # units: timeout ms; timeout_char ms
    def __init__(self, id: int, /, baudrate: int = 115200, bits: int = 8, parity: Optional[int] = None, stop: int = 1, *,
                 timeout: int = 0, timeout_char: int = 0, invert: int = 0, txbuf: int = 1023, rxbuf: int = 255) -> None: ...
    # units: timeout ms; timeout_char ms
    def init(self, baudrate: int = ..., bits: int = ..., parity: Optional[int] = ..., stop: int = ..., *,
             timeout: int = ..., timeout_char: int = ..., invert: int = ..., txbuf: int = ..., rxbuf: int = ...) -> None:
        """Re-configure the port: every setting left out stays as it is (``init(9600)`` changes the baud
        only). Waits until the bytes already queued have been sent (at most the ``flush()`` bound, else
        ``OSError(ETIMEDOUT)``), then changes only what differs; nothing queued or received is dropped.
        ``timeout_char`` is raised to one character time + 1 ms at the new baud. ``rxbuf=`` resizes the receive
        ring (the bytes received move across, oldest first, as many as it holds). Not after ``deinit()``."""
    def deinit(self) -> None:
        """Release the port so a ``Bluetooth`` object (or another ``UART`` object) can take it; the port
        itself keeps running and keeps its queued bytes, and the REPL is taken off it; a heap receive ring
        (``rxbuf`` above 255) is freed. Idempotent; every
        other method then raises ``ValueError("UART is closed")``; build a new object to use it again."""
    def close(self) -> None:
        """The same as ``deinit()`` (EVN's name before 0.2.60)."""
    def write(self, buf: Union[bytes, bytearray, memoryview, str], /) -> int:
        """Send text or bytes. It sends every one, and gives how many there were.

        Example::

            from evn import UART

            port = UART(1, 115200)
            port.write("hello\\n")

        Queues every byte (never lossy) and returns ``len(buf)``; waits only while the 1 KiB transmit
        ring is full, and never times out (``machine.UART`` may return a short count)."""
    def read(self, nbytes: Optional[int] = None, /) -> Optional[bytes]:
        """The bytes that have come, at most ``nbytes`` of them, or ``None`` when nothing came. They are bytes, not
        text: ``.decode()`` makes text of them.

        Example::

            from evn import UART

            port = UART(1, 115200)
            data = port.read()
            if data:
                print(data.decode())

        Up to ``nbytes`` bytes (``None`` or ``-1``: no limit): the first waits at most ``timeout`` ms,
        each next at most ``timeout_char``. When a gap of ``timeout_char`` ends a burst short of
        ``nbytes`` (always, without a count), the read waits once more, up to ``timeout``, for further
        bytes (as ``machine.UART``: the stream reads again), then returns what came; ``None`` when nothing
        came. A count below -1 raises ``ValueError``."""
    def readinto(self, buf: Union[bytearray, memoryview], nbytes: int = ..., /) -> Optional[int]:
        """Read into ``buf`` (at most ``nbytes``, else ``len(buf)``) with the ``read()`` waits (a burst
        that stops short is followed by one more wait of up to ``timeout``): the number of bytes stored, or
        ``None`` when nothing came."""
    # units: timeout ms
    def readline(self, size: int = -1, *, timeout: Optional[int] = None) -> Optional[bytes]:
        """The next line that has come, with its ``b"\\n"`` at the end, or ``None`` when nothing came. When the rest
        of a line comes too late you get the part that came, with no ``b"\\n"``. ``timeout=`` is how long to wait for
        each byte, in ms.

        Example::

            from evn import UART

            port = UART(1, 115200)
            line = port.readline(timeout=100)
            if line and line.endswith(b"\\n"):  # a whole one
                print(line.decode().strip())

        The next line WITH its ``b"\\n"``, read one byte at a time, each byte waiting at most
        ``timeout`` ms (the object's, or ``timeout=`` for this call only - EVN's); the bytes that came
        before a timeout when the line did not finish, ``None`` when nothing came; at most ``size`` bytes.
        ``.strip()`` it for the text alone. Before 0.2.60 the first argument was the timeout: an old
        ``readline(2000)`` now asks for at most 2000 bytes with the object's ``timeout``; write
        ``readline(timeout=2000)``."""
    def flush(self) -> None:
        """Wait until everything queued has been sent (ring, FIFO and shift register); ``OSError(ETIMEDOUT)``
        past (33 + 1024) x 26 bit times (0.24 s at 115200, 92 s at 300 baud)."""
    def txdone(self) -> bool:
        """``True`` when nothing is left to send; ``False`` while bytes are queued or on the wire."""
    def sendbreak(self) -> None:
        """Send a break: the queued bytes go out first, then TX is held low for two frames (2.1 ms at
        9600 8N1)."""
    def any(self) -> int:
        """Bytes that can be read without waiting."""
    def overflow(self) -> int:
        """How many bytes were lost since you last asked, because the program did not read them in time. 0 is good.

        Example::

            from evn import UART

            port = UART(1, 115200)
            print(port.overflow())

        Bytes the receive ring (255 bytes, or ``rxbuf``) had to drop since the last call (plus FIFO overrun events).
        Read and clear; 0 = nothing lost. EVN's."""
    def flush_rx(self) -> None:
        """Throw away everything that has come and was not read yet.

        Example::

            from evn import UART

            port = UART(1, 115200)
            port.flush_rx()

        Drop everything received and not read yet. EVN's (``flush()`` waits for output)."""
    @overload
    def repl(self) -> bool: ...
    @overload
    def repl(self, enable: bool, /) -> None:
        """The MicroPython REPL on this serial port as well as USB (a USB-serial adapter on the header);
        ``evn.Bluetooth.repl()`` is the same switch for the module. Survives a soft reboot. EVN's."""
    def __iter__(self) -> Iterator[bytes]: ...
    def __next__(self) -> bytes: ...


class Flash:
    """LittleFS block device backing the filesystem mounted at ``/``.

    Every write to it - ``open(...).write()``, ``flush()``, ``close()``, ``os.remove()``, ``mkfs`` - is
    **refused while any motor is driving** (``run()``/``dc()``, an unfinished ``run_angle``/``run_target``/
    ``run_time`` or DriveBase maneuver, a moving ``track_target``) with ``OSError(EBUSY)`` (errno 16): a
    flash write would stall the 1 kHz motion engine for 45..400 ms, so the firmware refuses instead of
    pausing. A holding, braked or coasting motor does not block a write. Reads and ``import`` are not refused,
    except ``read()`` / ``seek()`` on a file opened for writing whose writes are not on the flash yet, and an
    ``open()`` of a file whose refused ``close()`` is still waiting. Write logs after the move (``stop()``/``hold()``/``wait=True``, then write) or catch the error
    and write later."""
    def __init__(self) -> None: ...


# ---- EVN Extended Peripherals (docs/EXTENDED_PERIPHERALS.md) ------------------------------------
# Devices the firmware drives natively that EVN does not stock (treated like EVN Standard Peripherals): each is
# identified by an ID string, an ID register or a handshake (never by its address), read from a cache the firmware
# refreshes in the background, and re-found after an unplug.


class HiTechnicColorSensor:
    """HiTechnic NXT Color Sensor V1 or V2 (an EVN Extended Peripheral) on I2C port 1..16.

    Address 0x01 (the NXT's 0x02), run at **100 kHz** on its port (the rate the bench found
    reliable; the other ports stay at 400 kHz). Identified by its "HiTechnc" manufacturer string; V1
    and V2 are told apart by the type string ("Color" / "ColorPD"): ``version()`` returns 1 or 2.
    Readings come from a cache refreshed every 10 ms. V1 support is from the register map alone
    (colour number and R, G, B only). A garbled read (on a V2 a colour number above 17 or an index above 63, on a V1 all four bytes 0xFF)
    is never returned: it counts as a bus error, and three in a row are treated as an unplug.

    The V2 has three modes and switches on demand: ``color_number()``, ``color_index()``, ``rgb()``,
    ``normalized_rgb()``, ``hsv()``, ``reflection()``, ``color()``, ``color_match()``,
    ``calibrate_black()`` and ``calibrate_white()`` read the active mode (LED on, ambient
    cancelled), ``ambient()`` / ``ambient_raw()`` the passive mode (LED off), ``raw()`` the raw mode.
    A call that needs another mode than the last one waits about **125 ms** for the first reading
    under it, so group calls by mode (``rgb()`` and ``ambient()`` alternately in a loop run at ~4 Hz).

    The black / white calibration is **stored for the port** like a ``ColorSensor``'s: every later
    ``HiTechnicColorSensor(port)`` starts with it (``stored_calibration()``, ``clear_calibration()``,
    ``evn.color_calibration(port)``; one colour record per port, shared with the other colour
    sensors).

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no HiTechnic sensor on port %d (I2C
    0x01)")``; ``OSError("port %d has a HiTechnic Compass, not a HiTechnicColorSensor")``;
    ``OSError("no free HiTechnic slot (4 at once)")``; ``OSError("HiTechnicColorSensor on port %d
    not responding")`` while unplugged; ``NotImplementedError("... HiTechnic Color V2 only")`` from
    ``color_index()``, ``normalized_rgb()``, ``ambient()``, ``ambient_raw()``, ``raw()`` and
    ``mains()`` on a V1; ``ValueError("HiTechnicColorSensor is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def version(self) -> int:
        """1 (V1, type "Color") or 2 (V2, type "ColorPD")."""
    def firmware(self) -> str:
        """The sensor's firmware text, e.g. ``'V1.5'``."""
    def calibrate_black(self) -> None:
        """Take the current active-mode ``(R, G, B)`` as the black reference: nothing in front of the
        sensor (or a black target) where the colours will be read. A V2 is switched to active mode
        first. **Stored for the port** (flash, survives a reboot and a re-plug; every later
        ``HiTechnicColorSensor(port)`` starts with it); V1 and V2 (a record is used only by the version
        that made it). ``ValueError("the black reading is too bright: nothing (or a black target) in
        front")`` when a channel reads 230 or more; ``ValueError("this black is as bright as the white
        reference: the white was cleared, calibrate_white() again")`` when it leaves the white no room
        (the black is taken and stored, the white cleared). One colour calibration per port: calibrating
        a ``ColorSensor`` or ``GestureSensor`` on the port replaces this record and the reverse."""
    def calibrate_white(self) -> None:
        """Take the current active-mode ``(R, G, B)`` of a white target as the reference white. From
        then on each channel is (reading - black) / (white - black), clamped 0..100 %, before ``hsv()``,
        ``color()`` and ``color_match()``. A V2 is switched to active mode first. Stored for the port
        like ``calibrate_black()``. ``ValueError("the white target is too dark or not brighter than the
        black reference: hold a white sheet in front")`` when a channel is under 20 counts or not at
        least 10 % above the black."""
    def exposure(self) -> dict:
        """The latest reading against its full scale, in the shape of ``ColorSensor.exposure()``: the
        sensor fixes its own exposure, so ``"gain"``, ``"gains"``, ``"integration_time"``, ``"rate"``,
        ``"default"`` and ``"gain_steps"`` are ``None``; ``"full_scale"`` 255, ``"levels"`` R, G, B in %,
        ``"saturated"``."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black reference as ``(R, G, B)`` in active-mode counts 0..255, or ``None`` when none is
        taken; ``black_reference(None)`` clears it (and the stored one). Any other argument raises
        ``ValueError`` (use ``calibrate_black()``)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The reference white as ``(R, G, B)`` in active-mode counts 0..255, or ``None`` when none is
        taken; ``white_reference(None)`` clears it (and the stored one). Any other argument raises
        ``ValueError`` (use ``calibrate_white()``)."""
    def stored_calibration(self) -> dict:
        """This port's stored colour calibration, as ``evn.color_calibration(port)``: ``{"port",
        "calibrated", "chip" ('HiTechnic Color V2' / 'HiTechnic Color V1', or another colour sensor's
        chip), "stored", "pending", "stamp", "black", "white" (``(R, G, B)`` counts or None), "error"}``."""
    def clear_calibration(self) -> bool:
        """Forget the port's stored calibration, then the one in force; ``False`` while a running motor
        keeps the clear back and this sensor's old record is still in flash (the next
        ``stored_calibration()`` writes it once the motors stop); ``True`` when nothing of this sensor's
        is left in flash. A record another colour sensor made on the port is left alone. ``RuntimeError``
        when another calibration waits for the flash (a motor is driving): nothing changes. ``OSError``
        when the flash write fails: cleared all the same (stored and in force), and the next
        ``stored_calibration()`` retries the write."""
    def color(self) -> Optional[Color]:
        """The ``detectable_colors()`` entry nearest the reading's HSV (Pybricks' matcher; calibrated
        after ``calibrate_black()`` / ``calibrate_white()``), or ``None`` when that set is empty."""
    def color_match(self) -> Tuple[Optional[Color], float]:
        """``(color(), confidence)`` from one reading: the confidence is ``1 - d_best / d_second``
        (1.0 on the chosen colour, 0.0 halfway between two). ``(None, 0.0)`` with no detectable colours."""
    @overload
    def detectable_colors(self) -> Sequence[Color]: ...
    @overload
    def detectable_colors(self, colors: Sequence[Color], /) -> None:
        """The colours ``color()`` chooses from. Default ``(Color.RED, Color.YELLOW, Color.GREEN,
        Color.BLUE, Color.WHITE, Color.NONE)``; anything that is not a ``Color`` raises ``TypeError``."""
    def color_number(self) -> int:
        """The sensor's own colour number 0..17 (HiTechnic chart: 0 black ... 17 white; a V1's is returned as
        read, its chart unverified). The sensor gives no confidence with it; ``color_match()`` is the
        classifier with one."""
    def color_index(self) -> int:
        """V2 only: the sensor's colour index 0..63, a 6-bit number of three 2-bit levels - bits 5-4 red,
        3-2 green, 1-0 blue (``(i >> 4) & 3`` is the red level 0..3). Active mode."""
    def rgb(self) -> Tuple[int, int, int]:
        """``(r, g, b)`` 0..255, LED on, ambient light cancelled (V2)."""
    def normalized_rgb(self) -> Tuple[int, int, int]:
        """V2 only: the sensor's normalised ``(r, g, b)``: the strongest of the three set to 255 and the
        other two in proportion - the colour without its brightness. Active mode."""
    def hsv(self) -> Color:
        """The active reading as a ``Color`` (``.h`` 0..359, ``.s`` 0..100, ``.v`` 0..100), through the
        black / white references when they are taken (``rgb()`` stays the sensor's own 0..255)."""
    def reflection(self) -> float:
        """Reflected light 0..100 %: V2 the white channel / 255, V1 the mean of R, G, B / 255."""
    def ambient(self) -> int:
        """V2 only: the white channel with the LED off (passive mode), 16-bit counts."""
    def ambient_raw(self) -> Tuple[int, int, int, int]:
        """V2 only: ``(r, g, b, white)`` 16-bit counts with the LED off (passive mode): the colour of the
        light falling on the sensor. ``ambient()`` is its white."""
    def raw(self) -> Tuple[int, int, int, int]:
        """V2 only: ``(r, g, b, white)`` 16-bit counts, LED on, no ambient cancellation."""
    # units: hz Hz
    def mains(self, hz: int, /) -> None:
        """V2 only: 50 or 60, the mains frequency whose flicker the sensor cancels. Stored by the
        sensor itself and **not readable back**; anything else raises ``ValueError``."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Leave the V2 in passive mode (LED off), set the port back to 400 kHz and release it."""


class HiTechnicCompass:
    """HiTechnic NXT Compass Sensor (NMC1034, an EVN Extended Peripheral) on I2C port 1..16.

    Address 0x01 (the NXT's 0x02), run at **100 kHz** on its port; identified by the "HiTechnc"
    manufacturer string and the "Compass" type string. The heading is read every 10 ms into a
    cache. A heading only, in whole degrees (the sensor's resolution): no field vector and no
    ``heading_confidence()`` (the sensor gives nothing to base one on; the standard ``Compass`` has
    both). Each read takes the heading in both of HiTechnic's forms - 2 x [0x42] + [0x43] and the word
    at 0x44 / 0x45 - and a heading is used only when they agree: a mismatch (a read torn while the
    sensor turns) is never returned and is read again at once; only a word that keeps disagreeing makes
    the sensor be looked for again. Keep it away from the motors. The heading was
    checked with the sensor lying still, not yet while it turns.

    Calibration is the sensor's own: ``calibrate()``, then turn the robot level through a little
    more than one full turn taking at least 20 s, then ``calibrate_stop()``. The sensor stores the
    result itself; nothing is stored on the board.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no HiTechnic sensor on port %d (I2C
    0x01)")``; ``OSError("port %d has a HiTechnic Color V2, not a HiTechnicCompass")``;
    ``OSError("HiTechnicCompass on port %d not responding")`` while unplugged;
    ``ValueError("HiTechnicCompass is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def heading(self) -> float:
        """0..359 degrees clockwise, relative to the direction set by ``north()``."""
    # units: heading deg
    def north(self, heading: float = 0, /) -> None:
        """From now the direction the sensor points at reads ``heading`` (kept while the object is open)."""
    def calibrate(self) -> None:
        """Start the sensor's hard-iron calibration: turn the robot level through a little more than one
        full turn, taking at least 20 s, then call ``calibrate_stop()``. Until then ``heading()`` and ``north()``
        raise ``ValueError("HiTechnicCompass is calibrating: call calibrate_stop() first")``; ``age()`` still
        answers."""
    def calibrate_stop(self) -> bool:
        """End the calibration: ``True`` when the sensor accepted it, ``False`` when it rejected it.
        ``ValueError("not calibrating: call calibrate() first")`` outside a calibration."""
    def calibrating(self) -> bool:
        """``True`` between ``calibrate()`` and ``calibrate_stop()``."""
    def firmware(self) -> str:
        """The sensor's firmware text, e.g. ``'V1.23'``."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken. During ``calibrate()`` the sensor gives no heading, so
        this is the age of the last reading before it, growing, like every sensor's ``age()``."""
    def close(self) -> None:
        """Set the port back to 400 kHz and release it (a compass closed mid-calibration is put back in
        measure mode)."""


class HuskyLens:
    """DFRobot HuskyLens AI camera (an EVN Extended Peripheral) on I2C port 1..16.

    Set the camera's **Protocol Type to I2C** in its General Settings. Address 0x32 at 400 kHz;
    identified by a KNOCK the camera answers with a checksummed OK. The firmware asks for a new
    result every 10 ms and publishes each frame whole, so ``blocks()``, ``arrows()``, ``count()``,
    ``learned()`` and ``frame()`` are memory copies. The screen is 320 x 240; at most 16 objects are
    kept per frame. One HuskyLens at a time.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no HuskyLens on port %d (I2C 0x32)")``;
    ``OSError("a HuskyLens is already open on another port (1 at once)")``; ``OSError("HuskyLens on
    port %d not responding")`` while unplugged; ``OSError("HuskyLens is busy: try again")`` /
    ``OSError("this needs a HuskyLens Pro")`` from a command the camera refused;
    ``ValueError("HuskyLens is closed")`` after ``close()``.
    """
    FACE_RECOGNITION: int = 0
    OBJECT_TRACKING: int = 1
    OBJECT_RECOGNITION: int = 2
    LINE_TRACKING: int = 3
    COLOR_RECOGNITION: int = 4
    TAG_RECOGNITION: int = 5
    OBJECT_CLASSIFICATION: int = 6
    def __init__(self, port: int, /) -> None: ...
    @overload
    def algorithm(self) -> Optional[int]: ...
    @overload
    def algorithm(self, n: int, /) -> None:
        """Switch the camera to algorithm ``n`` (0..6, the class constants) and wait for its OK. The getter
        returns the algorithm last set through this driver, or ``None`` until one is: **the camera cannot
        report it**."""
    def blocks(self, id: Optional[int] = None, /) -> List[Tuple[int, int, int, int, int]]:
        """The blocks of the latest frame, all or only ``id``: ``[(x, y, width, height, id), ...]`` with
        ``x``, ``y`` the block's centre on the 320 x 240 screen; id 0 = seen but not learned."""
    def arrows(self, id: Optional[int] = None, /) -> List[Tuple[int, int, int, int, int]]:
        """The arrows of the latest frame (line tracking), all or only ``id``:
        ``[(x_origin, y_origin, x_target, y_target, id), ...]``."""
    def count(self) -> int:
        """How many objects the camera saw in the latest frame (``blocks()`` / ``arrows()`` hold at most 16)."""
    def learned(self) -> int:
        """How many IDs the current algorithm has learned."""
    def frame(self) -> int:
        """The camera's frame number of the latest result (wraps at 65536)."""
    def learn(self, id: int = 1, /) -> None:
        """Learn what the camera frames now as ``id`` (1..65535)."""
    def forget(self) -> None:
        """Forget everything learned in the current algorithm."""
    def age(self) -> int:
        """Milliseconds since the latest result was received."""
    def close(self) -> None:
        """Release the port (nothing is written to the camera: its algorithm and learned objects stay)."""


class VL53L1X:
    """ST VL53L1X time-of-flight distance sensor, up to 4 m (an EVN Extended Peripheral) on I2C port 1..16.

    Address 0x29 at 400 kHz, shared with the VL53L0X and the TCS34725: identified by its model ID 0xEACC
    at the 16-bit index 0x010F, read only after the one-byte ID registers of those two chips ruled them
    out (a 16-bit index would write a register on them). The sensor ranges continuously and the firmware
    keeps the latest result in a cache, so every getter is a memory copy. Defaults: **long** mode, a
    **33 ms** timing budget, back to back (about 31 readings a second), the whole 16 x 16 field of view, ST's
    signal (1024 kcps) and sigma (90 mm) thresholds and no distance threshold. Every setter waits for the
    first reading under the new setting (the measurement under way is let finish first: up to one more timing
    budget of the old setting); that reading is always the new setting's own. Without a distance threshold, a
    sensor that keeps answering but stops measuring is reset and configured again by the firmware, with its
    settings and its stored calibration. Two at once.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no VL53L1X on port %d (I2C 0x29, model ID
    0xEACC)")``; ``OSError("VL53L1X on port %d: no free slot (2 at once)")``; ``OSError("VL53L1X on port
    %d not responding")`` while unplugged (a setter that fails that way leaves the previous setting in
    place); ``ValueError("VL53L1X is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def distance(self) -> Optional[int]:
        """The distance in mm, or ``None`` when the measurement is not valid (``status()`` says why) or,
        under a ``distance_threshold()``, when the latest measurement did not meet it."""
    def status(self) -> str:
        """ST's range status of the latest measurement: ``'valid'``, ``'sigma fail'``, ``'signal fail'``,
        ``'min range fail'``, ``'out of bounds'``, ``'hardware fail'``, ``'valid, no wrap check'``,
        ``'wrap around'``, ``'crosstalk fail'``, ``'synchronisation'``, ``'merged pulse'``, ``'too close'``,
        ``'roi fail'`` or ``'unknown'``; under a ``distance_threshold()`` also ``'not detected'`` (no
        measurement met it). Only ``'valid'`` gives a ``distance()``. ``'roi fail'``: a ``roi()`` the chip
        cannot select (ST's status 13, UM2555 section 4.2; ``raw()[1]`` is 13) - shrink it or move its
        centre one SPAD inwards; firmware 0.2.62 and earlier read it ``'min range fail'``, as status 3."""
    def raw(self) -> Tuple[int, int, int, int]:
        """``(distance mm, status number, signal kcps, ambient kcps)`` of the latest measurement, whatever
        the status (status 0 = valid; 254 = not detected under a ``distance_threshold()``, the other three 0)."""
    @overload
    def distance_mode(self) -> str: ...
    @overload
    def distance_mode(self, mode: str, /) -> None:
        """``'short'`` (up to ~1.3 m, copes better with sunlight) or ``'long'`` (up to ~4 m in the dark,
        the default); waits for the first reading under the new mode. Switching to ``'long'`` with a 15 ms budget raises ``ValueError`` (15 ms is short mode
        only: set ``timing_budget(20)`` first); anything else than the two names raises ``ValueError``."""
    @overload
    def timing_budget(self) -> int: ...
    @overload
    # units: ms ms
    def timing_budget(self, ms: int, /) -> None:
        """The time per measurement in ms: 15 (short mode only), 20, 33 (the default), 50, 100, 200 or
        500. Longer = more precise and longer range, fewer readings. Waits for the first reading under the
        new budget; a value that does not exist in the current mode raises ``ValueError`` (15 ms in long mode:
        call ``distance_mode('short')`` first), and so does a budget longer than a non-zero
        ``inter_measurement()`` (ST: the period is at least the budget)."""
    @overload
    def inter_measurement(self) -> int: ...
    @overload
    # units: ms ms
    def inter_measurement(self, ms: int, /) -> None:
        """The time from the start of one measurement to the start of the next, in ms: 0 (the default) =
        back to back, a new one every ``timing_budget()``; otherwise ``timing_budget()``..60000 (ST's rule:
        never shorter than the budget; ``ValueError`` else). A longer period gives fewer readings, each as
        precise as the budget makes it: ``timing_budget(33)`` with ``inter_measurement(100)`` measures 10
        times a second."""
    @overload
    def roi(self) -> Tuple[int, int, int]: ...
    @overload
    def roi(self, width: int, height: int, center: Optional[int] = None, /) -> None:
        """The region of interest: the part of the 16 x 16 SPAD array that measures, ``width`` and
        ``height`` 4..16 (the default 16 x 16, the whole ~27 degree field of view; a smaller region narrows
        it and receives less signal). ``center`` is the SPAD at its middle, numbered as in ST's
        UM2555 table (the whole array's middle is 199; for an even size the SPAD to the right of / above
        the middle); left out (or ``None``), ST's rule: 199 above 10 SPADs, else the sensor's own optical
        centre. ``roi()`` returns ``(width, height, center)`` with the centre in force. ``ValueError`` for a
        size outside 4..16, a centre outside 0..255, or a region that would leave the array."""
    @overload
    def signal_threshold(self) -> int: ...
    @overload
    def signal_threshold(self, kcps: int, /) -> None:
        """The weakest return signal accepted, in kcps (``raw()``'s signal unit): 0..65535, stored in ST's
        steps of 8 (the value read back is rounded down), default 1024. A weaker measurement reads
        ``'signal fail'`` and ``distance()`` ``None``; lower it for dark or far targets."""
    @overload
    def sigma_threshold(self) -> int: ...
    @overload
    # units: mm mm
    def sigma_threshold(self, mm: int, /) -> None:
        """The largest estimated measurement spread (sigma) accepted, in mm: 0..16383, default 90 (ST's
        configuration). A noisier measurement reads ``'sigma fail'``; raise it to accept noisier readings."""
    @overload
    def distance_threshold(self) -> Optional[Tuple[Union[str, int], ...]]: ...
    @overload
    def distance_threshold(self, window: None, /) -> None: ...
    @overload
    # units: distance mm
    def distance_threshold(self, window: str, distance: int, /) -> None: ...
    @overload
    # units: low mm; high mm
    def distance_threshold(self, window: str, low: int, high: int, /) -> None:
        """ST's window detection, done by the sensor: ``'below'`` / ``'above'`` one distance in mm, or
        ``'outside'`` / ``'inside'`` a ``low`` < ``high`` window; ``None`` (the default) reports every
        measurement again. Under a threshold the sensor reports the measurements that meet it; one that
        does not becomes a reading with ``status()`` ``'not detected'`` (``distance()`` ``None``), so a
        reading still comes every measurement and ``age()`` stays short. A measurement the sensor itself
        flags (``'signal fail'``, ``'sigma fail'``, ...) can still be reported under a threshold: it reads
        its own status and never counts as detected. With nothing in range nothing is detected, under
        ``'above'`` and ``'outside'`` too (ST's manual: no object found, no report; not yet benched in open
        air): waiting for a clear path needs a surface the sensor can see, or no threshold and
        ``status() != 'valid' or distance() > mm``. ``detected()`` answers whether the latest one met it.
        The getter returns ``None``, ``('below', mm)``, ``('above', mm)`` or ``('inside' | 'outside', low,
        high)``. ``TypeError`` for the wrong number of distances; ``ValueError`` for another window name,
        below 0, above 65535 or low >= high. Under a threshold, silence is never an error: a sensor that
        stops measuring but keeps its settings reads ``'not detected'``, and only a failed transaction (an
        unplug) raises ``OSError``."""
    def detected(self) -> bool:
        """Under a ``distance_threshold()``: ``True`` when the latest measurement met it and is valid. The
        sensor decides whether a measurement meets the threshold; only a valid one counts, the same
        measurements ``distance()`` gives a number for, so a measurement the sensor flags (a missing
        target's) cannot trip ``'below'``. With nothing in range it stays ``False``, for ``'above'`` too
        (ST's manual; not yet benched in open air). ``ValueError`` without a threshold."""
    # units: target_mm mm
    def calibrate_offset(self, target_mm: int, /) -> int:
        """ST's offset calibration (``CalibrateOffset``): hold a flat target (ST: grey, 17 % reflectance)
        square to the sensor at exactly ``target_mm`` (1..4000; ST recommends 100) with nothing else in
        view, then call it. The sensor's own offsets are set to 0, 50 valid measurements are taken (under the
        settings in force, the ``distance_threshold()`` lifted and back to back while it measures; a flagged
        one is left out, at most 100), and the offset ``target_mm`` minus their mean (mm, rounded) is
        applied and **stored for this I2C port** - a new ``VL53L1X`` object on the port, after a reboot or a
        re-plug, starts with it. Returns the offset in mm. Takes 50 budgets (about 2 s at 33 ms).
        ``ValueError`` when fewer than 50 of 100 measurements were valid (no target, or the wrong distance)
        or the offset would pass +-1023 mm; ``RuntimeError`` while a motor drives and another calibration
        waits for the flash. While a motor drives the record waits in RAM, in force at once, and is written
        to flash by the next ``stored_calibration()`` (or calibration change) once the motors have stopped
        (``stored_calibration()["pending"]`` until then). Ctrl-C or ``close()`` puts the values before back:
        ``close()`` at once, Ctrl-C by the sensor's next reading (within about one timing budget). A hard reset of
        the board (the RESET button, the watchdog, a flash, ``evn.reset()``) while it calibrates a port with
        no calibration stored, or right after a Ctrl-C stopped that, leaves the powered sensor on the
        calibration's zeros: ``clear_calibration()`` puts its own values back - unless the port's record
        never reached flash (a motor was driving when the calibration started; ``part_offset`` is ``None``
        in ``stored_calibration()`` after the reset): then power the sensor off and on (unplug and replug
        it) before calibrating or setting it again, or its zeros are kept as its own values. The same holds
        for a port's first ``offset(mm)`` / ``crosstalk(cps)`` set by hand while a motor drove: a hard reset
        before its record reached flash leaves the sensor on the value set, which the next calibration or
        setting would keep as its own - unplug and replug it first."""
    # units: target_mm mm
    def calibrate_crosstalk(self, target_mm: int, /) -> int:
        """ST's crosstalk calibration (``CalibrateXtalk``), for a cover window in front of the sensor: hold
        the target (grey 17 %) at ``target_mm``, the distance where the sensor starts to read short because
        of the light the window reflects (ST: the "inflection point"). 50 valid measurements with the
        crosstalk compensation off; crosstalk = 512 x signal x (1 - distance / target) / SPADs (ST's
        formula, 0 when the target reads at or beyond ``target_mm``), applied and stored for this port like
        ``calibrate_offset()``. Returns it in cps (counts per second per SPAD). Without a window it measures
        about 0. Calibrate the offset first."""
    @overload
    def offset(self) -> Optional[int]: ...
    @overload
    # units: mm mm
    def offset(self, mm: Optional[int], /) -> None:
        """The offset correction in mm the port's calibration applies (ST's ``SetOffset`` / ``GetOffset``),
        or ``None`` while the sensor runs on its own factory offset. ``offset(mm)`` sets it, -1023..1023,
        stored for the port; ``offset(None)`` puts the sensor's own offset back. Waits for the first reading
        under it."""
    @overload
    def crosstalk(self) -> Optional[int]: ...
    @overload
    def crosstalk(self, cps: Optional[int], /) -> None:
        """The crosstalk compensation in cps the port's calibration applies (ST's ``SetXtalk`` /
        ``GetXtalk``), or ``None`` while the sensor runs on its own. ``crosstalk(cps)`` sets it, 0..127999,
        in ST's steps of 1.95 cps (the value read back is rounded down), stored for the port;
        ``crosstalk(None)`` puts the sensor's own back."""
    def stored_calibration(self) -> dict:
        """This port's stored calibration (``evn.vl53l1x_calibration(port)``): ``{"port", "calibrated",
        "stored" (in flash), "pending" (this port's change waits for the flash: a motor is driving; this
        call writes it once they have stopped), "stamp", "offset", "offset_target", "offset_sd",
        "crosstalk", "crosstalk_target", "crosstalk_sd", "part_offset", "part_crosstalk"}`` - the
        ``*_target`` a calibration's distance (``None`` when the
        value was set by hand), ``*_sd`` the spread (standard deviation, mm) of the 50 distances it came
        from: the calibration's confidence; ``part_*`` the sensor's own values, read before the port was first
        calibrated and put back by ``clear_calibration()``."""
    def clear_calibration(self) -> bool:
        """Put the sensor's own offset and crosstalk back and erase the port's stored calibration.
        ``True`` when nothing of it is left in flash; ``False`` while a motor drives (the next
        ``stored_calibration()`` writes it once they stop). ``RuntimeError`` when a motor drives and
        another calibration waits for the flash: stop the motors and call it again - until it succeeds the
        port's calibration may still be in force (on the sensor and in the record). ``OSError`` when the
        write fails. Nothing identifies the module: after swapping sensors on a calibrated port, clear the
        calibration and power the new sensor off and on to get its own values."""
    def age(self) -> int:
        """Milliseconds since the cached measurement was taken."""
    def close(self) -> None:
        """Stop ranging and release the port."""
    def _cal_registers(self) -> bytes:
        """Private bench hook (``tools/bench/mpy_vl53l1x_cal.py``): the chip's 0x16..0x1B and 0x1E..0x23
        (the crosstalk and offset register groups) read now, 12 bytes. Not part of the user API."""
    def _resets(self) -> int:
        """Private bench hook (``tools/bench/mpy_vl53l1x_features.py``): how many times the driver soft-reset
        a sensor that answered but stopped measuring, since the port was attached. Not part of the user API."""


class TCS3430:
    """ams-OSRAM TCS3430 XYZ tristimulus colour / ambient light sensor with two IR channels (an EVN
    Extended Peripheral) on I2C port 1..16.

    Address 0x39 at 400 kHz, shared with the APDS-9960: identified by its ID register (0x92 bits 7:2 =
    110111, 0xDC). Readings come from a cache the firmware refreshes each cycle. Defaults: **one cycle,
    2.78 ms at 64x, no wait** - the fastest cadence, a new reading about every 3 ms, for the EVN module that
    lights its target with its own LED and is used close to it. On a bright close target ``saturated()``
    reports a clip (lower ``gain()``); for far-field or ambient light use ``integration_time(100)`` or more
    (the full 16-bit scale needs 178 ms). Counts are raw: no lux or colour-temperature conversion (ams
    publishes the method but not a matrix for the bare sensor), and ``xy()`` is uncalibrated. The black /
    white calibration is **stored for the port** like ``ColorSensor``'s. Two at once; a second object on a
    port that is already open shares its settings and calibration, but the chip is probed and set up again,
    so the readings pause for about two cycles.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no TCS3430 on port %d (I2C 0x39, ID
    0xDC)")``; ``OSError("TCS3430 on port %d: no free slot (2 at once)")``; ``OSError("TCS3430 on port %d
    not responding")`` while unplugged - the firmware notices at its next look at the chip, up to 90 % of a
    cycle (integration + wait) after the last reading, and until then the readings return that last one
    with ``age()`` growing; from then on every call raises at once, whatever the wait (the readings resume
    by themselves when it is plugged back); ``ValueError("TCS3430 is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def calibrate_black(self) -> None:
        """Take the current reading as the black reference: nothing in front of the sensor (or a black
        target) where the colours will be read. It is subtracted per channel from every reading and from
        the white. **Stored for the port** (flash, survives a reboot and a re-plug; every later
        ``TCS3430(port)`` starts with it), valid across ``gain()`` and ``integration_time()`` changes.
        One colour calibration per port: calibrating a ``TCS3430`` on a port replaces a ``ColorSensor``'s
        or ``GestureSensor``'s record there and the reverse. Uncalibrated, nothing in front reads
        ``Color.BLUE``. ``ValueError`` when the reading is saturated (lower ``gain()``);
        ``ValueError("this black is as bright as the white reference: the white was cleared,
        calibrate_white() again")`` when it leaves the white no room (the black is taken, the white
        cleared)."""
    # units: target %; min_rate samples/s; flicker Hz
    def calibrate_white(self, auto: Union[None, bool, str] = None, *, target: Optional[float] = None, min_rate: float = 100,
                        flicker: int = 0) -> Optional[dict]:
        """Take the current reading of a white target, under the module's own LED, as the reference
        white: each channel is divided by the white's and scaled to D65, so the white target reads
        ``s`` 0, ``v`` 100. Uncalibrated, the warm LED makes a white sheet read ``Color.YELLOW``. Stored
        for the port like ``calibrate_black()``, valid across ``gain()`` / ``integration_time()`` changes.
        ``ValueError`` when the reading is saturated (lower ``gain()``) or a channel is not at least 10 %
        above the black (not brighter than the black reference). ``auto`` meters first and stores the
        setting with the white, as ``ColorSensor.calibrate_white(auto=...)``."""
    # units: target %; min_rate samples/s; flicker Hz
    def exposure(self, mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict:
        """The setting in force and the latest reading against it, as ``ColorSensor.exposure()``
        (``"gain"`` 1, 4, 16, 64 or 128; ``"levels"``, ``"black_levels"``, ``"white_levels"`` X, Y, Z - the white
        as the chip reads it, net plus black). IR1 counts in ``"saturated"`` and in the meter's peak."""
    # units: target %; min_rate samples/s; flicker Hz
    def auto_exposure(self, mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0,
                      samples: int = 16) -> dict:
        """Meter the target in front and apply the setting for this program, as
        ``ColorSensor.auto_exposure()``."""
    @overload
    def store_exposure(self) -> None: ...
    @overload
    def store_exposure(self, forget: None, /) -> None:
        """Store the gain and integration time in force as the port's default, as
        ``ColorSensor.store_exposure()``; ``store_exposure(None)`` forgets it."""
    def calibrate_gains(self, samples: int = 8) -> Tuple[float, ...]:
        """Measure the module's gain multipliers on a dark target (a black card at the sensor's height) and
        store them for the port, as ``ColorSensor.calibrate_gains()``."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black reference as ``(X, Y, Z)`` per 1x-gain cycle, or ``None`` when none is taken;
        ``black_reference(None)`` clears it (and the stored one). Any other argument raises ``ValueError``
        (use ``calibrate_black()``)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The reference white as ``(X, Y, Z)`` per 1x-gain cycle, net of the black, or ``None`` when none
        is taken; ``white_reference(None)`` clears it (and the stored one). Any other argument raises
        ``ValueError`` (use ``calibrate_white()``)."""
    def stored_calibration(self) -> dict:
        """This port's stored colour calibration, as ``evn.color_calibration(port)``: ``"chip"`` is
        ``'TCS3430'`` for a record this sensor made, and ``"black"`` / ``"white"`` are then its ``(X, Y, Z)``
        - exactly ``black_reference()`` / ``white_reference()``."""
    def clear_calibration(self) -> bool:
        """Forget the port's stored calibration (the stored exposure and gain steps too), then the one in
        force (both references); ``False`` while
        a running motor keeps the clear back and this sensor's old record is still in flash (the next
        ``stored_calibration()`` writes it once the motors stop); ``True`` when nothing of this sensor's is
        left in flash. A ``ColorSensor`` / ``GestureSensor`` record on the port is left alone.
        ``RuntimeError`` when another calibration waits for the flash (a motor is driving): nothing changes.
        ``OSError`` when the flash write fails: cleared all the same (stored and in force), and the next
        ``stored_calibration()`` retries the write."""
    def color(self) -> Optional[Color]:
        """The ``detectable_colors()`` entry the reading's ``hsv()`` matches - the same matcher as
        ``ColorSensor`` (Pybricks' rule) - or ``None`` when that set is empty. Calibrate first (once per
        port: ``calibrate_black()``, ``calibrate_white()``)."""
    def color_match(self) -> Tuple[Optional[Color], float]:
        """``(color(), confidence)`` from one reading: the confidence is 1.0 on the chosen colour and
        0.0 halfway between two (the shared ``ColorSensor`` definition). ``(None, 0.0)`` with no
        detectable colours."""
    @overload
    def detectable_colors(self) -> Sequence[Color]: ...
    @overload
    def detectable_colors(self, colors: Sequence[Color], /) -> None:
        """The colours ``color()`` chooses from. Default ``(Color.RED, Color.YELLOW, Color.GREEN,
        Color.BLUE, Color.WHITE, Color.NONE)``; anything that is not a ``Color`` raises ``TypeError``.
        A ``Color`` read from ``hsv()`` over a real target can be taught the same way."""
    def hsv(self) -> Color:
        """The reading as a ``Color`` (``.h`` 0..359, ``.s`` 0..100, ``.v`` 0..100): X, Y, Z net of the
        black reference, relative to the reference white (without one, to the full scale against D65),
        mapped to RGB with the sRGB standard's matrix and clamped to 0..100 %."""
    def xyz(self) -> Tuple[int, int, int]:
        """``(X, Y, Z)`` raw counts."""
    def raw(self) -> Tuple[int, int, int, int]:
        """``(X, Y, Z, IR1)`` raw counts."""
    def ir(self) -> int:
        """The IR1 channel (687..830 nm at half response), raw counts."""
    def ir2(self) -> int:
        """The IR2 channel (from 827 nm), raw counts, **measured now**: the chip reads X and IR2 through one
        ADC, so the firmware switches it to IR2 for one cycle and back. It returns after about two cycles
        plus a few ms (~12 ms at the default 2.78 ms, ~0.2 s at 100 ms); ``xyz()`` keeps its last reading
        meanwhile. Every call measures again; a call straight after another first lets one X reading
        through, so it takes about four cycles plus a few ms (~25 ms at 2.78 ms) and ``xyz()`` gets a new
        reading at least that often (up to ~30 ms apart at 2.78 ms), even with ``ir2()`` in a loop. No clip
        flag of its own (``saturated()`` is about the X / Y / Z / IR1 reading): an IR2 at the full scale
        (``integration_time()``) is clipped."""
    def xy(self) -> Optional[Tuple[float, float]]:
        """``(x, y)`` = X / (X + Y + Z), Y / (X + Y + Z) of the raw counts - **uncalibrated** chromaticity
        (no per-unit matrix) - or ``None`` in the dark."""
    def saturated(self) -> bool:
        """``True`` when the latest reading clipped (analog saturation or a channel at the digital full
        scale): lower ``gain()`` or shorten ``integration_time()``."""
    @overload
    def gain(self) -> int: ...
    @overload
    def gain(self, n: int, /) -> None:
        """The analog gain: 1, 4, 16, 64 (the default) or 128 (typical ratios 1 : 4 : 16 : 66 : 137);
        anything else raises ``ValueError``. Waits for the first reading at the new gain."""
    @overload
    def integration_time(self) -> float: ...
    @overload
    # units: ms ms
    def integration_time(self, ms: float, /) -> float:
        """The integration time in ms, 2.78..711.7 in 2.78 ms steps (``ValueError`` outside): the nearest
        step is set and returned. Full scale is (steps x 1024 - 1) counts, 65535 from 178 ms up. Waits for
        the first reading under the new time."""
    @overload
    def wait_time(self) -> float: ...
    @overload
    # units: ms ms
    def wait_time(self, ms: float, /) -> float:
        """A pause between cycles, 0 (off, the default) .. 8540 ms: 2.78 ms steps up to 711.68 ms, then the
        chip's long wait in 33.36 ms steps. A reading comes every integration + wait. Returns the value set
        (the int ``0`` when off); ``ValueError`` outside the range. Waits for the first reading under it."""
    @overload
    def autozero(self) -> Tuple[int, int]: ...
    @overload
    def autozero(self, nth: int, mode: int = 0, /) -> None:
        """The chip's auto-zero (the ADC offset search, AZ_CONFIG): ``nth`` 127 = only at the first cycle
        after a start (the default), 1..126 = every nth cycle, 0 = never; ``mode`` 0 = each search starts
        from zero, 1 = from the last offset (faster on average, slower in the worst case). The getter returns
        ``(nth, mode)``. Out of range: ``ValueError``. Waits for the first reading under it."""
    @overload
    def thresholds(self) -> Tuple[int, int, int]: ...
    @overload
    def thresholds(self, low: int, high: int, persistence: int = 1, /) -> None:
        """A window on the **Z** channel (CH0, the channel the chip's own ALS thresholds watch): Z below
        ``low`` or above ``high`` for ``persistence`` consecutive cycles (0 = every cycle, 1, 2, 3, 5, 10 ..
        60) latches ``interrupt()`` until ``clear_interrupt()``. The chip's rule, applied by the firmware to
        every cycle it reads (the chip's own would take away the flag that marks a new reading, and its INT
        pin is not wired). Setting them clears the flag. Defaults 0, 0, 0 (the chip's). ``thresholds(low)``
        alone raises ``TypeError``; values outside 0..65535 or another persistence raise ``ValueError``."""
    def interrupt(self) -> bool:
        """The thresholds' latched flag. At the default persistence of 0 ("every cycle") it is set on every
        cycle whatever the thresholds are, as the chip's: pass a persistence of 1 or more for a flag that
        means "Z left the window". ``OSError`` while the sensor is unplugged."""
    def clear_interrupt(self) -> None:
        """Clear the latched ``interrupt()`` flag."""
    def age(self) -> int:
        """Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Power the chip down and release the port."""


def core1_status() -> Optional[Tuple[int, int, int, int, int, int]]:
    """``(ticks, period_min_us, period_max_us, exec_max_us, missed, late)`` of the 1 kHz motion engine,
    or ``None`` when it is not running. ``missed`` = deadlines lost to a gap (a flash write parks the motion
    core: the deadlines it skipped, and one a delayed tick then ran into); ``late`` = loop-body overruns, the
    deadlines a tick that ran past its 1 ms dropped - the count ``exec_max_us`` alone cannot give. Both must
    stay 0 while the motors run."""

def stop_all() -> None:
    """Let every motor go at once: they roll to a stop. A good last line for a program.

    Example::

        from evn import Motor, wait, stop_all

        arm = Motor(3)
        arm.run(200)
        wait(1000)
        stop_all()

    Coast every motor (and stop every servo sweep); returns once the motors have taken it (at most 2 ms),
    so a file write next is not refused."""

def set_stop_button(button: Union[Type[button], Tuple[Type[button], ...], List[Type[button]], Set[Type[button]], None],
                    /) -> None:
    """``None``: a press of the board's button no longer stops the program, so your program can use it.
    ``evn.button``: a press stops it again, as at every program's start.

    Example::

        import evn

        evn.set_stop_button(None)
        print(evn.button.pressed())

    Pybricks' ``hub.system.set_stop_button`` for the board's one user button. ``None`` turns the stop off
    for this program: a press no longer coasts the motors or ends the program, and the button is an input
    (``evn.button.pressed()``) - a program that waits for a press calls ``evn.set_stop_button(None)`` first.
    ``evn.button`` turns it on again (a press already held then counts once the button has been released);
    a tuple, list or set of buttons, as in Pybricks, is on (an empty one is off; anything else is a ``TypeError``). Every program starts with the stop on, and it is
    on again when the program ends (at the REPL a call lasts for its line, or the block pasted with it, and so does a
    line typed in the extension's console).
    Ctrl-C and ``evn.stop_all()`` still stop the motors. The stop off turns off the 2 s hold-to-reboot too: the
    button is the program's input, so Ctrl-C, the program's end or a power cycle with the button held (``main.py``
    skipped) are the ways back; with the stop on (the default, the idle REPL) a 2 s hold reboots the board.
    A program with the stop off that catches every error (a bare ``except:``) swallows Ctrl-C as well: then
    only a power cycle with the button held (or ``picotool reboot -f`` over USB) gets out."""

# units: rated_voltage mV; no_load_speed deg/s
def configure_motor(port: int, model: Optional[str], *, counts_per_rev: Optional[float] = None,
                    rated_voltage: int = 0, no_load_speed: Optional[float] = None) -> None:
    """Say what is on motor port 1..4 and store it on the board, so a plain ``Motor(port)`` runs that motor
    from any host and after every reboot. ``model``: ``"EV3 Large"``, ``"EV3 Medium"``, ``"NXT"``,
    ``"JGA25-370 6V 77RPM"`` (``"jga25"``: a 6 V, 77 rpm, 1:78 gearmotor with an 11 cpr hall encoder, 3432
    counts per revolution, rated 6 V but not capped (``Motor.settings(max_voltage=6000)`` holds it to its rating), EV3
    Large control class, limits its no-load speed at the cap in force (about 600 deg/s on the pack) and 2400 deg/s^2), ``"Pololu 25D 9.7:1 HP 12V"`` (``"pololu25d_9_7"``:
    Pololu #4842, a 12 V high-power 9.68:1 gearmotor with a 48 CPR encoder, 464.64 counts per revolution,
    1000 rpm no-load at 12 V - about 3500 deg/s on the pack -, EV3 Medium control class, limits 3000 deg/s
    and 20000 deg/s^2; its stall current is
    above the port's 3 A rating, so never hold it stalled), ``"CHR-GM16-030PA 9V 1:63"`` (``"chr16_63"``:
    a 16 mm 9 V gearmotor, 1:63, with a 7 ppr hall encoder on the motor shaft, 1764 counts per revolution,
    215 rpm = 1290 deg/s no-load at 9 V, not capped (9 V is above the 2S pack), EV3 Large
    control class, limits 900 deg/s and 10000 deg/s^2; another ratio of the family (1:10 to 1:360) is a
    custom motor with 7 x 4 x the ratio counts) or ``"CM22-2230 12V 1:49"`` (``"cm22_49"``: a 22 mm 12 V
    planetary gearmotor, 1:49, with a 16 ppr hall encoder on the motor shaft, 3136 counts per revolution,
    185 rpm = 1110 deg/s no-load at 12 V - about 760 deg/s on the pack -, not capped (12 V is above the
    pack), EV3 Large control class, limits 700 deg/s and 5000 deg/s^2; do not hold it
    stalled: on a full pack its stall reaches the gearbox's 8.5 kg.cm maximum and about 5x its rated
    current; its figures were measured on two bare motors and its 1:49 checked by turning the shaft
    against a mark; another ratio of the family
    (1:3.5 to 1:510) is a custom motor with 16 x 4 x the ratio counts) for a library motor; ``"custom"`` for any other DC motor with a quadrature encoder, described by
    ``counts_per_rev`` (encoder edges per OUTPUT revolution = one channel's pulses x 4 x the gear ratio;
    a LEGO motor is 720), ``rated_voltage`` (mV, the port's voltage cap; 0 = none) and ``no_load_speed``
    (deg/s at the rated voltage, 0 = not known: it sets the speed limit, 100 % and the control's first
    guess until ``calibrate()`` measures the motor); ``None`` removes the stored configuration and puts
    the port back to the firmware's fallback (EV3 Large on 1-2, EV3 Medium on 3-4).
    A change to a different motor clears the port's calibration (the old motor's numbers must not run
    the new one): ``calibrate()`` afterwards - it also finds which way the motor's encoder counts, so a
    custom, JGA25, Pololu 25D, CHR-GM16 or CM22-2230 motor is only fully trusted once calibrated. Nothing moves. The port must be free (``OSError(EBUSY)``
    while a Motor holds it: ``close()`` it first) and every motor stopped (the flash write);
    ``RuntimeError`` says why a refused change did nothing, ``ValueError`` what was wrong with the
    model or the numbers - checked before the port, so a wrong spec raises ``ValueError`` even while a
    Motor holds it."""

def motor_config(port: int, /) -> dict:
    """What motor port 1..4 runs now: ``{"port", "model" ('EV3 Large' / 'EV3 Medium' / 'NXT' /
    'JGA25-370 6V 77RPM' / 'Pololu 25D 9.7:1 HP 12V' / 'CHR-GM16-030PA 9V 1:63' / 'CM22-2230 12V 1:49' /
    'custom'), "custom" (bool), "control_class" (the standard model the control starts from: a custom
    motor's, or a library motor's own - the JGA25, the CHR-GM16 and the CM22-2230 run the EV3 Large class,
    the Pololu 25D the EV3 Medium class), "counts_per_rev", "rated_voltage" (mV, the motor's rating - a custom motor's rated voltage is also its voltage cap; a library
    motor's is no cap -: the JGA25's 6000, the CHR-GM16's 9000, the Pololu 25D's and the
    CM22-2230's 12000, 0 for
    a LEGO motor), "no_load_speed" (deg/s at that voltage, at 9 V when uncapped; 0 =
    a custom motor gave none),
    "stored" (True when it is in flash and the port runs it), "session" (True while a program's
    ``Motor(port, model=)`` runs a standard model in its place until the next reboot)}``."""

def compass_calibration(port: int, /) -> dict:
    """The stored compass calibration of I2C port 1..16 (``Compass.calibrate_stop()``), without opening
    a Compass: the same dict as ``Compass.stored_calibration()``."""

def color_calibration(port: int, /) -> dict:
    """The stored colour calibration of I2C port 1..16 (``ColorSensor`` / ``GestureSensor`` / ``TCS3430`` /
    ``HiTechnicColorSensor`` ``calibrate_black()`` / ``calibrate_white()``), without opening a sensor:
    ``{"port", "calibrated", "chip" ('TCS34725' / 'APDS9960' / 'TCS3430' / 'HiTechnic Color V2' /
    'HiTechnic Color V1' / None), "stored", "pending", "stamp", "black", "white", "error", "exposure",
    "gain_steps"}``, the same dict as ``stored_calibration()``; ``black`` / ``white`` are ``(C, R, G, B)`` per
    cycle at 1x gain, the TCS3430's ``(X, Y, Z)``, a HiTechnic's ``(R, G, B)`` counts; ``exposure`` the stored
    ``{"gain", "integration_time", "mode"}`` the sensor starts at (or None), ``gain_steps`` its measured gain
    multipliers (or None); ``calibrated`` means a black or a white. One colour calibration per port:
    calibrating another colour sensor on a port replaces the record there; ``"chip"`` says whose it is."""

def imu_calibration(port: int, /) -> dict:
    """The stored IMU calibration of I2C port 1..16 (``IMU.calibrate()``), without building an IMU: the
    same dict as ``IMU.calibration()``."""

def vl53l1x_calibration(port: int, /) -> dict:
    """The stored VL53L1X offset / crosstalk calibration of I2C port 1..16 (``VL53L1X.calibrate_offset()``,
    ``calibrate_crosstalk()``, ``offset(mm)``, ``crosstalk(cps)``), without opening a sensor: the same dict
    as ``VL53L1X.stored_calibration()``."""

def calibration(port: int, /) -> dict:
    """What the board measured when it calibrated the motor on ``port``, each with its name. ``"calibrated"`` is
    ``True`` once that was done.

    Example::

        import evn

        print(evn.calibration(3)["calibrated"])

    The calibration motor port 1..4 runs: ``{"port", "calibrated" (a calibrate() result drives the port),
    "busy" (a calibrate(wait=False) is running on it), "stored" (it is in flash), "stamp" (seconds since 1970 UTC when it was made; 0 = the board's clock
    was not set then - the extension sets it, a bare program does not), "b0" (deg/s^2 per V),
    "tau_ms", "v_break_mv", "v_f_mv", "no_load_speed" (deg/s at 9 V, or at the motor's rated
    voltage), "vbus_mv" (the pack during it), "encoder_reversed" (True when the calibration found the
    encoder counting against the drive and flipped the port's decoder - a non-LEGO motor wired the other
    way round; stored with the record, back at boot, gone with the record), "cogging_edges" (the rotor's
    detent period the port runs on, in encoder edges, 0 = none: the library motor's figure, or the period
    calibrate() measured on a custom motor; non-zero widens the endpoint band and done() to half a detent pitch plus a quarter edge and,
    when the breakaway is above the running friction, turns on the cogging feed-forward and the detent hold),
    "cogging_measured" (the period calibrate()'s detent survey measured, 0 = the rotor did not rest in
    detents, None = a record older than the survey, or the survey was abandoned), "cogging_confidence" (how sure the survey was, 0..1,
    None after a reboot), "cogging_note" (None, or why the measurement and the motor library disagree - the
    library figure is kept - or why the survey was abandoned), "drift" (the calibration's drift check: its first
    pulse is run once more at the end, and this is the repeat's speed per volt over the first's, minus 1 - +0.04
    = the mechanism ran 4 % faster at the end, a gear train warming up; the repeat runs at the first pulse's duty and
    the ratio is of the speed per volt above the fitted friction; None when the repeat could not be taken, and after a
    power-up - neither it nor its warning is stored; taken also when the repeat lent its time constant to a first
    pulse the other three disagreed with, whose speed then comes from the second half of its own record),
    "warning" (what is wrong with the record: made for another motor, refused; implausible for the model, applied
    anyway; the mechanism drifted more than 3 % during the calibration - calibrate again after a minute of
    running; taken under a load, kept and used - "running friction well above this motor model's",
    "the four pulses disagree on the motor's response time", "running friction far below this motor model's"; else
    None), "error" (why the last calibrate() on this port failed or was refused - nothing was stored - else
    None)}``."""

# units: seconds s
def clock(seconds: Optional[int] = None, /) -> int:
    """The board's wall clock as seconds since 1970-01-01 UTC; 0 until a host sets it (no battery-backed
    clock, no epoch time in the build). With an argument it is set first (a date in 2025..2105, else
    ``ValueError``). The extension's console sets it at every connect; ``calibration(port)["stamp"]``
    is this clock at the time of the calibration."""

def clear_calibration(port: int, /) -> None:
    """Forget motor port 1..4's calibration, record and running numbers: the port goes back to its motor's
    compiled defaults as if ``calibrate()`` had never run. Nothing moves. Port free (``OSError(EBUSY)``
    while a Motor holds it) and every motor stopped; ``RuntimeError`` says why a refusal changed nothing."""

def reset_cause() -> str:
    """``"watchdog"`` after a watchdog reboot, else ``"normal"``."""

def bootloader() -> None:
    """Coast the motors and reboot into BOOTSEL (the RPI-RP2 drive) for flashing."""

def _calibration(port: int, /) -> Optional[Tuple[bool, bool, int, int, int, int, int, int, int, int, Optional[str], Optional[str], int]]:
    """Bench hook, not for programs (``calibration(port)`` is the public view). Nothing moves: the ADRC calibration port 1..4 is running as
    (valid, stored, b0, tau_ms, v_break_mv, v_f_mv, k_vss, dt_mean_us, vbus_mv, vbus_pulse_mv,
    warning, error, fit_max_us). ``warning`` says what is wrong with the record found in flash (made for another
    motor model: refused; gains implausible for this port's model: applied anyway); ``error`` why the
    last calibrate() on this port failed or was refused. None entries when there is nothing to say."""

def _encoder_table(port: int, /) -> Tuple[Tuple[int, int, int, int], Tuple[int, int, int, int], int, Tuple[int, int, int, int], Tuple[int, int, int, int], Optional[str], int, int]:
    """Bench hook, not for programs. Nothing moves: ``(table_fwd, table_rev, rev_shift, widths_fwd, widths_rev, note, pin_state,
    step_mod_4)`` for motor port 1..4 — the substep phase tables the port runs, one per direction of turning
    (``(0, 64, 128, 192)`` is the balanced default) and the reverse table's gauge in substeps (0 unless the
    calibration found the hysteresis on the pinned channel), the phase widths the last ``Motor.calibrate()``
    measured in each direction (all zero when none this boot), ``None`` or which direction could not be
    timed / why the default was kept, and the boot-consistency values ``tools/bench/mpy_encoder_seed.py``
    checks."""

def _encoder_phases(port: int, duty: Optional[float] = None, install: bool = False) -> Tuple[int, int, int, int, int]:
    """Bench hook, not for programs. THE SHAFT TURNS: spins free port 1..4 open loop at ``duty`` (default 0.4,
    the sign picks the direction, 0.15..0.80) and returns its four quadrature phase widths in substeps and
    the raw direction ``(p0, p1, p2, p3, dir)``; nothing is stored, the port's table is put back
    (``install=True`` keeps the measured one in RAM until the next reset). Coasts on every path."""

def _cogging(port: int, amp_mv: Optional[int] = None, /) -> Tuple[float, int, bool, float,
                                                                 Optional[Tuple[float, float]],
                                                                 Optional[Tuple[float, float]]]:
    """Bench hook, not for programs. Nothing moves: the cogging feed-forward in force on port 1..4 as
    ``(period_edges, amp_mv, phase_ok, phase_edges, fwd, rev)`` (period 0 = off). The phase is a running
    mean of the shaft's coasted rests; ``fwd`` / ``rev`` are the means of the rests it reached turning
    forward / back, each ``(phase_edges, weight)`` (weight 0..1 grows with the rests and their agreement)
    or ``None`` while there is none. ``phase_ok`` is False and the means ``None`` from every
    ``calibrate()`` that succeeds and every ``configure_motor()`` / ``Motor(port, model=)`` that changes
    the port's motor (a new encoder frame; one naming the motor already in force changes nothing) until
    the next 0.3 s coasted rest; a waiting ``calibrate()`` returns after that rest (at most 0.6 s), so
    right after it ``phase_ok`` is True with one mean of weight 0.125. ``amp_mv`` (0..12000, 0 = the
    feed-forward off, the phase kept) overrides the amplitude until the next ``calibrate()`` /
    ``configure_motor()``; the call waits (at most 5 ms) for the motion engine to apply it, so the tuple
    it returns reads the new amplitude."""

def _cogging_survey(port: int, /) -> Optional[Tuple[float, ...]]:
    """Bench hook, not for programs. Nothing moves: the rest positions (encoder edges from where the
    calibration started) the detent survey of port 1..4's last finished ``calibrate()`` noted; None when
    no calibration has finished there since boot."""

def _nudges(port: int, /) -> int:
    """Bench hook, not for programs. Nothing moves: the hold nudges Core 1 has fired on port 1..4 since
    boot."""

def _hunt_breaks(port: int, /) -> int:
    """Bench hook, not for programs. Nothing moves: the times the hunt breaker (MC-63) re-settled a hold
    that swung to and fro on port 1..4 since boot, 0..255 - it wraps, so take (after - before) % 256
    around a trial. It does not change while the port runs an EV3 Large (or a custom motor of its
    control class): the breaker is off there."""

def _imu_cal_record(port: int, record: Optional[bytes] = ..., /) -> Union[bytes, int, None]:
    """Bench hook, not for programs (``imu_calibration(port)`` is the public view). Nothing moves. With
    ``port`` (I2C 1..16) alone: the port's stored IMU calibration as bytes (the record's version, then the
    record as the flash page holds it), or None when it has none. With ``record``: those bytes are written
    back (None clears the port) and the store's result returned, 1 = in flash, 0 = waiting in RAM because
    a motor is driving (the flash is never written then). A record of another length or version, or one
    ``IMU.calibrate()`` could not have made, raises ``ValueError`` and nothing is written. The IMU benches
    take the record first and put it back in their ``finally``; an open ``IMU`` keeps what it applied until
    it is opened again."""
def reset(*, start: bool = False) -> None:
    """Coast the motors and reboot the board. After the reboot ``main.py`` waits for a press of the
    user button as after a power-on; ``start=True`` makes that one boot run it at once (what the
    extension's *Upload and run now* does)."""

def autostart(on: Optional[bool] = None, /) -> bool:
    """Whether ``main.py`` starts at boot without the user-button press (default ``False``: the board
    waits, LED double-blinking, and runs ``main.py`` again at the next press once it has ended). Not
    stored: put ``evn.autostart(True)`` in ``boot.py`` for a board that must run unattended."""

def _chip_reset() -> dict:
    """Bench hook, not for programs: the RP2040's last chip-level reset as ``{"had_por", "had_run", "had_psm_restart"}``
    (power-on or brown-out, the RESET key, a debugger). A software reboot leaves them as they were."""


# units: time ms (1000 ms is 1 second)
def wait(time: float) -> None:
    """Wait for ``time`` milliseconds before the next line: 1000 is one second. The motors go on with what they were
    told.

    Example::

        from evn import Motor, wait

        arm = Motor(3)
        arm.run(200)
        wait(1000)  # it turns for one second
        arm.stop()

    Pause the program for ``time`` milliseconds, a fraction included (``wait(1.5)`` is 1.5 ms) - never
    less, and at most the one background refresh running when the time is up more: tens of microseconds
    with little open, a few ms while a ``Pose`` runs, more if a sensor times out (motors keep doing what
    they were told; the sensors keep being refreshed all the way)."""


class StopWatch:
    """A stopwatch that counts milliseconds. It starts when you make it: 1000 is one second.

    Example::

        from evn import StopWatch, wait

        watch = StopWatch()
        wait(500)
        print(watch.time())  # about 500

    Millisecond stopwatch, running from construction."""
    def __init__(self) -> None: ...
    def time(self) -> int:
        """How long the stopwatch has run, in milliseconds: 1000 is one second.

        Example::

            from evn import StopWatch, wait

            watch = StopWatch()
            while watch.time() < 2000:  # for two seconds
                wait(10)
        """
    def pause(self) -> None:
        """Stop counting; ``time()`` holds its value until ``resume()``."""
    def resume(self) -> None:
        """Continue counting after ``pause()`` (no effect while running)."""
    def reset(self) -> None:
        """Set the stopwatch back to 0. It goes on running (one that you paused stays paused).

        Example::

            from evn import StopWatch, wait

            watch = StopWatch()
            wait(500)
            watch.reset()
            print(watch.time())  # about 0
        """


class Pose:
    """The robot's planar pose from any subset of the two drive encoders, an ``IMU`` and a ``Compass``.

    ``Pose(1, 2, 62.4, 178, reverse_left=True, imu=3, compass=14)``: left/right motor ports 1..4 with the wheel diameter and axle
    track in mm (both or neither), ``imu=`` / ``compass=`` the I2C ports of existing ``IMU`` / ``Compass``
    objects (``OSError`` if no object is on that port; the compass counts once a calibration is installed).
    The IMU's ``axes()`` must name the face that is up: the Pose reads its gyro about the body's z axis
    (see ``IMU``).
    ``reverse_left`` / ``reverse_right``: that motor's positive direction is backwards (a mirrored mount).
    ``imu_offset=(x_mm, y_mm)``: where the IMU sits, forward and left of the axle mid-point (e.g. ``(-50, 60)``
    for 50 mm behind, 60 mm left); a tape-measure value is enough, and it removes the acceleration a turning
    body adds at a lever arm. Needs ``imu=`` and no motor ports (``ValueError`` with wheels: the accelerometer
    is not used then).

    One ``Pose`` per robot: a second constructor raises ``OSError`` while one is live. ``with Pose(...) as pose:``
    is the idiom - ``__exit__`` is ``close()``. A ``Pose`` dropped inside a function, or closed, is released at
    once; a bare temporary in the same statement scope (``Pose(...).heading()`` then ``Pose(...)``) can survive
    one collection and still block the next constructor - use a function, ``with``, or ``close()``.
    One object per robot: a second ``Pose(...)`` on the same sources (wheel ports in order, IMU port, compass
    port) takes the running one over (the older one then raises ``ValueError``: replaced), one on other
    sources raises ``OSError`` until ``close()``. Frames: x East / y North in mm
    (without a compass, x is +90 degrees from the heading at ``reset()``), heading clockwise from north in
    degrees, speed mm/s, yaw rate deg/s clockwise. With a compass the heading is the compass's from the moment it
    joins (its ``north()`` reference plus ``declination``; not in a turn faster than 30 deg/s; the position so far is
    turned with it, and the frame is then refined onto the mean of up to 16 readings taken while the heading is still
    the join's and the robot stands still - about 0.6 s once it has stood still for 0.3 s; if it turns first, the
    join's own reading when it stood still then, else the readings it took cruising straight, a drive motor's field
    in them; a robot that never stands still takes those after 5 s, ``sources()`` without the compass until then;
    nothing moves: a ``DriveBase`` with ``use_gyro(True)`` re-anchors on the join and turns its ideal robot with the
    refinement, even in a turn) until ``reset()`` chooses another frame, which the compass then keeps. Readings taken
    while the speed changes (the chassis pitches, and a compass has no tilt correction) wait. With the IMU and the
    wheels, a compass that disagrees beyond about 5 degrees is held - unless the gyro's record broke (a long pause
    whose readings were lost) or the gyro can have made the error: within its scale error (5 % of the turning since
    the compass last agreed within its noise; a disagreement already there at rest before a turn is not the turn's),
    steady for 0.8 s at rest where the compass last agreed (for a frame: where it stood for its readings - its next
    stop's for a robot that drove off at once, a disturbance there then in the frame: let it stand still for a second
    first), or at a second place 20 cm on (a turn in place with a gyro that reads a few % high is corrected at the
    next stop; after driving with the compass's reading refused, the turn's error found at the first stop is held
    there, the robot off its command by it, until the next stop 20 cm on). So one that appears with no turning behind
    it - a steel table leg the robot drives up to, a drive motor's field while driving, something magnetic brought
    near the robot standing still, even slowly - is held; one within about 5 degrees, or the part of a slow one
    before it passes 5, pulls the heading through the ordinary corrections (8 degrees built up over 10 s at rest:
    about 6.6), and so does a drive motor's field under 5 degrees while cruising. Keep the compass away from steel
    and from the drive motors. Without the IMU or without the wheels a disagreement is taken after about 0.8 s. A
    source whose driver is lost leaves the set by itself and rejoins when running; ``bounded()`` is False while the
    live set cannot bound the position (IMU alone).
    When the board is busy for a moment (a long ``print``, a big calculation) the wheels carry the travel over
    it (the estimator runs on the motor core and keeps stepping on the wheels every 5 ms meanwhile), and with an ``IMU`` in its default DMP mode the heading over it is the gyro's once the readings the IMU
    kept (up to 140 ms) are read - not the wheel difference, which a turning robot's scrubbing tyres would put
    into the heading. In raw mode (``IMU.dmp(False)``) the IMU keeps no readings: the wheels' heading stands.
    The pose's sources are read ahead of the other I2C devices: the IMU in DMP mode, the compass, and a
    raw-mode IMU while a ``Pose`` reads it (a raw IMU no ``Pose`` reads takes its turn with the others, and
    goes back to that when the ``Pose`` closes).
    The estimator runs on the board's second core, the motor core: if that core has stopped on a fault (every motor
    coasted), the readings raise ``RuntimeError`` and ``Pose(...)``, ``reset()`` and ``settings(...)`` raise
    ``OSError`` (EIO: the motor core did not answer) - ``evn.reset()`` starts it again.
    Every method raises ``ValueError("Pose is closed")`` after ``close()``."""
    # units: wheel_diameter mm (across one wheel); axle_track mm (between the two wheels, middle to middle)
    # units: declination deg
    def __init__(self, left: Optional[int] = None, right: Optional[int] = None, wheel_diameter: Optional[float] = None,
                 axle_track: Optional[float] = None, *, gear_ratio: float = 1.0, imu: Optional[int] = None,
                 compass: Optional[int] = None, reverse_left: bool = False, reverse_right: bool = False,
                 declination: float = 0.0, imu_offset: Optional[Tuple[float, float]] = None) -> None: ...
    def position(self) -> Tuple[float, float]:
        """Where the robot is, in mm from where it started: (x, y). ``y`` is how far forward and ``x`` how far to the
        right, as the robot stood at the start. With a compass ``y`` is north and ``x`` east.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            x, y = pose.position()
            print(x, y)

        (x, y) in mm, East / North."""
    def heading(self) -> float:
        """Degrees clockwise from north, 0..360."""
    def velocity(self) -> Tuple[float, float]:
        """(forward speed mm/s, yaw rate deg/s clockwise)."""
    def state(self) -> Tuple[float, float, float, float, float]:
        """(x, y, heading, speed, yaw rate)."""
    def covariance(self) -> Tuple[float, float, float]:
        """How unsure the place is: in x (mm), in y (mm) and in which way it faces (degrees). The numbers grow while
        it drives.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            sx, sy, turned = pose.covariance()
            print(sx, sy)

        (sigma x mm, sigma y mm, sigma heading deg): the filter's own uncertainty."""
    def parameters(self) -> Tuple[float, float, float]:
        """(r_left, r_right, track) in mm: the wheel geometry the filter runs on, starting from the geometry the pose
        was given (the constructor's, the DriveBase's or ``settings()``). With the wheels and a compass WITHOUT an IMU
        the compass heading refines it as the robot drives. With an IMU it stays as given, except that a compass can
        nudge it slightly after a time gap (a program that stalled) or while the IMU is silent, the steps where the
        wheels carry the heading. Without a compass nothing changes it."""
    @overload
    def settings(self) -> Tuple[float, float]: ...
    @overload
    # units: wheel_diameter mm; axle_track mm; gyro_noise deg/s; compass_noise deg; accel_noise mm/s^2
    # units: lateral_noise mm/s^2
    def settings(self, *, wheel_diameter: Optional[float] = None, axle_track: Optional[float] = None,
                 gyro_noise: Optional[float] = None, compass_noise: Optional[float] = None,
                 accel_noise: Optional[float] = None, lateral_noise: Optional[float] = None,
                 gyro_bias_walk: Optional[float] = None, accel_bias_walk: Optional[float] = None) -> None:
        """``settings()`` -> (wheel_diameter mm, axle_track mm); ``noise()`` reads the noise figures below.

        **The filter's noise figures** (what it trusts each source by; set any subset, live from the filter's
        next step, not stored - a new Pose starts on the defaults; checked all before any is applied, so a
        ``ValueError`` changes nothing; allowed on a ``DriveBase``'s Pose too). Each acts only on the sources
        that use it: ``gyro_noise`` and ``gyro_bias_walk`` on a Pose with an IMU; ``compass_noise`` with a compass;
        ``accel_noise``, ``lateral_noise`` and ``accel_bias_walk`` only on a Pose with an IMU and NO wheels (with
        wheels the filter takes the speed from the encoders and reads no accelerometer, so these change nothing -
        a ``DriveBase``'s Pose included):

        - ``gyro_noise`` deg/s (0.001..10, default 0.1): the z gyro's noise per reading. The MPU-6500's rate
          noise density is 0.01 deg/s/sqrt(Hz) (as this firmware quotes the TDK InvenSense MPU-6500 product
          specification; the figure is still to be checked against the document), so 0.1 is
          that density over about a 100 Hz band (the 92 Hz filter); about 0.14 at the IMU's 184 Hz default.
        - ``compass_noise`` deg (0.01..90, default 2): a calibrated compass heading's noise - a judgement, no
          source.
        - ``accel_noise`` mm/s^2 (1..100000, default 1800) and ``lateral_noise`` mm/s^2 (1..100000, default 1500):
          the accelerometer with the drive motors running, measured on one robot on one floor (2026-09-18). The
          datasheet's 300 ug/sqrt(Hz) (as quoted, ~40 mm/s^2 at 184 Hz) is the still sensor; with it the filter
          trusted the accelerometer under the motors' vibration and lost its wheel updates.
        - ``gyro_bias_walk`` deg/s per sqrt(s) (0..1, default 0.000573 = 1e-5 rad/s) and ``accel_bias_walk``
          mm/s^2 per sqrt(s) (0..10000, default 0.1): how fast the filter lets the biases move - first values,
          untuned, no source. Larger tracks a drifting bias faster and noisier; 0 holds the bias as estimated.

        ``settings(wheel_diameter=, axle_track=)`` applies a
        calibrated geometry (1..1000 / 1..2000 mm). The axle track that matters is the effective one, between the two
        contact patches as the robot really turns; measure it with one commanded 360 degree turn against a floor
        mark: ``t_eff = t * turned_by_the_encoders / 360``. That is the recipe for a Pose WITHOUT a base: with a
        ``DriveBase``, rebuild the base with ``axle_track=t_eff`` (it builds its Pose from it) - ``settings()`` on
        the base's Pose is refused at the next ``use_gyro(True)``, and with ``use_gyro`` on the next maneuver
        raises ``OSError`` and turns it off. The pose, the heading and the gyro bias are kept; only
        the wheel parameters and their covariance restart. NOT stored: a power cycle brings back the constructor's
        numbers, so a program that needs the calibrated track sets it at start-up. The setter raises ``ValueError``
        without motor ports or for a value out of range, ``OSError`` (EIO) when the motor core did not answer."""
    def noise(self) -> Tuple[float, float, float, float, float, float]:
        """How much error the pose expects of each sensor, as six numbers: they decide which one it believes more.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            print(pose.noise())

        The filter's noise figures in force, in this order: ``(gyro_noise deg/s, compass_noise deg, accel_noise
        mm/s^2, lateral_noise mm/s^2, gyro_bias_walk deg/s per sqrt(s), accel_bias_walk mm/s^2 per sqrt(s))`` -
        the defaults until ``settings(<name>=)`` changes one (see ``settings``)."""
    def bounded(self) -> bool:
        """``False`` when what it has cannot hold a place, as with an IMU alone: the place then runs away.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            print(pose.bounded())  # True: it has the wheels

        False while the live sources cannot bound the position (IMU alone, IMU + compass, none)."""
    def sources(self) -> Tuple[str, ...]:
        """What the place is worked out from now: ``'wheels'``, ``'imu'``, ``'compass'``, those that are there.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            print(pose.sources())  # ('wheels',)

        The sources contributing right now: a subset of ('wheels', 'imu', 'compass'). 'compass' is absent
        while the compass's field is being rejected (``Compass.heading_confidence()`` 0: a motor's magnets, a
        steel table) - the heading then has NO absolute reference and drifts with the gyro/wheels until the
        field is the Earth's again; ``_stats()[8]`` counts the dropped samples. It is also absent before the
        compass's first reading, while its frame is being measured after it joins or after a ``reset()`` (see
        ``reset()``), and once a disagreement has been held for about 0.8 s (see the class)."""
    def configured(self) -> Tuple[str, ...]:
        """The sources the object was built with."""
    def __enter__(self) -> "Pose": ...
    def __exit__(self, *args: object) -> None:
        """``close()``: ``with Pose(...) as pose:`` releases the estimator on exit, whatever happened inside."""
    def __del__(self) -> None:
        """A ``Pose`` dropped without ``close()`` (a function-local, a re-run cell) stops its service at the next
        garbage collection - and the next ``Pose(...)`` runs one collection before it decides, so a Pose dropped
        inside a function is released at once with no ``gc.collect()`` of your own. A bare temporary in the same
        statement scope (``Pose(...).heading()`` followed by ``Pose(...)``) can survive that one collection: a
        ``Pose(...)`` on the same sources then takes it over, one on other sources raises "already exists":
        use a function, ``with``, or ``close()`` (which stops the service immediately). A ``DriveBase`` holds the Pose it built, was given (``pose=``) or adopted
        (``use_gyro(True)``), so that Pose is never collected while the base uses it."""
    # units: x mm; y mm; heading deg
    def reset(self, x: float = 0, y: float = 0, heading: float = 0) -> None:
        """Set the pose (mm, mm, degrees clockwise from north); biases and wheel parameters are kept. A reset is a
        re-framing, never a command: a ``DriveBase`` with ``use_gyro(True)`` re-anchors its ideal robot on the new
        pose and nothing moves - to close an offset an outside reference revealed, follow the reset with an
        explicit ``straight()``/``turn()``. With a compass the new frame is kept: the compass is re-referenced to it
        from up to 16 readings taken while the heading is still the reset's and the robot stands still (for 0.3 s
        its wheels not commanded to move and within about one encoder step of where they were: a motor holding its
        position and hunting a step back and forth is still) - at once from those taken before the reset (a turn
        may follow at once, and a straight driven since does not spoil them), else from the next ones (about 0.6 s
        after the robot stops). A robot that never stands still that long takes the readings it took cruising
        straight after 5 s, ``sources()`` without the compass until then. Only when the
        robot turns before any such reading are the ones it took cruising straight at a steady speed used instead,
        and a drive motor's field, if it reaches the compass, is then in the frame: let the robot stand still for a
        second before or after ``reset()`` (a robot that turns before any reading at all waits for its heading to
        come back, 5 s at most, then takes them where it is, the gyro's error on that turn in the frame). The
        compass then corrects the heading's drift in the frame, so ``reset(heading=0)`` gives a
        heading that starts at 0 and stays within the compass's local accuracy of it. Reset where the compass reads
        the Earth's field (away from steel): a disturbance there is taken into the frame. A new compass frame under
        a running Pose (``Compass.north()``, a calibration) leaves a frame ``reset()`` chose alone.
        A program run again from the user button does ``reset()`` by itself to a Pose an imported module kept
        (its own, or its ``DriveBase``'s): x, y and the heading 0, with a compass among its sources too (the compass
        then keeps the new frame); its sources, settings and what it has learnt are kept. Raises ``OSError`` (EIO)
        when the motor core did not answer."""
    def close(self) -> None:
        """Stop the pose service and release it, so a new ``Pose`` can be made. Idempotent; every other call then raises ``ValueError("Pose is closed")``."""
    def _stats(self) -> Tuple[int, int, int, int, int, int, int, int, int]:
        """Bench diagnostic: (steps, rejected wheel updates, rejected lateral updates, rejected magnetometer updates,
        the yaw-rate row's reject run, wheel-gate escapes taken, steps the wheels took while the IMU was silent or
        behind - its newest sample older than three of its periods (15 ms in DMP mode), as through a busy moment of
        the program, which the motor core steps on the wheels every 5 ms -, steps that integrated a time gap - over
        100 ms between two of the motor core's steps, whose exact encoder travel is integrated as one arc -, compass
        samples dropped before the filter because their field was not the Earth's)."""
    def _bias(self) -> Tuple[float, float]:
        """Bench diagnostic: (the filter's gyro bias deg/s, its sigma deg/s) - in the filter's frame,
        counterclockwise positive, unlike ``heading()``."""
    def _slices(self) -> Tuple[int, int, int, int, int, int, int, int, int, int]:
        """Bench diagnostic: the estimator's work on the motor core since the Pose started - (ticks, publishes,
        predictions, rows, compass steps, commands, torn snapshots, snapshot retries, re-framings, refused commands);
        a rate is the difference of two reads over a window."""
    def _step(self, dt: float, gyro_z: float, accel_x: float, accel_y: float, wl: float, wr: float, mag: float, /) -> Tuple[float, ...]:
        """Bench hook: one filter step on SI values (nan = absent source); returns the SI state. A test Pose only
        (built with ``_test=True``): ``ValueError`` on any other. A test Pose's ``sources()`` reads empty: no
        driver feeds it, only the values passed here."""


class DataLog:
    """Keeps measurements while the robot runs and writes them to a file afterwards. ``add()`` says what to measure,
    then ``start()``, ``stop()`` and ``save()``. A program's own numbers go in with ``log()``.

    Example::

        from evn import Motor, DataLog, wait

        arm = Motor(3)
        log = DataLog()
        log.add(arm, "angle")
        log.start()
        arm.run_angle(200, 360)
        arm.stop()
        log.stop()
        print(log.save())

    The data logger, recorded on the board by the firmware: motors, sensors, the battery, the user button
    and the program's own rows, each at the rate its source makes new readings, kept in RAM and written to a
    CSV file when the motors are still.

    ``DataLog(*headers, name='log', timestamp=True, extension='csv', append=False, size=32768, autosave=True,
    on_full='halve')``. The first five are Pybricks' (``pybricks.tools.DataLog``): ``headers`` are the columns
    of ``log()`` (at most 8 strings; none = no ``log()``), and the file is ``/data/<name>.<extension>``, with
    ``_<date>_<time>`` after the name when ``timestamp`` is True and the board's clock is set (the EVN console
    sets it when it connects); without the clock (or ``timestamp=False``) the name gets ``_1``, ``_2`` ... rather
    than overwrite a file, and ``save(path)`` does not create the folder. ``append=True`` adds the rows to an
    existing file without a new header (a header first when the file does not exist yet).
    EVN's own: ``size`` = bytes of RAM for the samples (1024..1000000; the default 32 kB holds about 4 s of
    one 1 kHz channel before its first halving); ``autosave`` = a DataLog not yet saved (still recording, or
    stopped) is stopped and saved by itself when ``main.py`` ends, the editor's Run finishes, the board
    soft-reboots or its ``with`` block ends, once the motors coast (a motor still driving is reported, not
    saved); a stopped one still owed its autosave is saved first when another DataLog ``start()``s;
    ``on_full`` = what a channel whose share of the RAM is full does: ``'halve'`` keeps every second sample
    and halves its rate (the recording never stops by itself: a long run comes back evenly thinned), or
    ``'drop'`` drops the newest samples and counts them.

    Differences from Pybricks: rows and samples wait in RAM and reach the file at ``save()`` or at autosave
    (a Pybricks hub writes each row at once; this board must not write flash while a motor drives: a
    sector erase stalls the 1 kHz motor loop). Values are recorded in their physical unit (deg, deg/s, mNm,
    mV ...), never ``SpeedUnit.PERCENT``, and a motor's angle, speed and load unrounded (the methods round
    to an int).

    Best effort at the lowest priority: the sampler reads what the drivers already hold (no extra bus
    traffic), runs after every other Core 0 service and records only NEW readings, each stamped with its
    source's own time. Measured on the board (2026-09-26): about 11-14 us per poll with one motor
    channel, about 100 us with seven channels at max including an IMU; Core 1 misses no tick while it
    records. The poll (and so a motor channel at max) runs at about 820 Hz with nothing on I2C and about
    460 Hz with an IMU attached; an IMU's acceleration at max about 180 samples a second beside five other
    channels through the console (about 60 Hz for the heading with a compass also on the bus in the program
    bench), never twice within 2 ms.

    A run of identical samples is two rows: a sample bit-identical to the channel's previous row adds no
    row, the run's first row stays and its end row's time stamp moves forward to the newest sample, so the
    file shows the value flat from the first stamp to the last (every sample in it was taken and compared;
    a change of one bit is recorded). ``log()`` rows are never folded.

    One recording at a time: ``start()`` of another DataLog raises ``RuntimeError`` while one records; the
    same object's second ``start()`` returns ``None``. Every other call after ``close()`` raises
    ``ValueError('DataLog is closed')``; ``running()`` answers False and ``close()`` is idempotent."""
    def __init__(self, *headers: str, name: str = 'log', timestamp: bool = True, extension: str = 'csv',
                 append: bool = False, size: int = 32768, autosave: bool = True, on_full: str = 'halve') -> None: ...
    # units: rate samples/s
    def add(self, source: Union[Motor, Type[battery], Type[button], ColorSensor, DistanceSensor, GestureSensor,
                                EnvSensor, Compass, IMU, TouchArray, ADC, TCS3430, HiTechnicColorSensor,
                                HiTechnicCompass, VL53L1X],
            quantity: str, rate: float = 0, *, input: Optional[int] = None) -> int:
        """Say what to measure, before ``start()``: the part, and the name of its method. ``rate`` is how many times a
        second; without it, every new measurement.

        Example::

            from evn import Motor, DataLog

            arm = Motor(3)
            log = DataLog()
            log.add(arm, "angle", rate=50)

        Add a channel and return its index (before ``start()``; ``RuntimeError`` while recording, at most 16).
        ``source``: a ``Motor``, ``evn.battery``, ``evn.button``, a standard-peripheral object, a ``TCS3430``
        (``xyz``, ``raw``, ``ir``, ``xy``, ``hsv``, ``color``), a ``VL53L1X`` (``'distance'``, ``'status'``,
        ``'raw'``, ``'detected'``: 1 / 0 under a distance threshold) or a ``HiTechnicColorSensor`` /
        ``HiTechnicCompass`` (a HiTechnic colour quantity is recorded only while the sensor is in that
        quantity's mode - active for ``rgb``, ``color`` ..., passive for ``ambient`` / ``ambient_raw``, raw
        for ``raw``: the program's getters choose the mode, the logger never switches it; a V1 has no
        ``color_index``, ``normalized_rgb``, ``ambient``, ``ambient_raw`` or ``raw``); ``quantity``:
        the method name (``'angle'``, ``'speed'``, ``'heading'``, ``'acceleration'`` ...; ``quantities(source)``
        lists them, ``ValueError`` for another); ``rate``: samples a second, 0 = every new reading. A rate
        above the source's own gives the source's: a motor or the button every new reading (up to 1000 a
        second, the motor engine's tick; about 460 with an IMU on the bus), an IMU 200, a compass 75, the battery 25, another sensor its own conversion rate. ``input=``
        (0..7, 4..7 the differential pairs as in ``ADC.voltage()``) picks an ``ADC`` input (default: the one ``voltage()`` reads). Units: a motor's angle deg,
        speed deg/s, load mNm, stalled 0/1; battery voltage / cells mV; the sensors the units of their methods
        (IMU acceleration mm/s^2, angular_velocity deg/s, compass field G, temperature degC, pressure Pa ...);
        a multi-part reading (``hsv``, ``acceleration``, ``cells`` ...) is one channel of several values."""
    @staticmethod
    def quantities(source: Union[Motor, Type[battery], Type[button], ColorSensor, DistanceSensor,
                                 GestureSensor, EnvSensor, Compass, IMU, TouchArray, ADC, TCS3430,
                                 HiTechnicColorSensor, HiTechnicCompass, VL53L1X], /) -> Tuple[str, ...]:
        """The quantity names ``add()`` takes for this source, e.g. ``('angle', 'speed', 'load', 'stalled')``
        for a ``Motor`` (a staticmethod: ``DataLog.quantities(motor)``); for a HiTechnic Color V1 only the ones
        it has (``color``, ``color_number``, ``rgb``, ``hsv``, ``reflection``)."""
    def start(self) -> Optional[float]:
        """Begin a new recording. The one before it is gone, so save that first. It gives the seconds that fit before
        the log keeps only every second sample.

        Example::

            from evn import Motor, DataLog, wait

            arm = Motor(3)
            log = DataLog()
            log.add(arm, "angle")
            log.start()
            arm.run_angle(200, 360)
            log.stop()

        Start recording (a new recording: the samples of an earlier one are gone). Returns the seconds the
        fastest-filling channel records before its first halving (``None`` if it was already recording).
        The RAM (``size``) is taken from the heap at the first start (``MemoryError`` if the heap cannot give
        it) as one contiguous block (``size`` plus about 3.4 KB), kept for this object's later starts until
        ``close()``: a long program leaves the heap in pieces, so the block can be refused with more than
        that free in total - make the ``DataLog`` and ``start()`` it early in the program, or give a smaller
        ``size``. ``ValueError`` with no channel and no headers, or when ``size`` cannot give every channel room
        for 8 samples; ``RuntimeError`` while another DataLog records."""
    def stop(self) -> None:
        """End the recording. ``save()`` then writes it to a file; when you leave that out, the program's end does it.

        Example::

            from evn import Motor, DataLog, wait

            arm = Motor(3)
            log = DataLog()
            log.add(arm, "angle")
            log.start()
            arm.run_angle(200, 360)
            log.stop()

        Stop recording; the samples stay in RAM for ``save()``. With ``autosave`` a stopped log not yet
        saved is saved by itself when ``main.py`` ends, the editor's Run finishes, the board soft-reboots or
        a ``with`` block ends, once the motors coast."""
    def running(self) -> bool:
        """True while recording."""
    def log(self, *values: Union[float, bool, None]) -> None:
        """Write one row of your own numbers: one for each name you gave to ``DataLog()``. It starts the log if you
        have not.

        Example::

            from evn import DataLog

            log = DataLog("try", "speed")
            for n in range(3):
                log.log(n, n * 100)
            log.stop()
            print(log.save())

        Pybricks: one row of the program's own numbers, one value per header (``ValueError`` for another
        count, ``TypeError`` for a value that is not a number, ``None`` or a bool; ``None`` is an empty cell).
        Stamped with the board's time; starts the log if it was never started; after ``stop()`` it raises
        ``RuntimeError`` (``start()`` again for a new recording). In the file the rows are under
        device ``log`` with the header names as quantities."""
    def info(self) -> dict:
        """What the log holds, each with its name: ``"running"``, the ``"seconds"`` recorded, and the ``"channels"``
        with their samples.

        Example::

            from evn import Motor, DataLog, wait

            arm = Motor(3)
            log = DataLog()
            log.add(arm, "angle")
            log.start()
            wait(500)
            log.stop()
            print(log.info()["seconds"])

        What is recorded: ``running``, ``size`` (bytes), ``saved`` (since the last start) and ``channels``
        (one dict per channel: ``device``, ``port`` (None for the battery / button), ``quantity``, ``unit``,
        ``rate`` (samples a second now), ``halvings``, ``samples`` (the rows held), ``taken`` (the samples
        taken since the start), ``same`` (the samples folded into a run's end row: a run of identical samples
        is two rows) and ``dropped``); once started also ``seconds`` (recorded so far), ``polls``, ``cost_us`` (the longest
        poll's cost) and ``cost_mean_us``."""
    def save(self, path: Optional[str] = None, /) -> str:
        """Write the recording to a file, and give the file's name. Stop the log and the motors first.

        Example::

            from evn import Motor, DataLog, wait

            arm = Motor(3)
            log = DataLog()
            log.add(arm, "angle")
            log.start()
            arm.run_angle(200, 360)
            arm.stop()
            log.stop()
            print(log.save())

        Write the recording to a file and return its path: ``/data/<name>[_<date>_<time>].<extension>`` or
        ``path``. The file is the EVN extension's CSV (``# key: value`` header lines, then
        ``time_s,device,port,quantity,value,unit,note``, one line per value; a multi-part quantity as
        ``quantity.part``, e.g. ``acceleration.x``); it opens in the extension's data viewer. A coast the program
        just issued is given up to 5 ms to land, so ``motor.stop(); log.stop(); log.save()`` works; while a
        motor still drives it is refused with ``OSError(EBUSY)`` (errno 16) and nothing written: stop or
        coast the motors first (a flash write while a motor drives would stall its control loop). ``RuntimeError`` while
        recording (``stop()`` first), ``ValueError`` before anything was recorded. A save of a few kB
        takes Core 1 about 45 missed ticks per flash sector erased."""
    def close(self) -> None:
        """Stop and free the RAM, WITHOUT saving (``save()`` first to keep the samples). Idempotent."""
    def __enter__(self) -> "DataLog": ...
    def __exit__(self, *args: object) -> None:
        """``with DataLog(...) as log:``: on exit the log is stopped, saved if it saves by itself (``autosave``
        and not saved yet, the motors coasting), then closed."""
