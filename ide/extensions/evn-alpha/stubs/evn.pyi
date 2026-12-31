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
from typing import Any, Dict, Iterator, List, Literal, Optional, Sequence, Set, Tuple, Type, Union, overload

version: str
"""The version of the board's EVN program, as text.

Example::

    import evn

    print(evn.version)
"""


class Port:
    """The motor ports by letter: ``Port.A`` is motor port 1, ``Port.B`` 2, ``Port.C`` 3 and ``Port.D`` 4. The numbers
    do the same: ``Motor(Port.C)`` is ``Motor(3)``.

    Example::

        from evn import Motor, Port

        arm = Motor(Port.C)
        arm.run_angle(200, 90)
        print(arm.angle())  # about 90

    Port names as integers: A..D are the EVN port numbers 1..4 (M1..M4)."""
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
    # COAST_SMART: the next relative move starts from the remembered target only while the shaft still stands within twice the position
    # tolerance of it (Pybricks), else from where it is; a DriveBase with use_gyro(True) starts from where it is (its pose loop keeps the path)
    COAST_SMART: int  # = 4  let go, as COAST; the next move by an angle or a distance counts from this move's
                      #       target while the shaft is still near it, else from where it is


class SpeedUnit:
    """What a motor or a robot counts its speeds in: ``SpeedUnit.DEG_S``, degrees a second (what it does by itself; a
    robot also mm a second), or ``SpeedUnit.PERCENT``, % of its full speed.

    Example::

        from evn import Motor, SpeedUnit, wait

        arm = Motor(3, speed_unit=SpeedUnit.PERCENT)
        arm.run(50)  # half of its full speed
        wait(1000)
        arm.stop()

    Unit of every speed value a Motor or a DriveBase takes or reports (``Motor(..., speed_unit=)`` /
    ``motor.speed_unit()``, ``DriveBase(..., speed_unit=)`` / ``robot.speed_unit()``)."""
    DEG_S: int  # = 0  degrees a second: what a motor counts in when you say nothing (a robot: mm and degrees a second)
    PERCENT: int  # = 1  percent of ``full_speed()``, the no-load speed at the present battery voltage (a DriveBase: of its slower wheel's)


_Then = int
_Gears = Union[Sequence[int], Sequence[Sequence[int]], None]


class Control:
    """The motor's limits and its state, reached as ``arm.control``: how fast it may turn, how close to its target
    counts as done, and when it counts as stalled.

    Example::

        from evn import Motor

        arm = Motor(3)
        arm.control.limits(speed=300)  # at most 300 degrees a second
        arm.run_angle(500, 360)        # it turns at 300
        print("Control limits:", arm.control.limits())

    Per-motor controller settings (``motor.control``).

    Every method raises ``RuntimeError`` after the motor's ``close()`` ("motor closed; create a
    new Motor") and most of them when the motion engine is not running. Out-of-range values
    raise ``ValueError``. Setters block until the motion engine has applied the value (at most 5 ms), so a
    getter called straight after a setter reads the new value.
    """

    scale: float
    """How many degrees the motor turns for one degree of the arm, from the ``gears`` that you gave. It is 1 without
    gears.

    Example::

        from evn import Motor

        arm = Motor(3, gears=[12, 36])
        print(arm.control.scale)  # 3.0

    Motor degrees per output degree (from ``gears``). Read-only."""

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
        """When the motor counts as stalled: it pushes as hard as it may, but turns slower than ``speed`` degrees a
        second for ``time`` milliseconds (0 to 10000). Both are 50 at the start. With no numbers it gives the two.

        Example::

            from evn import Motor

            arm = Motor(4)
            arm.control.stall_tolerances(speed=20, time=200)
            arm.run_until_stalled(100, duty_limit=30)
            print(arm.angle())

        Stall detection: below ``speed`` deg/s for ``time`` ms, 0..10000 (defaults 50, 50; a soft reset
        restores them, a new ``Motor(port)`` within a boot keeps the port's values). The speed reads back as the float it was set to, the time as int ms."""

    def done(self) -> bool:
        """``True`` when the last move has ended and the shaft is at its target. It is the same as the motor's own
        ``done()``.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run_angle(200, 90, wait=False)
            while not arm.control.done():
                wait(10)
            print(arm.angle())  # about 90

        Same as ``Motor.done()``: the last profiled move is complete and the shaft is within ``target_tolerances()``."""
    def stalled(self) -> bool:
        """``True`` while the motor pushes as hard as it may and the shaft still does not turn: something holds it. It
        is the same as the motor's own ``stalled()``.

        Example::

            from evn import Motor, wait

            arm = Motor(4)
            arm.run(100)
            while not arm.control.stalled():
                wait(10)
            arm.stop()

        Same as ``Motor.stalled()``: at the allowed limit and not turning, for ``stall_tolerances()``."""
    @overload
    def thermal(self) -> Tuple[bool, bool, int, int, int, int]: ...
    @overload
    def thermal(self, on: bool, /) -> None:
        """You seldom need this: ``thermal(True)`` protects a motor that is stuck from getting too hot. After about 2
        seconds at full push the board pushes less, until it has cooled. Only the CM22-2230 and the Pololu 25D motor
        have it. With no value it gives six numbers. The first two say: is it on, and does it push less now?

        Example::

            from evn import Motor

            arm = Motor(3)
            state = arm.control.thermal()
            print("on:", state[0], "pushes less:", state[1])

        An opt-in, best-effort electrothermal limit (EVN's own), off by default: ``thermal(True)`` turns it on for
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
        """How hard something works against the motor now, in mNm (a thousandth of a newton metre). Above 0 it works
        against a turn that counts up. With ``output=True`` it is the load on the arm, behind the ``gears``. Otherwise
        it is the same as the motor's own ``load()``.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(500)
            print(arm.control.load())
            arm.stop()

        Same as ``Motor.load()``: the torque the calibrated motor does not account for, in mNm at the motor
        (positive = opposing a positive turn); ``output=True`` gives it at the output of the gears."""
    @overload
    def state(self, *, measured: Literal[False] = False) -> Tuple[float, float, float, float, int, bool, bool]: ...
    @overload
    def state(self, *, measured: Literal[True]) -> Tuple[float, float, float, float, int, bool, bool, float]:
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
        the observer is at its hold bandwidth / the breakaway assist is armed. A 1 kHz diagnostic for tuning
        a motor; live while the axis is engaged, the shaft angle otherwise. ``measured=True`` adds an eighth item:
        the encoder's angle at the same instant, the one ``angle()`` gives in whole degrees, to a thousandth of a
        degree (within 8000 degrees of the zero). (``model.state()`` is the legacy
        Luenberger observer, not this estimator.)"""


class Model:
    """What the board works out about a motor from its voltage and its angle, reached as ``arm.model``. You seldom
    need it: it is for testing how the motor is controlled.

    Example::

        from evn import Motor

        arm = Motor(3)
        angle, speed, current, stalled = arm.model.state()
        print("Model angle and speed:", angle, speed)

    Observer (motor model) estimates (``motor.model``). ``RuntimeError`` after ``close()``."""

    def state(self) -> Tuple[float, float, float, bool]:
        """What the board works out about the motor now, as four values: the angle in degrees, the speed in degrees a
        second, the current in mA (a thousandth of an ampere), and ``True`` when it is stalled. No part measures the
        current: it is an estimate.

        Example::

            from evn import Motor, wait

            arm = Motor(3)
            arm.run(200)
            wait(500)
            angle, speed, current, stalled = arm.model.state()
            print(speed, current)
            arm.stop()

        ``(angle deg, speed deg/s, current mA, stalled)`` as estimated by the observer. The angle is the
        estimate for the observer's next 5 ms step: while the shaft turns it runs on average speed x 3 ms ahead
        of ``angle()``."""

    @overload
    def settings(self) -> Tuple[int, int, int, int, int, int, int, int]: ...
    @overload
    def settings(self, values: Sequence[int], /) -> None:
        """You seldom need this: the eight whole numbers behind ``model.state()``, for testing. Only the first four
        can be changed. To say when a motor counts as stalled, use ``control.stall_tolerances()``.

        Example::

            from evn import Motor

            arm = Motor(3)
            print(arm.model.settings())

        Observer settings in firmware units; only the first four can be written (the four gain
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
    """What the board works out about this motor from its voltage and its angle. You seldom need it: ``angle()``,
    ``speed()`` and ``load()`` tell you more.

    Example::

        from evn import Motor

        arm = Motor(3)
        arm.run_angle(200, 90)
        print(arm.model.state())

    The observer (motor model) estimates of this motor (see ``Model``)."""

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

        Make the current position read ``angle``; with no argument (or ``None``) it becomes the 0 reference.
        A ``DataLog`` recording this motor's angle follows it from the next sample."""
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
        cogs, or resting in the detent the controller aims at: ``control.target_tolerances()``). Also True while
        ``dc()`` drives the motor."""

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
        coast, a brake or a shaft forced more than 45 degrees off its hold. After a stall that stopped the shaft
        nearer to its target than that it can count from the target: call ``stop()`` first. A ``Stop.COAST_SMART``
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
        a ``duty_limit`` below the motor's breakaway returns at once, where it stands (below 0 counts as 0, above
        100 as 100). ``then`` outside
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
        """Choose how you give and read this motor's speeds: ``SpeedUnit.DEG_S`` is degrees a second,
        ``SpeedUnit.PERCENT`` is % of its full speed. With no value it gives the choice now, as a number: 0 for
        degrees a second, 1 for %.

        Example::

            from evn import Motor, SpeedUnit, wait

            arm = Motor(3)
            arm.speed_unit(SpeedUnit.PERCENT)
            arm.run(30)  # 30 % of its full speed
            wait(1000)
            arm.stop()

        ``SpeedUnit.DEG_S`` or ``SpeedUnit.PERCENT`` for every speed argument and result of this motor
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
        with every internal timeout hit, about 74 s - every calibration measured was under 15 s; one port drives at a time, so several ports take about the sum; the shaft must be free to turn, it moves up to about a
        turn and a half each way and ends near where it started). Returns (b0 in deg/s^2 per volt, time constant in ms,
        breakaway voltage in mV, kinetic friction voltage in mV); the result is stored in flash, loaded at
        every boot, and sets this port's ``full_speed()``. Re-run after swapping the motor.
        ``wait=False`` starts it and returns None; a later ``calibrate()`` on the same port joins it and
        returns the result, so several ports can calibrate together - and once that run has finished, the
        next ``calibrate()`` returns its result at once instead of measuring again. A command that moves,
        holds or stops the motor (or its DriveBase, ``close()``, a take-over, ``evn.stop_all()``) ends it;
        reads and settings do not - after a drop, ``calibrate()`` measures afresh. One stored record per port.
        Borrows 5,600 bytes of the program's memory while it runs; ``MemoryError`` before the motor moves when they
        are not free in one piece.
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
        wheels' timeouts. A port with no motor can count by itself and never stall: after about this long a waiting
        move on it mostly raises ``RuntimeError`` (``Motor(3) does not answer: is a motor plugged in on port 3?``)."""
    def close(self) -> None:
        """Let go of the motor and free its port, so that another ``Motor`` can use the port. After that this one
        takes no more commands.

        Example::

            from evn import Motor

            arm = Motor(3)
            arm.run_angle(200, 90)
            arm.close()

        Coast, free the port, and return once the coast has landed (a file write next is not refused).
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

    ``DriveBase(left_motor, right_motor, wheel_diameter=None, axle_track=None, *, imu=None, compass=None, declination=None,
    pose=None, speed_unit=SpeedUnit.DEG_S)``: the wheel diameter and the axle track in mm. A motor's forward direction is its ``positive_direction`` (a mirrored left motor:
    ``Motor(1, Direction.COUNTERCLOCKWISE)``); its ``gears=`` make the values wheel degrees. Units: mm, mm/s,
    mm/s^2 for distances, degrees, deg/s, deg/s^2 for the heading; a positive angle is a clockwise turn seen
    from above (the ``Pose`` / compass convention). The axle track that matters is the effective one between
    the two contact patches (``calibrate()`` measures it). ``wheel_diameter`` may be
    the pair ``(left, right)``, each wheel's rolling diameter, at most a tenth apart: the base runs on their mean
    (``distance()``, the Pose it builds) and turns each wheel by its own, so a straight is straight with the gyro
    off; one number is both wheels. A size left out (``DriveBase(left, right)``) is the one the board keeps for these
    two motors: ``calibrate()`` measures and stores them, ``store()`` keeps typed ones, ``DriveBase.stored()`` builds the
    whole robot. A size that is typed always wins; ``OSError`` when one is left out and nothing is stored for the two
    motors.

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
    goes uncorrected until an outside reference (a wall, a line) puts the pose right
    (``pose.correct()``, ``correct_line()``, ``correct_wall()``).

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
    def __init__(self, left_motor: Motor, right_motor: Motor,
                 wheel_diameter: Union[None, float, Tuple[float, float]] = None, axle_track: Optional[float] = None, *,
                 imu: Optional[int] = None, compass: Optional[int] = None, declination: Optional[float] = None,
                 pose: Optional["Pose"] = None, speed_unit: int = SpeedUnit.DEG_S) -> None: ...
    # units: distance mm (below 0: backwards, with until at most this far)
    def straight(self, distance: float, then: int = Stop.HOLD, wait: bool = True, *,
                 until: Optional[Tuple[Any, ...]] = None) -> Optional[bool]:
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
        move's aim, unless a wheel rolled away from it (with ``use_gyro(True)`` from where the wheels are, as after ``Stop.COAST``: the pose loop keeps
        the path). ``wait=False`` returns at once; poll ``done()``.

        ``until=(eye, level)`` ends the move at a line: when the ``ColorSensor`` ``eye`` passes from light onto dark at
        ``level`` percent white (a number, 20..80), the robot brakes to a stop past the edge: 10 to 20 cm at full
        speed, less than 2 cm at 200 mm/s. ``until=(eye, level, "light")``
        waits for the way from dark onto light, ``"any"`` for either. ``True``: the edge was there. ``False``: it was not
        within ``distance`` mm, or a wheel stalled or a callback moved the robot before it. The faster
        the robot, the further past the edge it stops; call ``pose.correct_line()`` next and the pose has the edge
        itself. Calibrate the sensor first
        (``calibrate_black()``, ``calibrate_white()``). ``ValueError`` with ``wait=False``, without the two
        calibrations, or for a sensor too slow (``integration_time()`` and ``wait_time()`` over 20 ms together);
        ``OSError`` when the sensor stops answering, the robot held where it is."""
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
        """With ``True`` the motion sensor helps to steer: the robot corrects its way when a wheel slips. The robot
        needs ``imu=``, the sensor's port, and must stand still until the sensor is ready: the program waits for that.
        With ``False`` only the wheels count. With no value it says which of the two it is.

        Example::

            from evn import Motor, DriveBase, Direction, IMU

            imu = IMU(8)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            robot.use_gyro(True)
            robot.straight(500)

        Close the chassis loop over the base's ``Pose`` (see the class docstring). With a pose on the base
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
        ``timeout`` go with ``use_gyro=True`` only, ``timeout`` with ``wait=True`` only (``TypeError`` otherwise). ``RuntimeError`` when the motor core has stopped on a fault, and ``OSError`` from the next maneuver if the base's ``Pose`` was closed or replaced meanwhile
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
        """You seldom need this: how ``use_gyro(True)`` corrects the robot's way. With no numbers it gives all ten
        settings, with names it sets them. ``correction_speed`` (mm a second) and ``correction_rate`` (degrees a
        second) are the most it may add; ``position_tolerance`` (mm) and ``heading_tolerance`` (degrees) say how close
        is close enough.

        Example::

            from evn import Motor, DriveBase, Direction, IMU

            imu = IMU(8)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            robot.use_gyro(True)
            robot.follower(correction_speed=100, position_tolerance=2)
            robot.straight(500)
            print(robot.follower())

        The pose loop's knobs: ``b`` (1/m^2, convergence; 400 - the RAMSETE gain scales with 1/length^2, so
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
        """How far the robot is from where it should be, while ``use_gyro(True)`` steers it: how far that place is
        ahead (mm) and to the left (mm), and how far to turn to the right (degrees). Then ``True`` when that is near
        enough, and by how much it corrects each wheel (degrees).

        Example::

            from evn import Motor, DriveBase, Direction, IMU

            imu = IMU(8)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            robot.use_gyro(True)
            robot.straight(500)
            print(robot.pose_error())

        ``(forward mm, left mm, heading deg, settled, trim_left deg, trim_right deg)``: where the ideal robot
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
        """Choose how you give and read this robot's speeds: ``SpeedUnit.DEG_S`` is mm a second and degrees a second,
        ``SpeedUnit.PERCENT`` is % of its full speed. With no value it gives the choice now, as a number: 0 or, for %,
        1.

        Example::

            from evn import Motor, DriveBase, Direction, SpeedUnit, wait

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.speed_unit(SpeedUnit.PERCENT)
            robot.drive(30, 0)  # 30 % of its full speed, straight on
            wait(1000)
            robot.stop()

        ``SpeedUnit.DEG_S`` (mm/s and deg/s) or ``SpeedUnit.PERCENT`` (% of the robot's full speed, the class
        docstring) for every speed argument and result of this base (``drive()``, ``settings()``, ``state()``,
        ``follower()``), as ``Motor.speed_unit()``. Switching converts nothing: the speeds ``settings()`` and
        ``follower()`` hold stay what they were. Any other value raises ``ValueError``."""
    # units: distance mm (one way: it drives out and back)
    def calibrate(self, distance: Optional[float] = None, turns: int = 2, *, store: bool = True) -> Dict[str, Any]:
        """Let the robot measure its own ``axle_track`` and the difference between its wheels, and keep them on the
        board. It needs ``imu=`` and room to turn, and ahead a little more than ``distance`` (800 mm if you say
        nothing, up to 3000). It makes ``turns`` full turns each way (1 to 10), then drives that far out and back.

        Example::

            from evn import Motor, DriveBase, Direction, IMU

            imu = IMU(8)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            found = robot.calibrate()
            print(found["axle_track"])

        Measure the robot's axle track and the difference between its two wheels with its IMU, use them from now on
        and store them on the board (returns ``calibration()``). Needs a base built with ``imu=`` and roughly right
        sizes (the track within a fifth). Put the robot on the floor with 1 m free ahead and room to turn, by battery
        and with no cable: it turns ``turns`` (1..10) full turns each way, drives ``distance`` mm (default 800,
        at least 9 wheel diameters, at most 3000) out and back, gently, and ends where it began, in about 25 s. Both wheels coast at the end; ``distance()`` and ``angle()``
        are 0 again; ``settings()`` and ``use_gyro()`` stay as they were. Turns are then right and straights straight.
        A ``distance`` or ``turns`` out of range is a ``ValueError`` at once: the wheels go on as they were. How long a straight is the IMU cannot see: ``calibrate_distance()``. ``RuntimeError`` when a wheel slipped or
        stalled, the two ways disagree, the IMU does not follow the wheels (each motor's ``Direction``, ``imu.axes()``)
        or the program stops the robot meanwhile: nothing is changed. ``OSError`` when the IMU is not ready in 35 s, or
        when the sizes are in use but could not be stored. From typed sizes the length a tape gave starts anew.
        ``store=False`` measures and uses the sizes but stores nothing: look at them, then ``store()`` keeps them."""
    # units: distance mm (measured on the floor)
    def calibrate_distance(self, distance: float, /, *, store: bool = True) -> Dict[str, Any]:
        """Tell the robot how far it really drove since ``reset()``: ``distance`` is in mm, as you measured it on the
        floor, at least 300. It corrects its wheel diameter by that. The board keeps it, but not with ``store=False``.
        Drive one straight, let it stop, then measure.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.reset()
            robot.straight(500)
            found = robot.calibrate_distance(495, store=False)  # your tape's mm
            print(found["wheel_diameter"])

        Tell the robot how far it really went, in mm as measured on the floor, since ``reset()``: ``robot.reset()``,
        ``robot.straight(1000)``, measure, ``robot.calibrate_distance(997)``. The wheel diameters are corrected, used
        from now on and stored (returns ``calibration()``); a track ``calibrate()`` measured goes with them, so turns
        stay right. Works without an IMU. Both wheels coast. ``ValueError`` when ``distance()`` is less than 300 mm,
        forwards or backwards, for a number more than a tenth off it, or for a robot that turned on the way; ``RuntimeError`` while it moves. ``store=False`` as
        ``calibrate()``'s."""
    # units: duty % (of full power); distance mm (at most this far)
    def square_up(self, duty: float = 40, *, distance: float = 200) -> bool:
        """Drive into a wall until both wheels stand against it: the robot is then square to the wall. ``duty`` is how
        hard it pushes, 1 to 100 % (below 0: backwards), ``distance`` how far it looks for the wall, 10 to 2000 mm. It
        gives ``True`` when both wheels stand there, else ``False``.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            if robot.square_up(30, distance=300):
                print("square to the wall")
            else:
                print("no wall")

        Drive straight into a wall until both wheels stand against it, so the robot is square to the wall. Both
        wheels are pushed with the same ``duty`` (1..100 % of the battery; negative: backwards). ``True``: both stand,
        and are held there; tell the Pose what the wall says, for example ``pose.correct(y=1200, heading=0,
        point=(70, 0))`` with the front bumper 70 mm ahead of the axle. ``False``: no wall within ``distance`` mm
        (10..2000), or a wheel still turning after 3 s; both wheels coast. If a wheel does not turn, both wheels get 30
        more, once: 40 becomes 70. Wheels that cannot turn at all look like a wall and give ``True`` too: check that
        both motors are plugged in. Stay near the wall and keep the duty low, so the tyres do not slip.
        ``RuntimeError`` when another command moves a wheel meanwhile."""
    def store(self) -> Dict[str, Any]:
        """Keep this robot on the board, also when the power is off: its two motors, its motion sensor's port and its
        sizes. Later programs get it back with ``DriveBase.stored()``. The board keeps one robot, the last one.
        Nothing moves, but both wheels are let go.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.store()

        Keep this robot on the board: its two motor ports, their directions (and a ``Motor(model=)`` it was given), its
        IMU's port and the sizes in use, typed or measured (returns ``calibration()``). From then on
        ``DriveBase.stored()`` builds it, and ``DriveBase(left, right)`` has its sizes. The board keeps one robot: the
        last one stored. Nothing is measured and nothing moves; both wheels coast. ``RuntimeError`` while the robot moves, ``ValueError`` for wheels outside 10..200 mm or a
        track outside 30..500 mm. While another motor drives, the sizes are in use but not in the flash yet: a WARNING is printed,
        ``stored`` is ``False`` and ``pending`` ``True``; stop that motor and call ``calibration()``, which writes them.
        ``OSError`` when they could not be written at all."""
    @staticmethod
    def stored() -> DriveBase:
        """The robot that the board keeps, ready to drive: you type no ports and no sizes. ``store()`` or
        ``calibrate()`` put it there. With nothing stored the program stops with an error.

        Example::

            from evn import DriveBase

            robot = DriveBase.stored()
            robot.straight(200)
            robot.turn(90)

        The robot this board keeps (``store()``, ``calibrate()``), built with nothing typed: its two ``Motor`` objects
        with their directions, its ``IMU`` (``imu=``; one your program already opened is used as it is) and the stored
        sizes. ``robot = DriveBase.stored()``, then ``robot.straight(300)``. ``OSError`` when nothing is stored or the
        IMU is not plugged in; ``RuntimeError`` for a robot whose motors have ``gears=``: build those yourself with
        the direction and ``gears=`` they had, then ``DriveBase(left, right, imu=port)``, without ``imu=`` if the robot has no IMU (set the
        IMU's ``axes()`` or ``heading_correction`` first, if it had one); also when the stored IMU had its own
        ``axes()`` or ``heading_correction`` and the program has not built that ``IMU`` and set it so yet (calibrated
        since it was stored: ``store()`` the robot again), or a motor model that this firmware does not know. ``OSError`` too
        while a ``Pose`` of your own is open: ``close()`` it first. ``settings()``, ``speed_unit`` and a compass are not kept: set them again."""
    # @staticmethod
    # def _stored() -> Optional[Tuple[int, int, int, int, float, float, float, int, int]]:
    #     The Board view's: the stored robot, no motor touched - (left port, right port, left ``Direction``, right
    #     ``Direction``, left wheel mm, right wheel mm, axle track mm, IMU port or 0, flags), or ``None``.
    def calibration(self) -> Dict[str, Any]:
        """What the board keeps about the sizes of this robot, each with its name: ``"wheel_diameter"`` (left and
        right) and ``"axle_track"`` in mm, and whether they are ``"stored"``. The sizes are ``None`` when it keeps
        none for these two motors.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            kept = robot.calibration()
            print(kept["wheel_diameter"], kept["axle_track"])

        What the board keeps for these two motors, or what ``calibrate(store=False)`` just measured: ``calibrated``
        (there are such sizes), ``stored`` (they are in the flash), ``pending`` (a driving motor holds the write off;
        the next call writes it), ``wheel_diameter`` ``(left, right)`` and ``axle_track`` in mm or ``None``,
        ``gyro_calibrated`` (``calibrate()`` ran), ``distance_calibrated`` (``calibrate_distance()`` ran),
        ``track_spread`` and ``wheel_spread`` (how far apart the two ways of the last ``calibrate()`` were, in %, or
        ``None``)."""
    def clear_calibration(self) -> bool:
        """Make the board forget the sizes that it keeps for these two motors. This robot goes on with the ones it
        has. It gives ``True`` when they are gone, and ``False`` while a motor still drives: stop it, then call
        ``calibration()``.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            print(robot.clear_calibration())

        Forget what is stored for these two motors (``DriveBase.stored()`` too); this base keeps the sizes it runs on. ``True`` when nothing of it
        is left in the flash, ``False`` while a driving motor holds the write off (``calibration()`` then does it)."""
    def close(self) -> None:
        """Let both wheels go and free their two motors, so that a new ``DriveBase`` can use them. The motors
        themselves stay open. A ``Pose`` that the robot made for itself is closed too.

        Example::

            from evn import Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.straight(200)
            robot.close()
            left.run_angle(200, 90)  # the motors still work

        Coast both wheels and release them (the ``Motor`` objects stay open; a new DriveBase can use them).
        Closes a ``Pose`` the base built (``imu=`` / ``compass=``), and one an old base built and handed over
        (``pose=old.pose``: the ownership comes with it); a Pose the program built and gave it (``pose=``) or
        left for ``use_gyro`` to adopt stays the program's. Returns once the coasts have landed."""
    def __enter__(self) -> DriveBase: ...
    def __exit__(self, *args: object) -> None: ...
    # def _wheels(self) -> Tuple[float, float, float, float]:
    #     Bench diagnostic: (left deg, right deg, left deg/s, right deg/s) since ``reset()``, wheel degrees.

class PID:
    """Works out how hard to steer, from how far off you are. ``kp`` answers the error now, ``ki`` one that stays,
    ``kd`` how fast it changes. It moves nothing itself: you give its answer to a motor or to ``drive()``.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        answer = pid.update(50, 30, dt=10)  # want 50, have 30
        print(answer)

    A PID controller for a loop the program runs itself (EVN's own; Pybricks has no such class): the maths runs
    compiled in the firmware, several times faster (estimated) than the same loop written in Python, the terms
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
    """How far off the last step was: what you wanted, less what you measured. It is in the unit of your measurement.

    Example::

        from evn import PID

        pid = PID(kp=2)
        pid.update(50, 30, dt=10)  # want 50, have 30
        print(pid.error)  # 20.0

    ``setpoint - measurement`` of the last update. Read-only."""
    saturated: bool
    """``True`` when the last answer was cut off at a limit: the error asked for more.

    Example::

        from evn import PID

        pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
        pid.update(500, 0, dt=10)
        print(pid.saturated)  # True

    The last output sat on a limit. Read-only."""
    restarted: bool
    """``True`` when the last step came too late, more than ``dt_max`` after the one before it (200 ms unless you set
    it). The ``PID`` then began afresh: the ``kd`` part is 0 for that step, and the ``ki`` part stays.

    Example::

        from evn import PID, wait

        pid = PID(kp=2, ki=0.5, kd=0.1)
        pid.update(50, 30)
        wait(300)  # longer than 200 ms
        pid.update(50, 30)
        print(pid.restarted)  # True

    The last update was a restart after a measured pause longer than ``dt_max``. Read-only."""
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
        """With no numbers it gives what the ``PID`` works with: ``kp``, ``ki``, ``kd``, ``filter`` (ms), ``limits``,
        ``integral_limit`` and ``dt_max`` (ms). With names it changes those, also while the robot drives.
        ``limits=False`` takes the limits away.

        Example::

            from evn import PID

            pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
            pid.settings(kp=3)
            print(pid.settings())

        ``settings()`` -> ``(kp, ki, kd, filter, limits, integral_limit, dt_max)`` (``limits`` as ``(low, high)``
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
    maths runs compiled in the firmware (order 2's observer gains are the board's own motor law's). Nothing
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
    """How fast it takes the measurement to change, in your measurement's unit for each second. Only an ``ADRC`` made
    with ``order=2`` estimates this; with ``order=1`` it is 0.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, order=2, limits=100)
        hold.update(0, 5, dt=10)
        hold.update(0, 6, dt=10)
        print(hold.rate)

    Order 2: the estimated rate of the measurement (per s); order 1: 0.0. Read-only."""
    disturbance: float
    """What it estimates as pushing against it: 0 when nothing does.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, limits=100)
        hold.update(0, 5, dt=10)
        print(hold.disturbance)

    The estimated disturbance f, in measurement units per s^order. Read-only."""
    output: float
    """The last answer of ``update()``, kept inside the limits.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, limits=100)
        hold.update(0, 5, dt=10)
        print(hold.output)

    The last output, after the limits (what the observer is fed). Read-only."""
    error: float
    """How far off the last step was: what you wanted, less what you measured. It is in the unit of your measurement.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, limits=100)
        hold.update(0, 5, dt=10)  # want 0, have 5
        print(hold.error)  # -5.0

    ``setpoint - measurement`` of the last update. Read-only."""
    saturated: bool
    """``True`` when the last answer was cut off at a limit: it would have steered harder.

    Example::

        from evn import ADRC

        hold = ADRC(b0=1, wc=6, limits=100)
        hold.update(0, 500, dt=10)
        print(hold.saturated)  # True

    The last output sat on a limit. Read-only."""
    restarted: bool
    """``True`` when the last step came too late, more than ``dt_max`` after the one before it (200 ms unless you set
    it). The ``ADRC`` then began afresh from the new measurement, but kept what it estimated as pushing against it.

    Example::

        from evn import ADRC, wait

        hold = ADRC(b0=1, wc=6, limits=100)
        hold.update(0, 5)
        wait(300)  # longer than 200 ms
        hold.update(0, 5)
        print(hold.restarted)  # True

    The last update was a restart after a measured pause longer than ``dt_max``. Read-only."""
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
        """Forget the earlier steps, before a new try. What it estimated as pushing against it goes back to 0; ``b0``,
        ``wc`` and the limits stay.

        Example::

            from evn import ADRC

            hold = ADRC(b0=1, wc=6, limits=100)
            hold.update(0, 5, dt=10)
            hold.reset()
            print(hold.disturbance)  # 0.0

        Clear the estimates (the disturbance too); the next ``update()`` seeds at the measurement."""
    @overload
    def settings(self) -> Tuple[float, float, float, int, Optional[Tuple[float, float]], float]: ...
    @overload
    # units: wc rad/s; wo rad/s; dt_max ms
    def settings(self, b0: Optional[float] = None, wc: Optional[float] = None, wo: Optional[float] = None, *,
                 limits: Union[None, bool, float, Tuple[float, float]] = None, dt_max: Optional[float] = None) -> None:
        """With no numbers it gives what the ``ADRC`` works with: ``b0``, ``wc``, ``wo``, ``order``, ``limits`` and
        ``dt_max`` (ms). ``wc`` and ``wo`` say how fast it answers and how fast it estimates, in radians a second.
        With names it changes those, all but ``order``. ``limits=False`` takes the limits away.

        Example::

            from evn import ADRC

            hold = ADRC(b0=1, wc=6, limits=100)
            hold.settings(wc=8)
            print(hold.settings())

        ``settings()`` -> ``(b0, wc, wo, order, limits, dt_max)``. With arguments: changes only what is given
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
        """The battery's voltage in mV: 7400 is 7.4 V. It is 0 when the board cannot measure it. With no battery in, the
        number means nothing.

        Example::

            import evn

            print(evn.battery.voltage() / 1000, "V")
        """
    @staticmethod
    def cells() -> Optional[Tuple[int, int]]:
        """The voltages of the battery's two cells, in mV, or ``None`` when the board cannot measure them. They should
        be nearly the same.

        Example::

            import evn

            cells = evn.battery.cells()
            if cells is not None:
                print("difference:", abs(cells[0] - cells[1]), "mV")

        Cell voltages in mV ``(top, bottom)``, or ``None`` when the board's charger chip gives no reading; a cell reading 0 has no reading."""
    @staticmethod
    def age() -> Optional[int]:
        """How old the last measurement of the battery is, in milliseconds, or ``None`` when the board cannot measure
        it.

        Example::

            import evn

            print(evn.battery.age())

        Age of the reading in ms, or ``None`` when the board's charger chip gives no reading."""
    @staticmethod
    def present() -> bool:
        """``True`` when the board can measure the battery. It does not promise that a battery is in: on the USB cable
        alone it can be ``True`` too. ``voltage()`` tells you more.

        Example::

            import evn

            if evn.battery.present():
                print(evn.battery.voltage(), "mV")

        True when the board's charger chip answers and has given a reading; it does not say that a pack is in (``voltage()`` is 0 and ``cells()`` / ``age()`` are ``None`` otherwise)."""
    @staticmethod
    # units: threshold mV (1000 mV is 1 volt)
    def low(threshold: float = 6600) -> bool:
        """``True`` when the battery is nearly empty: charge it. That is below 6600 mV, or below the ``threshold`` you
        give. Below 6600 mV the board warns too: its light flashes three times every 2 seconds, unless a program has
        used ``evn.led`` since the board started.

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
        its LED flashes three times every 2 s, also while ``main.py`` waits for its button. Once a
        program has used ``evn.led``, they show only in that wait until the board restarts. Each
        threshold keeps its own state (up to four), so a program can warn at one level and stop at another.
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

        User button state, debounced: ``True`` once it has been down for 20 ms, ``False`` once it has been up for 20 ms, so
        one press reads as one press (the button is also the emergency stop: a press coasts every motor and ends a running
        program, unless the program called ``evn.set_stop_button(None)`` - then it is an input only)."""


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
        """Switch the board's light on when it is off, and off when it is on.

        Example::

            import evn
            from evn import wait

            for i in range(10):
                evn.led.toggle()
                wait(200)

        Switch the board LED to the other state."""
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
    ``RGBLED`` holds the port, ``Servo(n)`` raises ``OSError("servo port %d is used by an RGBLED strip")``.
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
        """Jump to ``degrees`` (0..range). ``reverse=True`` mirrors this one write: the servo goes to
        ``range - degrees``, which ``angle()`` then reports and a following ``move()`` starts from."""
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
        """``True`` when the last ``move()`` has ended. Ask it after a move with ``wait=False``. The servo itself
        measures nothing: when something blocks it, ``done()`` still becomes ``True``.

        Example::

            from evn import Servo, wait

            claw = Servo(1)
            claw.move(90, 60, wait=False)
            while not claw.done():
                wait(10)
            print(claw.angle())  # 90.0

        True when no sweep is in progress."""
    @overload
    def duty(self) -> float: ...
    @overload
    # units: percent %
    def duty(self, percent: float, /) -> None:
        """How fast a servo that turns round and round goes, from -100 to 100 %: 0 stops it, and below 0 it turns the
        other way. It is for a ``Servo`` made with ``"geekservo_cr"``; the kit's servo goes to an angle instead. With
        no number it gives the one in use.

        Example::

            from evn import Servo, wait

            spinner = Servo(1, "geekservo_cr")
            spinner.duty(50)
            wait(1000)
            spinner.duty(0)

        Continuous-rotation profile: -100..100 %, 0 stops."""
    def stop(self) -> None:
        """Stop a ``move()`` on its way: the servo stays where it is and holds. A servo that turns round and round
        stops turning.

        Example::

            from evn import Servo, wait

            claw = Servo(1)
            claw.move(270, 60, wait=False)
            wait(1000)
            claw.stop()
            print(claw.angle())

        Continuous: stop pulse; fixed-range: cancel the sweep."""
    def profile(self) -> Tuple[str, int, int, int, float, float, bool]:
        """What the board knows about this servo, as seven values: its name, how far it turns (degrees), its shortest
        and longest signal (microseconds), the angle it starts at (degrees), its top speed (degrees a second), and
        ``True`` when it is reversed.

        Example::

            from evn import Servo

            claw = Servo(1)
            print(claw.profile())

        ``(name, range, min_us, max_us, start, max_dps, reverse)``."""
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
        """Switch the servo's signal on again after ``disable()``. The servo goes at once, at full speed, to the angle
        that you last sent, and holds it.

        Example::

            from evn import Servo, wait

            claw = Servo(1)
            claw.move(90)
            claw.disable()  # now you can turn it by hand
            wait(2000)
            claw.enable()

        Start the pulses again after ``disable()``."""
    def disable(self) -> None:
        """Switch the servo's signal off: it holds nothing, and you can turn it by hand. It stays off, whatever angle
        you send, until ``enable()``.

        Example::

            from evn import Servo, wait

            claw = Servo(1)
            claw.move(90)
            claw.disable()  # now you can turn it by hand
            wait(2000)
            claw.enable()

        Stop the pulses and drive the pin low (sticky until ``enable()`` or a new ``Servo`` object)."""
    def close(self) -> None:
        """Let go of the servo and free its port, so that another ``Servo`` or an ``RGBLED`` can use the port. The
        servo gets no more signal, and you can turn it by hand.

        Example::

            from evn import Servo

            claw = Servo(1)
            claw.move(90)
            claw.close()

        Give the channel back (the pulse stops, the pin goes low) so an ``RGBLED`` strip or a new
        ``Servo`` object can take the port without a soft reset. Idempotent; every other method then
        raises ``ValueError("Servo is closed")``, ``done()`` and ``profile()`` included. On an object a
        newer ``Servo(n)`` took the port over from, nothing."""


class I2C:
    """Talks to a part that ``evn`` has no class for, on I2C port 1 to 16. You need the part's data sheet: it says at
    which address the part answers, and what its numbers mean.

    Example::

        from evn import I2C

        bus = I2C(1)
        print(bus.scan())

    Raw I2C on port 1..16, through the board's two TCA9548A multiplexers.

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
        """``freq`` is how many bits go in a second, 10000 to 400000: give a lower one only for a part that needs it.
        Port 16 takes only 400000. ``timeout`` is how long one call may take, in microseconds (µs, a millionth of a
        second).

        ``freq`` sets this port's I2C clock, 10000..400000 Hz (``ValueError`` outside; port 16, which
        carries the charger, takes only 400000); ``None`` keeps the rate the port runs at. The transaction deadline's per-byte allowance scales with the rate.
        ``timeout`` (us, 1..2000000, default 50000 as ``machine.I2C``) is how long one call on this object
        may take - for a chip that stretches the clock while it measures (an Si7021 / HTU21D hold-master
        read, an SHT3x clock-stretched single shot: 10-50 ms); never shorter than the wire time. Past it:
        ``OSError(ETIMEDOUT)`` and the bus is reset. A call holds the board's sensor service (the IMU, the
        compass, ``evn.Pose``, a ``DriveBase``'s ``use_gyro(True)`` correction) for its whole length - a
        clock-stretched read up to ``timeout``, a 4096-byte transfer about 0.1 s at 400 kHz; the motors' own
        control carries on. On a robot driving with ``use_gyro(True)`` keep transfers short: start a
        measurement and read it on a later pass (a chip's no-hold mode), or pass a smaller ``timeout``."""
    def freq(self) -> int:
        """How fast this port sends, in bits a second: 400000, unless you or a part's class made it slower.

        Example::

            from evn import I2C

            bus = I2C(1, freq=100000)
            print(bus.freq())

        The clock this port runs at, in Hz (400000 unless slowed by ``I2C(port, freq=...)`` or by an
        extended peripheral on the port)."""
    def scan(self) -> List[int]:
        """The addresses of all the parts that answer on this port, as a list of numbers. An empty list says that
        nothing answers: look at the cable. Data sheets write addresses with ``0x``, as ``hex()`` shows them.

        Example::

            from evn import I2C

            bus = I2C(1)
            for address in bus.scan():
                print(hex(address))

        Every address 0x01..0x77 that ACKs on this port, except 0x70 (the multiplexer). A probe
        that times out resets the bus and drops the multiplexer channel, so the scan of that port is
        abandoned there rather than carried on against the bare bus."""
    def probe(self, addr: int, /) -> bool:
        """``True`` when a part answers at the address ``addr`` on this port. It does not say which part: several
        kinds can have the same address.

        Example::

            from evn import I2C

            bus = I2C(1)
            if bus.probe(0x29):  # a colour or a distance sensor
                print("a part answers at 0x29")

        True when a device ACKs ``addr`` on this port (a 1-byte read, 1 ms deadline)."""
    def readfrom(self, addr: int, nbytes: int, stop: bool = True, /) -> bytes:
        """Read ``nbytes`` bytes from the part at address ``addr``. Most parts first want to know what to read: tell
        them with ``writeto()``, or use ``readfrom_mem()``, which does both.

        Example::

            from evn import I2C

            bus = I2C(1)
            bus.writeto(0x29, b"\\x92")  # which place to read
            print(bus.readfrom(0x29, 1))

        Read ``nbytes`` (1..4096) from ``addr``. ``stop=False`` raises ``ValueError`` (a read
        always ends with a STOP)."""
    def readfrom_into(self, addr: int, buf: Union[bytearray, memoryview], stop: bool = True, /) -> None:
        """Read bytes from the part at address ``addr`` into ``buf``, a ``bytearray`` that you made before: as many as
        fit in it. ``readfrom()`` is easier; this one needs no new memory each time.

        Example::

            from evn import I2C

            bus = I2C(1)
            buf = bytearray(1)
            bus.writeto(0x29, b"\\x92")  # which place to read
            bus.readfrom_into(0x29, buf)
            print(buf[0])

        Read ``len(buf)`` bytes (1..4096) from ``addr`` into ``buf``. ``stop=False`` raises
        ``ValueError`` (a read always ends with a STOP)."""
    def writeto(self, addr: int, buf: Union[bytes, bytearray, memoryview], stop: bool = True, /) -> int:
        """Send the bytes ``buf`` to the part at address ``addr``. It gives how many bytes the part took.

        Example::

            from evn import I2C

            bus = I2C(1)
            bus.writeto(0x29, b"\\x92")  # which place to read
            print(bus.readfrom(0x29, 1))

        Write ``buf`` (1..4096 bytes) to ``addr``; returns the ACKs received, ``len(buf)``.
        ``stop=False`` (positional: ``writeto(addr, buf, False)``) holds the write for this object's next
        transfer, sent at its head without a STOP (the register-pointer write of a repeated-start read);
        an error in it is raised by that next call."""
    def writevto(self, addr: int, vector: Union[Tuple[Union[bytes, bytearray, memoryview], ...],
                 List[Union[bytes, bytearray, memoryview]]],
                 stop: bool = True, /) -> int:
        """Send several pieces of data to the part at address ``addr`` as one message. ``vector`` is a list of them.
        It gives how many bytes the part took.

        Example::

            from evn import I2C

            bus = I2C(1)  # with the colour sensor on port 1
            place = b"\\x80"
            value = b"\\x03"  # switches the colour sensor on
            print(bus.writevto(0x29, [place, value]))

        Write the buffers of ``vector`` as ONE write (the address once), 1..4096 bytes in all;
        empty ones add nothing. Returns the ACKs received. ``stop=False`` as ``writeto()``."""
    def readfrom_mem(self, addr: int, memaddr: int, nbytes: int, *, addrsize: int = 8) -> bytes:
        """Read ``nbytes`` bytes from the part at address ``addr``, starting at place ``memaddr`` in its memory. The
        part's data sheet lists those places and what is in them.

        Example::

            from evn import I2C

            bus = I2C(1)
            data = bus.readfrom_mem(0x29, 0x92, 1)  # the colour sensor's number
            print(hex(data[0]))

        Read ``nbytes`` (1..4096) from ``addr`` starting at ``memaddr``: the address written, then a
        repeated-start read. ``addrsize`` 8, 16, 24 or 32 bits (the address most significant byte
        first); ``memaddr`` must fit in it."""
    def readfrom_mem_into(self, addr: int, memaddr: int, buf: Union[bytearray, memoryview], *, addrsize: int = 8) -> None:
        """Read bytes from the part at address ``addr``, starting at place ``memaddr`` in its memory, into ``buf``, a
        ``bytearray`` that you made before: as many as fit in it. ``readfrom_mem()`` is easier; this one needs no new
        memory each time.

        Example::

            from evn import I2C

            bus = I2C(1)
            buf = bytearray(1)
            bus.readfrom_mem_into(0x29, 0x92, buf)
            print(buf[0])

        As ``readfrom_mem()``, into ``buf`` (1..4096 bytes)."""
    def writeto_mem(self, addr: int, memaddr: int, buf: Union[bytes, bytearray, memoryview], *, addrsize: int = 8) -> None:
        """Write the bytes ``buf`` into the memory of the part at address ``addr``, starting at place ``memaddr``. The
        part's data sheet lists those places and what each one does.

        Example::

            from evn import I2C

            bus = I2C(1)  # with the colour sensor on port 1
            bus.writeto_mem(0x29, 0x80, b"\\x03")  # switches the colour sensor on

        Write ``buf`` (0..4096 bytes, e.g. an EEPROM page) to ``addr`` starting at ``memaddr``: the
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
    # def _deadline(self, us: int, /) -> None:
    #     Private bench hook (``tools/bench/mpy_i2c_layer.py``): force every transaction deadline to
    #     exactly ``us`` microseconds, 0..1000000 (0 = the normal length-scaled one), so a transfer can
    #     be made to time out on purpose and the recovery exercised. Not part of the user API.


class Side:
    """Names for the sides of a part, such as ``Side.TOP``. ``MatrixLED.orientation()`` takes the edge that is up on
    your robot, and ``IMU.up()`` gives the side of the sensor that points up.

    Example::

        from evn import MatrixLED, Icon, Side

        matrix = MatrixLED(9)
        matrix.orientation(Side.LEFT)
        matrix.icon(Icon.HAPPY)

    A side of a device (the Pybricks ``Side`` values): ``IMU.up()``, ``MatrixLED.orientation()``."""
    TOP: int  # the top: the upper edge of a matrix, the upper face of an IMU
    BOTTOM: int  # the bottom: the lower edge of a matrix, the underside of an IMU
    FRONT: int  # the front of an IMU; a matrix does not take it
    BACK: int  # the back of an IMU; a matrix does not take it
    LEFT: int  # the left edge of a matrix, the left side of an IMU
    RIGHT: int  # the right edge of a matrix, the right side of an IMU


class Icon:
    """Ready-made pictures for the 8 by 8 lights of a ``MatrixLED``: faces, arrows, eyes and shapes. ``icon()`` shows
    one, and ``animate()`` shows several in turn.

    Example::

        from evn import MatrixLED, Icon

        matrix = MatrixLED(9)
        matrix.icon(Icon.HEART)

    The Pybricks icon set redrawn at 8x8 for ``MatrixLED.icon()`` / ``animate()``.

    Each member is an 8-byte bitmap (one byte per row, top row first, bit 7 = leftmost pixel).
    """
    UP: bytes  # an arrowhead without a shaft, pointing up
    DOWN: bytes  # an arrowhead without a shaft, pointing down
    LEFT: bytes  # an arrowhead without a shaft, pointing left
    RIGHT: bytes  # an arrowhead without a shaft, pointing right
    ARROW_RIGHT_UP: bytes  # a slanting arrow, pointing to the top right corner
    ARROW_RIGHT_DOWN: bytes  # a slanting arrow, pointing to the bottom right corner
    ARROW_LEFT_UP: bytes  # a slanting arrow, pointing to the top left corner
    ARROW_LEFT_DOWN: bytes  # a slanting arrow, pointing to the bottom left corner
    ARROW_UP: bytes  # an arrow with a shaft, pointing up
    ARROW_DOWN: bytes  # an arrow with a shaft, pointing down
    ARROW_LEFT: bytes  # a thick arrow with a shaft, pointing left
    ARROW_RIGHT: bytes  # a thick arrow with a shaft, pointing right
    HAPPY: bytes  # a smiling face: two eyes and a mouth that curves up
    SAD: bytes  # a sad face: two eyes and a mouth that curves down
    EYE_LEFT: bytes  # the left eye, open: a small round spot left of the middle
    EYE_RIGHT: bytes  # the right eye, open: a small round spot right of the middle
    EYE_LEFT_BLINK: bytes  # the left eye, closed: a short flat line
    EYE_RIGHT_BLINK: bytes  # the right eye, closed: a short flat line
    EYE_LEFT_BROW: bytes  # the left eye, open, with a flat eyebrow over it
    EYE_RIGHT_BROW: bytes  # the right eye, open, with a flat eyebrow over it
    EYE_LEFT_BROW_UP: bytes  # the left eye, open, its eyebrow slanting up to the right
    EYE_RIGHT_BROW_UP: bytes  # the right eye, open, its eyebrow slanting up to the left
    HEART: bytes  # a filled heart
    PAUSE: bytes  # two upright bars, the sign for a pause
    EMPTY: bytes  # no light at all
    FULL: bytes  # every light on
    SQUARE: bytes  # an empty square: the lights along the four edges
    TRIANGLE_RIGHT: bytes  # a filled triangle, pointing right
    TRIANGLE_LEFT: bytes  # a filled triangle, pointing left
    TRIANGLE_UP: bytes  # a filled triangle, pointing up
    TRIANGLE_DOWN: bytes  # a filled triangle, pointing down
    CIRCLE: bytes  # a filled circle
    CLOCKWISE: bytes  # a round arrow that turns clockwise, its head at the bottom right
    COUNTERCLOCKWISE: bytes  # a round arrow that turns the other way, its head at the bottom left
    TRUE: bytes  # a tick, for right or yes
    FALSE: bytes  # a cross from corner to corner, for wrong or no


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
    """Which colour it is, in degrees round a circle of colours, 0 to 359: 0 is red, 60 yellow, 120 green, 240 blue,
    and then back to red.

    Example::

        from evn import Color

        print(Color.GREEN.h)  # 120

    Hue, 0..359 degrees."""
    s: int
    """How strong the colour is, 0 to 100 %: 0 is a grey.

    Example::

        from evn import Color

        print(Color.RED.s)  # 100
    """
    v: int
    """How bright the colour is, 0 to 100 %: 0 is as dark as can be.

    Example::

        from evn import Color

        print(Color.BROWN.v)  # 50

    Value (brightness), -100..100 %."""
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
    not responding")`` while the sensor is unplugged, and while the firmware sets up a sensor that
    restarted by itself (a loose cable, a dip of its supply); ``ValueError("colour sensor is closed")``
    from every call after ``close()``.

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
        """The red, the green and the blue, each from 0 to 255: how big a part it is of all the light. So they say
        which colour it is, and not how bright.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            red, green, blue = sensor.rgb()
            if red > green and red > blue:
                print("mostly red")

        ``(r, g, b)`` 0..255, each channel relative to the clear channel."""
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
        """Take what the sensor sees now as black: have nothing in front of it, or something black, where it will read
        colours. ``normalized()``, ``hsv()`` and ``color()`` then count from there. The board keeps it for this port,
        after power-off too, so stop the motors first. Do ``calibrate_white()`` as well.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.calibrate_black()
            print(sensor.black_reference())

        Take the current reading as the black on all four channels: nothing in front of the sensor (or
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
        """Take what the sensor sees now as white: put white paper in front, where it will read colours.
        ``normalized()``, ``hsv()`` and ``color()`` then use it. The board keeps it for this port, after power-off
        too, so stop the motors first. With ``auto=True`` it finds the best gain first and keeps that too.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.calibrate_white()
            print(sensor.white_reference())

        Take the current reading of a white target as the white on all four channels, so the white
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
        """Does the light suit the sensor? It gives the answer in named parts: ``"gain"``, ``"integration_time"`` in
        ms, ``"levels"`` (clear, red, green, blue, in % of the most that it can measure) and ``"saturated"``, which is
        ``True`` when the light is too bright. It changes nothing.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.exposure())

        The setting in force and the latest reading against it, without a wait or I2C of its own (cheap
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
        """Find the best gain for the light that there is. Hold something white in front: it takes the highest gain at
        which white is not too bright. This ends with the program: ``store_exposure()`` keeps it.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.auto_exposure()
            print(sensor.gain())

        Meter the target in front (meant to be the white sheet) and apply the setting for this program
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
        """Keep the gain and the ``integration_time()`` that are set now: every later program starts with them on this
        port, after power-off too. Stop the motors first. ``store_exposure(None)`` forgets them.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.gain(4)
            sensor.store_exposure()

        Store the gain and integration time in force as the port's default (mode ``"manual"``): every
        later ``ColorSensor(port)`` starts there. ``store_exposure(None)`` forgets it (the chip default
        again). A program's own ``gain()`` / ``integration_time()`` are RAM only until this."""
    def calibrate_gains(self, samples: int = 8) -> Tuple[float, ...]:
        """Measure how many times each gain really strengthens the light, and keep that for this port. Hold something
        black still in front of the sensor. You seldom need this: with it, white still reads as white after your
        program changes the gain.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.calibrate_gains())

        Measure the module's own gain multipliers, one per entry of ``exposure()["gains"]`` (the first
        1.0), and store them for the port, so a later gain change keeps a calibrated white white: a DARK
        target in front (a black card at the sensor's height), held still. ``ValueError`` "too bright for
        the gain steps: a darker target ..." / "too dark for the gain steps: a lighter target (a grey card)
        ..." / "a gain step is more than 8 % off its nominal value: hold the target still and try again"."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black that ``calibrate_black()`` took: (clear, red, green, blue), as at gain 1, so smaller than in
        ``raw()``. ``None`` when there is none. ``black_reference(None)`` forgets it, on the board too.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            if sensor.black_reference() is None:
                print("calibrate the black first")

        The black as ``(clear, red, green, blue)`` counts per 2.4 ms cycle at 1x gain, or ``None``
        unless every channel has one; ``black_reference(None)`` clears it (and the stored one). Any other
        argument raises ``ValueError`` (use ``calibrate_black()``)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The white that ``calibrate_white()`` took: (clear, red, green, blue), as at gain 1, so smaller than in
        ``raw()``. ``None`` when there is none. ``white_reference(None)`` forgets it, on the board too.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            if sensor.white_reference() is None:
                print("calibrate the white first")

        The white as ``(clear, red, green, blue)`` counts per 2.4 ms cycle at 1x gain, or ``None``
        unless every channel has one; ``white_reference(None)`` clears it (and the stored one). Any other
        argument raises ``ValueError`` (use ``calibrate_white()``)."""
    def stored_calibration(self) -> dict:
        """What the board has kept for this port, each with its name. ``"calibrated"`` is ``True`` when there is a
        black or a white, ``"black"`` and ``"white"`` are the two, and ``"chip"`` is the kind of sensor that took
        them: a port keeps them for one sensor only. ``"error"`` says why the last one was not kept.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.stored_calibration()["calibrated"])

        This port's stored colour calibration, as ``evn.color_calibration(port)``: ``{"port",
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
        """Forget the black and the white of this port, and the gain settings kept with them. Stop the motors first.
        It gives ``True`` when the board has nothing of them left, and ``False`` when a motor still drives: then call
        ``stored_calibration()`` after it has stopped.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.clear_calibration())

        Forget the port's stored calibration (the stored exposure and gain steps too), then the one in
        force (every range); ``False`` while a running motor keeps the clear back and this sensor's old record is still in flash (the next
        ``stored_calibration()`` writes it once the motors stop); ``True`` when nothing of this
        sensor's is left in flash - also for a port with nothing stored, whatever another port waits for.
        ``RuntimeError`` when another calibration waits for the flash (a motor is driving): nothing changes.
        ``OSError`` when the flash write fails: cleared all the same (stored and in force), and the next
        ``stored_calibration()`` retries the write."""
    def ambient(self) -> int:
        """How much light reaches the sensor, from 0 to 100 %: 100 is the most that it can measure. The light that
        comes back from its own lamp counts too.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.ambient())

        Clear channel as a percentage of full scale at the current integration time."""
    def lux(self) -> float:
        """How bright the light on the sensor is, in lux. It is an estimate: good for comparing two places. ``inf``
        says that the light is too bright to tell: use a lower ``gain()``.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.gain(1)
            print(sensor.lux())

        How bright the light on the sensor is, in lux: an estimate (uncalibrated), the same at every ``gain()``
        and ``integration_time()``. ``inf`` when the light is too bright for the setting in force: use a lower
        ``gain()`` and an ``integration_time()`` of 150 ms or less."""
    def color_temperature(self) -> int:
        """How warm or cool the light on the sensor looks, in kelvin: about 2700 is a yellowish lamp, about 6500 is
        daylight. It is an estimate. 0 says that it cannot tell: too dark, too bright, or a light far from white.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.color_temperature())

        Correlated colour temperature estimate in kelvin (McCamy; uncalibrated). ``0`` when it cannot be told: no
        light, a light far from white, or red, green or blue at full scale (too bright)."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.age())

        Milliseconds since the cached reading was taken."""
    def sample_time(self) -> int:
        """When the measurement that you read last was taken, in microseconds on the clock of ``time.ticks_us()``.
        Read the sensor first. You seldom need this: ``correct()`` of a ``Pose`` takes it as ``at``, for a robot that
        is moving.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            clear = sensor.percent()[0]
            print(clear, sensor.sample_time())

        The ``time.ticks_us()`` in the middle of the measurement behind the reading this object gave
        last (``color()``, ``normalized()``, ``read()``...), for ``pose.correct(..., at=)``. Right within half
        a sensor cycle (2.4 ms at the defaults). ``ValueError`` before the first reading."""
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
        """How long one measurement takes, in milliseconds: 2.4 to 614.4, and 2.4 if you never stored another. Longer
        gives finer numbers, but fewer of them a second. It gives the time that is set, in steps of 2.4.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.integration_time(24))  # 24.0

        Integration time 2.4..614.4 ms in 2.4 ms steps (default 2.4); longer = more counts, slower.
        Returns the value actually set. For this program only, as ``gain()``."""
    @overload
    def wait_time(self) -> float: ...
    @overload
    # units: ms ms
    def wait_time(self, ms: float, /) -> float:
        """A pause after each measurement, in milliseconds: 0 (none, as the sensor starts) to 7372.8. It gives the
        pause that is set. You seldom need this: it saves a little power, and new measurements come less often.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.wait_time(24))  # 24.0

        Pause between integrations, 0 (off, default)..7372.8 ms; returns the value actually set
        (the int ``0`` when off)."""
    @overload
    def thresholds(self) -> Tuple[int, int, int]: ...
    @overload
    def thresholds(self, low: int, high: int, persistence: int = 1, /) -> None:
        """Give the sensor a range for its brightness, the clear of ``raw()``: ``interrupt()`` turns ``True`` when it
        is below ``low`` or above ``high`` (0 to 65535), for ``persistence`` measurements in a row (1 if you do not
        say). You seldom need this: an ``if`` does the same.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.thresholds(100, 900)
            print(sensor.thresholds())

        Clear-channel window: below ``low`` or above ``high`` for ``persistence`` cycles
        (0 = every cycle, 1, 2, 3, 5, 10 .. 60) latches ``interrupt()`` until ``clear_interrupt()``.
        ``thresholds(low)`` alone raises ``TypeError``; values outside 0..65535 raise ``ValueError``."""
    def interrupt(self) -> bool:
        """``True`` once the brightness has left the range of ``thresholds()``, even if it came back since. It stays
        ``True`` until ``clear_interrupt()``. Set ``thresholds()`` first, then clear it once: before that it is
        ``True`` in any light.

        Example::

            from evn import ColorSensor, wait

            sensor = ColorSensor(1)
            sensor.thresholds(100, 900)
            sensor.clear_interrupt()
            wait(1000)
            print(sensor.interrupt())

        The sensor's latched out-of-window flag (``STATUS.AINT``, read from the chip).

        Until ``thresholds()`` is called the persistence is 0 ("every cycle"): the chip sets the flag on every
        integration, whatever the light. ``thresholds(low, high)`` sets 1, and the flag then means "the clear
        count left the window"; a flag latched before that stays, so call ``clear_interrupt()`` once after it."""
    def clear_interrupt(self) -> None:
        """Make ``interrupt()`` read ``False`` again, until the brightness next leaves the range of ``thresholds()``.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            sensor.thresholds(100, 900)
            sensor.clear_interrupt()

        Clear the latched ``interrupt()`` flag on the chip. ``OSError`` while the sensor is unplugged."""
    def id(self) -> int:
        """The number inside the chip that says which one it is: 68 or 77. You seldom need this: it is for checking a
        sensor that you do not know.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.id())

        0x44 (TCS34725 / 34721) or 0x4D (TCS34727 / 34723)."""
    def close(self) -> None:
        """Let go of the sensor and free its port, so that another sensor can use the port.

        Example::

            from evn import ColorSensor

            sensor = ColorSensor(1)
            print(sensor.color())
            sensor.close()

        Put the sensor to sleep and release the port."""


class ADC:
    """Four pins that measure a voltage, on I2C port 1 to 16: for a sensor that gives a voltage, such as a knob or a
    light sensor. The pins are 0 to 3, and only pin 0 is on at first: ``inputs()`` adds others. Never put more than
    3.6 V on a pin.

    Example::

        from evn import ADC

        volts = ADC(13)
        print(volts.voltage(0), "V")

    ADS1115 16-bit ADC (an EVN Standard Peripheral) on I2C port 1..16.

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
        """The newest measurement of pin ``input`` as the sensor counts it, from -32768 to 32767. The largest is the
        voltage that ``range()`` names. It is for a test of the sensor; use ``voltage()`` in your programs.

        Example::

            from evn import ADC

            volts = ADC(13)
            print(volts.raw(0))

        Latest 16-bit code of ``input`` (``None`` = the first enabled one, or the continuous one)."""
    def voltage(self, input: Optional[int] = None, /) -> float:
        """The voltage on pin ``input``, in V, as last measured: 0 to 3 for one pin, or 4 to 7 for the difference
        between two (see ``inputs()``). With no number it takes the first pin that is on.

        Example::

            from evn import ADC

            volts = ADC(13)
            if volts.voltage(0) > 1:
                print("more than 1 V")

        Latest conversion of ``input`` in volts (cached)."""
    def read(self, input: Optional[int] = None, /) -> float:
        """Wait for a new measurement of pin ``input``, then give its voltage in V. With no number it takes the first
        pin that is on.

        Example::

            from evn import ADC

            volts = ADC(13)
            print(volts.read(0), "V")

        Wait for the next conversion of ``input`` and return it in volts."""
    @overload
    def inputs(self) -> Tuple[int, ...]: ...
    @overload
    def inputs(self, seq: Union[int, Sequence[int]], /) -> None:
        """Which pins are measured, in turn: 0 to 3. Only pin 0 is on until you set them. 4 to 7 measure how much
        higher one pin is than another: 4 is pin 0 less pin 1, 5 is 0 less 3, 6 is 1 less 3, 7 is 2 less 3. More pins
        make each one slower.

        Example::

            from evn import ADC

            volts = ADC(13)
            volts.inputs((0, 1))
            print(volts.voltage(0), volts.voltage(1))

        The inputs scanned in turn (a single int or a sequence; each takes about
        3 ms at 860 samples per second, longer at a slower ``data_rate()``).
        An empty set raises ``ValueError("at least one input")``."""
    @overload
    def range(self) -> float: ...
    @overload
    # units: volts V
    def range(self, volts: float, /) -> None:
        """The highest voltage that it can measure, in V: 4.096 as it starts; choose 6.144, 4.096, 2.048, 1.024, 0.512
        or 0.256. A smaller one sees smaller steps, but everything above it reads the same. Whatever you choose, never
        put more than 3.3 V or less than 0 V on a pin.

        Example::

            from evn import ADC

            volts = ADC(13)
            volts.range(2.048)
            print(volts.voltage())

        Full scale: 6.144, 4.096 (default), 2.048, 1.024, 0.512 or 0.256 V. Never exceed VDD + 0.3 V on a pin."""
    @overload
    def data_rate(self) -> int: ...
    @overload
    # units: sps samples/s
    def data_rate(self, sps: int, /) -> None:
        """About how many times a second it measures: 860 as it starts, or 8, 16, 32, 64, 128, 250 or 475. Fewer is
        steadier.

        Example::

            from evn import ADC

            volts = ADC(13)
            volts.data_rate(8)  # slow and steady
            print(volts.read())

        8, 16, 32, 64, 128, 250, 475 or 860 (default) samples per second."""
    @overload
    def continuous(self) -> Optional[int]: ...
    @overload
    def continuous(self, input: Optional[int], /) -> None:
        """Measure one pin only, again and again, as fast as it can. The pins of ``inputs()`` wait until you call it
        with ``None``. With nothing in the brackets it gives the number of that pin, or ``None``.

        Example::

            from evn import ADC

            volts = ADC(13)
            volts.continuous(0)
            for n in range(5):
                print(volts.read())
            volts.continuous(None)

        Convert one input back to back at the data rate (``None`` returns to scanning). Every
        ``read()`` returns a new conversion (the driver times the chip); one can be skipped."""
    def age(self, input: Optional[int] = None, /) -> int:
        """How old the last measurement of pin ``input`` is, in milliseconds. With no number it takes the first pin
        that is on.

        Example::

            from evn import ADC

            volts = ADC(13)
            print(volts.age())

        ms since the cached conversion of ``input``."""
    def close(self) -> None:
        """Stop the sensor and free its port. A program seldom needs this.

        Example::

            from evn import ADC

            volts = ADC(13)
            print(volts.voltage())
            volts.close()

        Put the ADS1115 in power-down and release the port. Idempotent; every other call then raises ``ValueError("ADC is closed")``."""


class EnvSensor:
    """A sensor for the air, on I2C port 1 to 16: its temperature, its pressure and how damp it is. Leave the small
    hole in its metal lid open.

    Example::

        from evn import EnvSensor

        air = EnvSensor(12)
        print(air.temperature(), "degrees")
        print(air.humidity(), "%")

    BME280 temperature / pressure / humidity sensor (an EVN Standard Peripheral) on I2C port 1..16.

    Defaults are the datasheet's indoor-navigation setting (pressure x16,
    temperature x2, humidity x1, IIR filter 16, 0.5 ms standby). In normal mode a new measurement
    arrives every measurement time plus the standby (40.5 ms at the defaults, about 24.7 readings a
    second); ``measurement_time()`` reports the datasheet's **worst case** for one measurement, which
    is longer. A setting change returns once the first measurement wholly under the new setting exists
    (about two measurement times, 80 ms at the defaults). Skipping the temperature channel makes all
    three values ``None`` (pressure and humidity compensation need it).

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no BME280 on port %d (I2C 0x76)")``;
    ``OSError(EIO)`` when all 4 slots are taken; ``OSError(ETIMEDOUT)`` when no measurement arrives
    within the budget; ``OSError("environment sensor on port %d not responding")`` while unplugged,
    and while the firmware sets up a module that restarted by itself (a loose cable, a dip of its supply);
    ``ValueError("environment sensor is closed")`` after ``close()``.

    Known limit: a fingertip (or a mounting) covering the vent hole in the metal can reads about
    100 Pa high until it is lifted.
    """
    def __init__(self, port: int, /) -> None: ...
    def temperature(self) -> Optional[float]:
        """How warm it is at the sensor, in degrees Celsius. It is ``None`` only when ``oversampling()`` has switched
        the temperature off.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.temperature(), "degrees")

        Degrees Celsius (``None`` while the channel is skipped)."""
    def pressure(self) -> Optional[float]:
        """The pressure of the air, in pascals: about 101325 at sea level, and less the higher you are. Divide it by
        100 for the hPa of a weather report. It is ``None`` only when ``oversampling()`` has switched it, or the
        temperature, off.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.pressure() / 100, "hPa")

        Pascals."""
    def humidity(self) -> Optional[float]:
        """How damp the air is, from 0 to 100 %: 100 is as much water as the air can hold. It is ``None`` only when
        ``oversampling()`` has switched it, or the temperature, off.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.humidity(), "%")

        Percent relative humidity."""
    def all(self) -> Tuple[Optional[float], Optional[float], Optional[float]]:
        """All three from one measurement: (temperature, pressure, humidity), in degrees Celsius, pascals and %. It
        does not wait for a new one: ``read()`` does.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.all())

        ``(temperature, pressure, humidity)`` from the same measurement."""
    def read(self) -> Tuple[Optional[float], Optional[float], Optional[float]]:
        """Wait for a new measurement, then give all three: (temperature, pressure, humidity), in degrees Celsius,
        pascals and %.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            temperature, pressure, humidity = air.read()
            print(temperature, pressure, humidity)

        Wait for the next measurement and return ``(temperature, pressure, humidity)``."""
    def raw(self) -> Tuple[int, int, int]:
        """The newest measurement as the sensor counts it: three numbers, for temperature, pressure and humidity,
        before the board makes degrees, pascals and % of them. They are for a test of the sensor; use ``all()`` in
        your programs.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.raw())

        ``(adc_t, adc_p, adc_h)`` uncompensated codes."""
    @overload
    def oversampling(self) -> Tuple[int, int, int]: ...
    @overload
    def oversampling(self, *, temperature: Optional[int] = None, pressure: Optional[int] = None,
                     humidity: Optional[int] = None) -> None:
        """How many times the sensor measures for one answer: 1, 2, 4, 8 or 16, or 0 to switch that part off. More is
        steadier, but slower. It starts at 2 for ``temperature``, 16 for ``pressure`` and 1 for ``humidity``. Without
        ``temperature`` the other two are ``None`` too.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            air.oversampling(humidity=4)
            print(air.humidity())

        0 (skip), 1, 2, 4, 8 or 16 per channel. ``None`` keeps the current value; anything else
        raises ``ValueError``."""
    @overload
    def filter(self) -> int: ...
    @overload
    def filter(self, coefficient: int, /) -> None:
        """How much the sensor smooths temperature and pressure: 0 (not at all), 2, 4, 8 or 16. It starts at 16, the
        smoothest; with a smaller number you see a change sooner.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            air.filter(4)
            print(air.read())

        IIR filter 0 (off), 2, 4, 8 or 16."""
    @overload
    def standby(self) -> float: ...
    @overload
    # units: ms ms
    def standby(self, ms: float, /) -> None:
        """How long the sensor rests between two measurements, in ms: 0.5 (as it starts), 10, 20, 62.5, 125, 250, 500
        or 1000. You seldom need this.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            air.standby(500)
            print(air.read())

        Normal-mode pause between measurements: 0.5, 10, 20, 62.5, 125, 250, 500 or 1000 ms."""
    @overload
    def forced(self) -> int: ...
    @overload
    # units: interval_ms ms
    def forced(self, interval_ms: int, /) -> None:
        """You seldom need this: let the sensor sleep, and measure only once every ``interval_ms`` milliseconds, up to
        2000000. 0, as it starts, measures again and again.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            air.forced(1000)  # once a second
            print(air.read())

        One host-triggered measurement every ``interval_ms``, 0..2000000 (0 = back to normal mode);
        above that raises ``ValueError("interval must be 0..2000000 ms")``."""
    def measurement_time(self) -> float:
        """How long one measurement can take at most, in milliseconds. It grows with ``oversampling()``. You seldom
        need this.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.measurement_time(), "ms")

        Worst-case ms for one measurement at the current oversampling (the datasheet's bound, not
        the typical time the schedule uses)."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.age())

        Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Stop the sensor and free its port. A program seldom needs this.

        Example::

            from evn import EnvSensor

            air = EnvSensor(12)
            print(air.temperature())
            air.close()

        Put the BME280 in sleep mode and release the port. Idempotent; every other call then raises ``ValueError("environment sensor is closed")``."""


class Compass:
    """A compass on I2C port 1 to 16: it tells which way the robot faces, in degrees from north. Magnets and iron
    disturb it, so mount it away from the motors and calibrate it once on the robot.

    Example::

        from evn import Compass

        compass = Compass(10)
        print(compass.heading())

    QMC5883L or HMC5883L 3-axis magnetometer (an EVN Standard Peripheral) on I2C port 1..16.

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
    ``OSError("compass on port %d not responding")`` while unplugged, and while the firmware sets up a
    module that restarted by itself (a loose cable, a dip of its supply; about 0.3 s);
    ``ValueError("Compass is closed")`` from every call after ``close()``; ``ValueError`` for a
    setting the chip on the port does not have (``temperature()`` on an HMC, ``bias()`` /
    ``self_test()`` on a QMC) or a value it does not accept.
    """
    def __init__(self, port: int, /) -> None: ...
    def raw(self) -> Tuple[int, int, int]:
        """The newest measurement as the sensor counts it: three numbers, one for each of the sensor's own directions
        x, y and z. They are for a test of the compass; use ``heading()`` in your programs.

        Example::

            from evn import Compass

            compass = Compass(10)
            x, y, z = compass.raw()
            print(x, y, z)

        Sensor-frame counts."""
    def field(self) -> Tuple[float, float, float]:
        """The magnetic field along three lines, in gauss: (forward, left, up). ``heading()`` is worked out from the
        first two.

        Example::

            from evn import Compass

            compass = Compass(10)
            forward, left, up = compass.field()
            print(forward, left, up)

        Calibrated field in gauss, body frame. A planar calibration (``calibrate(planar=True)``) corrects x and y
        only: z is then the sensor's own reading, the robot's iron included."""
    def heading(self) -> float:
        """Which way the robot faces, from 0 to 360 degrees: 0 is north, 90 east, 180 south. After ``north()``, 0 is
        the way that you chose. Keep the compass level, and calibrate it first.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.heading())

        Degrees 0..360 clockwise from north - the direction of the horizontal field, whatever its size.
        ``heading_confidence()`` says how far that field can be trusted as the Earth's; read it beside a heading
        the program acts on."""
    def heading_confidence(self) -> float:
        """How far you can trust ``heading()``, from 0 to 1. Near 1 the magnetic field is as strong as when you
        calibrated; 0 says that something disturbs it, such as a motor or a steel table. Without a calibration it is
        0.5 at most.

        Example::

            from evn import Compass

            compass = Compass(10)
            if compass.heading_confidence() == 0:
                print("do not trust the compass here")

        0..1, measured from this sample's field strength: 1 when |field| equals the calibration's fitted
        radius, falling to 0 at 25 % off it (a motor's magnets 10 cm away cancelled three quarters of the Earth's
        field in a trial and read 0). After a planar calibration (``calibrate(planar=True)``) the fit is the
        horizontal circle, so the horizontal part of the field is measured against it: the Earth's vertical
        field, which the planar fit does not see, does not count. Without a fitted radius (no ``calibrate()``, or one installed with
        ``calibration(offset, matrix)``, which carries no radius) only a coarse test is possible: 0.5 when |field| is inside the
        Earth's 0.25..0.65 G, else 0. ``Pose`` drops compass samples whose confidence is 0."""
    def field_strength(self) -> float:
        """How strong the magnetic field is, in gauss. The Earth's is 0.25 to 0.65; much more or much less says that a
        magnet or iron is near. After a calibration with ``planar=True`` it is only the level part, which is smaller.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.field_strength(), "gauss")

        |field| in gauss (calibrated when a calibration is set). The Earth's field is 0.25..0.65 G. After a planar
        calibration it is the horizontal field only (x and y, what the planar fit calibrates; compare it with
        ``stored_calibration()["field"]``), which is smaller: from about 0.1 G at high latitudes to 0.4 G near the equator."""
    def read(self) -> float:
        """Wait for a new measurement, then give the heading: which way the robot faces, from 0 to 360 degrees.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.read())

        Heading after the next new sample."""
    # units: heading deg
    def north(self, heading: float = 0, /) -> None:
        """Make the way that the robot faces now read 0, or the ``heading`` you give, in degrees. From then on
        ``heading()`` counts from there, until ``close()``.

        Example::

            from evn import Compass

            compass = Compass(10)
            compass.north()
            print(compass.heading())

        The current direction reads as ``heading`` from now on."""
    def temperature(self) -> float:
        """How warm the compass chip is, in degrees Celsius, but only roughly: use it to see a change. The EVN compass
        cannot measure it and stops the program with an error; the other kind of compass can.

        Example::

            from evn import Compass

            compass = Compass(10)
            if compass.chip() == "QMC5883L":
                print(compass.temperature())

        QMC5883L only: relative temperature in degrees Celsius (no factory offset).
        ``ValueError`` on an HMC5883L."""
    def overflow(self) -> bool:
        """``True`` when the last measurement was more than the compass can measure: a magnet is too near. Move the
        compass away from it, or choose a larger ``range()``.

        Example::

            from evn import Compass

            compass = Compass(10)
            if compass.overflow():
                print("a magnet is too near")

        The last measurement was out of range for the current ``range()``."""
    def overrun(self) -> bool:
        """``True`` when the compass made a measurement that the board did not fetch in time. You seldom need this. On
        the EVN compass it is always ``False``.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.overrun())

        A measurement was lost before the last read (the QMC5883L's DOR flag; always ``False`` on
        an HMC5883L, which has no such flag)."""
    def chip(self) -> str:
        """Which chip is in the compass: ``'HMC5883L'`` in the EVN compass, ``'QMC5883L'`` in the other kind. A few
        settings take other numbers on each.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.chip())

        ``'QMC5883L'`` or ``'HMC5883L'``."""
    @overload
    def axes(self) -> Tuple[str, str]: ...
    @overload
    def axes(self, *, top: Optional[str] = None, front: Optional[str] = None) -> None:
        """Which of the sensor's own directions point up and forward: ``'x'``, ``'-x'``, ``'y'`` and so on, as printed
        on the compass. Set them with ``top=`` and ``front=`` when it is not mounted flat with its x to the front,
        then calibrate again: a change drops the calibration.

        Example::

            from evn import Compass

            compass = Compass(10)
            top, front = compass.axes()
            print("up:", top, "forward:", front)

        Sensor axes pointing up and forward (``'x'``, ``'y'``, ``'z'``, or ``'-x'`` ...). ``None``
        keeps the current value; two equal axes raise ``ValueError``. Setting the axes to what they
        already are changes nothing; a real change clears the installed calibration."""
    @overload
    def data_rate(self) -> float: ...
    @overload
    # units: hz Hz
    def data_rate(self, hz: float, /) -> None:
        """How many times a second the compass measures. The EVN compass starts at 75, its most, and takes 0.75, 1.5,
        3, 7.5, 15, 30 or 75; the other kind starts at 200 and takes 10, 50, 100 or 200. You seldom need to change it.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.data_rate(), "times a second")

        QMC 10/50/100/200 Hz; HMC 0.75/1.5/3/7.5/15/30/75 Hz. The getter is a float on both chips."""
    @overload
    def range(self) -> float: ...
    @overload
    # units: gauss gauss
    def range(self, gauss: float, /) -> None:
        """The strongest magnetic field that the compass can measure, in gauss; the Earth's is about half a gauss. The
        EVN compass starts at 1.3 and takes 0.88, 1.3, 1.9, 2.5, 4, 4.7, 5.6 or 8.1; the other kind takes 2 or 8.
        Choose a larger one when ``overflow()`` is ``True``.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.range(), "gauss")

        QMC 2 or 8 G; HMC 0.88, 1.3 (default), 1.9, 2.5, 4.0, 4.7, 5.6 or 8.1 G. The getter is a
        float on both chips. Lowering an HMC below 4.0 G while a ``bias()`` is set raises ``ValueError``."""
    @overload
    def oversampling(self) -> int: ...
    @overload
    def oversampling(self, n: int, /) -> None:
        """How much the compass smooths each measurement: more is steadier. The EVN compass takes the average of 1, 2,
        4 or 8 measurements and starts at 1; the other kind takes 64, 128, 256 or 512 and starts at 512.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.oversampling())

        QMC OSR 64/128/256/512; HMC averages 1/2/4/8."""
    @overload
    def bias(self) -> int: ...
    @overload
    def bias(self, mode: int, /) -> None:
        """You seldom need this: the EVN compass can make a small magnetic field of its own, to test itself. 0 is off,
        1 and 2 are on, one each way round. ``self_test()`` does the whole test for you.

        Example::

            from evn import Compass

            compass = Compass(10)
            if compass.chip() == "HMC5883L":
                print(compass.bias())

        HMC5883L self-test strap: 0 normal, 1 positive, 2 negative. The strap adds about 1.16 Ga and
        saturates every range under 4.0 G, so a non-zero bias needs ``range(4.0)`` or higher first (else
        ``ValueError``, whose message names ``range(4.0)``) - or use ``self_test()``, which sets the datasheet's gain
        itself."""
    def self_test(self, *, negative: bool = False, raw: bool = False) -> Tuple[object, object, object]:
        """Let the EVN compass test itself. It gives three answers, for x, y and z: ``True`` when that part works.
        With ``raw=True`` you get the numbers it measured instead. The other kind of compass has no such test.

        Example::

            from evn import Compass

            compass = Compass(10)
            if compass.chip() == "HMC5883L":
                print(compass.self_test())

        HMC5883L only (``ValueError`` on a QMC): the datasheet's self test, run at the gain the
        datasheet prescribes with the settings put back afterwards. Returns ``(ok_x, ok_y, ok_z)``
        booleans, or the raw strap counts with ``raw=True``; ``negative=True`` uses the negative strap."""
    def calibrate(self, planar: bool = False) -> None:
        """Start measuring the iron and the magnets of the robot, so that the compass can leave them out. With
        ``planar=True``, let your program turn the robot round on the floor a few times, as here. Without it, turn the
        robot every way by hand: onto each side and upside down too. Then call ``calibrate_stop()``.

        Example::

            from evn import Compass, Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            compass = Compass(10)
            compass.calibrate(planar=True)
            robot.turn(720)
            compass.calibrate_stop()

        Start collecting samples for the hard/soft-iron fit (``planar=True`` fits the horizontal
        ellipse for a robot that only turns on the floor)."""
    def calibrate_progress(self) -> Tuple[int, float]:
        """How far the calibration is: how many measurements it has, and how many of the directions it has seen, from
        0 to 1 (1 is all of them).

        Example::

            from evn import Compass, Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            compass = Compass(10)
            compass.calibrate(planar=True)
            robot.turn(180)
            count, seen = compass.calibrate_progress()
            print("seen:", seen * 100, "%")
            compass.calibrate_cancel()

        ``(samples, coverage 0..1)``."""
    def calibrate_directions(self) -> Tuple[int, int, bool]:
        """Which directions the calibration has seen, for a program that draws them. It gives three answers: a number
        that adds up the directions seen, the direction seen last (-1 for none) and whether it is a calibration on the
        floor. You seldom need this: ``calibrate_progress()`` is simpler.

        Example::

            from evn import Compass

            compass = Compass(10)
            compass.calibrate(planar=True)
            seen, last, on_floor = compass.calibrate_directions()
            print(seen, last, on_floor)
            compass.calibrate_cancel()

        ``(mask, current, planar)``: the directions seen so far as a bit mask (bit n = cx + 3*cy + 9*cz,
        each 0/1/2 for below/inside/above the dead band of that axis of the field around its centre,
        body frame; 26 bits, the 8 with cz = 1 in planar mode), the latest reading's direction (-1 =
        none) and the mode - for a live coverage view. ``ValueError`` when no collection runs."""
    def calibrate_stop(self) -> Tuple[float, float, int]:
        """End the calibration and use it. Stop the motors first: then the board keeps it for this port, and later
        programs start with it. It gives three numbers: the error that is left (0.02 is 2 %), how many of the
        directions it saw (1 is all) and how many measurements. Too few directions stop the program with an error.

        Example::

            from evn import Compass, Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            compass = Compass(10)
            compass.calibrate(planar=True)
            robot.turn(720)
            error, seen, count = compass.calibrate_stop()
            print("error:", error * 100, "%")

        Fit and install the calibration, and store it in flash for this port with the date (every
        later ``Compass(port)`` with the same axes starts with it); ``(residual, coverage, samples)``. ``ValueError`` when
        ``calibrate()`` was not started, and ``ValueError("calibration refused: ...")`` when there are
        not enough samples or directions - collection then continues, so turn more and call again."""
    def calibrate_cancel(self) -> None:
        """Give up a calibration that ``calibrate()`` started. The compass goes on with the one it had before.

        Example::

            from evn import Compass

            compass = Compass(10)
            compass.calibrate(planar=True)
            compass.calibrate_cancel()
            print(compass.heading())

        End a collection without fitting (the way out of a refused ``calibrate_stop()``)."""
    def stored_calibration(self) -> dict:
        """The calibration that the board keeps for this port, as a dictionary. ``"calibrated"`` is ``True`` when
        there is one, ``"planar"`` says whether it was made on the floor, and ``"error"`` why the last one was not
        kept.

        Example::

            from evn import Compass

            compass = Compass(10)
            if not compass.stored_calibration()["calibrated"]:
                print("calibrate the compass first")

        This port's stored calibration: ``{"port", "calibrated", "busy", "stored" (this port's record
        is in flash), "pending" (this port's change waits for the flash: a motor was driving; another
        port's waiting write does not count), "stamp", "planar", "coverage" (0..1), "residual", "field"
        (gauss), "samples", "chip", "top", "front", "offset" (gauss), "error" (why the last calibration was
        not stored, or None; a failed flash write's note goes once the retry at a later read writes it)}``."""
    def clear_calibration(self) -> bool:
        """Forget the calibration of this port, on the board too. Then calibrate again before you trust ``heading()``.
        ``True`` says that it is gone; ``False`` that the board still has to erase it, because a motor is running.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.clear_calibration())  # True

        Forget this port's stored calibration and the one in force. ``True`` when nothing of it is
        left in flash (also for a port with nothing stored, or a record that never reached flash);
        ``False`` while a motor drives and the old record is still in flash, its clear waiting (the next
        ``stored_calibration()`` writes it). ``RuntimeError`` when another calibration waits for the
        flash (a motor is driving): nothing changes, a collection in progress goes on. ``OSError`` when the
        flash write fails: cleared all the same, and the next ``stored_calibration()`` retries the write."""
    @overload
    def calibration(self) -> Optional[Tuple[Tuple[float, float, float], Tuple[Tuple[float, float, float], Tuple[float, float, float], Tuple[float, float, float]]]]: ...
    @overload
    def calibration(self, offset: Optional[Sequence[float]], matrix: Optional[Sequence[Sequence[float]]] = None, /) -> None:
        """The correction that the compass uses now: what it takes off, and a table of nine numbers, or ``None`` with
        no calibration. You can give the two back to use them again; the board does not keep those. You seldom need
        this: ``calibrate_stop()`` does it all.

        Example::

            from evn import Compass

            compass = Compass(10)
            if compass.calibration() is None:
                print("not calibrated")

        Install a stored ``(offset, matrix)`` or clear it with ``calibration(None)``. An offset alone
        installs the identity matrix (a hard-iron-only calibration)."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.age())

        Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Stop the compass and free its port. It forgets what you gave ``north()``; the board keeps the calibration.
        A program seldom needs this.

        Example::

            from evn import Compass

            compass = Compass(10)
            print(compass.heading())
            compass.close()

        Put the magnetometer in standby and release the port (the calibration in use and the ``north()`` reference go with it). Idempotent; every other call then raises ``ValueError("Compass is closed")``."""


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
    ``OSError("touch array on port %d not responding")`` while unplugged, and while the firmware
    sets up a module that restarted by itself (a loose cable, a dip of its supply; about 50 ms at the defaults);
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
        """``True`` while any of the pads is touched.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            if pads.pressed():
                print("a pad is touched")

        Any electrode touched (the proximity channel excluded)."""
    def proximity(self) -> bool:
        """``True`` while a hand is near the pads, even if it touches none. Switch it on first with
        ``electrodes(proximity=3)``.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            pads.electrodes(proximity=3)
            if pads.proximity():
                print("a hand is near")

        Needs ``electrodes(..., proximity=1|2|3)``."""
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

        ``(filtered, baseline)`` 10-bit values, refreshed about every 50 ms, slower with a slow ``sampling()``."""
    @overload
    def thresholds(self) -> Tuple[int, int]:
        """How far the number of a pad must fall below its rest before it counts as touched (``touch``, 12 at first)
        and at which smaller distance it is let go (``release``, 6): 0 to 255. Smaller numbers feel a finger through a
        cover. ``channel=`` sets one pad only; one number alone reads that pad's two.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            pads.thresholds(8, 4)
            print(pads.thresholds())  # (8, 4)

        No argument: channel 0's ``(touch, release)`` pair, which an all-channel set applies to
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
        """How many measurements one after another must say the same before a touch counts, and before a let-go
        counts: 0 to 7 each. Both start at 0, the quickest; more helps when a pad flickers.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            pads.debounce(2, 2)
            print(pads.debounce())  # (2, 2)

        0..7 consecutive samples each; one argument alone raises ``TypeError``."""
    @overload
    def electrodes(self) -> Tuple[int, int]: ...
    @overload
    def electrodes(self, count: Optional[int] = None, proximity: Optional[int] = None) -> None:
        """How many pads are measured, 1 to 12 from pad 0 on, and whether they feel a hand that is near. For that,
        ``proximity`` joins pads to one big one: 1 joins pads 0 and 1, 2 joins 0 to 3, 3 joins all twelve, and 0 is
        off, as at first.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            pads.electrodes(4)  # only pads 0 to 3
            print(pads.electrodes())  # (4, 0)

        Scan ELE0..count-1 (1..12); proximity 0 off, 1 = ELE0..1, 2 = ELE0..3, 3 = ELE0..11 summed
        as channel 12. ``None`` keeps the current value, so ``electrodes(4)`` keeps the proximity
        setting and ``electrodes(proximity=3)`` keeps the count."""
    @overload
    def sampling(self) -> Tuple[int, int, int]: ...
    @overload
    # units: interval_ms ms
    def sampling(self, first: int, second: int, interval_ms: int, /) -> None:
        """You seldom need this: how much the pads smooth. ``first`` is 6, 10, 18 or 34 measurements and ``second`` 4,
        6, 10 or 18, one every ``interval_ms`` milliseconds: 1, 2, 4 and so on, doubling up to 128. It starts at 6, 4
        and 1. Larger numbers are steadier but slower.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            pads.sampling(6, 10, 1)
            print(pads.sampling())  # (6, 10, 1)

        First filter 6/10/18/34 samples, second filter 4/6/10/18, interval 1/2/4/8/16/32/64/128 ms.
        Fewer than three arguments raise ``TypeError``."""
    @overload
    def charge(self) -> Tuple[int, float]: ...
    @overload
    # units: current_uA uA; time_us us
    def charge(self, current_uA: int, time_us: float, /) -> None:
        """You seldom need this: how much electricity a pad gets for each measurement. ``current_uA`` is 0 to 63
        millionths of an ampere; ``time_us`` is 0, 0.5, 1, 2, 4, 8, 16 or 32 microseconds. The pads find this by
        themselves, so it counts only after ``autoconfig(False)``.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            pads.autoconfig(False)
            pads.charge(20, 1)
            print(pads.charge())

        Global charge current 0..63 uA and time 0, 0.5, 1, 2, 4, 8, 16 or 32 us. This is what the
        electrodes run at while auto-configuration is off; with it on the chip's own search overrides
        it at every start."""
    @overload
    def autoconfig(self) -> Tuple[bool, bool, int, int, int]: ...
    @overload
    # units: vdd V
    def autoconfig(self, enable: bool, reconfig: Optional[bool] = None, vdd: Optional[float] = None) -> None:
        """You seldom need this: do the pads set themselves up for what is joined to them? They do at first. ``False``
        stops it, and then ``charge()`` counts. ``vdd`` is the voltage the sensor runs on, 1.71 to 3.6 V. With nothing
        in the brackets it gives the settings.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            on = pads.autoconfig()[0]
            print(on)  # True

        Auto-configuration of the charge per electrode at every start (``enable``) and
        re-configuration when an electrode drifts out of range (``reconfig``, follows ``enable``
        unless given). ``vdd`` (1.71..3.6 V) recomputes the USL / TL / LSL levels.
        ``autoconfig(False)`` = the ``charge()`` setting applies to every electrode and nothing
        changes it. The getter returns ``(enabled, reconfig, usl, tl, lsl)``."""
    def out_of_range(self) -> int:
        """Which pads could not set themselves up, in one number that adds up as in ``touched()``. 0 says that all are
        good. Look here when a pad with a long wire or a large piece of foil does not work.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            if pads.out_of_range() != 0:
                print("a pad has too much joined to it")

        Bitmask of channels that failed auto-configuration."""
    def overcurrent(self) -> bool:
        """``True`` when the sensor once took too much current since the program made it, or since
        ``clear_overcurrent()``. The board starts it again by itself. If it happens again, the sensor may be damaged.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            if pads.overcurrent():
                print("the sensor took too much current")

        An over-current fault has been seen since the object was opened or ``clear_overcurrent()``
        was called. The driver recovers from the fault by itself (clear, reset, reconfigure), so a
        fault would otherwise be invisible to a program that was not reading at that instant."""
    def clear_overcurrent(self) -> None:
        """Make ``overcurrent()`` say ``False`` again, until the next time. The sensor starts again with your
        settings.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            pads.clear_overcurrent()
            print(pads.overcurrent())  # False

        Forget a recorded over-current fault, so ``overcurrent()`` reads False until the next one."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            print(pads.age())

        Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Stop the touch pads and free their port. A program seldom needs this.

        Example::

            from evn import TouchArray

            pads = TouchArray(6)
            print(pads.pressed())
            pads.close()

        Put the MPR121 in stop mode and release the port. Idempotent; every other call then raises ``ValueError("touch array is closed")``."""


class GestureSensor:
    """A sensor on I2C port 1 to 16 that sees which way a hand waves over it: up, down, left or right. It also
    measures how near something is, and the colour of the light that falls on it.

    Example::

        from evn import GestureSensor

        hand = GestureSensor(7)
        print(hand.read_gesture())

    APDS-9960 gesture / proximity / colour sensor (an EVN Standard Peripheral) on I2C port 1..16.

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
        """Which way a hand has waved over the sensor since you last asked: ``'up'``, ``'down'``, ``'left'`` or
        ``'right'``, or ``None`` for no new wave. Up is from the bottom edge to the top edge, as you read the label.
        It does not wait.

        Example::

            from evn import GestureSensor, wait

            hand = GestureSensor(7)
            for i in range(100):
                way = hand.gesture()
                if way is not None:
                    print(way)
                wait(20)

        ``'up'``, ``'down'``, ``'left'``, ``'right'`` (each gesture once) or ``None``: the direction the
        hand moved with the module's label upright (``'up'`` = from the bottom edge toward the top edge)."""
    # units: timeout ms (1000 ms is 1 second)
    def read_gesture(self, timeout: Optional[int] = 5000) -> Optional[str]:
        """Wait for a wave over the sensor, then say which way it went: ``'up'``, ``'down'``, ``'left'`` or
        ``'right'``. It waits at most ``timeout`` milliseconds, 5000 if you do not say, and then gives ``None``. A
        wave that you have not asked about yet counts too.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print("wave now")
            way = hand.read_gesture(timeout=3000)
            if way == "left":
                print("to the left")

        The newest gesture that no call has returned yet, waiting up to ``timeout`` ms for one (``None`` keeps the 5000 ms default).
        A negative timeout raises ``ValueError("timeout must be >= 0 ms")``."""
    def gesture_detail(self) -> Tuple[Optional[str], Optional[str], Optional[str], int, int, int, bool]:
        """How the sensor worked out the last wave, for testing: the wave, its up or down, its left or right, how
        strong each of the two was, how many measurements it had, and ``True`` when some were lost. ``gesture()`` is
        what a program needs.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.gesture_detail())

        ``(gesture, up_down, left_right, ud_delta, lr_delta, datasets, overflow)``. The first
        three are the last named gesture's direction names, or ``None``; the other four are the last event's, which
        may be one with no direction (a hover)."""
    def proximity(self) -> int:
        """How near something is, from 0 to 255: bigger is nearer. It is not a distance in mm. The number stops
        changing while something stays close, because the sensor waits for the end of a wave. Switch the waves off, as
        here, and it goes on.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.engines(gesture=False)
            if hand.proximity() > 50:
                print("something is close")

        0..255, higher = closer. While an object is held still inside the gesture entry threshold the
        chip stays in gesture mode and this value (and the colour) stops updating until it moves away;
        ``age()`` grows and ``status()[4]`` is ``True``; use ``engines(gesture=False)`` to track a
        stationary object. With no reading taken yet (the object there from power-up) it raises
        ``OSError("... is in gesture mode ...")`` instead of a stale value."""
    def raw(self) -> Tuple[int, int, int, int]:
        """The newest colour measurement as the sensor counts it: (clear, red, green, blue). Clear is all the light.
        More light gives a bigger number: up to 1025 as the sensor starts, and more with a longer
        ``integration_time()``.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            clear, red, green, blue = hand.raw()
            print(clear)

        ``(clear, red, green, blue)`` counts (needs the colour engine)."""
    def rgb(self) -> Tuple[int, int, int]:
        """The red, the green and the blue, each from 0 to 255: how big a part it is of all the light. So they say
        which colour it is, and not how bright.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            red, green, blue = hand.rgb()
            if red > green and red > blue:
                print("mostly red")

        ``(r, g, b)`` 0..255, each channel relative to the clear channel (needs the colour engine)."""
    def hsv(self, normalized: bool = True) -> Color:
        """What the sensor sees as hue, saturation and value: ``.h`` is which colour (0 to 359 degrees), ``.s`` how
        strong it is (0 to 100 %) and ``.v`` how bright (0 to 100 %).

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.hsv())

        The reading as a ``Color`` (``.h`` 0..359, ``.s`` 0..100, ``.v`` 0..100), through the black /
        white calibration installed on this sensor when it has one (the port's stored record; the
        reading ``color()`` classifies), each channel as its % of full scale with none;
        ``normalized=False`` is the raw full-scale reading regardless (value = the strongest channel),
        as ``ColorSensor.hsv()``."""
    def color(self) -> Optional[Color]:
        """The colour that comes nearest to what the sensor sees, one of ``detectable_colors()``. Compare it with
        ``==``. Calibrate the sensor once first.

        Example::

            from evn import GestureSensor, Color

            hand = GestureSensor(7)
            if hand.color() == Color.RED:
                print("red")

        Nearest of ``detectable_colors()`` to the calibrated reading, or ``None`` when that set is
        empty. Call ``calibrate_black()`` and ``calibrate_white()`` once first (stored for the port)."""
    def color_match(self) -> Tuple[Optional[Color], float]:
        """The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.color_match())

        ``(color(), confidence)`` from one reading, as ``ColorSensor.color_match()``: the margin to the
        runner-up (1.0 on the colour, 0.0 halfway between two)."""
    def calibrate_black(self) -> None:
        """Take what the sensor sees now as black: cover it completely with your hand or something black. ``hsv()``
        and ``color()`` then count from there. The board keeps it for this port, after power-off too, so stop the
        motors first. Switch the waves off first, as here.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.engines(gesture=False)
            hand.calibrate_black()
            print(hand.black_reference())

        Take the current colour reading as the black, as ``ColorSensor.calibrate_black()``: stored for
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
        measured on an APDS-9960."""
    # units: target %; min_rate samples/s; flicker Hz
    def calibrate_white(self, auto: Union[None, bool, str] = None, *, target: Optional[float] = None, min_rate: float = 100,
                        flicker: int = 0) -> Optional[dict]:
        """Take what the sensor sees now as white: put white paper a few cm in front, in the light of the room, where
        it will read colours. ``hsv()`` and ``color()`` then use it. The board keeps it for this port, after power-off
        too, so stop the motors first. Switch the waves off first, as here.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.engines(gesture=False)
            hand.calibrate_white()
            print(hand.white_reference())

        Take the current colour reading of a white sheet a few cm in front, in the room light and not
        shading the module, as the white, as ``ColorSensor.calibrate_white()``: the white then reads
        ``s`` 0, ``v`` 100; stored for the port. ``engines(gesture=False)`` first; a stale reading is
        refused as for ``calibrate_black()``. ``auto`` meters first and stores the setting with the white,
        as ``ColorSensor.calibrate_white(auto=...)`` (in a dim room ``"gain"``: a longer integration)."""
    # units: target %; min_rate samples/s; flicker Hz
    def exposure(self, mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict:
        """Does the light suit the sensor? It gives the answer in named parts: ``"gain"``, ``"integration_time"`` in
        ms, ``"levels"`` (clear, red, green, blue, in % of the most that it can measure) and ``"saturated"``, which is
        ``True`` when the light is too bright. It changes nothing.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.exposure())

        The colour setting in force and the latest reading against it, as ``ColorSensor.exposure()``
        (``"gain"`` the colour gain 1, 4, 16 or 64; ``"levels"`` C, R, G, B)."""
    # units: target %; min_rate samples/s; flicker Hz
    def auto_exposure(self, mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0,
                      samples: int = 16) -> dict:
        """Set the sensor for the light that there is. Hold white paper a few cm in front, with the waves switched
        off. With ``"gain"`` the gain stays, and in a dim room it measures for longer; without it, it looks for the
        best gain. This ends with the program: ``store_exposure()`` keeps it.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.engines(gesture=False)
            hand.auto_exposure("gain")
            print(hand.integration_time())

        Meter the white in front and apply the colour gain / integration for this program, as
        ``ColorSensor.auto_exposure()``. Lit by the room, the white is often dim at one cycle: Gain
        priority (``"gain"``) lengthens the integration past 178 ms to bring it up."""
    @overload
    def store_exposure(self) -> None: ...
    @overload
    def store_exposure(self, forget: None, /) -> None:
        """Keep the colour gain and the ``integration_time()`` that are set now: every later program starts with them
        on this port, after power-off too. Stop the motors first. ``store_exposure(None)`` forgets them.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.gain(colour=16)
            hand.store_exposure()

        Store the colour gain and integration time in force as the port's default, as
        ``ColorSensor.store_exposure()``; ``store_exposure(None)`` forgets it."""
    def calibrate_gains(self, samples: int = 8) -> Tuple[float, ...]:
        """Measure how many times each gain really strengthens the light, and keep that for this port. Switch the
        waves off and cup a hand over the sensor, without touching it. You seldom need this: with it, white still
        reads as white after your program changes the gain.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.engines(gesture=False)
            print(hand.calibrate_gains())

        Measure the colour gain multipliers on a dark target (a hand cupped over the sensor, not pressed
        on it) and store them for the port, as ``ColorSensor.calibrate_gains()``."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black that ``calibrate_black()`` took: (clear, red, green, blue), as at gain 1, so smaller than in
        ``raw()``. ``None`` when there is none. ``black_reference(None)`` forgets it, on the board too.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            if hand.black_reference() is None:
                print("calibrate the black first")

        The black as ``(clear, red, green, blue)`` counts per 2.78 ms cycle at 1x gain, or ``None``;
        ``black_reference(None)`` clears it (and the stored one)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The white that ``calibrate_white()`` took: (clear, red, green, blue), as at gain 1, so smaller than in
        ``raw()``. ``None`` when there is none. ``white_reference(None)`` forgets it, on the board too.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            if hand.white_reference() is None:
                print("calibrate the white first")

        The white as ``(clear, red, green, blue)`` counts per 2.78 ms cycle at 1x gain, or ``None``;
        ``white_reference(None)`` clears it (and the stored one)."""
    def stored_calibration(self) -> dict:
        """What the board has kept for this port, each with its name. ``"calibrated"`` is ``True`` when there is a
        black or a white, ``"black"`` and ``"white"`` are the two, and ``"chip"`` is the kind of sensor that took
        them: a port keeps them for one sensor only. ``"error"`` says why the last one was not kept.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.stored_calibration())

        This port's stored colour calibration, the dict of ``evn.color_calibration(port)``: "chip" is whose
        record it is ('APDS9960', 'TCS34725', 'TCS3430', 'HiTechnic Color V2' / 'V1' or None), "black" / "white" are
        ``(C, R, G, B)`` per cycle at 1x gain - the TCS3430's ``(X, Y, Z)``, a HiTechnic record's ``(R, G, B)`` counts - or None."""
    def clear_calibration(self) -> bool:
        """Forget the black and the white of this port, and the gain settings kept with them. Stop the motors first.
        It gives ``True`` when the board has nothing of them left, and ``False`` when a motor still drives: then call
        ``stored_calibration()`` after it has stopped.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.clear_calibration())

        Forget the port's stored calibration (the stored exposure and gain steps too), then the one in
        force; ``False`` while a running motor keeps the clear back and this sensor's old record is still in
        flash, ``True`` when nothing of it
        is left in flash (also for a port with nothing stored, whatever another port waits for).
        ``RuntimeError`` (another calibration waits for the flash) changes nothing; ``OSError`` (the flash
        write failed) clears both all the same, and the next ``stored_calibration()`` retries the write."""
    @overload
    def detectable_colors(self) -> Sequence[Color]: ...
    @overload
    def detectable_colors(self, colors: Sequence[Color], /) -> None:
        """The colours that ``color()`` chooses from. With none given it shows them; give a list and it chooses from
        those alone.

        Example::

            from evn import GestureSensor, Color

            hand = GestureSensor(7)
            hand.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
            print(hand.color())

        The colours ``color()`` chooses from (default: red, yellow, green, blue, white, none); pass a sequence of ``Color`` to change them. Anything that is not a ``Color`` raises ``TypeError``."""
    def ambient(self) -> int:
        """How much light of the room reaches the sensor, from 0 to 100 %: 100 is the most that it can measure.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.ambient())

        Clear channel as a percentage of full scale."""
    @overload
    def engines(self) -> Tuple[bool, bool, bool]: ...
    @overload
    def engines(self, *, colour: Optional[bool] = None, proximity: Optional[bool] = None,
                gesture: Optional[bool] = None) -> None:
        """Switch the three jobs of the sensor on or off with ``True`` or ``False``: ``colour``, ``proximity`` and
        ``gesture`` (the waves). All three are on at the start. With nothing given it shows them, in that order.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.engines(gesture=False)
            print(hand.engines())

        ``None`` keeps the current state of that engine."""
    @overload
    def gain(self) -> Tuple[int, int, int]: ...
    @overload
    def gain(self, *, colour: Optional[int] = None, proximity: Optional[int] = None,
             gesture: Optional[int] = None) -> None:
        """How many times the sensor strengthens what it measures: 1, 4, 16 or 64 for ``colour``, and 1, 2, 4 or 8 for
        ``proximity`` and ``gesture``. With nothing given it shows the three, which are 4 each unless you stored
        another for the colour.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.gain(colour=16)  # for a dim room
            print(hand.raw())

        colour 1/4/16/64, proximity 1/2/4/8, gesture 1/2/4/8; ``None`` keeps the current value."""
    @overload
    def integration_time(self) -> float: ...
    @overload
    # units: ms ms
    def integration_time(self, ms: float, /) -> float:
        """How long one colour measurement takes, in milliseconds: 2.78 to 711.7, and 2.78 if you never stored
        another. Longer gives finer numbers, but fewer of them a second. It gives the time that is set, in steps of
        2.78.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.integration_time(100))

        Colour ADC integration 2.78..711.7 ms in 2.78 ms steps; returns the value actually set."""
    @overload
    def led(self) -> Tuple[float, float, int]: ...
    @overload
    # units: proximity mA; gesture mA; boost %
    def led(self, *, proximity: Optional[float] = None, gesture: Optional[float] = None,
            boost: Optional[int] = None) -> None:
        """How strongly the sensor shines the light that you cannot see: 100, 50, 25 or 12.5 mA for ``proximity`` and
        for ``gesture``, and ``boost`` makes both stronger, 100, 150, 200 or 300 %. More light sees a hand from
        further away. With nothing given it shows the three.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.led(proximity=50)
            print(hand.led())

        LED current 100/50/25/12.5 mA per engine, boost 100/150/200/300 %; ``None`` keeps the current
        value. The getter returns ``(proximity_mA, gesture_mA, boost_percent)``."""
    @overload
    def pulses(self) -> Tuple[Tuple[int, int], Tuple[int, int]]: ...
    @overload
    def pulses(self, *, proximity: Optional[Tuple[int, int]] = None,
               gesture: Optional[Tuple[int, int]] = None) -> None:
        """How many flashes of light the sensor sends for one measurement, 1 to 64, and how long each is: 4, 8, 16 or
        32 microseconds. Give both for ``proximity`` or for ``gesture``. More light sees further. You seldom need
        this.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.pulses(proximity=(16, 16))
            print(hand.pulses())

        ``(count, length_us)`` per engine; count 1..64, length 4/8/16/32 us."""
    @overload
    def gesture_config(self) -> Tuple[int, int, int, int, float, int, int]: ...
    @overload
    # units: wait ms
    def gesture_config(self, *, entry: Optional[int] = None, exit: Optional[int] = None,
                       fifo_threshold: Optional[int] = None, dimensions: Optional[int] = None,
                       wait: Optional[float] = None, exit_mask: Optional[int] = None,
                       exit_persistence: Optional[int] = None) -> None:
        """When a wave begins and ends: it begins when ``proximity()`` is above ``entry`` (30 as the sensor starts)
        and ends when what the sensor sees falls below ``exit`` (20), each from 0 to 255. The other settings are for
        testing. You seldom need this.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.gesture_config(entry=60)  # only hands that are nearer
            print(hand.gesture_config())

        entry / exit 0..255, fifo_threshold 1/4/8/16 datasets, dimensions 0..3,
        wait 0/2.8/5.6/8.4/14/22.4/30.8/39.2 ms, exit_mask 0..15, exit_persistence 1/2/4/7.
        ``None`` keeps the current value. The getter returns
        ``(entry, exit, fifo_threshold, dimensions, wait_ms, exit_mask, exit_persistence)``."""
    @overload
    def thresholds(self) -> Tuple[int, int, int, int, int, int]: ...
    @overload
    def thresholds(self, *, als: Optional[Tuple[int, int, int]] = None,
                   proximity: Optional[Tuple[int, int, int]] = None) -> None:
        """The chip's own alarm, for testing: a lowest number, a highest number and how many measurements in a row,
        for the light (``als``) or for ``proximity``. The alarm may never go off on this board, so use an ``if`` with
        ``proximity()`` instead.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.thresholds(proximity=(0, 50, 2))
            print(hand.thresholds())

        ``(low, high, persistence)`` per engine: ALS 0..65535 with persistence 0, 1, 2, 3, 5, 10 .. 60;
        proximity 0..255 with persistence 0..15. The getter returns the six values in one flat tuple."""
    def status(self) -> Tuple[bool, bool, bool, bool, bool]:
        """Five answers, each ``True`` or ``False``, for testing: the alarm for light, the alarm for nearness, too
        much light for the colours, too much light for the nearness, and is it watching a wave now?

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print("watching a wave:", hand.status()[4])

        ``(als_int, prox_int, als_saturated, prox_saturated, in_gesture)``; ``in_gesture`` is the
        chip's ``GCONF4.GMODE`` bit - ``True`` while the chip is decoding a gesture and its proximity
        and colour engines are suspended."""
    def clear_interrupts(self) -> None:
        """Make both alarms of ``thresholds()`` show ``False`` again in ``status()``, until the next time. You seldom
        need this.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.clear_interrupts()
            print(hand.status())

        Clear the latched ALS and proximity interrupts on the chip (``status()``). ``OSError`` while the sensor is unplugged."""
    @overload
    def offsets(self) -> Tuple[int, int, int, int, int, int]: ...
    @overload
    def offsets(self, prox_ur: int, prox_dl: int, g_up: int, g_down: int, g_left: int, g_right: int, /) -> None:
        """Six corrections for a sensor that sits behind a cover, where the cover throws some light back: two for
        nearness, four for the waves. 1 to 127 corrects one way, 129 to 255 the other, 0 not at all. With none given
        it shows them. You seldom need this.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.offsets(10, 10, 0, 0, 0, 0)
            print(hand.offsets())

        Six sign/magnitude bytes 0..255; any other number of arguments raises ``TypeError``."""
    @overload
    def photodiodes(self) -> Tuple[int, bool]: ...
    @overload
    def photodiodes(self, mask: Optional[int] = None, compensate: Optional[bool] = None) -> None:
        """Which of the four eyes of the sensor do not measure nearness: ``mask`` is 0 for none (as it starts), and 1,
        2, 4 or 8 for one of them, or their sum. ``compensate=True`` makes up for the missing ones. You seldom need
        this.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            hand.photodiodes(1, True)
            print(hand.photodiodes())

        Proximity diode masking: ``mask`` 0..15 (U D L R bits disable a diode), ``compensate``
        enables the chip's gain compensation. With neither given this is the getter, which returns
        ``(mask, compensate)``."""
    @overload
    def wait_time(self) -> float: ...
    @overload
    # units: ms ms
    def wait_time(self, ms: float, /) -> float:
        """A pause after each measurement of colour and nearness, in milliseconds: 0 (none, as the sensor starts) to
        8540. It gives the pause that is set. You seldom need this: it saves a little power, and new measurements come
        less often.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.wait_time(100))

        Pause between ALS / proximity cycles, 0..8540 ms (0 = off); returns the value actually set
        (the int ``0`` when off)."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds. It grows while something stays close above the sensor: it
        then waits for the end of a wave, and measures nothing else.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.age())

        Milliseconds since the cached reading was taken."""
    def id(self) -> int:
        """The number inside the chip that says which one it is: 171 or 168. You seldom need this: it is for checking
        a sensor that you do not know.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.id())

        0xAB, or 0xA8 on the alternate part the EVN module carries."""
    def close(self) -> None:
        """Let go of the sensor and free its port, so that another sensor can use the port.

        Example::

            from evn import GestureSensor

            hand = GestureSensor(7)
            print(hand.color())
            hand.close()

        Put the APDS-9960 to sleep and release the port. Idempotent; every other call then raises ``ValueError("gesture sensor is closed")``."""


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
        """The newest measurement as the sensor gives it, good or not: the distance in mm, the word of ``status()``,
        the sensor's own status number, how much light came back, how much other light there was, and how many of its
        light cells it used. It is for a test of the sensor; use ``distance()`` in your programs.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            print(front.raw())

        ``(range_mm, status_name, device_status, signal_rate_mcps, ambient_rate_mcps, spad_count)``."""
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
        """How long one measurement takes, in ms: 33 as the sensor starts, and you can choose 20 to 1000. Longer is
        more exact, but gives fewer measurements.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            front.timing_budget(200)  # slow and exact
            print(front.read())

        20..1000 ms per measurement (longer = more accurate). The getter is a float."""
    @overload
    def signal_rate_limit(self) -> float: ...
    @overload
    def signal_rate_limit(self, mcps: float, /) -> None:
        """How much light must come back before a distance counts, in million counts a second: 0.25 as the sensor
        starts, and you can choose 0 to 511.99. With a smaller number it sees farther, but gives more wrong distances.
        You seldom need this: ``profile()`` sets it for you.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            front.signal_rate_limit(0.1)
            print(front.read())

        0..511.99 MCPS (lower = longer range, more false readings)."""
    @overload
    def vcsel_periods(self) -> Tuple[int, int]: ...
    @overload
    def vcsel_periods(self, pre: int, final: int, /) -> None:
        """The time between the sensor's light pulses, in ticks of its own clock, for its two steps. The first takes
        12, 14, 16 or 18, the second 8, 10, 12 or 14; it starts at 14 and 10. Longer sees farther. You seldom need
        this: ``profile("long_range")`` sets it for you.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            front.vcsel_periods(18, 14)
            print(front.read())

        ``pre`` 12/14/16/18, ``final`` 8/10/12/14 PCLKs; one argument alone raises ``TypeError``."""
    @overload
    def inter_measurement(self) -> int: ...
    @overload
    # units: ms ms
    def inter_measurement(self, ms: int, /) -> None:
        """The time from the start of one measurement to the start of the next, in ms: 0 to 60000. 0, as the sensor
        starts, measures without a pause. With 100 it measures 10 times a second. You seldom need this.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            front.inter_measurement(100)  # 10 times a second
            print(front.read())

        Time from the start of one range to the start of the next, 0..60000 ms (0, or less than ``timing_budget()`` = back to back)."""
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
    def sample_time(self) -> int:
        """When the last distance that you read was measured, in microseconds on the clock of ``time.ticks_us()``. You
        need it only for ``pose.correct()``, which takes it as ``at=``. Read a distance first.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            print(front.distance())
            print(front.sample_time())

        The ``time.ticks_us()`` in the middle of the measurement behind the reading this object gave
        last (``distance()``, ``read()``, ``raw()``, ``status()``), for ``pose.correct(..., at=)``. Right
        within a few milliseconds. ``ValueError`` before the first reading."""
    def close(self) -> None:
        """Stop the sensor and free its port. A program seldom needs this.

        Example::

            from evn import DistanceSensor

            front = DistanceSensor(5)
            print(front.distance())
            front.close()

        Stop ranging (software standby) and release the port. Idempotent; every other call then raises ``ValueError("distance sensor is closed")``."""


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
    bias (about a degree per 5 s on one module, more on others): ``calibrate()`` once removes it.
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
    soft reset (a Run from the editor starts with one) keeps a running IMU that is on its default settings: the
    next ``IMU(port)`` takes it over at ``heading()`` 0. One that the last program re-configured, or that no program
    used through a whole run, starts again with the defaults.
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
        """Measure the sensor's own errors: about 2 seconds, with the robot still on a level floor. The board keeps
        the result for this port, so later programs start with it. It gives the same answer as ``calibration()``. With
        ``wait=False`` the program goes on at once: then ask ``calibration()`` until ``"busy"`` is ``False``, or
        nothing is kept.

        Example::

            from evn import IMU

            imu = IMU(8)
            print("keep still")
            imu.calibrate()
            print("done")

        About 2 s with the robot still on a level surface: measures the gyro bias, the
        accelerometer offsets and which sensor axis points up, stores them in flash for this port with
        the date and applies them at once (every later ``IMU(port)`` starts with them). On a running IMU
        the gyro bias the DMP had learnt under the old offsets is dropped with them, which should keep
        ``tilt()`` steady and bring ``ready()`` back within about a second of stillness (it used to swing
        ``tilt()`` by up to ~18 degrees and hold ``ready()`` False ~11 s; the board check is still to
        come). ``axes()`` follows: top
        from gravity, front kept where it still fits - check it. Returns ``calibration()``; raises
        ``RuntimeError("IMU calibration failed: ...")`` when it moved, read a steady turn or got too few samples, and
        for a two-pose run whose turn or slope does not fit. Off level it calibrates
        what it can - over 8 degrees the gyro and the up axis, over 30 the gyro alone - and says what
        it left out in ``warning``. ``wait=False``
        returns ``None`` at once; ``calibration()`` reports ``busy`` and finishes it. ``pose=1``, then
        turn the robot about half a turn on the same spot on its wheels, then ``pose=2``: the two-pose
        calibration, which leaves a sloped surface out (up to 20 degrees, reported as ``slope``) and
        stores only the sensor's and the mount's error."""
    def calibration(self) -> dict:
        """The calibration that the board keeps for this port, as a dictionary. ``"calibrated"`` is ``True`` when
        there is one, ``"busy"`` while ``calibrate(wait=False)`` still measures. ``"error"`` says why the last one
        failed, ``"warning"`` what it had to leave out.

        Example::

            from evn import IMU

            imu = IMU(8)
            if not imu.calibration()["calibrated"]:
                print("calibrate the sensor first")

        This port's stored calibration: ``{"port", "calibrated", "busy", "stored", "stamp" (seconds
        since 1970 UTC, 0 = the clock was not set), "gyro" (deg/s bias, sensor axes), "accel" (g error,
        sensor axes), "top", "front", "temperature", "error" (why the last calibration failed or was not
        stored, else None; a failed flash write's note goes once the retry at a later read writes it), "pending" (this port's change waits for the flash: a motor was driving; another port's
        waiting write does not count), "accel_calibrated", "tilt" (degrees
        off level the accelerometer was calibrated at, None when it was not), "warning" (what the last
        calibration left out, or a caution; else None), "two_pose", "slope" (degrees a two-pose
        calibration left out this session, else None), "waiting" (between pose=1 and pose=2)}``."""
    def find_front(self) -> str:
        """Find which way the sensor faces on the robot. Call ``calibrate()`` first, on a level floor. Then, when this
        waits, tip the robot nose down by 20 to 45 degrees and hold it still for 2 seconds. It gives the sensor's
        direction that points forward, such as ``'x'``, and the board keeps it with the calibration.

        Example::

            from evn import IMU

            imu = IMU(8)
            imu.calibrate()
            print("lift the back of the robot and hold it still")
            print(imu.find_front())

        Find the front axis from one nose-down tip (the front gravity cannot see on a level robot). Call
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
        """Give up a calibration that ``calibrate(wait=False)`` started. The sensor goes on with the one it had
        before.

        Example::

            from evn import IMU

            imu = IMU(8)
            imu.calibrate(wait=False)
            imu.cancel_calibration()

        Drop a calibration in progress (a ``wait=False`` run, or a first pose waiting for its turn);
        nothing is stored."""
    def clear_calibration(self) -> bool:
        """Forget the calibration of this port, on the board too. The robot must then stand still for longer before
        ``ready()``. ``True`` says that it is gone; ``False`` that the board still has to erase it, because a motor is
        running.

        Example::

            from evn import IMU

            imu = IMU(8)
            print(imu.clear_calibration())  # True

        Forget this port's calibration: back to the factory trim; ``axes()`` stays. ``True`` when
        nothing of it is left in flash (also for a port with nothing stored, or a record that never
        reached flash); ``False`` while a motor drives and the old record is still in flash, its clear
        waiting (the next ``calibration()`` writes it). ``RuntimeError`` when another calibration waits
        for the flash (a motor is driving): nothing changes, a calibration in progress goes on. ``OSError``
        when the flash write fails: cleared all the same, and the next ``calibration()`` retries the write."""
    def quaternion(self) -> Tuple[float, float, float, float]:
        """How the robot stands, as four numbers from -1 to 1: (w, x, y, z). You seldom need this: it is for programs
        that calculate in three dimensions. ``heading()`` and ``tilt()`` say the same in degrees.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            w, x, y, z = imu.quaternion()
            print(w, x, y, z)

        ``(w, x, y, z)``, unit (DMP mode only)."""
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
        ``IMU``). In raw mode without a stored calibration it keeps its value until the driver's own gyro
        bias has landed: about 2 s with the robot still and no motor driving (see ``ready()``), or a
        ``calibrate_gyro(n)``; with one it follows turns from the first reading. It needs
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
        """Which side of the robot is up now, as a ``Side``: ``Side.TOP`` when it stands on its wheels, ``Side.LEFT``
        when it lies on its right side.

        Example::

            from evn import IMU, Side, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            if imu.up() == Side.TOP:
                print("on its wheels")

        The ``Side`` that faces up (``Side.TOP`` when level)."""
    def stationary(self) -> bool:
        """``True`` when the robot has stood still for the last quarter of a second. ``settings()`` says what counts
        as still.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.stationary():
                wait(10)
            print("it stands still")

        True while angular velocity and acceleration vary less than the ``settings()`` thresholds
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
        (2.45-3.19 s measured), and without a stored calibration a program whose motor drives from
        start to end never reaches it in these modes (raw mode's ``heading()`` keeps its value meanwhile); ``calibrate_gyro(n)`` is the
        explicit way out. Its limit: a turn by hand or on a turntable that reads as still (a steady rate
        from before the average to after it, or speeding up very gently) becomes the bias - keep the robot
        still until ``ready()``. A ``reset_heading()`` once it is True holds. ``heading_confidence()`` says whether the heading can still creep after it.
        A vibrating surface (a running 3D printer on the same table) delays it: it waits for
        ``stationary()``, 250 ms of readings inside the ``settings()`` thresholds."""
    def heading_confidence(self) -> float:
        """How steady ``heading()`` is: 0 before ``ready()``, 0.5 when it may still creep a little, 1 when the sensor
        has measured its own error. For the best heading, keep the robot still until it is 1, for up to 30 seconds,
        then call ``reset_heading()``.

        Example::

            from evn import IMU, StopWatch, wait

            imu = IMU(8)
            watch = StopWatch()
            while imu.heading_confidence() < 1 and watch.time() < 30000:
                wait(10)
            imu.reset_heading()
            print(imu.heading_confidence())

        How far ``heading()`` can be trusted not to creep, read from the IMU's state: ``0`` not ``ready()``;
        ``0.5`` ``ready()``, but the gyro bias is not measured yet - the DMP has not calibrated its gyro, or raw mode
        runs on a stored calibration until its own average lands at the first rest (the heading may creep); ``1``
        calibrated.

        - ``0`` - not ``ready()`` yet: the heading may still move by degrees;
        - ``0.5`` - ``ready()``, but the gyro bias the heading builds on has not been measured on this module
          since it started: the DMP's own gyro calibration, which lands 8..25 s into stillness (about 14 s when
          measured), has not come yet. With a stored calibration (``calibrate()``) the heading can still creep by its
          temperature drift until then - a fraction of a degree (0.06..0.26 degrees over 25 s measured;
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
        """What counts as still, and a correction for turns. The first two numbers are how much a still robot's
        readings may change: 2 degrees a second, and 2500 mm a second each second, until you set them.
        ``heading_correction`` is what ``heading()`` really read after one full turn, in degrees: 360 until you set
        it.

        Example::

            from evn import IMU

            imu = IMU(8)
            imu.settings(heading_correction=362)
            print(imu.settings())

        ``angular_velocity_threshold`` deg/s (2), ``acceleration_threshold`` mm/s^2 (2500) for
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

        ``(pitch, roll)`` degrees, both from -180 to 180 (roll is ``atan2`` of two gravity
        components, so an upside-down module is distinguishable from a level one). DMP mode only."""
    def euler(self) -> Tuple[float, float, float]:
        """How the robot stands, as three angles in degrees: (yaw, pitch, roll). Yaw is ``heading()``, but only from
        -180 to 180: above 0 is to the right. Pitch is above 0 with the nose up, roll with the left side up.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            yaw, pitch, roll = imu.euler()
            print(yaw, pitch, roll)

        ``(yaw, pitch, roll)`` degrees; yaw is the heading wrapped into -180..180. DMP mode only."""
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
        """How hard the robot speeds up along three lines, without the Earth's pull: (forward, left, up), in mm/s².
        All three are near 0 while it stands still, and also while it drives straight on at one speed.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            forward, left, up = imu.linear_acceleration()
            print(forward)

        mm/s^2 with gravity removed (DMP mode only)."""
    def gravity(self) -> Tuple[float, float, float]:
        """Which way is up, seen from the robot: three numbers from -1 to 1, (forward, left, up). On a level floor
        they are 0, 0 and 1; with the nose straight up, 1, 0 and 0.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            forward, left, up = imu.gravity()
            print(up)  # about 1

        Unit vector in the body frame (DMP mode only)."""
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
        """The newest measurement as the sensor counts it: three numbers for the push and three for the turning, each
        along the robot's forward, left and up, as ``axes()`` says the sensor sits. They are for a test of the sensor;
        use ``acceleration()`` and ``angular_velocity()`` in your programs.

        Example::

            from evn import IMU

            imu = IMU(8)
            push, turning = imu.raw()
            print(push)
            print(turning)

        ``((ax, ay, az), (gx, gy, gz))`` counts."""
    def read(self) -> Union[Tuple[float, float, float], Tuple[Tuple[float, float, float], Tuple[float, float, float]]]:
        """Wait for a new measurement, then give how the robot stands, in degrees: (yaw, pitch, roll), as ``euler()``
        does. After ``dmp(False)`` it gives two groups of three instead: the push along three lines (1 is the Earth's
        pull) and the turning in degrees a second.

        Example::

            from evn import IMU, wait

            imu = IMU(8)
            while not imu.ready():
                wait(10)
            yaw, pitch, roll = imu.read()
            print(yaw, pitch, roll)

        Wait for the next sample: ``(yaw, pitch, roll)`` in DMP mode, ``((ax, ay, az) g,
        (gx, gy, gz) deg/s)`` in raw mode. The rate is the DMP rate (``sample_rate()``)."""
    def temperature(self) -> float:
        """How warm the sensor's chip is, in degrees Celsius. It warms itself a little, so this is not the temperature
        of the room.

        Example::

            from evn import IMU

            imu = IMU(8)
            print(imu.temperature())

        Die temperature in degrees Celsius."""
    def tap(self) -> Optional[Tuple[str, int]]:
        """Was the sensor tapped? It gives the direction, such as ``'z up'``, and 1 or 2 taps, or ``None`` when there
        was no new one. x is forward, y left and z up. Tap it firmly. Each tap is told once.

        Example::

            from evn import IMU, StopWatch, wait

            imu = IMU(8)
            watch = StopWatch()
            while watch.time() < 5000:  # for five seconds
                tap = imu.tap()
                if tap is not None:
                    print(tap)
                wait(10)

        ``(direction, count)`` of a tap not yet returned, e.g. ``('z up', 1)``; a firm tap is
        needed (250 mg/ms), and the DMP counts a double tap (``count`` 2) only when it reads both
        impulses in the same direction within 500 ms. Taps are in the body frame."""
    def screen_orientation(self) -> Optional[str]:
        """Which way round a screen on the sensor would be, as on a phone: ``'portrait'``, ``'landscape'``, ``'reverse
        portrait'`` or ``'reverse landscape'``. It tells each change once, and is ``None`` when nothing changed. You
        seldom need this on a robot: ``up()`` says which side is up.

        Example::

            from evn import IMU, StopWatch, wait

            imu = IMU(8)
            watch = StopWatch()
            while watch.time() < 5000:  # for five seconds
                way = imu.screen_orientation()
                if way is not None:
                    print(way)
                wait(10)

        ``'portrait'``, ``'landscape'``, ``'reverse portrait'`` or ``'reverse landscape'`` of an
        orientation change not yet returned, else ``None`` - each event is reported once, as ``tap()``
        does. **The DMP's own x/y**, which ``axes()`` does not remap (taps are remapped): the sensor's x and y
        for a module that started upright, its x and -y for one that started upside down, and for one that
        started on its side the frame turned up from that side (x up: -z and y; -x up: z and y; y up: x and -z;
        -y up: x and z)."""
    def calibrate_gyro(self, samples: int = 500, /) -> Optional[Tuple[int, int, int]]:
        """You seldom need this: only after ``dmp(False)``. With the robot still, it measures how much the sensor
        turns by mistake and takes that off from then on. ``samples`` is how many measurements it uses, 1 to 65535.
        Without ``dmp(False)`` the sensor does this by itself, and the answer is ``None``.

        Example::

            from evn import IMU

            imu = IMU(8)
            imu.dmp(False)
            print("keep still")
            print(imu.calibrate_gyro(500))

        Average ``samples`` (1..65535) still readings and subtract the bias; returns the bias in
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
        """The most that the sensor can measure: turning in degrees a second, and push in times the Earth's pull. It
        starts at 2000 and 2. ``dmp(False)`` makes them 2000 and 16, and only after it can you choose: 250, 500, 1000
        or 2000 for ``gyro``, and 2, 4, 8 or 16 for ``accel``. You seldom need this.

        Example::

            from evn import IMU

            imu = IMU(8)
            imu.dmp(False)
            imu.ranges(gyro=500, accel=4)
            print(imu.ranges())  # (500, 4)

        gyro 250/500/1000/2000 dps, accel 2/4/8/16 g (raw mode). In DMP mode anything but
        2000 dps / 2 g raises ``ValueError``; ``None`` keeps the current value."""
    @overload
    def filter(self) -> Tuple[int, int]: ...
    @overload
    # units: gyro Hz; accel Hz
    def filter(self, *, gyro: Optional[int] = None, accel: Optional[int] = None) -> None:
        """How much the sensor smooths its readings. It leaves out what shakes faster than this many times a second:
        184 at the start, and a smaller number is smoother but later. ``gyro`` takes 184, 92, 41, 20, 10 or 5;
        ``accel`` takes those and 460. You seldom need this.

        Example::

            from evn import IMU

            imu = IMU(8)
            imu.filter(gyro=92, accel=41)
            print(imu.filter())  # (92, 41)

        Digital low-pass: gyro 184/92/41/20/10/5 Hz, accel 460/184/92/41/20/10/5 Hz. The gyro's
        250 Hz and 3600 Hz settings are **not** offered (they switch the chip to its 8 kHz internal
        rate and break the DMP's time base). ``None`` keeps the current value."""
    @overload
    def sample_rate(self) -> int: ...
    @overload
    # units: hz Hz
    def sample_rate(self, hz: int, /) -> None:
        """How many times a second the sensor measures. It starts at 200 and takes 12 to 200. After ``dmp(False)`` it
        starts at 1000 and takes 4 to 1000; there a smaller number leaves the program more time. You seldom need to
        change it.

        Example::

            from evn import IMU

            imu = IMU(8)
            print(imu.sample_rate())  # 200

        DMP mode 12..200 Hz, raw mode 4..1000 Hz. In DMP mode the change is live: the orientation,
        ``heading()`` and ``ready()`` carry on. The DMP runs at 200 Hz divided by a whole number (200,
        100, 66.7, 50, 40, ... 12.5): another rate runs at the next of these up (150 at 200, 12 at 12.5),
        and ``sample_rate()`` returns the rate asked for. Raw mode asks the chip once a period, in turn with the
        other open devices (the DMP's readings go ahead of them, raw ones only while a ``Pose`` reads the
        IMU): at the default 1000 Hz a busy loop beside the IMU alone kept about 12-14 % of its speed
        (12.8 % measured on 0.2.59). A lower rate gives the time back."""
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
        """Which of the sensor's own directions point up and forward: ``'x'``, ``'-x'``, ``'y'`` and so on, as printed
        on the sensor. Set them with ``top=`` and ``front=`` when it is mounted upside down, on its side or turned
        round: ``heading()`` needs the right ``top``.

        Example::

            from evn import IMU

            imu = IMU(8)
            top, front = imu.axes()
            print("up:", top, "forward:", front)

        Which chip axes point up and forward (``'x'``, ``'y'``, ``'z'``, ``'-x'`` ...); ``None``
        keeps the current value, two equal axes raise ``ValueError``. On a module mounted upside down
        or on its side, ``top`` must name the face that is up: ``heading()``, a ``Pose`` and
        ``DriveBase.use_gyro(True)`` take the turn about it (see ``IMU``)."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import IMU

            imu = IMU(8)
            print(imu.age())

        Milliseconds since the sensor measured the cached reading (in DMP mode, when the chip produced
        the packet - after a busy moment the queued packets are read a little late and ``age()`` says so)."""
    def close(self) -> None:
        """Stop the motion sensor and free its port. The board keeps the calibration. A program seldom needs this.

        Example::

            from evn import IMU

            imu = IMU(8)
            print(imu.temperature())
            imu.close()

        Put the MPU-6500 to sleep and release the port. Idempotent; every other call then raises ``ValueError("IMU is closed")``.
        On an object a newer ``IMU(port)`` replaced it does nothing: the IMU is the newer object's."""
    # def _fifo(self) -> Tuple[int, int, int, int, int, int, int, bool]:
    #     Bench hook, not for programs: ``(fifo_resets, dmp_restarts, pkt_index, pkt_epoch, pkt_time_us,
    #     timestamp_us, dmp_up, attitude_ok)`` - the driver's FIFO resets (``dmp_restarts`` of them escalated to a DMP
    #     restart), and its packet time base: packets decoded, the epoch (bumped whenever packets were dropped), when
    #     the newest was produced and when it was read, on the board's microsecond clock; then the sensor axis the
    #     DMP started from as up (+-1 x, +-2 y, +-3 z: the sensor axis nearest up, 0 = not chosen yet) and whether its
    #     attitude gate is open (the orientation agreed with the accelerometer, or settled, since the DMP last
    #     started; ``ready()`` also needs it to agree at that moment unless ``gyro_cal=False``).
    # def _factory_offsets(self) -> None:
    #     Bench hook, not for programs: this object runs as an uncalibrated module from now on (the chip's
    #     factory trim, no gyro offset) until ``close()``; the port's stored calibration in flash is left alone
    #     and the next ``IMU()`` after ``close()`` applies it again (a take-over keeps the driver as it runs).
    # def _skew_offsets(self, x: float, y: float, z: float, /) -> None:
    #     Bench hook, not for programs: this object runs on the gyro offsets in force plus ``(x, y, z)`` deg/s in
    #     the sensor's own axes until ``close()`` (the DMP learns its gyro bias again, so ``heading_confidence()``
    #     drops and comes back); the port's stored calibration in flash is left alone and the next ``IMU()`` after
    #     ``close()`` applies it again (a take-over keeps the driver as it runs). ``ValueError`` without a stored calibration.


class MatrixLED:
    """A square of 8 by 8 small lights on I2C port 1 to 16. It shows a picture, a number, or a text one letter at a
    time. Rows count from the top and columns from the left, both from 0 to 7.

    Example::

        from evn import MatrixLED, Icon

        matrix = MatrixLED(9)
        matrix.icon(Icon.HAPPY)

    EVN 8x8 LED matrix (HT16K33, an EVN Standard Peripheral) on I2C port 1..16.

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
        """How bright the whole matrix is, from 1 to 16. It starts at 16, the brightest. With nothing in the brackets
        it gives the number now.

        Example::

            from evn import MatrixLED, Icon

            matrix = MatrixLED(9)
            matrix.icon(Icon.HEART)
            matrix.brightness(4)
            print(matrix.brightness())  # 4

        1..16."""
    @overload
    def blink(self) -> float: ...
    @overload
    # units: hz Hz
    def blink(self, hz: float, /) -> None:
        """Let the whole picture blink by itself: 2, 1 or 0.5 times a second. 0 ends it. With nothing in the brackets
        it gives the number that is set.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.icon(Icon.HEART)
            matrix.blink(2)
            wait(3000)
            matrix.blink(0)

        0 (off), 2, 1 or 0.5 Hz."""
    def on(self, enable: bool = True, /) -> None:
        """Switch the matrix on again after ``off()``. The picture comes back, with what you drew in the meantime.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.icon(Icon.HEART)
            matrix.off()
            wait(1000)
            matrix.on()

        Display enable (the chip's, not the frame)."""
    def off(self) -> None:
        """Make the matrix dark but keep its picture: ``on()`` shows it again. To wipe the picture, use ``clear()``.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.icon(Icon.HEART)
            wait(1000)
            matrix.off()

        Display off (the chip's enable; the frame is kept and ``on()`` shows it again)."""
    def clear(self) -> None:
        """Wipe the picture: every light goes off.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.icon(Icon.HEART)
            wait(1000)
            matrix.clear()

        Every pixel off."""
    def fill(self) -> None:
        """Light every light of the matrix.

        Example::

            from evn import MatrixLED, wait

            matrix = MatrixLED(9)
            matrix.fill()
            wait(1000)
            matrix.clear()

        Every pixel on."""
    def show(self) -> None:
        """Send the picture to the matrix now, and wait until it is there. You seldom need this: what you draw appears
        by itself, a moment later.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.pixel(3, 4)
            matrix.show()

        Push the frame to the chip now."""
    @overload
    def raw(self) -> bytes:
        """You seldom need this: the lights as the matrix's chip numbers them, 0 to 127, whichever edge is up.
        ``raw(5, True)`` lights number 5, ``raw()`` gives all of them as 16 bytes, and ``raw(frame)`` sets them all.
        For a light in a row and a column, use ``pixel()``.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.raw(5, True)
            print(len(matrix.raw()))  # 16

        The 16 display-RAM bytes."""
    @overload
    def raw(self, frame: bytes, /) -> None:
        """Write all 16 display-RAM bytes."""
    @overload
    def raw(self, led: int, on: bool, /) -> None:
        """Set one of the 128 LEDs (0..127) directly."""
    @overload
    def keys(self) -> bytes:
        """You seldom need this: the matrix's chip can also read push buttons, but the EVN matrix has none, so all 6
        bytes are 0. For a board with buttons, call ``keys(True)`` first, and ``keys()`` a moment later.

        Example::

            from evn import MatrixLED, wait

            matrix = MatrixLED(9)
            matrix.keys(True)
            wait(100)
            print(matrix.keys())

        The six key-scan bytes; ``ValueError("key scan is off: keys(True)")`` until ``keys(True)``,
        and after it until the first scan has completed."""
    @overload
    def keys(self, enable: bool, /) -> None:
        """Turn the chip's key scan on or off."""
    def pixel(self, row: int, column: int, brightness: Union[int, float, bool] = 100) -> None:
        """Light one light: ``row`` is 0 to 7 from the top, ``column`` 0 to 7 from the left. A ``brightness`` of 0
        switches it off. Every other number lights it fully: only the whole matrix can be dimmed, with
        ``brightness()``.

        Example::

            from evn import MatrixLED, wait

            matrix = MatrixLED(9)
            matrix.pixel(0, 7)  # the top right corner
            wait(1000)
            matrix.pixel(0, 7, 0)

        Pybricks order: row 0..7 from the top, column 0..7 from the left; 0 / 0.0 / False turns the
        pixel off (the chip has one global brightness, so any non-zero value lights it)."""
    def get(self, row: int, column: int, /) -> bool:
        """``True`` when the light in this row and column of your picture is on. Both count from 0 to 7, the row from
        the top and the column from the left.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.pixel(2, 5)
            print(matrix.get(2, 5))  # True
            print(matrix.get(5, 2))  # False

        True when the frame's pixel at ``row``, ``column`` (0..7) is on."""
    def hline(self, row: int, col0: int, col1: int, on: bool = True, /) -> None:
        """Draw a line across: in row ``row``, from column ``col0`` to column ``col1``, all from 0 to 7. ``False`` at
        the end switches those lights off.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.hline(3, 0, 7)  # row 3, from edge to edge

        Horizontal line on ``row`` from ``col0`` to ``col1`` (0..7); ``on=False`` erases."""
    def vline(self, column: int, row0: int, row1: int, on: bool = True, /) -> None:
        """Draw a line down: in column ``column``, from row ``row0`` to row ``row1``, all from 0 to 7. ``False`` at
        the end switches those lights off.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.vline(0, 2, 7)  # column 0, a bar 6 lights high

        Vertical line in ``column`` from ``row0`` to ``row1`` (0..7); ``on=False`` erases."""
    def rect(self, row0: int, col0: int, row1: int, col1: int, on: bool = True, /) -> None:
        """Light a filled rectangle, from the corner in row ``row0`` and column ``col0`` to the corner in row ``row1``
        and column ``col1``, all from 0 to 7. ``False`` at the end switches those lights off.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.rect(1, 1, 6, 6)
            matrix.rect(3, 3, 4, 4, False)  # a hole in the middle

        Filled rectangle."""
    def bitmap(self, rows: Union[bytes, Sequence[int], Sequence[Sequence[int]]], /) -> None:
        """Show your own picture: 8 rows from the top, each with 8 digits from the left. Write a row as ``0b`` and its
        digits: 1 is a light that is on, 0 one that is off.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.bitmap([0b00111100,
                           0b01000010,
                           0b10100101,
                           0b10000001,
                           0b10100101,
                           0b10011001,
                           0b01000010,
                           0b00111100])

        8 bytes, one per row, bit 7 = leftmost pixel (or 8 rows of 8 values, non-zero = on)."""
    def image(self, matrix: Union[bytes, Sequence[int], Sequence[Sequence[int]]], /) -> None:
        """Show your own picture. It does the same as ``bitmap()``: 8 rows from the top, each written as ``0b`` and 8
        digits, 1 for a light that is on.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            stripes = [0b11111111, 0b00000000] * 4
            matrix.image(stripes)

        Same as ``bitmap()`` (the Pybricks name)."""
    def icon(self, icon: bytes, /) -> None:
        """Show a picture from ``Icon``, such as a heart, a face or an arrow. It replaces what was there.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.icon(Icon.HEART)
            wait(1000)
            matrix.icon(Icon.ARROW_UP)

        Show an ``Icon`` member (or any 8-row bitmap)."""
    def char(self, char: str, /) -> None:
        """Show one letter, digit or sign. For a whole word, use ``text()``.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.char("A")

        One 8x8 glyph; a string that is not one character raises ``ValueError``."""
    def number(self, number: int, /) -> None:
        """Show a whole number from -99 to 99. Below 0 a small dash stands before one digit, and a single light at the
        left edge before two.

        Example::

            from evn import MatrixLED, wait

            matrix = MatrixLED(9)
            for number in range(3, -1, -1):
                matrix.number(number)
                wait(1000)

        -99..99 in 3x5 digits (a dash, or one pixel at the left edge, marks negative); outside that raises
        ``ValueError("number must be -99..99")``."""
    # units: on ms; off ms
    def text(self, text: str, on: int = 500, off: int = 50, *, wait: bool = True) -> None:
        """Show a text of up to 63 characters, one character at a time. Each is lit for ``on`` milliseconds (ms), with
        ``off`` ms of dark after it. The program waits for the end; with ``wait=False`` it goes on at once.

        Example::

            from evn import MatrixLED

            matrix = MatrixLED(9)
            matrix.text("GO")
            matrix.text("EVN", on=300, off=100)

        One character at a time, ``on`` ms lit then ``off`` ms blank, blank at the end;
        ``wait=False`` returns at once (``animating()`` tells when it is over). ``on`` below 1 ms
        raises ``ValueError("on must be >= 1 ms")``, a negative ``off`` raises ``ValueError``, and the
        text is limited to 63 characters."""
    # units: interval ms
    def animate(self, matrices: Sequence[Union[bytes, Sequence[int], Sequence[Sequence[int]]]], interval: int, /) -> None:
        """Show up to 32 pictures in turn, over and over, each for ``interval`` milliseconds (ms). The program goes on
        at once. The next thing you draw ends it, and so does ``stop()``.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.animate([Icon.HAPPY, Icon.SAD], 500)
            wait(3000)
            matrix.clear()

        Cycle 1..32 images forever, ``interval`` ms (>= 1) each, in the background; any drawing call
        ends it."""
    def animating(self) -> bool:
        """``True`` while ``animate()`` or a ``text()`` with ``wait=False`` is still running.

        Example::

            from evn import MatrixLED, wait

            matrix = MatrixLED(9)
            matrix.text("EVN", wait=False)
            while matrix.animating():
                wait(10)
            print("done")

        True while an ``animate()`` or ``text(wait=False)`` sequence is running."""
    def stop(self) -> None:
        """End ``animate()`` or a running ``text()``. The picture that shows at that moment stays.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.animate([Icon.HAPPY, Icon.SAD], 500)
            wait(3000)
            matrix.stop()

        End an animation or text sequence, leaving the frame as it is."""
    @overload
    def orientation(self) -> Union[int, Tuple[bool, bool, bool]]:
        """Say which edge of the matrix is up on your robot: ``Side.TOP``, ``Side.RIGHT``, ``Side.BOTTOM`` or
        ``Side.LEFT``. What you draw after it stands upright. With nothing in the brackets it gives the edge that is
        set.

        Example::

            from evn import MatrixLED, Icon, Side

            matrix = MatrixLED(9)
            matrix.orientation(Side.RIGHT)
            matrix.icon(Icon.HAPPY)

        The ``Side`` that is up, or ``(invert_x, invert_y, swap_xy)`` when the transform is not a
        rotation."""
    @overload
    def orientation(self, up: int, /) -> None:
        """``Side.TOP`` (as wired), ``RIGHT``, ``BOTTOM`` or ``LEFT``: which edge of the matrix is up.
        Any other ``Side`` raises ``ValueError``."""
    @overload
    def orientation(self, *, invert_x: bool = False, invert_y: bool = False, swap_xy: bool = False) -> None:
        """Mirrored mountings."""
    def close(self) -> None:
        """Switch the matrix off and free its port, so that another ``MatrixLED`` can use the port.

        Example::

            from evn import MatrixLED, Icon, wait

            matrix = MatrixLED(9)
            matrix.icon(Icon.HEART)
            wait(1000)
            matrix.close()

        Display and oscillator off (standby) and release the port. Idempotent; every other call then raises ``ValueError("MatrixLED is closed")``."""


class SevenSegmentLED:
    """Four large digits on I2C port 1 to 16, like those of a digital clock: for a number, a time or a short word. The
    places count from 0 at the left to 3 at the right.

    Example::

        from evn import SevenSegmentLED

        digits = SevenSegmentLED(14)
        digits.number(2027)

    EVN 4-digit seven-segment display (HT16K33, an EVN Standard Peripheral) on I2C port 1..16.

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
        """How bright all the digits are, from 1 to 16. They start at 16, the brightest. With nothing in the brackets
        it gives the number now.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.number(10)
            digits.brightness(4)

        1..16."""
    @overload
    def blink(self) -> float: ...
    @overload
    # units: hz Hz
    def blink(self, hz: float, /) -> None:
        """Let all the digits blink by themselves: 2, 1 or 0.5 times a second. 0 ends it. With nothing in the brackets
        it gives the number that is set.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.number(0)
            digits.blink(2)
            wait(3000)
            digits.blink(0)

        0 (off), 2, 1 or 0.5 Hz."""
    def on(self, enable: bool = True, /) -> None:
        """Switch the digits on again after ``off()``. What they showed comes back, with what you changed in the
        meantime.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.number(10)
            digits.off()
            wait(1000)
            digits.on()

        Display enable (the chip's, not the frame); ``on(False)`` is ``off()``."""
    def off(self) -> None:
        """Make the digits dark but keep what they show: ``on()`` shows it again. To wipe it, use ``clear()``.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.number(10)
            wait(1000)
            digits.off()

        Display off (the frame is kept and ``on()`` shows it again)."""
    def clear(self) -> None:
        """Wipe everything: the digits, the points and the colon go off.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.number(10)
            wait(1000)
            digits.clear()

        Every segment off."""
    def fill(self) -> None:
        """Light everything: all four digits as 8, the points and the colon.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.fill()
            wait(1000)
            digits.clear()

        Every segment on."""
    def show(self) -> None:
        """Send the digits to the display now, and wait until they are there. You seldom need this: what you change
        appears by itself, a moment later.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.number(10)
            digits.show()

        Push the frame to the chip now."""
    @overload
    def raw(self) -> bytes: ...
    @overload
    def raw(self, frame: bytes, /) -> None: ...
    @overload
    def raw(self, led: int, on: bool, /) -> None:
        """You seldom need this: the bars as the chip of the digits numbers them, 0 to 127. ``raw(5, True)`` lights
        number 5, ``raw()`` gives all of them as 16 bytes, and ``raw(frame)`` sets them all. For the bars of one
        digit, use ``segments()``.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.raw(5, True)
            print(digits.raw())

        Direct display RAM: no argument returns the 16 bytes, ``raw(frame)`` writes all 16, ``raw(led, on)`` sets one of the 128 LEDs (0..127)."""
    @overload
    def keys(self) -> bytes:
        """You seldom need this: the chip of the digits can also read push buttons, but the EVN display has none, so
        all 6 bytes are 0. For a board with buttons, call ``keys(True)`` first, and ``keys()`` a moment later.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.keys(True)
            wait(100)
            print(digits.keys())

        As ``MatrixLED.keys()``: ``ValueError("key scan is off: keys(True)")`` until ``keys(True)``
        and its first completed scan."""
    @overload
    def keys(self, enable: bool, /) -> None: ...
    def digit(self, position: int, value: int, /) -> None:
        """Show one digit, 0 to 9, at one place: ``position`` 0 is the left one and 3 the right one. The other places
        stay as they are.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.digit(0, 7)
            digits.digit(3, 2)

        ``position`` 0..3, ``value`` 0..9."""
    def char(self, position: int, letter: str, /) -> None:
        """Show one letter, digit, ``-`` or ``_`` at one place: ``position`` 0 is the left one and 3 the right one.
        The letters I, K, M, Q, S, V, W, X and Z have no shape here: they stop the program with an error.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.char(0, "P")
            digits.digit(3, 1)

        A character with a seven-segment glyph: a digit 0-9 or A B C D E F G H J L N O P R T U Y
        (upper or lower case, shown the same) - _ space; anything else raises ``ValueError``. Only the
        first character of ``letter`` is used."""
    def text(self, text: str, /) -> None:
        """Show up to 4 characters, from the left. A ``.`` lights the point of the character before it. The letters I,
        K, M, Q, S, V, W, X and Z have no shape here: they stop the program with an error.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.text("GO")
            wait(1000)
            digits.text("12.5")

        Up to 4 characters, left aligned; a ``'.'`` after a character lights its point."""
    def number(self, value: Union[int, float], /) -> None:
        """Show a number. A whole number from -999 to 9999 stands at the right. One with a point fills all four
        places: 12.5 shows as 12.50, and digits that do not fit are cut off, not rounded.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.number(42)
            wait(1000)
            digits.number(3.14159)  # shows 3.141

        A float with the point after the integer part (the EVN Arduino layout); an int goes to the
        integer layout. Outside -999..9999 an int raises ``ValueError("number must be -999..9999")``
        and NaN / infinity raise ``ValueError("number must be a finite value")``; a float outside the
        range still falls back to the documented layout (99999.0 shows 9999)."""
    def integer(self, value: int, /) -> None:
        """Show a whole number from -999 to 9999, at the right. ``number()`` does the same with a whole number, and
        takes one with a point too.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.integer(-42)

        -999..9999, right aligned."""
    def point(self, position: int, on: bool = True, /) -> None:
        """Light the point after one digit: ``position`` 0 is the left one and 3 the right one. ``False`` at the end
        switches it off. ``number()`` sets the points itself.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.integer(125)
            digits.point(2)  # shows 12.5

        Light (or with ``on=False`` clear) the decimal point of digit ``position`` 0..3."""
    def colon(self, on: bool = True, /) -> None:
        """Light the colon in the middle, for a time such as 12:34. ``False`` switches it off. Call it after
        ``number()``, which switches it off too.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.number(1234)
            digits.colon()  # shows 12:34

        Light (or with ``on=False`` clear) the colon."""
    def segments(self, position: int, mask: int, /) -> None:
        """Light the bars of one digit as you like, for a sign of your own. Add up their numbers: top 1, upper right
        2, lower right 4, bottom 8, lower left 16, upper left 32, middle 64, point 128. ``position`` is 0 (left) to 3.

        Example::

            from evn import SevenSegmentLED

            digits = SevenSegmentLED(14)
            digits.segments(0, 1 + 8 + 64)  # three bars across

        Raw segments: a..g = bits 0..6, point = bit 7 (0..255)."""
    def clear_position(self, position: int, clear_point: bool = True, /) -> None:
        """Wipe one digit and its point: ``position`` 0 is the left one and 3 the right one. With ``False`` at the end
        its point stays. The other digits stay as they are.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.number(1234)
            wait(1000)
            digits.clear_position(0)

        Blank digit ``position`` 0..3, and its decimal point unless ``clear_point=False``."""
    def close(self) -> None:
        """Switch the digits off and free their port, so that another ``SevenSegmentLED`` can use the port.

        Example::

            from evn import SevenSegmentLED, wait

            digits = SevenSegmentLED(14)
            digits.number(10)
            wait(1000)
            digits.close()

        Display and oscillator off (standby) and release the port. Idempotent; every other call then raises ``ValueError("SevenSegmentLED is closed")``."""


class Display:
    """A small screen on I2C port 1 to 16: 128 pixels wide and 64 high. It holds 8 rows of 16 characters, and it draws
    lines, boxes and circles too. The EVN sign shows until your program draws something.

    Example::

        from evn import Display

        screen = Display(11)
        screen.write(0, "Hello")

    EVN 128x64 OLED (SSD1306 / SSD1315, an EVN Standard Peripheral) on I2C port 1..16.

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
        """Write ``text``, or a number, on row ``row``: 0 is the top row and 7 the bottom one. It replaces the whole
        row, and 16 characters fit.

        Example::

            from evn import Display, battery

            screen = Display(11)
            screen.write(0, "Battery in mV:")
            screen.write(1, battery.voltage())

        A whole row 0..7 (padded to 16 characters); resets the row's label."""
    def label(self, row: int, text: object, /) -> None:
        """Write a name at the start of row ``row`` (0 to 7), such as "Angle: ". ``data()`` then writes its value
        after the name, as often as you like. ``write()`` on that row takes the label away.

        Example::

            from evn import Display

            screen = Display(11)
            screen.label(0, "Laps: ")
            for lap in range(1, 4):
                screen.data(0, lap)

        The row's prefix; ``data()`` writes after it."""
    def data(self, row: int, value: object, /) -> None:
        """Write a value after the label of row ``row`` (0 to 7), and wipe what was left of the old value. In a loop
        only the value changes, and the label stays. ``label()`` writes the label.

        Example::

            from evn import Display, Motor

            arm = Motor(3)
            screen = Display(11)
            screen.label(1, "Angle: ")
            arm.run_angle(200, 90)
            screen.data(1, arm.angle())

        Text after the label; the rest of the row is cleared."""
    def text(self, col: int, row: int, text: object, invert: bool = False) -> int:
        """Write ``text`` from column ``col`` (0 to 15) of row ``row`` (0 to 7), and leave the rest of the row as it
        is. With ``invert=True`` the letters are dark on a lit ground. It gives how many characters it wrote.

        Example::

            from evn import Display

            screen = Display(11)
            screen.text(0, 2, "Lap")
            screen.text(5, 2, 3, invert=True)

        Characters at a grid position (col 0..15, row 0..7), no padding; returns how many
        characters were written. ``invert`` may be given positionally or as a keyword. A character that the
        font does not have (°, é, an emoji) takes one cell and shows blank."""
    def clear(self) -> None:
        """Wipe the whole screen, its labels too. The next ``print()`` of the screen starts at the top left again.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Ready")
            wait(1000)
            screen.clear()

        Clear the frame and home the ``print()`` cursor."""
    def clear_row(self, row: int, /) -> None:
        """Wipe one row, 0 (the top) to 7, and its label. The other rows stay.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Score")
            screen.write(1, "Goal")
            wait(1000)
            screen.clear_row(1)

        Clear text row 0..7 and its label."""
    @overload
    def pixel(self, x: int, y: int, /) -> bool: ...
    @overload
    def pixel(self, x: int, y: int, on: bool, /) -> None:
        """Light one pixel with ``True``, or make it dark with ``False``. ``x`` is 0 to 127 from the left, ``y`` 0 to
        63 from the top. Without the last value it answers: ``True`` when that pixel is lit.

        Example::

            from evn import Display

            screen = Display(11)
            screen.pixel(64, 32, True)
            print(screen.pixel(64, 32))

        ``pixel(x, y)`` reads the frame's pixel (x 0..127, y 0..63); ``pixel(x, y, on)`` sets it."""
    def line(self, x0: int, y0: int, x1: int, y1: int, on: bool = True, /) -> None:
        """Draw a thin line from (``x0``, ``y0``) to (``x1``, ``y1``), in pixels: x is 0 to 127 from the left, y 0 to
        63 from the top. ``False`` at the end rubs the line out.

        Example::

            from evn import Display

            screen = Display(11)
            screen.line(0, 0, 127, 63)
            screen.line(0, 63, 127, 0)

        Every coordinate must be on the screen (x 0..127, y 0..63)."""
    def rect(self, x0: int, y0: int, x1: int, y1: int, on: bool = True, *, fill: bool = False) -> None:
        """Draw a rectangle from corner (``x0``, ``y0``) to corner (``x1``, ``y1``), in pixels: x is 0 to 127 from the
        left, y 0 to 63 from the top. ``fill=True`` fills it, and ``on=False`` rubs it out.

        Example::

            from evn import Display

            screen = Display(11)
            screen.rect(0, 0, 127, 63)
            screen.rect(20, 20, 60, 40, fill=True)

        Rectangle from ``(x0, y0)`` to ``(x1, y1)`` (on the screen: x 0..127, y 0..63); ``fill=True`` (keyword) fills it, ``on=False`` erases."""
    width: int
    """How wide the screen is: 128 pixels. ``x`` goes from 0 to 127.

    Example::

        from evn import Display

        screen = Display(11)
        middle = screen.width // 2
        screen.draw_circle(middle, 32, 20)

    128 (pixels)."""
    height: int
    """How high the screen is: 64 pixels. ``y`` goes from 0 at the top to 63 at the bottom.

    Example::

        from evn import Display

        screen = Display(11)
        middle = screen.height // 2
        screen.draw_circle(64, middle, 20)

    64 (pixels)."""
    def draw_pixel(self, x: int, y: int, color: Union[Color, bool] = True) -> None:
        """Light the pixel at ``x`` from the left and ``y`` from the top. ``color=False`` makes it dark. A place that
        is not on the screen is left out, without an error: ``pixel()`` stops the program there.

        Example::

            from evn import Display

            screen = Display(11)
            for x in range(0, 128, 4):
                screen.draw_pixel(x, 32)

        EV3 screen names: ``True`` (the default) or ``Color.BLACK`` (the EV3 ink) lights a pixel;
        ``Color.NONE`` (value 0) and any grey with value >= 50 (``Color.WHITE``, ``Color.GRAY``) erase, as does ``False``.
        Coordinates off the screen are clipped, not refused; an off-screen point draws nothing and
        keeps the EVN mark the display opened with."""
    def draw_line(self, x1: int, y1: int, x2: int, y2: int, width: int = 1, color: Union[Color, bool] = True) -> None:
        """Draw a line from (``x1``, ``y1``) to (``x2``, ``y2``), in pixels from the top left. ``width`` is how thick
        it is, 1 to 64 pixels. ``color=False`` rubs it out. What lies off the screen is left out.

        Example::

            from evn import Display

            screen = Display(11)
            screen.draw_line(10, 50, 117, 50, width=4)

        ``width`` 1..64."""
    def draw_box(self, x1: int, y1: int, x2: int, y2: int, r: int = 0, fill: bool = False,
                 color: Union[Color, bool] = True) -> None:
        """Draw a box from corner (``x1``, ``y1``) to corner (``x2``, ``y2``), in pixels from the top left of the
        screen. ``r`` makes the corners round, by that many pixels. ``fill=True`` fills the box, and ``color=False``
        rubs it out.

        Example::

            from evn import Display

            screen = Display(11)
            screen.draw_box(10, 10, 60, 40, r=5)
            screen.draw_box(70, 10, 120, 40, fill=True)

        Rectangle with corner radius ``r`` (>= 0)."""
    def draw_circle(self, x: int, y: int, r: int, fill: bool = False, color: Union[Color, bool] = True) -> None:
        """Draw a circle around (``x``, ``y``), in pixels from the top left. ``r`` is its radius, 0 to 255 pixels.
        ``fill=True`` fills it, and ``color=False`` rubs it out.

        Example::

            from evn import Display

            screen = Display(11)
            screen.draw_circle(64, 32, 30)
            screen.draw_circle(64, 32, 10, fill=True)

        ``r`` 0..255."""
    def draw_text(self, x: int, y: int, text: object, text_color: Union[Color, bool] = True,
                  background_color: Union[Color, bool, None] = None) -> None:
        """Write ``text`` at any pixel: the first letter's top left corner is at (``x``, ``y``). ``set_font()``
        chooses the size of the letters. For text in rows, ``write()`` is easier.

        Example::

            from evn import Display

            screen = Display(11)
            screen.draw_box(0, 0, 127, 63)
            screen.draw_text(44, 28, "Hello")

        Text at a pixel position in the font ``set_font()`` chose (8x8 by default, or the small
        4x6); ``background_color=None`` is transparent."""
    def set_font(self, font: str, /) -> None:
        """Choose the letters of ``draw_text()``: ``'normal'``, 8 pixels wide, or ``'small'``, 4 pixels wide, so that
        twice as many fit on a line. Everything else that writes, such as ``write()``, stays normal.

        Example::

            from evn import Display

            screen = Display(11)
            screen.set_font("small")
            screen.draw_text(0, 0, "Small letters: 32 fit on a line")

        The font of ``draw_text()``: ``'normal'`` (8x8, 8 pixels a character, the default) or
        ``'small'`` (the 4x6 Tom Thumb font, 4 pixels a character, 6 rows). ``write()``, ``label()``,
        ``data()``, ``text()``, ``print()`` and the mirror stay 8x8 on the 16x8 grid. Opening the
        display again, or a soft reset, puts ``'normal'`` back; the EVN mark stays until the next
        drawing call. Any other font raises ``ValueError``."""
    def print(self, *args: object, sep: str = " ", end: str = "\n") -> None:
        """Print on the screen as ``print()`` does on the computer: each call starts a new line. A long line goes on
        in the next row, and when the screen is full, everything moves up.

        Example::

            from evn import Display

            screen = Display(11)
            for number in range(1, 11):
                screen.print("Line", number)

        Like the builtin ``print()`` on the 16x8 text grid: wraps, scrolls up at the bottom;
        ``clear()`` homes the cursor."""
    @overload
    def mirror(self) -> bool: ...
    @overload
    def mirror(self, enable: bool, /) -> None:
        """``True`` shows everything that the program prints on the screen too, error messages included: useful when
        the robot drives without its cable. ``False`` ends it. With nothing in the brackets it tells whether it is on.

        Example::

            from evn import Display

            screen = Display(11)
            screen.mirror(True)
            print("You can read this on the robot")

        Copy the board's stdout - the REPL, every print(), tracebacks - to this display's console,
        with or without a USB host. One display at a time; ``mirror(False)``, ``close()`` or a soft
        reset (Ctrl-D) ends it. Each mirrored line costs a scroll of the frame, so a program that
        prints steadily keeps the panel busy. ``mirror(True)`` alone keeps the EVN mark, and so does
        mirrored output with nothing printable in it (a bare newline); the first mirrored printable
        character clears it. On this display ``mirror(True)`` ends ``ports()``."""
    @overload
    def ports(self) -> bool: ...
    @overload
    def ports(self, enable: bool, /) -> None:
        """``True`` turns the screen into a map of the 16 I2C ports: a number in a lit box has something plugged in,
        with its name or its newest measurement beside it. Use it to find a loose cable or a wrong port. ``False``
        ends it. With nothing in the brackets it tells whether the map is on.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.ports(True)
            wait(10000)
            screen.ports(False)

        Show the state of the 16 I2C ports on this display, in a small 4x6 font: ports 1-8 down the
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
    # def _cells(self) -> Tuple[Tuple[bool, str], ...]:
    #     Bench hook: ``(boxed, text)`` for ports 1..16, what the port map draws for each now.
    @overload
    def frame(self) -> bytes: ...
    @overload
    def frame(self, data: bytes, /) -> None:
        """You seldom need this: the whole picture at once, as 1024 bytes. With nothing in the brackets it gives the
        picture, and with a picture it shows that one. So a program can keep a picture and put it back.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Menu")
            menu = screen.frame()
            screen.clear()
            wait(1000)
            screen.frame(menu)

        The page-major frame buffer; exactly 1024 bytes."""
    def splash(self) -> None:
        """Show the EVN sign again, as when the program made the screen. The next thing you draw wipes it.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "The end")
            wait(1000)
            screen.splash()

        Show the EVN mark again, as when the display was opened; the next drawing call clears it."""
    def show(self) -> None:
        """Send the picture to the screen now, and wait until it is there. You seldom need this: what you draw appears
        by itself, a moment later.

        Example::

            from evn import Display

            screen = Display(11)
            screen.write(0, "Start")
            screen.show()

        Push every pending change now and wait for it (about 30 ms for a whole new picture). While
        an ``IMU`` or a ``Compass`` runs, their reads go between the picture's 16 chunks, so the IMU is
        never left a whole picture behind; the picture then takes a few ms longer."""
    @overload
    def contrast(self) -> int: ...
    @overload
    def contrast(self, value: int, /) -> None:
        """How bright the lit pixels are, from 1 to 255. It starts at 207. With nothing in the brackets it gives the
        number now.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Hello")
            wait(1000)
            screen.contrast(20)

        1..255."""
    @overload
    def flip(self) -> bool: ...
    @overload
    def flip(self, enable: bool, /) -> None:
        """``True`` turns the picture upside down, for a screen that is mounted the other way up. ``False`` turns it
        back. With nothing in the brackets it tells which one it is.

        Example::

            from evn import Display

            screen = Display(11)
            screen.flip(True)
            screen.write(0, "Upside down")

        Rotate the panel 180 degrees. The frame is repainted (the segment re-map only affects
        data written after it, SSD1306 10.1.8): about 30 ms with ``show()``."""
    @overload
    def invert(self) -> bool: ...
    @overload
    def invert(self, enable: bool, /) -> None:
        """``True`` swaps light and dark on the whole screen: dark letters on a lit ground. ``False`` swaps them back.
        With nothing in the brackets it tells which one it is.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Look here")
            screen.invert(True)
            wait(500)
            screen.invert(False)

        Inverted panel (``True``: unlit pixels light and lit ones go dark) or normal (``False``, default); the frame is untouched."""
    def on(self, enable: bool = True, /) -> None:
        """Switch the screen on again after ``off()``. The picture comes back, with what you drew in the meantime.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Hello")
            screen.off()
            wait(1000)
            screen.on()

        Panel on (``on(False)`` is ``off()``); the frame is kept."""
    def off(self) -> None:
        """Make the screen dark but keep its picture: ``on()`` shows it again. To wipe the picture, use ``clear()``.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Hello")
            wait(1000)
            screen.off()

        Panel off (sleep); the frame is kept and ``on()`` shows it again."""
    def scroll(self, left: bool = False, rows: Optional[Tuple[int, int]] = None, speed: int = 0,
               vertical: int = 0) -> None:
        """Let the picture slide to the right, round and round, or to the left with ``left=True``. ``rows=(0, 1)``
        moves only rows 0 to 1. ``speed`` is a code from 0 to 7, not a rate: try which one you like. The next thing
        you draw ends it.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Hello")
            screen.scroll(rows=(0, 1))
            wait(3000)
            screen.scroll_stop()

        Hardware scroll: ``rows`` ``(first, last)`` of 0..7 ascending (``None`` = the whole screen),
        ``speed`` 0..7 (a frame-interval code), ``vertical`` -63..63. While it runs the frame is not
        written to the panel; the next drawing call stops it and repaints."""
    def scroll_stop(self) -> None:
        """End ``scroll()``. The picture goes back to its place.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Hello")
            screen.scroll(left=True)
            wait(3000)
            screen.scroll_stop()

        Stop a hardware ``scroll()``; the picture is drawn again by itself."""
    def fade(self, mode: str, interval: int = 0, /) -> None:
        """Let the screen itself dim the picture: ``'fade'`` until it is dark, ``'blink'`` down and up again and
        again. ``'off'`` ends it. ``interval`` is how slowly, a code from 0 to 15: 15 is the slowest.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Look here")
            screen.fade("blink")
            wait(5000)
            screen.fade("off")

        ``'off'``, ``'fade'`` or ``'blink'`` with the frame-interval code 0..15."""
    def zoom(self, enable: bool = True, /) -> None:
        """Show everything twice as high, so that only half of the picture fits. ``False`` ends it.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(2, "Goal")
            screen.zoom()
            wait(2000)
            screen.zoom(False)

        The panel's zoom-in mode (SSD1306 command 0xD6): each row shown twice as tall; ``zoom(False)`` ends it."""
    def all_on(self, enable: bool = True, /) -> None:
        """Light every pixel, to see whether one is broken. ``False`` shows your picture again.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Hello")
            screen.all_on()
            wait(2000)
            screen.all_on(False)

        Light every pixel (the panel's entire-display-on command; the frame is untouched)."""
    def command(self, data: bytes, /) -> None:
        """You seldom need this: it sends 1 to 32 bytes straight to the chip of the screen, for a setting that has no
        name here. The chip's datasheet lists them.

        Example::

            from evn import Display

            screen = Display(11)
            screen.command(bytes([0xA7]))  # light and dark swapped

        Raw command bytes (1..32) for anything not wrapped."""
    def close(self) -> None:
        """Switch the screen off and free its port, so that another ``Display`` can use the port.

        Example::

            from evn import Display, wait

            screen = Display(11)
            screen.write(0, "Bye")
            wait(1000)
            screen.close()

        Panel off and release the port (a ``mirror()`` or ``ports()`` on this display ends). Idempotent; every other call then raises ``ValueError("Display is closed")``."""


class RGBLED:
    """A row of colour lights on servo port 1 to 4: 8 on the EVN module, or give ``count``, up to 64. Each light can
    have its own colour, and they count from 0. While the lights use a servo port, no servo can.

    Example::

        from evn import RGBLED, Color, wait

        lights = RGBLED(2)
        lights.on(Color.GREEN)
        wait(1000)
        lights.off()

    WS2812B strip / EVN RGB LED module on servo port 1..4 (an EVN Standard Peripheral).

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
        """Give one light its colour: a ``Color``, or how much red, green and blue, each from 0 to 255. ``led`` counts
        from 0, so the last of 8 lights is 7.

        Example::

            from evn import RGBLED, Color

            lights = RGBLED(2)
            lights.set(0, Color.RED)
            lights.set(7, 0, 255, 0)  # green

        Colour of LED ``led`` (0..count-1): ``r, g, b`` 0..255, an ``(r, g, b)`` tuple or a ``Color``. The strip is updated at the next poll (about a millisecond), or at once by ``show()``."""
    @overload
    def fill(self, r: int, g: int, b: int, /) -> None: ...
    @overload
    def fill(self, color: Union[Color, Tuple[int, int, int]], /) -> None:
        """Give every light the same colour: a ``Color``, or how much red, green and blue, each from 0 to 255.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.fill(Color.YELLOW)
            wait(1000)
            lights.fill(0, 0, 255)  # blue

        Every LED the same colour: ``r, g, b`` 0..255, an ``(r, g, b)`` tuple or a ``Color``."""
    @overload
    def range(self, first: int, last: int, r: int, g: int, b: int, /) -> None: ...
    @overload
    def range(self, first: int, last: int, color: Union[Color, Tuple[int, int, int]], /) -> None:
        """Give the lights ``first`` to ``last`` the same colour, both of them included: a ``Color``, or how much red,
        green and blue, each from 0 to 255. The other lights stay as they are.

        Example::

            from evn import RGBLED, Color

            lights = RGBLED(2)
            lights.range(0, 3, Color.RED)
            lights.range(4, 7, Color.GREEN)

        LEDs ``first`` to ``last`` (inclusive) the same colour: ``r, g, b``, an ``(r, g, b)`` tuple or a ``Color``."""
    def clear(self) -> None:
        """Switch every light off: it does the same as ``off()``.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.fill(Color.RED)
            wait(1000)
            lights.clear()

        Every LED off."""
    def get(self, led: int, /) -> Tuple[int, int, int]:
        """The colour that one light was given, as (red, green, blue), each from 0 to 255. ``brightness()`` does not
        change these numbers. ``led`` counts from 0.

        Example::

            from evn import RGBLED

            lights = RGBLED(2)
            lights.set(0, 255, 0, 0)
            print(lights.get(0))  # (255, 0, 0)

        The stored ``(r, g, b)`` of LED ``led`` (before ``brightness()`` scaling)."""
    @overload
    def brightness(self) -> int: ...
    @overload
    def brightness(self, value: int, /) -> None:
        """How bright all the lights are, from 0 (dark) to 255. They start at 255, which is very bright: 40 is plenty
        in a room. With nothing in the brackets it gives the number now.

        Example::

            from evn import RGBLED, Color

            lights = RGBLED(2)
            lights.brightness(40)
            lights.on(Color.WHITE)
            print(lights.brightness())  # 40

        Global scale 0..255 (the stored colours keep their full values)."""
    @overload
    def count(self) -> int: ...
    @overload
    def count(self, n: int, /) -> None:
        """How many lights there are, from 1 to 64. Give the number for a longer or shorter strip than the 8 lights of
        the EVN module, here or as ``RGBLED(2, count=30)``.

        Example::

            from evn import RGBLED

            lights = RGBLED(2)
            print(lights.count())  # 8

        1..64. Growing the count turns the newly exposed LEDs off until they are set; LEDs beyond a
        smaller count are no longer sent, so they keep showing their last colour (turn them off first).
        ``close()`` blacks out only ``count()`` LEDs."""
    @overload
    def invert(self) -> bool: ...
    @overload
    def invert(self, enable: bool, /) -> None:
        """``True`` counts the lights from the other end, for a module that is mounted the other way round: light 0 is
        then the one farthest from the plug. With nothing in the brackets it tells which one it is.

        Example::

            from evn import RGBLED, Color

            lights = RGBLED(2)
            lights.invert(True)
            lights.set(0, Color.RED)

        ``True`` numbers the LEDs from the far end (a module mounted the other way round)."""
    def show(self) -> None:
        """Send the colours to the lights now. You seldom need this: what you change appears by itself, about a
        millisecond (ms) later.

        Example::

            from evn import RGBLED, Color

            lights = RGBLED(2)
            lights.set(3, Color.RED)
            lights.show()

        Start the transfer now instead of at the next poll, when a colour or the brightness changed. It waits
        only for a frame still going out (at most 20 ms, else ``OSError(ETIMEDOUT)``) and returns once the transfer has started; the strip
        has the frame 30 us per LED + 340 us later."""
    # units: h deg; s %; v %
    def hsv(self, h: int, s: int, v: int, /) -> Tuple[int, int, int]:
        """Work out the red, green and blue of a colour, each from 0 to 255. ``h`` is its place on the colour wheel in
        degrees: 0 is red, 120 green, 240 blue. ``s`` is how strong and ``v`` how bright it is, both 0 to 100 %. It
        changes no light.

        Example::

            from evn import RGBLED

            lights = RGBLED(2)
            for led in range(8):
                red, green, blue = lights.hsv(led * 45, 100, 50)
                lights.set(led, red, green, blue)  # a rainbow

        h (wrapped into 0..359), s and v 0..100 -> ``(r, g, b)``."""
    def on(self, color: Union[Color, Tuple[int, int, int], Sequence[Union[Color, Tuple[int, int, int], None]], None], /) -> None:
        """Give every light this colour. With a list, each light gets its own, from light 0 on; ``None`` in the list
        leaves that light dark, and lights after the end of the list stay as they are. ``on(None)`` switches them all
        off.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.on(Color.BLUE)
            wait(1000)
            lights.on([Color.RED, None, Color.GREEN])

        Every LED the colour (Pybricks ``hub.light.on``), or a list with one colour per LED
        (``ColorLightMatrix``); ``None`` turns the strip off."""
    def off(self) -> None:
        """Switch every light off. It also ends ``blink()`` and ``animate()``.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.on(Color.RED)
            wait(1000)
            lights.off()

        Every LED off (ends a pattern)."""
    def blink(self, color: Union[Color, Tuple[int, int, int]], durations: Sequence[int], /) -> None:
        """Let all the lights blink in one colour, over and over, while the program goes on. The list says for how
        many milliseconds (ms) they are on, then off: ``[500, 500]``, or ``[200, 200, 200, 800]`` for a double blink.
        The next colour you set ends it.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.blink(Color.YELLOW, [500, 500])
            wait(4000)
            lights.off()

        On / off for ``[on1, off1, on2, off2, ...]`` ms, forever, in the background. 2..16 entries,
        an even number of them, each at least 2 ms (the pattern is stepped by the 1 kHz poll)."""
    # units: interval ms
    def animate(self, colors: Sequence[Union[Color, Tuple[int, int, int], None]], interval: int, /) -> None:
        """Show up to 16 colours in turn on all the lights, over and over, each for ``interval`` milliseconds (ms).
        The program goes on at once. The next colour you set ends it.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.animate([Color.RED, Color.GREEN, Color.BLUE], 500)
            wait(4000)
            lights.off()

        The colours one after another for ``interval`` ms each (at least 2 ms), forever, in the
        background. 1..16 colours."""
    def pattern(self) -> Optional[str]:
        """What the lights do by themselves now: ``'blink'``, ``'animate'``, or ``None`` when neither is running.

        Example::

            from evn import RGBLED, Color

            lights = RGBLED(2)
            lights.blink(Color.RED, [500, 500])
            print(lights.pattern())
            lights.off()

        ``'blink'``, ``'animate'`` or ``None``."""
    def stop(self) -> None:
        """End ``blink()`` or ``animate()``. The lights stay as they are at that moment, on or off.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.animate([Color.RED, Color.BLUE], 500)
            wait(3000)
            lights.stop()

        End the pattern, keeping the current colours."""
    def close(self) -> None:
        """Switch the lights off and free their servo port, so that a ``Servo`` or another ``RGBLED`` can use the
        port.

        Example::

            from evn import RGBLED, Color, wait

            lights = RGBLED(2)
            lights.on(Color.BLUE)
            wait(1000)
            lights.close()

        Push a black frame and hand the servo channel back (the strip is dark about a millisecond later). Idempotent; every other call then raises ``ValueError("RGBLED is closed")``, even after a new ``RGBLED(n)`` has opened the same port, and a second ``close()`` never touches the new object's strip."""


class Bluetooth:
    """The EVN Bluetooth module on serial port 1 or 2. Once a computer, or another robot's module, has connected to
    it, the two send each other text without a cable.

    Example::

        from evn import Bluetooth

        phone = Bluetooth(2)
        phone.write(b"hello\\n")
        print(phone.readline())

    EVN Bluetooth module (HC-05, an EVN Standard Peripheral) on Serial 1 or 2.

    Hold the module's button while powering the board to program it: the constructor then applies
    ``baud``, ``name`` and ``mode`` (``'remote'`` or ``'host'`` bound to ``addr``), reboots the
    module and switches to ``baud``. Otherwise it just opens the port at ``baud``; ``configured()``
    tells which happened. Default 230400 = the highest baud the module sustains (measured 2026-09-17).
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
        """``port`` is the serial port, 1 or 2: often all that you need. ``baud`` always counts: the speed that the
        module was set to, 230400 without it. These count only when you hold the module's button while you switch the
        board on: ``name`` is what a computer sees, ``mode`` ``'remote'`` (it waits) or ``'host'`` (it connects to
        ``addr``).

        ``addr`` counts only with ``mode='host'``. ``None`` means not given. ``baud=None``: 230400, or the port's own baud when the module already carries the
        REPL. When the module is programmed (its button held), ``name=None`` writes "EVN Bluetooth" and ``mode=None``
        writes ``'remote'`` (the name and role are always written, so a module renamed before is renamed back);
        ``addr=None`` sends no binding (a module keeps the address it was bound to). In data mode none of them is sent. ``rxbuf``: ``None`` or up to 255 is the port's
        255-byte receive buffer (about 11 ms of data at 230400 baud); 256..16384 a buffer of that many bytes on the
        heap, freed by ``close()`` (``MemoryError`` when the heap has no room, ``ValueError`` above 16384)."""
    def write(self, data: bytes, /) -> int:
        """Send bytes to the other side: a text with ``b`` before its quotes. End a line with ``\\n``, so that the
        other side knows where it stops. With nobody connected they are lost. It gives how many bytes it sent.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            phone.write(b"hello\\n")
            phone.write(b"%d degrees\\n" % 90)

        Queues every byte (never lossy): returns ``len(data)``; waits only while the port's 1 KiB transmit
        queue is full. Keep the module at 230400 or below so a large single write is not lost inside the
        module. ``OSError(EIO)`` if the module leaves data mode meanwhile."""
    # units: timeout ms (1000 ms is 1 second)
    def read(self, n: int = -1, timeout: Optional[int] = 0) -> bytes:
        """Give what has come in, as bytes: all of it, or at most ``n`` bytes. It does not wait, and gives ``b""``
        when nothing came. With a ``timeout`` it waits up to that many milliseconds (ms) for ``n`` bytes, and ``None``
        waits as long as it takes.

        Example::

            from evn import Bluetooth, wait

            phone = Bluetooth(2)
            wait(2000)
            print(phone.read())
            print(phone.read(1, timeout=3000))

        Up to ``n`` bytes (all buffered when -1). ``timeout=0`` returns at once, ``None`` waits for ``n``
        bytes (at least one when -1), a value in ms waits at most that long and returns what arrived. ``n`` may
        be larger than the receive buffer (255 bytes, or ``rxbuf``) when the call waits: the bytes are taken out
        of the buffer as they arrive. Ctrl-C during the wait loses the bytes taken so far. A negative timeout
        raises ``ValueError("timeout must be >= 0 ms or None")``."""
    # units: timeout ms (1000 ms is 1 second)
    def readline(self, timeout: int = 5000) -> Optional[bytes]:
        """Wait for the next line from the other side and give it as bytes, without its line end. ``None`` means that
        no whole line came within ``timeout`` milliseconds (ms): 5000 when you name none. With ``timeout=0`` it does
        not wait.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            line = phone.readline(timeout=10000)
            if line is not None:
                print("got", line.decode())

        The next line, without its trailing ``b"\\n"`` and without a ``b"\\r"`` in front of it, or
        ``None`` on timeout (or if the module leaves data mode). Only the line leaves the receive
        buffer, so whatever arrived behind it is still there for ``read()``. ``timeout=0`` returns a
        line only if one is already complete and never waits; a negative timeout raises
        ``ValueError("timeout must be >= 0 ms")``. A line longer than the receive buffer (255 bytes, or
        ``rxbuf``) never completes: this times out and ``overflow()`` counts what was dropped."""
    def read_all(self) -> bytes:
        """Give everything that has come in, as bytes, without waiting: ``b""`` when nothing came.

        Example::

            from evn import Bluetooth, wait

            phone = Bluetooth(2)
            wait(2000)
            print(phone.read_all())

        Everything buffered, at once."""
    def any(self) -> int:
        """How many bytes have come in that your program has not read yet. 0 means that there is nothing to read.

        Example::

            from evn import Bluetooth, wait

            phone = Bluetooth(2)
            wait(2000)
            if phone.any() > 0:
                print(phone.read())

        Bytes buffered."""
    def waiting(self) -> int:
        """How many bytes have come in that your program has not read yet: it does the same as ``any()``.

        Example::

            from evn import Bluetooth, wait

            phone = Bluetooth(2)
            wait(2000)
            print(phone.waiting())

        Bytes buffered (the Pybricks ``UARTDevice`` name of ``any()``)."""
    def overflow(self) -> int:
        """How many bytes were lost since you last asked, because your program did not read them soon enough. 0 is
        good. If it is more, read more often, or make more room with ``Bluetooth(2, rxbuf=1024)``.

        Example::

            from evn import Bluetooth, wait

            phone = Bluetooth(2)
            wait(5000)
            print(phone.read())
            print("lost:", phone.overflow())

        Bytes the port's receive ring (255 bytes, or ``rxbuf``) had to drop since the last call because the program
        read too slowly. Read and clear: zero means none was dropped for that reason."""
    def clear(self) -> None:
        """Throw away everything that has come in and was not read yet, so that the next ``readline()`` gives a new
        line.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            phone.clear()
            phone.write(b"Ready?\\n")
            print(phone.readline())

        Drop buffered input."""
    # units: timeout ms (1000 ms is 1 second)
    def wait_until(self, pattern: bytes, timeout: Optional[int] = None) -> bool:
        """Wait until these bytes come in, and throw away everything up to them. It gives ``True`` when they came, or
        ``False`` after ``timeout`` milliseconds (ms). Without a ``timeout`` it waits as long as it takes.

        Example::

            from evn import Bluetooth, Motor

            arm = Motor(3)
            phone = Bluetooth(2)
            if phone.wait_until(b"go", timeout=20000):
                arm.run_angle(200, 90)

        Wait for the byte sequence (1..32 bytes), discarding everything up to and including it;
        ``False`` on timeout, ``OSError(EIO)`` if the module leaves data mode."""
    def set_baudrate(self, baud: int, /) -> None:
        """You seldom need this: the speed at which the board talks to the module, in bits a second, from 1200 to
        1382400. It must be the speed that the module was set up with, and it does not change the module.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            phone.set_baudrate(230400)
            phone.write(b"hello\\n")

        The board port's speed in data mode, 1200..1382400 (the module's own baud is set by the
        constructor). Queued bytes leave at the old speed first; data mode only."""
    def state(self) -> str:
        """You seldom need this: what the module is doing, as a word. ``'data'`` is the usual one: it passes on what
        you send. ``'command'`` means that it waits for settings, and ``'absent'`` that no module is plugged in.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            print(phone.state())

        ``'probing'``, ``'configuring'``, ``'resetting'``, ``'command'``, ``'data'`` or ``'absent'`` (nothing on
        the header: no answer and its receive line not driven; ``wait=False`` only, as ``wait=True`` raises)."""
    def ready(self) -> bool:
        """``True`` when the module can be used. It does not say that somebody is connected: the board cannot know
        that. You need it only after ``wait=False``, as ``Bluetooth(2)`` waits for the module by itself.

        Example::

            from evn import Bluetooth, wait

            phone = Bluetooth(2, wait=False)
            while not phone.ready() and phone.state() != "absent":
                wait(10)
            print(phone.state())

        The port is open and the module is in data mode, or in command mode with no command in
        flight. The module has no STATE line on the header, so this does **not** mean a peer is
        connected."""
    @overload
    def repl(self) -> bool: ...
    @overload
    def repl(self, enable: bool, /) -> None:
        """``True`` lets a computer work with the board over Bluetooth as it does over the USB cable: start and stop
        programs, and see what they print. ``read()`` then gets nothing. It stays on until ``False``, ``close()``, or
        until the board starts again. With nothing in the brackets it tells whether it is on.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            phone.repl(True)
            print("You can read this over Bluetooth")

        ``repl(True)``: the board's REPL (prompt, print(), tracebacks, Ctrl-C) on this module as well as USB, so a
        PC paired with the module reaches the board through its "Standard Serial over Bluetooth" COM port (mpremote,
        the VS Code extension). ``repl()`` tells whether it is on. Bytes the REPL consumes never reach ``read()``.
        Data mode only (``ValueError("repl needs data mode")`` otherwise).
        Survives a soft reboot; put it in boot.py to have it after a hard reset."""
    def config_errors(self) -> Tuple[str, ...]:
        """Which settings the module refused when it was set up with its button held, and its last answer. ``()``
        means that it refused none, or that it was not set up this time.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2, name="Robot 7")
            print(phone.config_errors())

        The configuration commands the module did not answer OK (``"AT+ROLE"``, ...) followed by its last
        reply (``"ERROR:(n)"``, ``"FAIL"`` or ``""`` for a timeout); empty when everything was accepted."""
    def configured(self) -> bool:
        """``True`` when this program set the module up: it was switched on with its button held, and it took every
        setting. ``False`` is usual on every other day, as the module keeps its settings.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2, name="Robot 7")
            if phone.configured():
                print("The module has its new name")

        True when the module was in command mode and every setting was accepted."""
    def in_command_mode(self) -> bool:
        """``True`` while the module waits for settings instead of passing on what you send. For that, hold its button
        while you switch the board on, and make the ``Bluetooth`` with ``stay_in_command=True``. That also sets its
        name back to "EVN Bluetooth" and its mode to ``'remote'``, unless you give others.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2, stay_in_command=True)
            print(phone.in_command_mode())

        True while the module is in AT command mode (it was powered with its button held)."""
    def command(self, cmd: str, /) -> Tuple[bool, str]:
        """You seldom need this: send the module one of its own commands, which its manual lists. It gives two things:
        ``True`` when the module said OK, and its answer as text. The module must be waiting for settings: see
        ``in_command_mode()``.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2, stay_in_command=True)
            if phone.in_command_mode():
                ok, answer = phone.command("AT+NAME?")
                print(ok, answer)

        Run one AT command (command mode only): ``(ok, payload)``."""
    def address(self) -> Optional[str]:
        """The module's own Bluetooth address, as text, or ``None`` when it answers with an error. Another robot's
        module needs it as ``addr`` to connect to this one. The module must be waiting for settings: see
        ``in_command_mode()``.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2, stay_in_command=True)
            if phone.in_command_mode():
                print(phone.address())

        ``AT+ADDR?`` (command mode only). No answer raises ``OSError``, as ``command()`` does."""
    def version(self) -> Optional[str]:
        """You seldom need this: the version of the module's own program, as text, or ``None`` when it answers with an
        error. The module must be waiting for settings: see ``in_command_mode()``.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2, stay_in_command=True)
            if phone.in_command_mode():
                print(phone.version())

        ``AT+VERSION?`` (command mode only). No answer raises ``OSError``, as ``command()`` does."""
    def exit_command_mode(self) -> bool:
        """Start the module again, so that it passes on what you send instead of waiting for settings. It gives
        ``True`` when the module agreed. It is ready about a second later: ask ``ready()``.

        Example::

            from evn import Bluetooth, wait

            phone = Bluetooth(2, stay_in_command=True)
            phone.exit_command_mode()
            while not phone.ready():
                wait(10)
            phone.write(b"hello\\n")

        ``AT+RESET``, after which the port runs at the data baud."""
    def factory_reset(self) -> bool:
        """For a repair: give the module the settings back that it left its factory with, its speed too. Afterwards
        switch the board off, hold the module's button while you switch it on, and run a program with
        ``Bluetooth(2)``: that sets the module up again.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2, stay_in_command=True)
            if phone.in_command_mode():
                print(phone.factory_reset())

        ``AT+ORGL``: the module's factory settings (role remote, 38400 baud on an HC-05 3.0). The module stays in
        command mode while the board's port reports data mode: switch the board off, and on again with the module's
        button held."""
    def startup_time(self) -> int:
        """You seldom need this: how many milliseconds (ms) passed from making the ``Bluetooth`` until the module
        could be used.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            print(phone.startup_time(), "ms")

        ms the module took to reach data mode."""
    def close(self) -> None:
        """Stop using the module and free its serial port, so that another ``Bluetooth`` or a ``UART`` can use the
        port.

        Example::

            from evn import Bluetooth

            phone = Bluetooth(2)
            phone.write(b"bye\\n")
            phone.close()

        Release the serial port (the REPL is taken off it if it was on); the port keeps running for an ``evn.UART`` object. Every other call then raises ``ValueError("Bluetooth is closed")``, even after a new ``Bluetooth(n)`` has opened the same port, and a second ``close()`` is a no-op that never touches the new object's module."""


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
    out; a byte with a framing or parity error is read, as there, but not while the REPL is on the port;
    ``init()`` waits for the queued bytes before it changes the port; ``deinit()`` (= ``close()``)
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
        """Change the port's settings while it is open: ``baudrate`` is how many bits go in a second, ``timeout`` how
        long a read waits for its first byte, in milliseconds. What you leave out stays as it is. What you wrote
        before is sent first.

        Example::

            from evn import UART

            link = UART(1)
            link.init(baudrate=9600, timeout=100)
            link.write("hello\\n")

        Re-configure the port: every setting left out stays as it is (``init(9600)`` changes the baud
        only). Waits until the bytes already queued have been sent (at most the ``flush()`` bound, else
        ``OSError(ETIMEDOUT)``), then changes only what differs; nothing queued or received is dropped.
        ``timeout_char`` is raised to one character time + 1 ms at the new baud. ``rxbuf=`` resizes the receive
        ring (the bytes received move across, oldest first, as many as it holds). Not after ``deinit()``."""
    def deinit(self) -> None:
        """Let go of the serial port, so that another ``UART`` or a ``Bluetooth`` can use it. What you wrote before is
        still sent. It is the same as ``close()``.

        Example::

            from evn import UART

            link = UART(1)
            link.write("hello\\n")
            link.deinit()

        Release the port so a ``Bluetooth`` object (or another ``UART`` object) can take it; the port
        itself keeps running and keeps its queued bytes, and the REPL is taken off it; a heap receive ring
        (``rxbuf`` above 255) is freed. Idempotent; every
        other method then raises ``ValueError("UART is closed")``; build a new object to use it again."""
    def close(self) -> None:
        """Let go of the serial port, so that another ``UART`` or a ``Bluetooth`` can use it. What you wrote before is
        still sent. It is the same as ``deinit()``.

        Example::

            from evn import UART

            link = UART(1)
            link.write("hello\\n")
            link.close()

        The same as ``deinit()`` (EVN's name before 0.2.60)."""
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
        """Put the bytes that have come into ``buf``, a ``bytearray`` that you made before: as many as fit in it, or
        at most ``nbytes``. It gives how many came, or ``None`` when nothing came. ``read()`` is easier; this one
        needs no new memory each time.

        Example::

            from evn import UART

            link = UART(1)
            buf = bytearray(8)
            count = link.readinto(buf)
            if count is not None:
                print(buf[:count])

        Read into ``buf`` (at most ``nbytes``, else ``len(buf)``) with the ``read()`` waits (a burst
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
        """Wait until everything that you wrote has been sent.

        Example::

            from evn import UART

            link = UART(1)
            link.write("hello\\n")
            link.flush()
            print("sent")

        Wait until everything queued has been sent (ring, FIFO and shift register); ``OSError(ETIMEDOUT)``
        past (33 + 1024) x 26 bit times (0.24 s at 115200, 92 s at 300 baud)."""
    def txdone(self) -> bool:
        """``True`` when everything that you wrote has been sent. It does not wait, as ``flush()`` does.

        Example::

            from evn import UART, wait

            link = UART(1)
            link.write("hello\\n")
            while not link.txdone():
                wait(1)
            print("sent")

        ``True`` when nothing is left to send; ``False`` while bytes are queued or on the wire."""
    def sendbreak(self) -> None:
        """You seldom need this: send a break, a signal longer than any byte, which some devices take as "start
        again". What you wrote before is sent first.

        Example::

            from evn import UART

            link = UART(1, 9600)
            link.sendbreak()
            link.write("hello\\n")

        Send a break: the queued bytes go out first, then TX is held low for two frames (2.1 ms at
        9600 8N1)."""
    def any(self) -> int:
        """How many bytes have come and wait to be read: 0 when there are none. Ask it before ``read()``.

        Example::

            from evn import UART, wait

            link = UART(1)
            wait(1000)
            if link.any() > 0:
                print(link.read())

        Bytes that can be read without waiting."""
    def overflow(self) -> int:
        """How many bytes were lost since you last asked, because the program did not read them in time. 0 is good.

        Example::

            from evn import UART

            port = UART(1, 115200)
            print(port.overflow())

        Bytes the receive ring (255 bytes, or ``rxbuf``) had to drop since the last call (plus FIFO overrun events).
        Read and clear; 0 = none lost for want of room. Not counted: a zero byte taken for a break (an even-parity
        device on a port without parity), and a byte with a framing or parity error while the REPL is on the port or
        no object has it. EVN's."""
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
        """With ``True`` you can type Python to the board through this serial port, as you can over USB. ``False``
        ends that. With no value it says whether it is on.

        Example::

            from evn import UART

            link = UART(1)
            link.repl(True)
            print(link.repl())
            link.repl(False)

        The MicroPython REPL on this serial port as well as USB (a USB-serial adapter on the header);
        ``evn.Bluetooth.repl()`` is the same switch for the module. Survives a soft reboot. ``repl(True)`` throws
        away the bytes received and not read yet (they may be noise). EVN's."""
    def __iter__(self) -> Iterator[bytes]: ...
    def __next__(self) -> bytes: ...


class Flash:
    """You seldom need this: the memory where the board keeps your files, for programs that work on it directly. To
    read or write a file use ``open()``. The board writes no file while a motor drives: stop the motors first.

    Example::

        from evn import Flash

        flash = Flash()
        print(flash)

    LittleFS block device backing the filesystem mounted at ``/``.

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
    """HiTechnic's colour sensor for the NXT, version 1 or 2, on I2C port 1 to 16 with an adapter for its cable. It
    shines light on what is in front of it, and measures the red, the green and the blue that come back.

    Example::

        from evn import HiTechnicColorSensor

        sensor = HiTechnicColorSensor(13)
        print(sensor.color())
        print(sensor.reflection())

    HiTechnic NXT Color Sensor V1 or V2 (an EVN Extended Peripheral) on I2C port 1..16.

    Address 0x01 (the NXT's 0x02), run at **100 kHz** on its port (the rate measured to be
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
    ``OSError("HiTechnicColorSensor on port %d: no free HiTechnic slot (4 at once)")``; ``OSError("HiTechnicColorSensor on port %d
    not responding")`` while unplugged; ``NotImplementedError("... HiTechnic Color V2 only")`` from
    ``color_index()``, ``normalized_rgb()``, ``ambient()``, ``ambient_raw()``, ``raw()`` and
    ``mains()`` on a V1; ``ValueError("HiTechnicColorSensor is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def version(self) -> int:
        """Which HiTechnic colour sensor it is: 1 for the older one, 2 for the newer. Version 1 has no ``ambient()``,
        ``ambient_raw()``, ``raw()``, ``color_index()``, ``normalized_rgb()`` or ``mains()``.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.version())

        1 (V1, type "Color") or 2 (V2, type "ColorPD")."""
    def firmware(self) -> str:
        """The version of the program inside the sensor, as text: for example ``'V1.5'``. You seldom need this.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.firmware())

        The sensor's firmware text, e.g. ``'V1.5'``."""
    def calibrate_black(self) -> None:
        """Take what the sensor sees now as black: have nothing in front of it, or something black, where it will read
        colours. ``hsv()`` and ``color()`` then count from there. The board keeps it for this port, after power-off
        too, so stop the motors first. Do ``calibrate_white()`` as well.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            sensor.calibrate_black()
            print(sensor.black_reference())

        Take the current active-mode ``(R, G, B)`` as the black reference: nothing in front of the
        sensor (or a black target) where the colours will be read. A V2 is switched to active mode
        first. **Stored for the port** (flash, survives a reboot and a re-plug; every later
        ``HiTechnicColorSensor(port)`` starts with it); V1 and V2 (a record is used only by the version
        that made it). ``ValueError("the black reading is too bright: nothing (or a black target) in
        front")`` when a channel reads 230 or more; ``ValueError("this black is as bright as the white
        reference: the white was cleared, calibrate_white() again")`` when it leaves the white no room
        (the black is taken and stored, the white cleared). One colour calibration per port: calibrating
        a ``ColorSensor`` or ``GestureSensor`` on the port replaces this record and the reverse."""
    def calibrate_white(self) -> None:
        """Take what the sensor sees now as white: put white paper in front, where it will read colours. ``hsv()`` and
        ``color()`` then use it. The board keeps it for this port, after power-off too, so stop the motors first.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            sensor.calibrate_white()
            print(sensor.white_reference())

        Take the current active-mode ``(R, G, B)`` of a white target as the reference white. From
        then on each channel is (reading - black) / (white - black), clamped 0..100 %, before ``hsv()``,
        ``color()`` and ``color_match()``. A V2 is switched to active mode first. Stored for the port
        like ``calibrate_black()``. ``ValueError("the white target is too dark or not brighter than the
        black reference: hold a white sheet in front")`` when a channel is under 20 counts or not at
        least 10 % above the black."""
    def exposure(self) -> dict:
        """Does the light suit the sensor? It gives the answer in named parts: ``"levels"`` (red, green, blue, in % of
        the most that it can measure) and ``"saturated"``, which is ``True`` when the light is too bright. This sensor
        sets itself, so ``"gain"`` and ``"integration_time"`` are ``None``.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.exposure())

        The latest reading against its full scale, in the shape of ``ColorSensor.exposure()``: the
        sensor fixes its own exposure, so ``"gain"``, ``"gains"``, ``"integration_time"``, ``"rate"``,
        ``"default"`` and ``"gain_steps"`` are ``None``; ``"full_scale"`` 255, ``"levels"`` R, G, B in %,
        ``"saturated"``."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black that ``calibrate_black()`` took: (red, green, blue), each from 0 to 255. ``None`` when there is
        none. ``black_reference(None)`` forgets it, on the board too.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            if sensor.black_reference() is None:
                print("calibrate the black first")

        The black reference as ``(R, G, B)`` in active-mode counts 0..255, or ``None`` when none is
        taken; ``black_reference(None)`` clears it (and the stored one). Any other argument raises
        ``ValueError`` (use ``calibrate_black()``)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The white that ``calibrate_white()`` took: (red, green, blue), each from 0 to 255. ``None`` when there is
        none. ``white_reference(None)`` forgets it, on the board too.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            if sensor.white_reference() is None:
                print("calibrate the white first")

        The reference white as ``(R, G, B)`` in active-mode counts 0..255, or ``None`` when none is
        taken; ``white_reference(None)`` clears it (and the stored one). Any other argument raises
        ``ValueError`` (use ``calibrate_white()``)."""
    def stored_calibration(self) -> dict:
        """What the board has kept for this port, each with its name. ``"calibrated"`` is ``True`` when there is a
        black or a white, ``"black"`` and ``"white"`` are the two, and ``"chip"`` is the kind of sensor that took
        them: a port keeps them for one sensor only. ``"error"`` says why the last one was not kept.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.stored_calibration())

        This port's stored colour calibration, as ``evn.color_calibration(port)``: ``{"port",
        "calibrated", "chip" ('HiTechnic Color V2' / 'HiTechnic Color V1', or another colour sensor's
        chip), "stored", "pending", "stamp", "black", "white" (``(R, G, B)`` counts or None), "error",
        "exposure", "gain_steps" (both None for a HiTechnic record)}``."""
    def clear_calibration(self) -> bool:
        """Forget the black and the white of this port. Stop the motors first. It gives ``True`` when the board has
        nothing of them left, and ``False`` when a motor still drives: then call ``stored_calibration()`` after it has
        stopped.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.clear_calibration())

        Forget the port's stored calibration, then the one in force; ``False`` while a running motor
        keeps the clear back and this sensor's old record is still in flash (the next
        ``stored_calibration()`` writes it once the motors stop); ``True`` when nothing of this sensor's
        is left in flash. A record another colour sensor made on the port is left alone. ``RuntimeError``
        when another calibration waits for the flash (a motor is driving): nothing changes. ``OSError``
        when the flash write fails: cleared all the same (stored and in force), and the next
        ``stored_calibration()`` retries the write."""
    def color(self) -> Optional[Color]:
        """The colour that comes nearest to what the sensor sees, one of ``detectable_colors()``. Compare it with
        ``==``. Calibrate the sensor once first.

        Example::

            from evn import HiTechnicColorSensor, Color

            sensor = HiTechnicColorSensor(13)
            if sensor.color() == Color.RED:
                print("red")

        The ``detectable_colors()`` entry nearest the reading's HSV (Pybricks' matcher; calibrated
        after ``calibrate_black()`` / ``calibrate_white()``), or ``None`` when that set is empty."""
    def color_match(self) -> Tuple[Optional[Color], float]:
        """The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.color_match())

        ``(color(), confidence)`` from one reading: the confidence is ``1 - d_best / d_second``
        (1.0 on the chosen colour, 0.0 halfway between two). ``(None, 0.0)`` with no detectable colours."""
    @overload
    def detectable_colors(self) -> Sequence[Color]: ...
    @overload
    def detectable_colors(self, colors: Sequence[Color], /) -> None:
        """The colours that ``color()`` chooses from. With none given it shows them; give a list and it chooses from
        those alone.

        Example::

            from evn import HiTechnicColorSensor, Color

            sensor = HiTechnicColorSensor(13)
            sensor.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
            print(sensor.color())

        The colours ``color()`` chooses from. Default ``(Color.RED, Color.YELLOW, Color.GREEN,
        Color.BLUE, Color.WHITE, Color.NONE)``; anything that is not a ``Color`` raises ``TypeError``."""
    def color_number(self) -> int:
        """The number that the sensor itself gives to the colour, from 0 to 17: 0 is black and 17 is white. It does
        not use your calibration; ``color()`` does, and gives you a name.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.color_number())

        The sensor's own colour number 0..17 (HiTechnic chart: 0 black ... 17 white; a V1's is returned as
        read, its chart unverified). The sensor gives no confidence with it; ``color_match()`` is the
        classifier with one."""
    def color_index(self) -> int:
        """The colour as one number from 0 to 63. Red, green and blue each get a level from 0 to 3, and the number is
        16 times the red, 4 times the green and the blue together. Only a version 2 has this.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            index = sensor.color_index()
            print("red level:", index // 16)

        V2 only: the sensor's colour index 0..63, a 6-bit number of three 2-bit levels - bits 5-4 red,
        3-2 green, 1-0 blue (``(i >> 4) & 3`` is the red level 0..3). Active mode."""
    def rgb(self) -> Tuple[int, int, int]:
        """The red, the green and the blue that come back from what is in front, each from 0 to 255. A bright thing
        gives bigger numbers than a dark one. They do not use your calibration.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            red, green, blue = sensor.rgb()
            if red > green and red > blue:
                print("mostly red")

        ``(r, g, b)`` 0..255, LED on, ambient light cancelled (V2)."""
    def normalized_rgb(self) -> Tuple[int, int, int]:
        """The red, the green and the blue, with the strongest of them made 255 and the others in proportion. So they
        say which colour it is, and not how bright. Only a version 2 has this.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.normalized_rgb())

        V2 only: the sensor's normalised ``(r, g, b)``: the strongest of the three set to 255 and the
        other two in proportion - the colour without its brightness. Active mode."""
    def hsv(self) -> Color:
        """What the sensor sees as hue, saturation and value: ``.h`` is which colour (0 to 359 degrees), ``.s`` how
        strong it is (0 to 100 %) and ``.v`` how bright (0 to 100 %).

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.hsv())

        The active reading as a ``Color`` (``.h`` 0..359, ``.s`` 0..100, ``.v`` 0..100), through the
        black / white references when they are taken (``rgb()`` stays the sensor's own 0..255)."""
    def reflection(self) -> float:
        """How much of its own light comes back to the sensor, from 0 to 100 %. White paper gives a big number and a
        black line a small one. It does not use your calibration.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.reflection())

        Reflected light 0..100 %: V2 the white channel / 255, V1 the mean of R, G, B / 255."""
    def ambient(self) -> int:
        """How much light there is around the sensor, with its own lamp off: 0 to 65535, and bigger is brighter. The
        lamp needs a moment to go off and on again, so do not mix this with ``color()`` in a fast loop. Only a version
        2 has this.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.ambient())

        V2 only: the white channel with the LED off (passive mode), 16-bit counts."""
    def ambient_raw(self) -> Tuple[int, int, int, int]:
        """The light around the sensor, with its own lamp off: (red, green, blue, white), each from 0 to 65535. It
        says which colour the light of the room has. Only a version 2 has this.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            red, green, blue, white = sensor.ambient_raw()
            print(white)

        V2 only: ``(r, g, b, white)`` 16-bit counts with the LED off (passive mode): the colour of the
        light falling on the sensor. ``ambient()`` is its white."""
    def raw(self) -> Tuple[int, int, int, int]:
        """The measurement as the sensor counts it, with its lamp on and the light of the room still in it: (red,
        green, blue, white), each from 0 to 65535. For testing: ``rgb()`` takes the light of the room away. Only a
        version 2 has this.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            red, green, blue, white = sensor.raw()
            print(white)

        V2 only: ``(r, g, b, white)`` 16-bit counts, LED on, no ambient cancellation."""
    # units: hz Hz
    def mains(self, hz: int, /) -> None:
        """Tell the sensor how often the lamps of your country flicker, so that it can leave that out: ``hz`` is 50 or
        60 times a second, as your mains electricity. The sensor keeps it, so do it once. Only a version 2 has this.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            sensor.mains(50)

        V2 only: 50 or 60, the mains frequency whose flicker the sensor cancels. Stored by the
        sensor itself and **not readable back**; anything else raises ``ValueError``."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.age())

        Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Let go of the sensor and free its port, so that another sensor can use the port. The light of a version 2
        goes out.

        Example::

            from evn import HiTechnicColorSensor

            sensor = HiTechnicColorSensor(13)
            print(sensor.color())
            sensor.close()

        Leave the V2 in passive mode (LED off), set the port back to 400 kHz and release it."""


class HiTechnicCompass:
    """The HiTechnic compass for the NXT, on I2C port 1 to 16: it tells which way the robot faces, in whole degrees
    from north. Magnets and iron disturb it, so mount it level and away from the motors.

    Example::

        from evn import HiTechnicCompass

        compass = HiTechnicCompass(12)
        print(compass.heading())

    HiTechnic NXT Compass Sensor (NMC1034, an EVN Extended Peripheral) on I2C port 1..16.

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
    ``OSError("HiTechnicCompass on port %d: no free HiTechnic slot (4 at once)")``;
    ``OSError("HiTechnicCompass on port %d not responding")`` while unplugged;
    ``ValueError("HiTechnicCompass is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def heading(self) -> float:
        """Which way the robot faces, in degrees from 0 up to 360: 0 is north, 90 east, 180 south. After ``north()``,
        0 is the way that you chose. Keep the compass level.

        Example::

            from evn import HiTechnicCompass

            compass = HiTechnicCompass(12)
            print(compass.heading())

        0..359 degrees clockwise, relative to the direction set by ``north()``."""
    # units: heading deg
    def north(self, heading: float = 0, /) -> None:
        """Make the way that the robot faces now read 0, or the ``heading`` you give, in degrees. From then on
        ``heading()`` counts from there, until ``close()``.

        Example::

            from evn import HiTechnicCompass

            compass = HiTechnicCompass(12)
            compass.north()
            print(compass.heading())

        From now the direction the sensor points at reads ``heading`` (kept while the object is open)."""
    def calibrate(self) -> None:
        """Start measuring the iron and the magnets of the robot, so that the compass can leave them out. Then turn
        the robot a little more than once round on a level floor, in 20 seconds or more, and call
        ``calibrate_stop()``. Until then there is no heading.

        Example::

            from evn import HiTechnicCompass, Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.settings(turn_rate=15)  # slowly
            compass = HiTechnicCompass(12)
            compass.calibrate()
            robot.turn(400)
            print(compass.calibrate_stop())

        Start the sensor's hard-iron calibration: turn the robot level through a little more than one
        full turn, taking at least 20 s, then call ``calibrate_stop()``. Until then ``heading()`` and ``north()``
        raise ``ValueError("HiTechnicCompass is calibrating: call calibrate_stop() first")``; ``age()`` still
        answers."""
    def calibrate_stop(self) -> bool:
        """End the calibration. ``True`` says that it worked: the sensor itself keeps the result, not the board.
        ``False`` says that it did not: calibrate again.

        Example::

            from evn import HiTechnicCompass, Motor, DriveBase, Direction

            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
            robot.settings(turn_rate=15)  # slowly
            compass = HiTechnicCompass(12)
            compass.calibrate()
            robot.turn(400)
            if not compass.calibrate_stop():
                print("calibrate again")

        End the calibration: ``True`` when the sensor accepted it, ``False`` when it rejected it.
        ``ValueError("not calibrating: call calibrate() first")`` outside a calibration."""
    def calibrating(self) -> bool:
        """``True`` from ``calibrate()`` until ``calibrate_stop()``. Meanwhile the compass gives no heading.

        Example::

            from evn import HiTechnicCompass

            compass = HiTechnicCompass(12)
            if compass.calibrating():
                compass.calibrate_stop()
            print(compass.heading())

        ``True`` between ``calibrate()`` and ``calibrate_stop()``."""
    def firmware(self) -> str:
        """Which version of its own program the sensor has, as text. You seldom need this: it helps when you ask
        somebody about a sensor that does not work.

        Example::

            from evn import HiTechnicCompass

            compass = HiTechnicCompass(12)
            print(compass.firmware())

        The sensor's firmware text, e.g. ``'V1.23'``."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import HiTechnicCompass

            compass = HiTechnicCompass(12)
            print(compass.age())

        Milliseconds since the cached reading was taken. During ``calibrate()`` the sensor gives no heading, so
        this is the age of the last reading before it, growing, like every sensor's ``age()``."""
    def close(self) -> None:
        """Stop the compass and free its port. It forgets what you gave ``north()``; the sensor keeps its calibration.
        A program seldom needs this.

        Example::

            from evn import HiTechnicCompass

            compass = HiTechnicCompass(12)
            print(compass.heading())
            compass.close()

        Set the port back to 400 kHz and release it (a compass closed mid-calibration is put back in
        measure mode)."""


class HuskyLens:
    """A camera on I2C port 1 to 16 that finds faces, things, lines, colours or tags by itself, and says where they
    are in its picture. First set its Protocol Type to I2C, in the camera's own menu.

    Example::

        from evn import HuskyLens

        camera = HuskyLens(11)
        camera.algorithm(HuskyLens.COLOR_RECOGNITION)
        print(camera.blocks())

    DFRobot HuskyLens AI camera (an EVN Extended Peripheral) on I2C port 1..16.

    Set the camera's **Protocol Type to I2C** in its General Settings. Address 0x32 at 400 kHz;
    identified by a KNOCK the camera answers with a checksummed OK. The firmware asks for a new
    result every 10 ms and publishes each frame whole, so ``blocks()``, ``arrows()``, ``count()``,
    ``learned()`` and ``frame()`` are memory copies. The screen is 320 x 240; at most 16 objects are
    kept per frame. One HuskyLens at a time.

    Raises: ``ValueError("port must be 1..16")``; ``OSError("no HuskyLens on port %d (I2C 0x32)")``;
    ``OSError("HuskyLens on port %d: another port already has one open (1 at once)")``; ``OSError("HuskyLens on
    port %d not responding")`` while unplugged; ``OSError("HuskyLens is busy: try again")`` /
    ``OSError("this needs a HuskyLens Pro")`` from a command the camera refused;
    ``ValueError("HuskyLens is closed")`` after ``close()``.
    """
    FACE_RECOGNITION: int = 0  # find faces, and know the ones it has learned
    OBJECT_TRACKING: int = 1  # follow one thing that the camera has learned
    OBJECT_RECOGNITION: int = 2  # find things of the kinds that the camera knows
    LINE_TRACKING: int = 3  # follow a line on the floor: `arrows()` says where it goes
    COLOR_RECOGNITION: int = 4  # find patches of a colour that it has learned
    TAG_RECOGNITION: int = 5  # find printed tags: square black and white patterns
    OBJECT_CLASSIFICATION: int = 6  # tell apart whole pictures that it has learned
    def __init__(self, port: int, /) -> None: ...
    @overload
    def algorithm(self) -> Optional[int]: ...
    @overload
    def algorithm(self, n: int, /) -> None:
        """Choose what the camera looks for, such as ``HuskyLens.LINE_TRACKING`` or ``HuskyLens.FACE_RECOGNITION``.
        With nothing in the brackets it gives the number of the last one chosen on this port, also by the program
        before if it left the camera open, or ``None`` when none was: the camera cannot tell.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            camera.algorithm(HuskyLens.OBJECT_TRACKING)

        Switch the camera to algorithm ``n`` (0..6, the class constants) and wait for its OK. The getter
        returns the algorithm last set through this driver, or ``None`` until one is: **the camera cannot
        report it**."""
    def blocks(self, id: Optional[int] = None, /) -> List[Tuple[int, int, int, int, int]]:
        """The things that the camera sees, as a list of (x, y, width, height, id). ``x`` and ``y`` are the middle of
        the thing, in pixels from the top left of a picture 320 wide and 240 high. ``id`` is the number it was learned
        as, 0 for one not learned. ``blocks(1)`` gives only number 1.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            for x, y, width, height, id in camera.blocks():
                if x < 160:
                    print("number", id, "is on the left")

        The blocks of the latest frame, all or only ``id``: ``[(x, y, width, height, id), ...]`` with
        ``x``, ``y`` the block's centre on the 320 x 240 screen; id 0 = seen but not learned."""
    def arrows(self, id: Optional[int] = None, /) -> List[Tuple[int, int, int, int, int]]:
        """The lines that the camera sees with ``LINE_TRACKING``, as a list of (x start, y start, x end, y end, id),
        in pixels from the top left of a picture 320 wide and 240 high. ``arrows(1)`` gives only the line learned as
        number 1.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            camera.algorithm(HuskyLens.LINE_TRACKING)
            for x0, y0, x1, y1, id in camera.arrows():
                print("the line goes from", x0, "to", x1)

        The arrows of the latest frame (line tracking), all or only ``id``:
        ``[(x_origin, y_origin, x_target, y_target, id), ...]``."""
    def count(self) -> int:
        """How many things the camera sees in its newest picture. 0 means that it found nothing.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            if camera.count() > 0:
                print("I can see something")

        How many objects the camera saw in the latest frame (``blocks()`` / ``arrows()`` hold at most 16)."""
    def learned(self) -> int:
        """How many different things the camera has learned for what it is looking for now.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            camera.algorithm(HuskyLens.FACE_RECOGNITION)
            print(camera.learned(), "faces learned")

        How many IDs the current algorithm has learned."""
    def frame(self) -> int:
        """The number of the camera's newest picture. When it has changed, the camera has looked again. After 65535 it
        starts again at 0.

        Example::

            from evn import HuskyLens, wait

            camera = HuskyLens(11)
            before = camera.frame()
            wait(100)
            if camera.frame() != before:
                print("a new picture")

        The camera's frame number of the latest result (wraps at 65536)."""
    def learn(self, id: int = 1, /) -> None:
        """Let the camera learn what it has in view now, and give it the number ``id``, from 1 on. ``blocks()`` and
        ``arrows()`` then name it by that number. The camera keeps it after your program ends.

        Example::

            from evn import HuskyLens, wait

            camera = HuskyLens(11)
            camera.algorithm(HuskyLens.COLOR_RECOGNITION)
            print("Hold the red ball in front of the camera")
            wait(5000)
            camera.learn(1)

        Learn what the camera frames now as ``id`` (1..65535)."""
    def forget(self) -> None:
        """Let the camera forget everything that it learned for what it is looking for now. What it learned for the
        others stays.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            camera.algorithm(HuskyLens.COLOR_RECOGNITION)
            camera.forget()

        Forget everything learned in the current algorithm."""
    def age(self) -> int:
        """How old the last result of the camera is, in milliseconds.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            print(camera.age())

        Milliseconds since the latest result was received."""
    def close(self) -> None:
        """Free the camera's port, so that another part can use the port. The camera keeps what it has learned.

        Example::

            from evn import HuskyLens

            camera = HuskyLens(11)
            print(camera.count())
            camera.close()

        Release the port (nothing is written to the camera: its algorithm and learned objects stay)."""


class VL53L1X:
    """A distance sensor that sees far, on I2C port 1 to 16. It sends out light that you cannot see and measures, in
    mm, how far away the thing in front of it is: up to about 4 m in the dark, less in bright light.

    Example::

        from evn import VL53L1X

        far = VL53L1X(15)
        print(far.distance())

    ST VL53L1X time-of-flight distance sensor, up to 4 m (an EVN Extended Peripheral) on I2C port 1..16.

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
        """How far away the thing in front is, in mm, or ``None`` when the sensor has no good measurement;
        ``status()`` says why. ``None`` does not promise that the way is free. Ask for ``None`` first: Python cannot
        compare it with a number.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            gap = far.distance()
            if gap is not None and gap < 1000:
                print("closer than 1 m")

        The distance in mm, or ``None`` when the measurement is not valid (``status()`` says why) or,
        under a ``distance_threshold()``, when the latest measurement did not meet it."""
    def status(self) -> str:
        """Was the last measurement good? ``'valid'`` says yes. Every other word says why there is no distance:
        ``'signal fail'``, for example, that too little light came back, and ``'not detected'`` that the thing is not
        where ``distance_threshold()`` looks.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            if far.status() != "valid":
                print("no distance:", far.status())

        ST's range status of the latest measurement: ``'valid'``, ``'sigma fail'``, ``'signal fail'``,
        ``'min range fail'``, ``'out of bounds'``, ``'hardware fail'``, ``'valid, no wrap check'``,
        ``'wrap around'``, ``'crosstalk fail'``, ``'synchronisation'``, ``'merged pulse'``, ``'too close'``,
        ``'roi fail'`` or ``'unknown'``; under a ``distance_threshold()`` also ``'not detected'`` (no
        measurement met it). Only ``'valid'`` gives a ``distance()``. ``'roi fail'``: a ``roi()`` the chip
        cannot select (ST's status 13, UM2555 section 4.2; ``raw()[1]`` is 13) - shrink it or move its
        centre one SPAD inwards; firmware 0.2.62 and earlier read it ``'min range fail'``, as status 3."""
    def raw(self) -> Tuple[int, int, int, int]:
        """The newest measurement as the sensor gives it, good or not: the distance in mm, the number of its status (0
        is good), how much light came back and how much other light there was. It is for a test of the sensor; use
        ``distance()`` in your programs.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            gap, status, light, other = far.raw()
            print(gap, status, light, other)

        ``(distance mm, status number, signal kcps, ambient kcps)`` of the latest measurement, whatever
        the status (status 0 = valid; 254 = not detected under a ``distance_threshold()``, the other three 0)."""
    @overload
    def distance_mode(self) -> str: ...
    @overload
    def distance_mode(self, mode: str, /) -> None:
        """How far the sensor looks. ``'long'``, as it starts, sees up to about 4 m in the dark; ``'short'`` sees up
        to about 1.3 m, and does better in bright light.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            far.distance_mode("short")
            print(far.distance())

        ``'short'`` (up to ~1.3 m, copes better with sunlight) or ``'long'`` (up to ~4 m in the dark,
        the default); waits for the first reading under the new mode. Switching to ``'long'`` with a 15 ms budget raises ``ValueError`` (15 ms is short mode
        only: set ``timing_budget(20)`` first); anything else than the two names raises ``ValueError``."""
    @overload
    def timing_budget(self) -> int: ...
    @overload
    # units: ms ms
    def timing_budget(self, ms: int, /) -> None:
        """How long one measurement takes, in ms: 33 as the sensor starts, and you can choose 20, 33, 50, 100, 200 or
        500, or 15 after ``distance_mode("short")``. Longer is more exact and sees farther, but gives fewer
        measurements.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            far.timing_budget(200)  # slow and exact
            print(far.distance())

        The time per measurement in ms: 15 (short mode only), 20, 33 (the default), 50, 100, 200 or
        500. Longer = more precise and longer range, fewer readings. Waits for the first reading under the
        new budget; a value that does not exist in the current mode raises ``ValueError`` (15 ms in long mode:
        call ``distance_mode('short')`` first), and so does a budget longer than a non-zero
        ``inter_measurement()`` (ST: the period is at least the budget)."""
    @overload
    def inter_measurement(self) -> int: ...
    @overload
    # units: ms ms
    def inter_measurement(self, ms: int, /) -> None:
        """The time from the start of one measurement to the start of the next, in ms. 0, as the sensor starts,
        measures without a pause; otherwise choose from the ``timing_budget()`` up to 60000. With 100 it measures 10
        times a second. You seldom need this.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            far.inter_measurement(100)  # 10 times a second
            print(far.distance())

        The time from the start of one measurement to the start of the next, in ms: 0 (the default) =
        back to back, a new one every ``timing_budget()``; otherwise ``timing_budget()``..60000 (ST's rule:
        never shorter than the budget; ``ValueError`` else). A longer period gives fewer readings, each as
        precise as the budget makes it: ``timing_budget(33)`` with ``inter_measurement(100)`` measures 10
        times a second."""
    @overload
    def roi(self) -> Tuple[int, int, int]: ...
    @overload
    def roi(self, width: int, height: int, center: Optional[int] = None, /) -> None:
        """How wide the sensor looks. It has 16 rows of 16 light cells; ``width`` and ``height`` say how many of them
        measure, 4 to 16 each. All of them see about 27 degrees; fewer see a narrower part, but get less light.
        ``center`` is the number of the cell in the middle, 0 to 255: you seldom need it.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            far.roi(8, 8)  # look at a narrower part
            print(far.distance())

        The region of interest: the part of the 16 x 16 SPAD array that measures, ``width`` and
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
        """How much light must come back before a distance counts, in thousand counts a second: 1024 as the sensor
        starts, and you can choose 0 to 65535. With a smaller number it sees dark and far things better, but gives
        more wrong distances. You seldom need this.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            far.signal_threshold(512)
            print(far.distance())

        The weakest return signal accepted, in kcps (``raw()``'s signal unit): 0..65535, stored in ST's
        steps of 8 (the value read back is rounded down), default 1024. A weaker measurement reads
        ``'signal fail'`` and ``distance()`` ``None``; lower it for dark or far targets."""
    @overload
    def sigma_threshold(self) -> int: ...
    @overload
    # units: mm mm
    def sigma_threshold(self, mm: int, /) -> None:
        """How unsure a distance may be and still count, in mm: 90 as the sensor starts, and you can choose 0 to
        16383. With a smaller number only the surer distances count, and you get ``None`` more often. You seldom need
        this.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            far.sigma_threshold(30)
            print(far.distance())

        The largest estimated measurement spread (sigma) accepted, in mm: 0..16383, default 90 (ST's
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
        """Let the sensor look only for things at the distance you name, in mm: ``'below'`` or ``'above'`` one
        distance, ``'inside'`` or ``'outside'`` two (``low``, then ``high``). Then ``detected()`` says whether there
        is one, and ``distance()`` is ``None`` for all others. ``None`` ends it.

        Example::

            from evn import VL53L1X, wait

            far = VL53L1X(15)
            far.distance_threshold("below", 200)
            while not far.detected():
                wait(10)
            print("something is closer than 20 cm")
            far.distance_threshold(None)

        ST's window detection, done by the sensor: ``'below'`` / ``'above'`` one distance in mm, or
        ``'outside'`` / ``'inside'`` a ``low`` < ``high`` window; ``None`` (the default) reports every
        measurement again. Under a threshold the sensor reports the measurements that meet it; one that
        does not becomes a reading with ``status()`` ``'not detected'`` (``distance()`` ``None``), so a
        reading still comes every measurement and ``age()`` stays short. A measurement the sensor itself
        flags (``'signal fail'``, ``'sigma fail'``, ...) can still be reported under a threshold: it reads
        its own status and never counts as detected. With nothing in range nothing is detected, under
        ``'above'`` and ``'outside'`` too (ST's manual: no object found, no report; not yet measured in open
        air): waiting for a clear path needs a surface the sensor can see, or no threshold and
        ``status() != 'valid' or distance() > mm``. ``detected()`` answers whether the latest one met it.
        The getter returns ``None``, ``('below', mm)``, ``('above', mm)`` or ``('inside' | 'outside', low,
        high)``. ``TypeError`` for the wrong number of distances; ``ValueError`` for another window name or
        a distance out of range: ``'below'`` 1..65535, ``'above'`` 0..65534, ``'inside'`` / ``'outside'`` low < high,
        both 0..65535. Under a threshold, silence is never an error: a sensor that
        stops measuring but keeps its settings reads ``'not detected'``, and only a failed transaction (an
        unplug) raises ``OSError``."""
    def detected(self) -> bool:
        """``True`` when there is something at the distance that ``distance_threshold()`` names; call that first. With
        nothing in front of the sensor it stays ``False``, also for ``'above'``.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            far.distance_threshold("inside", 300, 500)
            if far.detected():
                print("something is 30 to 50 cm away")

        Under a ``distance_threshold()``: ``True`` when the latest measurement met it and is valid. The
        sensor decides whether a measurement meets the threshold; only a valid one counts, the same
        measurements ``distance()`` gives a number for, so a measurement the sensor flags (a missing
        target's) cannot trip ``'below'``. With nothing in range it stays ``False``, for ``'above'`` too
        (ST's manual; not yet measured in open air). ``ValueError`` without a threshold."""
    # units: target_mm mm
    def calibrate_offset(self, target_mm: int, /) -> int:
        """Measure how many mm the sensor is wrong, and put it right. Hold a flat grey or white card straight in front
        of it, exactly ``target_mm`` away (100 mm is good), with nothing else in view. It takes about 2 seconds. The
        board keeps the result for this port and gives it to you, in mm.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print("hold a card 100 mm in front of the sensor")
            print("mm put right:", far.calibrate_offset(100))

        ST's offset calibration (``CalibrateOffset``): hold a flat target (ST: grey, 17 % reflectance)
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
        """You seldom need this: only when the sensor looks through a window and then measures too short. Call
        ``calibrate_offset()`` first. Then hold a grey card ``target_mm`` away, in mm: the distance where it begins to
        measure too short. The board keeps the result for this port.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print("hold a grey card 600 mm in front of the sensor")
            print(far.calibrate_crosstalk(600))

        ST's crosstalk calibration (``CalibrateXtalk``), for a cover window in front of the sensor: hold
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
        """How many mm the calibration adds to each distance, or ``None`` when the sensor goes by the one from its
        factory. You can also set it, from -1023 to 1023 mm, and the board keeps it for this port; ``None`` puts the
        factory's back. ``calibrate_offset()`` finds the right number for you.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print(far.offset())

        The offset correction in mm the port's calibration applies (ST's ``SetOffset`` / ``GetOffset``),
        or ``None`` while the sensor runs on its own factory offset. ``offset(mm)`` sets it, -1023..1023,
        stored for the port; ``offset(None)`` puts the sensor's own offset back. Waits for the first reading
        under it."""
    @overload
    def crosstalk(self) -> Optional[int]: ...
    @overload
    def crosstalk(self, cps: Optional[int], /) -> None:
        """You seldom need this: only when the sensor looks through a window, which sends some light straight back. It
        is how much of that light it takes off, in counts a second for each light cell: 0 to 127999, or ``None`` for
        what the factory set. ``calibrate_crosstalk()`` finds the number for you.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print(far.crosstalk())

        The crosstalk compensation in cps the port's calibration applies (ST's ``SetXtalk`` /
        ``GetXtalk``), or ``None`` while the sensor runs on its own. ``crosstalk(cps)`` sets it, 0..127999,
        in ST's steps of 1.95 cps (the value read back is rounded down), stored for the port;
        ``crosstalk(None)`` puts the sensor's own back."""
    def stored_calibration(self) -> dict:
        """The calibration that the board keeps for this port, as a dictionary. ``"calibrated"`` is ``True`` when
        there is one, ``"offset"`` is what it adds to each distance, in mm, and ``"stored"`` says whether it stays
        without power.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print(far.stored_calibration())

        This port's stored calibration (``evn.vl53l1x_calibration(port)``): ``{"port", "calibrated",
        "stored" (in flash), "pending" (this port's change waits for the flash: a motor is driving; this
        call writes it once they have stopped), "stamp", "offset", "offset_target", "offset_sd",
        "crosstalk", "crosstalk_target", "crosstalk_sd", "part_offset", "part_crosstalk"}`` - the
        ``*_target`` a calibration's distance (``None`` when the
        value was set by hand), ``*_sd`` the spread (standard deviation, mm) of the 50 distances it came
        from: the calibration's confidence; ``part_*`` the sensor's own values, read before the port was first
        calibrated and put back by ``clear_calibration()``."""
    def clear_calibration(self) -> bool:
        """Forget the calibration of this port, on the board too. The sensor then goes by the one from its factory.
        ``True`` says that it is gone; ``False`` that the board still has to erase it, because a motor is running.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print(far.clear_calibration())

        Put the sensor's own offset and crosstalk back and erase the port's stored calibration.
        ``True`` when nothing of it is left in flash; ``False`` while a motor drives (the next
        ``stored_calibration()`` writes it once they stop). ``RuntimeError`` when a motor drives and
        another calibration waits for the flash: stop the motors and call it again - until it succeeds the
        port's calibration may still be in force (on the sensor and in the record). ``OSError`` when the
        write fails. Nothing identifies the module: after swapping sensors on a calibrated port, clear the
        calibration and power the new sensor off and on to get its own values."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print(far.age())

        Milliseconds since the cached measurement was taken."""
    def close(self) -> None:
        """Stop the sensor and free its port. The board keeps the calibration. A program seldom needs this.

        Example::

            from evn import VL53L1X

            far = VL53L1X(15)
            print(far.distance())
            far.close()

        Stop ranging and release the port."""
    # def _cal_registers(self) -> bytes:
    #     Private bench hook (``tools/bench/mpy_vl53l1x_cal.py``): the chip's 0x16..0x1B and 0x1E..0x23
    #     (the crosstalk and offset register groups) read now, 12 bytes. Not part of the user API.
    # def _resets(self) -> int:
    #     Private bench hook (``tools/bench/mpy_vl53l1x_features.py``): how many times the driver soft-reset
    #     a sensor that answered but stopped measuring, since the port was attached. Not part of the user API.


class TCS3430:
    """A colour sensor on I2C port 1 to 16 that measures light much as your eye does, and infrared as well: light that
    you cannot see. Calibrate it once on its port, with ``calibrate_black()`` and ``calibrate_white()``; before that,
    white paper looks yellow to it.

    Example::

        from evn import TCS3430

        sensor = TCS3430(16)
        print(sensor.color())
        print(sensor.hsv())

    ams-OSRAM TCS3430 XYZ tristimulus colour / ambient light sensor with two IR channels (an EVN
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
    with ``age()`` growing; from then on every reading raises at once, whatever the wait (the readings resume
    by themselves when it is plugged back); ``ValueError("TCS3430 is closed")`` after ``close()``.
    """
    def __init__(self, port: int, /) -> None: ...
    def calibrate_black(self) -> None:
        """Take what the sensor sees now as black: have nothing in front of it, or something black, where it will read
        colours. ``hsv()`` and ``color()`` then count from there. The board keeps it for this port, after power-off
        too, so stop the motors first. Do ``calibrate_white()`` as well.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.calibrate_black()
            print(sensor.black_reference())

        Take the current reading as the black reference: nothing in front of the sensor (or a black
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
        """Take what the sensor sees now as white: put white paper in front, where it will read colours. ``hsv()`` and
        ``color()`` then use it. The board keeps it for this port, after power-off too, so stop the motors first. With
        ``auto=True`` it finds the best gain first and keeps that too.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.calibrate_white()
            print(sensor.white_reference())

        Take the current reading of a white target, under the module's own LED, as the reference
        white: each channel is divided by the white's and scaled to D65, so the white target reads
        ``s`` 0, ``v`` 100. Uncalibrated, the warm LED makes a white sheet read ``Color.YELLOW``. Stored
        for the port like ``calibrate_black()``, valid across ``gain()`` / ``integration_time()`` changes.
        ``ValueError`` when the reading is saturated (lower ``gain()``), when Y is under 5 % of full scale (too
        dark) or a channel is not at least 10 % above the black (not brighter than the black reference). ``auto`` meters first and stores the
        setting with the white, as ``ColorSensor.calibrate_white(auto=...)``."""
    # units: target %; min_rate samples/s; flicker Hz
    def exposure(self, mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict:
        """Does the light suit the sensor? It gives the answer in named parts: ``"gain"``, ``"integration_time"`` in
        ms, ``"levels"`` (X, Y, Z, in % of the most that it can measure) and ``"saturated"``, which is ``True`` when
        the light is too bright. It changes nothing.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.exposure())

        The setting in force and the latest reading against it, as ``ColorSensor.exposure()``
        (``"gain"`` 1, 4, 16, 64 or 128; ``"levels"``, ``"black_levels"``, ``"white_levels"`` X, Y, Z - the white
        as the chip reads it, net plus black). IR1 counts in ``"saturated"`` and in the meter's peak."""
    # units: target %; min_rate samples/s; flicker Hz
    def auto_exposure(self, mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0,
                      samples: int = 16) -> dict:
        """Find the best gain for the light that there is. Hold something white in front: it takes the highest gain at
        which white is not too bright. This ends with the program: ``store_exposure()`` keeps it.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.auto_exposure()
            print(sensor.gain())

        Meter the target in front and apply the setting for this program, as
        ``ColorSensor.auto_exposure()``."""
    @overload
    def store_exposure(self) -> None: ...
    @overload
    def store_exposure(self, forget: None, /) -> None:
        """Keep the gain and the ``integration_time()`` that are set now: every later program starts with them on this
        port, after power-off too. Stop the motors first. ``store_exposure(None)`` forgets them.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.gain(4)
            sensor.store_exposure()

        Store the gain and integration time in force as the port's default, as
        ``ColorSensor.store_exposure()``; ``store_exposure(None)`` forgets it."""
    def calibrate_gains(self, samples: int = 8) -> Tuple[float, ...]:
        """Measure how many times each gain really strengthens the light, and keep that for this port. Hold something
        black still in front of the sensor. You seldom need this: with it, white still reads as white after your
        program changes the gain.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.calibrate_gains())

        Measure the module's gain multipliers on a dark target (a black card at the sensor's height) and
        store them for the port, as ``ColorSensor.calibrate_gains()``."""
    @overload
    def black_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def black_reference(self, value: None, /) -> None:
        """The black that ``calibrate_black()`` took: (X, Y, Z), as at gain 1, so smaller than in ``raw()``. ``None``
        when there is none. ``black_reference(None)`` forgets it, on the board too.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            if sensor.black_reference() is None:
                print("calibrate the black first")

        The black reference as ``(X, Y, Z)`` per 1x-gain cycle, or ``None`` when none is taken;
        ``black_reference(None)`` clears it (and the stored one). Any other argument raises ``ValueError``
        (use ``calibrate_black()``)."""
    @overload
    def white_reference(self) -> Optional[Tuple[float, float, float]]: ...
    @overload
    def white_reference(self, value: None, /) -> None:
        """The white that ``calibrate_white()`` took: (X, Y, Z), as at gain 1, so smaller than in ``raw()`` and
        without the black. ``None`` when there is none. ``white_reference(None)`` forgets it, on the board too.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            if sensor.white_reference() is None:
                print("calibrate the white first")

        The reference white as ``(X, Y, Z)`` per 1x-gain cycle, net of the black, or ``None`` when none
        is taken; ``white_reference(None)`` clears it (and the stored one). Any other argument raises
        ``ValueError`` (use ``calibrate_white()``)."""
    def stored_calibration(self) -> dict:
        """What the board has kept for this port, each with its name. ``"calibrated"`` is ``True`` when there is a
        black or a white, ``"black"`` and ``"white"`` are the two, and ``"chip"`` is the kind of sensor that took
        them: a port keeps them for one sensor only. ``"error"`` says why the last one was not kept.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.stored_calibration())

        This port's stored colour calibration, as ``evn.color_calibration(port)``: ``"chip"`` is
        ``'TCS3430'`` for a record this sensor made, and ``"black"`` / ``"white"`` are then its ``(X, Y, Z)``
        - exactly ``black_reference()`` / ``white_reference()``."""
    def clear_calibration(self) -> bool:
        """Forget the black and the white of this port, and the gain settings kept with them. Stop the motors first.
        It gives ``True`` when the board has nothing of them left, and ``False`` when a motor still drives: then call
        ``stored_calibration()`` after it has stopped.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.clear_calibration())

        Forget the port's stored calibration (the stored exposure and gain steps too), then the one in
        force (both references); ``False`` while
        a running motor keeps the clear back and this sensor's old record is still in flash (the next
        ``stored_calibration()`` writes it once the motors stop); ``True`` when nothing of this sensor's is
        left in flash. A ``ColorSensor`` / ``GestureSensor`` record on the port is left alone.
        ``RuntimeError`` when another calibration waits for the flash (a motor is driving): nothing changes.
        ``OSError`` when the flash write fails: cleared all the same (stored and in force), and the next
        ``stored_calibration()`` retries the write."""
    def color(self) -> Optional[Color]:
        """The colour that comes nearest to what the sensor sees, one of ``detectable_colors()``. Compare it with
        ``==``. Calibrate the sensor once first.

        Example::

            from evn import TCS3430, Color

            sensor = TCS3430(16)
            if sensor.color() == Color.RED:
                print("red")

        The ``detectable_colors()`` entry the reading's ``hsv()`` matches - the same matcher as
        ``ColorSensor`` (Pybricks' rule) - or ``None`` when that set is empty. Calibrate first (once per
        port: ``calibrate_black()``, ``calibrate_white()``)."""
    def color_match(self) -> Tuple[Optional[Color], float]:
        """The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.color_match())

        ``(color(), confidence)`` from one reading: the confidence is 1.0 on the chosen colour and
        0.0 halfway between two (the shared ``ColorSensor`` definition). ``(None, 0.0)`` with no
        detectable colours."""
    @overload
    def detectable_colors(self) -> Sequence[Color]: ...
    @overload
    def detectable_colors(self, colors: Sequence[Color], /) -> None:
        """The colours that ``color()`` chooses from. With none given it shows them; give a list and it chooses from
        those alone.

        Example::

            from evn import TCS3430, Color

            sensor = TCS3430(16)
            sensor.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
            print(sensor.color())

        The colours ``color()`` chooses from. Default ``(Color.RED, Color.YELLOW, Color.GREEN,
        Color.BLUE, Color.WHITE, Color.NONE)``; anything that is not a ``Color`` raises ``TypeError``.
        A ``Color`` read from ``hsv()`` over a real target can be taught the same way."""
    def hsv(self) -> Color:
        """What the sensor sees as hue, saturation and value: ``.h`` is which colour (0 to 359 degrees), ``.s`` how
        strong it is (0 to 100 %) and ``.v`` how bright (0 to 100 %).

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.hsv())

        The reading as a ``Color`` (``.h`` 0..359, ``.s`` 0..100, ``.v`` 0..100): X, Y, Z net of the
        black reference, relative to the reference white (without one, to the full scale against D65),
        mapped to RGB with the sRGB standard's matrix and clamped to 0..100 %."""
    def xyz(self) -> Tuple[int, int, int]:
        """The newest measurement as the sensor counts it: (X, Y, Z). X is mostly the red light, Y mostly the green
        and Z the blue. ``raw()`` gives the infrared too.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            x, y, z = sensor.xyz()
            print(y)

        ``(X, Y, Z)`` raw counts."""
    def raw(self) -> Tuple[int, int, int, int]:
        """The newest measurement as the sensor counts it: (X, Y, Z, infrared). X is mostly the red light, Y mostly
        the green and Z the blue. More light gives a bigger number: up to 1023 as the sensor starts, and more with a
        longer ``integration_time()``.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            x, y, z, infrared = sensor.raw()
            print(y)

        ``(X, Y, Z, IR1)`` raw counts."""
    def ir(self) -> int:
        """How much infrared the sensor sees, as it counts it: light that lies next to red, which you cannot see. A
        bigger number is more.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.ir())

        The IR1 channel (687..830 nm at half response), raw counts."""
    def ir2(self) -> int:
        """How much of a second kind of infrared the sensor sees, further away from red than that of ``ir()``. A
        bigger number is more. It measures when you ask, so it takes longer than the others.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.ir2())

        The IR2 channel (from 827 nm), raw counts, **measured now**: the chip reads X and IR2 through one
        ADC, so the firmware switches it to IR2 for one cycle and back. It returns after about two cycles
        plus a few ms (~12 ms at the default 2.78 ms, ~0.2 s at 100 ms); ``xyz()`` keeps its last reading
        meanwhile. Every call measures again; a call straight after another first lets one X reading
        through, so it takes about four cycles plus a few ms (~25 ms at 2.78 ms) and ``xyz()`` gets a new
        reading at least that often (up to ~30 ms apart at 2.78 ms), even with ``ir2()`` in a loop. No clip
        flag of its own (``saturated()`` is about the X / Y / Z / IR1 reading): an IR2 at the full scale
        (``integration_time()``) is clipped."""
    def xy(self) -> Optional[Tuple[float, float]]:
        """Which colour the light has, without how bright it is: the x and the y of the colour chart that scientists
        use, each from 0 to 1. ``None`` in the dark. It does not use your calibration, so take it for comparing only.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.xy())

        ``(x, y)`` = X / (X + Y + Z), Y / (X + Y + Z) of the raw counts - **uncalibrated** chromaticity
        (no per-unit matrix) - or ``None`` in the dark."""
    def saturated(self) -> bool:
        """``True`` when the light was too bright for the last measurement, so that its numbers are wrong. Use a lower
        ``gain()``.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            if sensor.saturated():
                sensor.gain(16)
            print(sensor.color())

        ``True`` when the latest reading clipped (analog saturation or a channel at the digital full
        scale): lower ``gain()`` or shorten ``integration_time()``."""
    @overload
    def gain(self) -> int: ...
    @overload
    def gain(self, n: int, /) -> None:
        """How many times the sensor strengthens the light it measures: 1, 4, 16, 64 or 128. With no number it gives
        the gain now, 64 if you never stored another. More helps in the dark; too much, and ``saturated()`` is
        ``True``.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.gain(16)  # for a bright floor
            print(sensor.raw())

        The analog gain: 1, 4, 16, 64 (the default) or 128 (typical ratios 1 : 4 : 16 : 66 : 137);
        anything else raises ``ValueError``. Waits for the first reading at the new gain."""
    @overload
    def integration_time(self) -> float: ...
    @overload
    # units: ms ms
    def integration_time(self, ms: float, /) -> float:
        """How long one measurement takes, in milliseconds: 2.78 to 711.7, and 2.78 if you never stored another.
        Longer gives finer numbers, but fewer of them a second. It gives the time that is set, in steps of 2.78.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.integration_time(100))

        The integration time in ms, 2.78..711.7 in 2.78 ms steps (``ValueError`` outside): the nearest
        step is set and returned. Full scale is (steps x 1024 - 1) counts, 65535 from 178 ms up. Waits for
        the first reading under the new time."""
    @overload
    def wait_time(self) -> float: ...
    @overload
    # units: ms ms
    def wait_time(self, ms: float, /) -> float:
        """A pause after each measurement, in milliseconds: 0 (none, as the sensor starts) to 8540. It gives the pause
        that is set. You seldom need this: it saves a little power, and new measurements come less often.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.wait_time(100))

        A pause between cycles, 0 (off, the default) .. 8540 ms: 2.78 ms steps up to 711.68 ms, then the
        chip's long wait in 33.36 ms steps. A reading comes every integration + wait. Returns the value set
        (the int ``0`` when off); ``ValueError`` outside the range. Waits for the first reading under it."""
    @overload
    def autozero(self) -> Tuple[int, int]: ...
    @overload
    def autozero(self, nth: int, mode: int = 0, /) -> None:
        """How often the sensor measures its own zero again. ``nth`` is 127 for once at the start (as it comes), 1 to
        126 for once in so many measurements, 0 for never. With no number it shows the setting. You seldom need this.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.autozero(100)
            print(sensor.autozero())

        The chip's auto-zero (the ADC offset search, AZ_CONFIG): ``nth`` 127 = only at the first cycle
        after a start (the default), 1..126 = every nth cycle, 0 = never; ``mode`` 0 = each search starts
        from zero, 1 = from the last offset (faster on average, slower in the worst case). The getter returns
        ``(nth, mode)``. Out of range: ``ValueError``. Waits for the first reading under it."""
    @overload
    def thresholds(self) -> Tuple[int, int, int]: ...
    @overload
    def thresholds(self, low: int, high: int, persistence: int = 1, /) -> None:
        """Give the sensor a range for its blue light, the Z of ``raw()``: ``interrupt()`` turns ``True`` when it is
        below ``low`` or above ``high`` (0 to 65535), for ``persistence`` measurements in a row (1 if you do not say).
        You seldom need this: an ``if`` does the same.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.thresholds(100, 900)
            print(sensor.thresholds())

        A window on the **Z** channel (CH0, the channel the chip's own ALS thresholds watch): Z below
        ``low`` or above ``high`` for ``persistence`` consecutive cycles (0 = every cycle, 1, 2, 3, 5, 10 ..
        60) latches ``interrupt()`` until ``clear_interrupt()``. The chip's rule, applied by the firmware to
        every cycle it reads (the chip's own would take away the flag that marks a new reading, and its INT
        pin is not wired). Setting them clears the flag. Defaults 0, 0, 0 (the chip's). ``thresholds(low)``
        alone raises ``TypeError``; values outside 0..65535 or another persistence raise ``ValueError``."""
    def interrupt(self) -> bool:
        """``True`` once the blue light has left the range of ``thresholds()``, even if it came back since. It stays
        ``True`` until ``clear_interrupt()``. Set ``thresholds()`` first: before that it is ``True`` in any light.

        Example::

            from evn import TCS3430, wait

            sensor = TCS3430(16)
            sensor.thresholds(100, 900)
            wait(1000)
            print(sensor.interrupt())

        The thresholds' latched flag. At a persistence of 0 ("every cycle", as it is before ``thresholds()``) it is set on every
        cycle whatever the thresholds are, as the chip's: pass a persistence of 1 or more for a flag that
        means "Z left the window". ``OSError`` while the sensor is unplugged."""
    def clear_interrupt(self) -> None:
        """Make ``interrupt()`` read ``False`` again, until the blue light next leaves the range of ``thresholds()``.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            sensor.thresholds(100, 900)
            sensor.clear_interrupt()

        Clear the latched ``interrupt()`` flag."""
    def age(self) -> int:
        """How old the last measurement is, in milliseconds.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.age())

        Milliseconds since the cached reading was taken."""
    def close(self) -> None:
        """Let go of the sensor and free its port, so that another sensor can use the port.

        Example::

            from evn import TCS3430

            sensor = TCS3430(16)
            print(sensor.color())
            sensor.close()

        Power the chip down and release the port."""


def core1_status() -> Optional[Tuple[int, int, int, int, int, int]]:
    """You seldom need this: does the board keep time for the motors? It gives six whole numbers, or ``None`` when the
    motors' control does not run. The last two count the steps that were missed and those that came late: both should
    stay 0 while a motor runs.

    Example::

        import evn

        status = evn.core1_status()
        if status is not None:
            print("missed:", status[4], "late:", status[5])

    ``(ticks, period_min_us, period_max_us, exec_max_us, missed, late)`` of the 1 kHz motion engine,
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
    """Tell the board which motor is on ``port`` (1 to 4). It keeps that, so later programs need only ``Motor(port)``.
    ``model`` is a name such as ``"EV3 Large"``, ``"EV3 Medium"`` or ``"NXT"``. For ``"custom"`` add
    ``counts_per_rev``, and if you know them ``rated_voltage`` (mV) and ``no_load_speed`` (degrees a second).
    Calibrate a new motor afterwards. No ``Motor`` may use the port now.

    Example::

        import evn

        evn.configure_motor(3, "EV3 Medium")
        print(evn.motor_config(3)["model"])

    Say what is on motor port 1..4 and store it on the board, so a plain ``Motor(port)`` runs that motor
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
    """What the board has set for the motor on ``port`` (1 to 4), each with its name: ``"model"`` is the motor's name,
    and ``"stored"`` is ``True`` when the board keeps it after the power is off.

    Example::

        import evn

        config = evn.motor_config(3)
        print(config["model"])

    What motor port 1..4 runs now: ``{"port", "model" ('EV3 Large' / 'EV3 Medium' / 'NXT' /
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
    """What the board keeps from calibrating the compass on I2C port 1 to 16, each with its name. ``"calibrated"`` is
    ``True`` once that was done. Your program need not make the ``Compass`` for it.

    Example::

        import evn

        print(evn.compass_calibration(10)["calibrated"])

    The stored compass calibration of I2C port 1..16 (``Compass.calibrate_stop()``), without opening
    a Compass: the same dict as ``Compass.stored_calibration()``."""

def color_calibration(port: int, /) -> dict:
    """What the board keeps from calibrating the colour sensor on I2C port 1 to 16, each with its name.
    ``"calibrated"`` is ``True`` once black or white was measured. Your program need not make the ``ColorSensor`` for
    it.

    Example::

        import evn

        print(evn.color_calibration(1)["calibrated"])

    The stored colour calibration of I2C port 1..16 (``ColorSensor`` / ``GestureSensor`` / ``TCS3430`` /
    ``HiTechnicColorSensor`` ``calibrate_black()`` / ``calibrate_white()``), without opening a sensor:
    ``{"port", "calibrated", "chip" ('TCS34725' / 'APDS9960' / 'TCS3430' / 'HiTechnic Color V2' /
    'HiTechnic Color V1' / None), "stored", "pending", "stamp", "black", "white", "error", "exposure",
    "gain_steps"}``, the same dict as ``stored_calibration()``; ``black`` / ``white`` are ``(C, R, G, B)`` per
    cycle at 1x gain, the TCS3430's ``(X, Y, Z)``, a HiTechnic's ``(R, G, B)`` counts; ``exposure`` the stored
    ``{"gain", "integration_time", "mode"}`` the sensor starts at (or None), ``gain_steps`` its measured gain
    multipliers (or None); ``calibrated`` means a black or a white. One colour calibration per port:
    calibrating another colour sensor on a port replaces the record there; ``"chip"`` says whose it is."""

def imu_calibration(port: int, /) -> dict:
    """What the board keeps from calibrating the motion sensor on I2C port 1 to 16, each with its name.
    ``"calibrated"`` is ``True`` once that was done. Your program need not make the ``IMU`` for it.

    Example::

        import evn

        print(evn.imu_calibration(8)["calibrated"])

    The stored IMU calibration of I2C port 1..16 (``IMU.calibrate()``), without building an IMU: the
    same dict as ``IMU.calibration()``."""

def vl53l1x_calibration(port: int, /) -> dict:
    """What the board keeps from calibrating the ``VL53L1X`` distance sensor on I2C port 1 to 16, each with its name.
    ``"calibrated"`` is ``True`` once that was done. Your program need not make the ``VL53L1X`` for it.

    Example::

        import evn

        print(evn.vl53l1x_calibration(15)["calibrated"])

    The stored VL53L1X offset / crosstalk calibration of I2C port 1..16 (``VL53L1X.calibrate_offset()``,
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
    """The date and the time as one number: the seconds since the start of 1970, in world time (UTC). It is 0 until a
    computer has set it, because the board forgets the time when it is switched off. With a number you set it.

    Example::

        import evn

        seconds = evn.clock()
        if seconds == 0:
            print("the clock is not set")
        else:
            print(seconds)

    The board's wall clock as seconds since 1970-01-01 UTC; 0 until a host sets it (no battery-backed
    clock, no epoch time in the build). With an argument it is set first (a date in 2025..2105, else
    ``ValueError``). The extension's console sets it at every connect; ``calibration(port)["stamp"]``
    is this clock at the time of the calibration."""

def clear_calibration(port: int, /) -> None:
    """Make the board forget what it measured when it calibrated the motor on ``port`` (1 to 4). Use it before you put
    another motor on that port, then calibrate the new one. Nothing turns. The port must be free: no ``Motor`` may use
    it.

    Example::

        import evn

        evn.clear_calibration(3)

    Forget motor port 1..4's calibration, record and running numbers: the port goes back to its motor's
    compiled defaults as if ``calibrate()`` had never run. Nothing moves. Port free (``OSError(EBUSY)``
    while a Motor holds it) and every motor stopped; ``RuntimeError`` says why a refusal changed nothing."""

def reset_cause() -> str:
    """Why the board started last: ``'watchdog'`` when it hung and started itself again, ``'normal'`` for every other
    start.

    Example::

        import evn

        if evn.reset_cause() == "watchdog":
            print("the board hung and started again")

    ``"watchdog"`` after a watchdog reboot, else ``"normal"``."""

def bootloader() -> None:
    """Let the motors go and restart the board so that it takes new firmware: it then shows up on your computer as a
    drive, ``RPI-RP2``. Your program ends there. To get back without new firmware, switch the board off and on.

    Example::

        import evn

        evn.bootloader()

    Coast the motors and reboot into BOOTSEL (the RPI-RP2 drive) for flashing."""

# def _calibration(port: int, /) -> Optional[Tuple[bool, bool, int, int, int, int, int, int, int, int, Optional[str], Optional[str], int]]:
#     Bench hook, not for programs (``calibration(port)`` is the public view). Nothing moves: the ADRC calibration port 1..4 is running as
#     (valid, stored, b0, tau_ms, v_break_mv, v_f_mv, k_vss, dt_mean_us, vbus_mv, vbus_pulse_mv,
#     warning, error, fit_max_us). ``warning`` says what is wrong with the record found in flash (made for another
#     motor model: refused; gains implausible for this port's model: applied anyway); ``error`` why the
#     last calibrate() on this port failed or was refused. None entries when there is nothing to say.

# def _encoder_table(port: int, /) -> Tuple[Tuple[int, int, int, int], Tuple[int, int, int, int], int, Tuple[int, int, int, int], Tuple[int, int, int, int], Optional[str], int, int]:
#     Bench hook, not for programs. Nothing moves: ``(table_fwd, table_rev, rev_shift, widths_fwd, widths_rev, note, pin_state,
#     step_mod_4)`` for motor port 1..4 — the substep phase tables the port runs, one per direction of turning
#     (``(0, 64, 128, 192)`` is the balanced default) and the reverse table's gauge in substeps (0 unless the
#     calibration found the hysteresis on the pinned channel), the phase widths the last ``Motor.calibrate()``
#     measured in each direction (all zero when none this boot), ``None`` or which direction could not be
#     timed / why the default was kept, and the boot-consistency values ``tools/bench/mpy_encoder_seed.py``
#     checks.

# def _encoder_phases(port: int, duty: Optional[float] = None, install: bool = False) -> Tuple[int, int, int, int, int]:
#     Bench hook, not for programs. THE SHAFT TURNS: spins free port 1..4 open loop at ``duty`` (default 0.4,
#     the sign picks the direction, 0.15..0.80) and returns its four quadrature phase widths in substeps and
#     the raw direction ``(p0, p1, p2, p3, dir)``; nothing is stored, the port's table is put back
#     (``install=True`` keeps the measured one in RAM until the next reset). Coasts on every path.

# def _cogging(port: int, amp_mv: Optional[int] = None, /) -> Tuple[float, int, bool, float,
#                                                                  Optional[Tuple[float, float]],
#                                                                  Optional[Tuple[float, float]]]:
#     Bench hook, not for programs. Nothing moves: the cogging feed-forward in force on port 1..4 as
#     ``(period_edges, amp_mv, phase_ok, phase_edges, fwd, rev)`` (period 0 = off). The phase is a running
#     mean of the shaft's coasted rests; ``fwd`` / ``rev`` are the means of the rests it reached turning
#     forward / back, each ``(phase_edges, weight)`` (weight 0..1 grows with the rests and their agreement)
#     or ``None`` while there is none. ``phase_ok`` is False and the means ``None`` from every
#     ``calibrate()`` that succeeds and every ``configure_motor()`` / ``Motor(port, model=)`` that changes
#     the port's motor (a new encoder frame; one naming the motor already in force changes nothing) until
#     the next 0.3 s coasted rest; a waiting ``calibrate()`` returns after that rest (at most 0.6 s), so
#     right after it ``phase_ok`` is True with one mean of weight 0.125. ``amp_mv`` (0..12000, 0 = the
#     feed-forward off, the phase kept) overrides the amplitude until the next ``calibrate()`` /
#     ``configure_motor()``; the call waits (at most 5 ms) for the motion engine to apply it, so the tuple
#     it returns reads the new amplitude.

# def _cogging_survey(port: int, /) -> Optional[Tuple[float, ...]]:
#     Bench hook, not for programs. Nothing moves: the rest positions (encoder edges from where the
#     calibration started) the detent survey of port 1..4's last finished ``calibrate()`` noted; None when
#     no calibration has finished there since boot.

# def _nudges(port: int, /) -> int:
#     Bench hook, not for programs. Nothing moves: the hold nudges Core 1 has fired on port 1..4 since
#     boot.

# def _hunt_breaks(port: int, /) -> int:
#     Bench hook, not for programs. Nothing moves: the times the hunt breaker (MC-63) re-settled a hold
#     that swung to and fro on port 1..4 since boot, 0..255 - it wraps, so take (after - before) % 256
#     around a trial. It does not change while the port runs an EV3 Large (or a custom motor of its
#     control class): the breaker is off there.

# def _imu_cal_record(port: int, record: Optional[bytes] = ..., /) -> Union[bytes, int, None]:
#     Bench hook, not for programs (``imu_calibration(port)`` is the public view). Nothing moves. With
#     ``port`` (I2C 1..16) alone: the port's stored IMU calibration as bytes (the record's version, then the
#     record as the flash page holds it), or None when it has none. With ``record``: those bytes are written
#     back (None clears the port) and the store's result returned, 1 = in flash, 0 = waiting in RAM because
#     a motor is driving (the flash is never written then). A record of another length or version, or one
#     ``IMU.calibrate()`` could not have made, raises ``ValueError`` and nothing is written. The IMU benches
#     take the record first and put it back in their ``finally``; an open ``IMU`` keeps what it applied until
#     it is opened again.
def reset(*, start: bool = False) -> None:
    """Let the motors go and start the board again, as if you switched it off and on. Then ``main.py`` waits for a
    press of the button; with ``start=True`` it runs at once.

    Example::

        import evn

        evn.reset()

    Coast the motors and reboot the board. After the reboot ``main.py`` waits for a press of the
    user button as after a power-on; ``start=True`` makes that one boot run it at once (what the
    extension's *Upload and run now* does)."""

def autostart(on: Optional[bool] = None, /) -> bool:
    """With ``True``, ``main.py`` runs as soon as the board is switched on, without a press of the button. The board
    does not keep it: write it in the file ``boot.py``, which runs at every start. It gives what is set now.

    Example::

        import evn

        evn.autostart(True)

    Whether ``main.py`` starts at boot without the user-button press (default ``False``: the board
    waits, LED blinking, and runs ``main.py`` again at the next press once it has ended). Not
    stored: put ``evn.autostart(True)`` in ``boot.py`` for a board that must run unattended."""

# def _chip_reset() -> dict:
#     Bench hook, not for programs: the RP2040's last chip-level reset as ``{"had_por", "had_run", "had_psm_restart"}``
#     (power-on or brown-out, the RESET key, a debugger). A software reboot leaves them as they were.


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
    they were told; the sensors keep being refreshed all the way). A wait that is long enough also tidies the
    memory (``gc.collect()``), about once for every 16 KB the program has made."""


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
        """Stop the stopwatch for a while: ``time()`` stays the same until ``resume()``.

        Example::

            from evn import StopWatch, wait

            watch = StopWatch()
            wait(500)
            watch.pause()
            wait(1000)  # this second does not count
            print(watch.time())  # about 500

        Stop counting; ``time()`` holds its value until ``resume()``."""
    def resume(self) -> None:
        """Let the stopwatch go on after ``pause()``, from the time where it stopped.

        Example::

            from evn import StopWatch, wait

            watch = StopWatch()
            wait(500)
            watch.pause()
            wait(1000)  # this second does not count
            watch.resume()
            wait(500)
            print(watch.time())  # about 1000

        Continue counting after ``pause()`` (no effect while running)."""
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
    """Works out where the robot is on the floor, from its two wheels, and from an ``IMU`` and a ``Compass`` when you
    give their ports. Give the ports of the left and the right motor, then ``wheel_diameter`` and ``axle_track`` in
    mm. ``reverse_left=True``: the left motor is built in the other way round. A ``DriveBase`` with ``imu=`` has one
    already: ``robot.pose``.

    Example::

        from evn import Pose

        pose = Pose(1, 2, 62.4, 178, reverse_left=True)
        print(pose.position())
        print(pose.heading())

    The robot's planar pose from any subset of the two drive encoders, an ``IMU`` and a ``Compass``.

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

    One ``Pose`` per robot. ``with Pose(...) as pose:`` is the idiom - ``__exit__`` is ``close()``. A ``Pose`` dropped inside a function, or closed, is released at
    once; a bare temporary in the same statement scope (``Pose(...).heading()`` then ``Pose(...)``) can survive
    one collection: a ``Pose(...)`` on other sources then raises ``OSError`` - use a function, ``with``, or ``close()``.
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
    coasted), the readings and ``Pose(...)`` raise ``RuntimeError``, and ``reset()``, ``correct()`` and
    ``settings(...)`` raise ``OSError`` (EIO: the motor core did not answer) - ``evn.reset()`` starts it again.
    Every method raises ``ValueError("Pose is closed")`` after ``close()``."""
    # units: wheel_diameter mm (across one wheel); axle_track mm (between the two wheels, middle to middle)
    # units: declination deg
    def __init__(self, left: Optional[int] = None, right: Optional[int] = None,
                 wheel_diameter: Union[None, float, Tuple[float, float]] = None,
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
        """Which way the robot faces, in degrees from 0 to 360. 0 is how it stood at the start, and 90 is a quarter
        turn to the right of that; after a full turn it is 0 again. With a compass 0 is north.

        Example::

            from evn import Motor, DriveBase, Direction, IMU

            imu = IMU(8)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            robot.turn(90)
            print(robot.pose.heading())  # about 90

        Degrees clockwise from north, 0..360."""
    def velocity(self) -> Tuple[float, float]:
        """How fast the robot moves: forward in mm a second, and turning in degrees a second (above 0: to the right).

        Example::

            from evn import Motor, DriveBase, Direction, IMU, wait

            imu = IMU(8)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            robot.drive(100, 0)
            wait(1000)
            print(robot.pose.velocity())
            robot.stop()

        (forward speed mm/s, yaw rate deg/s clockwise)."""
    def state(self) -> Tuple[float, float, float, float, float]:
        """Five numbers at once: ``x`` and ``y`` in mm, which way the robot faces in degrees, how fast it drives in mm
        a second, and how fast it turns in degrees a second (above 0: to the right).

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            x, y, heading, speed, turning = pose.state()
            print(x, y, heading)

        (x, y, heading, speed, yaw rate)."""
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
        """The sizes that the pose works with now, in mm: half the width of the left wheel, half that of the right
        wheel, and the distance between the wheels. They are the ones you gave; with a compass and no motion sensor
        the pose makes them better while the robot drives.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            print(pose.parameters())

        (r_left, r_right, track) in mm: the wheel geometry the filter runs on, starting from the geometry the pose
        was given (the constructor's, the DriveBase's or ``settings()``). With the wheels and a compass WITHOUT an IMU
        the compass heading refines it as the robot drives. With an IMU it stays as given, except that a compass can
        nudge it slightly after a time gap (a program that stalled) or while the IMU is silent, the steps where the
        wheels carry the heading. Without a compass nothing changes it."""
    @overload
    def settings(self) -> Tuple[float, float]: ...
    @overload
    # units: wheel_diameter mm; axle_track mm; gyro_noise deg/s; compass_noise deg; accel_noise mm/s^2
    # units: lateral_noise mm/s^2
    def settings(self, *, wheel_diameter: Union[None, float, Tuple[float, float]] = None,
                 axle_track: Optional[float] = None,
                 gyro_noise: Optional[float] = None, compass_noise: Optional[float] = None,
                 accel_noise: Optional[float] = None, lateral_noise: Optional[float] = None,
                 gyro_bias_walk: Optional[float] = None, accel_bias_walk: Optional[float] = None) -> None:
        """With no numbers it gives ``wheel_diameter`` and ``axle_track`` in mm. With names it sets them, until the
        program ends: only for a pose without a ``DriveBase``, which has its own sizes. The other names are for
        experts: how far the pose trusts each sensor, as ``noise()`` shows them.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            pose.settings(axle_track=180)
            print(pose.settings())

        ``settings()`` -> (wheel_diameter mm, axle_track mm), of two different wheels their mean (``parameters()`` has
        each wheel's radius); ``noise()`` reads the noise figures below.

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
        calibrated geometry (1..1000 / 1..2000 mm); ``wheel_diameter`` may be the two wheels' ``(left, right)``, at
        most a tenth apart, here and in ``Pose(...)``, as ``DriveBase`` takes them. The axle track that matters is the effective one, between the two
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
        """What the pose was made with: ``'wheels'``, ``'imu'``, ``'compass'``, those that you gave it. ``sources()``
        says which of them it uses now.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            print(pose.configured())

        The sources the object was built with."""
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
        """Say where the robot is now: ``x`` and ``y`` in mm, and ``heading`` in degrees. What you leave out becomes
        0. The robot does not move.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            pose.reset(x=100, y=200, heading=90)
            print(pose.position())

        Set the pose (mm, mm, degrees clockwise from north); biases and wheel parameters are kept. An argument
        left out is 0, as in ``DriveBase.reset()``: ``reset(heading=90)`` also puts x and y at 0 (``correct()``
        measures only what it is given). A reset is a re-framing, never a command: a ``DriveBase`` with
        ``use_gyro(True)`` re-anchors its ideal robot on the new pose and nothing moves - to make the robot drive
        out an offset an outside reference revealed, use ``correct()`` instead. With a compass the new frame is kept: the compass is re-referenced to it
        from up to 16 readings taken while the heading is still the reset's and the robot stands still (for 0.3 s
        its wheels not commanded to move and within about one encoder step of where they were: a motor holding its
        position and hunting a step back and forth is still) - at once from those taken before the reset (a turn
        may follow at once, and a straight driven since does not spoil them), else from the next ones (about 1 s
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
    # units: x mm; y mm; heading deg; position_error mm; heading_error deg
    def correct(self, x: Optional[float] = None, y: Optional[float] = None, heading: Optional[float] = None, *,
                position_error: float = 1.0, heading_error: float = 0.5, at: Optional[int] = None,
                point: Optional[Tuple[float, float]] = None) -> None:
        """Tell the pose what you know better: the robot is at ``x`` or ``y`` (mm) or faces ``heading`` (degrees),
        because it stands at a wall or a line. What you leave out you did not measure. The robot does not jump there:
        only the pose changes, and ``use_gyro(True)`` then steers it back to its path.

        Example::

            from evn import Motor, DriveBase, Direction, IMU

            imu = IMU(8)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            robot.straight(300)
            robot.pose.correct(y=305)  # measured on the floor: 305 mm
            print(robot.pose.position())

        Correct the pose from a fix taken outside the robot's own sensors: a wall at a known distance, a line
        edge at a known place, the robot squared up against a wall. ``x`` and ``y`` in mm (East / North) and
        ``heading`` in degrees clockwise from north, the units and frame of ``position()`` and ``heading()``; a
        coordinate left at ``None`` is not measured (it can still move, since the errors go together: a robot found
        20 mm to the right after 400 mm was also heading 3 degrees to the right). Each one given is weighed against the pose's own uncertainty
        (``covariance()``) as a measurement with this 1-sigma error: ``position_error`` mm (0.01..10000, 1 by
        default) and ``heading_error`` degrees (0.01..180, 0.5 by default) - a small error moves the pose almost
        all the way to the fix, a large one only a little. A fix is never refused for being far off. Each call is
        one more measurement: correct once per independent reading (the same reading given twice counts twice).

        ``at`` is the ``time.ticks_us()`` (not ``ticks_ms()``) the reading was taken at, a few milliseconds ago (``None``: now). A sensor's reading is already
        some milliseconds old when the program has it - 10 mm of travel at 500 mm/s after 20 ms - so the fix is
        compared with where the pose was at that instant and the difference is applied now. The Pose remembers
        at least the last 70 ms (16 steps), until a ``reset()`` or a compass re-framing: read the sensor, then
        call ``correct()`` at once.

        ``point=(forward, left)`` (mm, each at most 1000): ``x`` and ``y`` are where this point of the robot is, for
        example a bumper or a sensor ``forward`` mm ahead of the middle of the wheel axle and ``left`` mm to its left.
        ``None``: the middle of the axle itself, which ``position()`` gives.

        Unlike ``reset()`` this is not a re-framing: a ``DriveBase`` with ``use_gyro(True)`` sees the corrected
        pose at its next step and drives the robot to its path, so the error the fix revealed is removed from the
        robot, not only from the numbers (an error to the side at the next move that drives forward; about 100 mm at
        most in one move). Two sensors read at the same instant can be given in one call or in two
        with the same ``at``. ``ValueError`` for a value that is not finite or an error out of its range, an
        ``at`` in the future, older than the Pose remembers or from before a ``reset()``, or more than four
        corrections made since ``at``; ``OSError`` (EIO) when the motor core did not answer."""
    # units: x mm; y mm; point mm (forward, left); level % (0 is black, 100 is white)
    def correct_line(self, eye: ColorSensor, /, *, x: Optional[float] = None, y: Optional[float] = None,
                     point: Tuple[float, float], level: float = 50, edge: str = "dark") -> Optional[float]:
        """Put the pose right when a calibrated colour sensor crosses the edge of a line. Give the edge's place,
        ``x=`` or ``y=``, and ``point``, where the sensor is: how far ahead of the axle's middle and how far to its
        left, all in mm. It gives ``None`` until the edge has passed, then how sure it is (mm).

        Example::

            from evn import Motor, DriveBase, Direction, IMU, ColorSensor

            imu = IMU(8)
            sensor = ColorSensor(1)
            left = Motor(1, Direction.COUNTERCLOCKWISE)
            right = Motor(2)
            robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                              imu=8)
            if robot.straight(400, until=(sensor, 50)):  # stop at the line
                print(robot.pose.correct_line(sensor, y=300, point=(60, 0)))

        Correct the pose when a colour sensor crosses the edge of a line whose place you know. Call it in your loop
        while the robot drives. It gives ``None`` until the edge passes under the sensor, then the correction's error in
        mm (how sure it is), once for each edge. Give ``x=`` for a line that runs north to south or ``y=`` for one that
        runs east to west: where the edge you meet is, in the frame of ``position()``. ``point=(forward, left)``: where
        the sensor is on the robot, in mm from the middle of the axle.

        ``edge``: ``"dark"`` (from light onto dark), ``"light"`` (from dark onto light) or ``"any"``. ``level``
        (20..80): how white, in percent, the edge is taken at. Calibrate the sensor first (``calibrate_black()``,
        ``calibrate_white()``). The edge's own instant is worked out from the samples on both sides of it, so the speed does
        not shift it. Call it every few milliseconds: the longer between two calls, the larger the error. Make one
        ``correct_line()`` for each sensor in a loop: a second one with another ``edge`` or ``level`` does not get the
        edge the first has seen. The ground must read at least 10 above ``level`` and the line 10 below it, so put
        ``level`` half way between the two. After ``straight(until=)`` one call is enough: it uses the edge the robot
        stopped at (``None`` when the robot turned while it stopped). ``ValueError`` without the two calibrations, outside the ranges, or for a sensor too slow
        (``integration_time()`` and ``wait_time()`` over 20 ms together)."""
    # units: x mm; y mm; point mm (forward, left); facing deg (0: ahead, 90: to the right); position_error mm
    def correct_wall(self, sonic: DistanceSensor, /, *, x: Optional[float] = None, y: Optional[float] = None,
                     point: Tuple[float, float], facing: float = 0, position_error: Optional[float] = None) -> Optional[float]:
        """Put the pose right by the distance to a wall. Give the wall's place, ``x=`` or ``y=``, and ``point``, how
        far the sensor is ahead of the axle's middle and to its left, all in mm. ``facing=90`` (degrees) when it looks
        to the right. It gives how sure it is, in mm, or ``None`` with nothing new to measure.

        Example::

            from evn import Pose, DistanceSensor

            front = DistanceSensor(5)
            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            front.read()
            print(pose.correct_wall(front, y=800, point=(60, 0)))
            print(pose.position())

        Correct the pose from the distance to a wall whose place you know. Gives the correction's error in mm (how sure
        it is), or ``None`` when there is no new reading since the last call or no target. Give ``x=`` for a wall that
        runs north to south or ``y=`` for one that runs east to west, in the frame of ``position()``. ``point=(forward,
        left)``: where the sensor is on the robot, in mm from the middle of the axle. ``facing``: which way it looks, in
        degrees clockwise from the robot's front (90: to the right).

        The sensor should look at the wall nearly square. The error is 5 mm and 4 % of the distance, more while driving;
        ``position_error`` (0.01..10000 mm) sets your own. ``ValueError`` for a ``timing_budget()`` over 40 ms, whose
        reading would be too old for the pose."""
    def close(self) -> None:
        """End the pose, so that your program can make another one. It takes no more questions after that.

        Example::

            from evn import Pose

            pose = Pose(1, 2, 62.4, 178, reverse_left=True)
            print(pose.position())
            pose.close()

        Stop the pose service and release it, so a new ``Pose`` can be made. Idempotent; every other call then raises ``ValueError("Pose is closed")``."""
    # def _stats(self) -> Tuple[int, int, int, int, int, int, int, int, int]:
    #     Bench diagnostic: (steps, rejected wheel updates, rejected lateral updates, rejected magnetometer updates,
    #     the yaw-rate row's reject run, wheel-gate escapes taken, steps the wheels took while the IMU was silent or
    #     behind - its newest sample older than three of its periods (15 ms in DMP mode), as through a busy moment of
    #     the program, which the motor core steps on the wheels every 5 ms -, steps that integrated a time gap - over
    #     100 ms between two of the motor core's steps, whose exact encoder travel is integrated as one arc -, compass
    #     samples dropped before the filter because their field was not the Earth's).
    # def _bias(self) -> Tuple[float, float]:
    #     Bench diagnostic: (the filter's gyro bias deg/s, its sigma deg/s) - in the filter's frame,
    #     counterclockwise positive, unlike ``heading()``.
    # def _slices(self) -> Tuple[int, int, int, int, int, int, int, int, int, int]:
    #     Bench diagnostic: the estimator's work on the motor core since the Pose started - (ticks, publishes,
    #     predictions, rows, compass steps, commands, torn snapshots, snapshot retries, re-framings, refused commands);
    #     a rate is the difference of two reads over a window.
    # def _step(self, dt: float, gyro_z: float, accel_x: float, accel_y: float, wl: float, wr: float, mag: float, /) -> Tuple[float, ...]:
    #     Bench hook: one filter step on SI values (nan = absent source); returns the SI state. A test Pose only
    #     (built with ``_test=True``): ``ValueError`` on any other. A test Pose's ``sources()`` reads empty: no
    #     driver feeds it, only the values passed here.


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
    sets it when it connects); a name that is taken (no clock, ``timestamp=False``, two saves in one second) gets
    ``_1``, ``_2`` ... rather than overwrite a file, and ``save(path)`` does not create the folder. ``append=True`` adds the rows to an
    existing file: each save writes its own ``#`` lines first, so a reader sees where a run begins, and only the
    first one the row of column names (before firmware 0.2.85 only the first save wrote ``#`` lines).
    EVN's own: ``size`` = bytes of RAM for the samples (1024..1000000; the default 32 kB holds about 4 s of
    one 1 kHz channel before its first halving); ``autosave`` = a DataLog not yet saved (still recording, or
    stopped) is stopped and saved by itself when ``main.py`` ends, the editor's Run finishes, the board
    soft-reboots or its ``with`` block ends, once the motors coast (a motor still driving is reported, not
    saved, and a ``with`` block then loses the samples); a stopped one still owed its autosave is saved first when another DataLog ``start()``s;
    ``on_full`` = what a channel whose share of the RAM is full does: ``'halve'`` keeps every second sample
    and halves its rate (the recording goes on: a long run comes back evenly thinned; a channel stops only
    when its share is full of readings over 35 minutes apart, and ``info()`` counts what it misses in
    ``dropped``), or ``'drop'`` drops the newest samples and counts them.

    Differences from Pybricks: rows and samples wait in RAM and reach the file at ``save()`` or at autosave
    (a Pybricks hub writes each row at once; this board must not write flash while a motor drives: a
    sector erase stalls the 1 kHz motor loop). Values are recorded in their physical unit (deg, deg/s, mNm,
    mV ...), never ``SpeedUnit.PERCENT``, and a motor's angle, speed and load unrounded (the methods round
    to an int).

    Best effort at the lowest priority: the sampler reads what the drivers already hold (no extra bus
    traffic), runs after every other service of the program's core and records only NEW readings, each stamped with its
    source's own time. Measured on the board (2026-09-26): about 11-14 us per poll with one motor
    channel, about 100 us with seven channels at max including an IMU; the motion engine misses no tick while it
    records. The poll (and so a motor channel at max) runs at about 820 Hz with nothing on I2C and about
    460 Hz with an IMU attached; an IMU's acceleration at max about 180 samples a second beside five other
    channels through the console (about 60 Hz for the heading with a compass also on the bus),
    never twice within 2 ms.

    A run of identical samples is two rows: a sample bit-identical to the channel's previous row adds no
    row, the run's first row stays and its end row's time stamp moves forward to the newest sample, so the
    file shows the value flat from the first stamp to the last (every sample in it was taken and compared;
    a change of one bit is recorded). A run of over 71 minutes has one row more for each 71 minutes. ``log()`` rows are never folded.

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

        Add a channel and return its index (before ``start()``; ``RuntimeError`` while recording, at most 16, or
        15 when the log has headers).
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
        (0..7, 4..7 the differential pairs as in ``ADC.voltage()``) picks an ``ADC`` input (default: the one ``voltage()`` reads). Units: a motor's angle deg
        (what ``angle()`` reads at that moment: a ``reset_angle()`` moves it, a step that is no move), speed deg/s, load mNm, stalled 0/1; battery voltage / cells mV; the sensors the units of their methods
        (IMU acceleration mm/s^2, angular_velocity deg/s, compass field G, temperature degC, pressure Pa ...);
        a multi-part reading (``hsv``, ``acceleration``, ``cells`` ...) is one channel of several values."""
    @staticmethod
    def quantities(source: Union[Motor, Type[battery], Type[button], ColorSensor, DistanceSensor,
                                 GestureSensor, EnvSensor, Compass, IMU, TouchArray, ADC, TCS3430,
                                 HiTechnicColorSensor, HiTechnicCompass, VL53L1X], /) -> Tuple[str, ...]:
        """What the log can measure of a part: the names that ``add()`` takes for it. Call it on ``DataLog`` itself,
        before you make a log.

        Example::

            from evn import Motor, DataLog

            arm = Motor(3)
            print(DataLog.quantities(arm))

        The quantity names ``add()`` takes for this source, e.g. ``('angle', 'speed', 'load', 'stalled')``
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
        a ``with`` block ends, once the motors coast. While a motor still drives at the end of a ``with`` block,
        the samples are lost."""
    def running(self) -> bool:
        """``True`` while the log records: from ``start()`` to ``stop()``.

        Example::

            from evn import Motor, DataLog

            arm = Motor(3)
            log = DataLog()
            log.add(arm, "angle")
            log.start()
            arm.run_angle(200, 90)
            print(log.running())  # True
            log.stop()

        True while recording."""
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
        """What the log holds, each with its name: ``"running"``, the ``"seconds"`` recorded, and the ``"channels"``,
        with how many samples each has.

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
        costs the motion engine about 45 missed ticks per flash sector erased."""
    def close(self) -> None:
        """End the log and free its memory. It does not save: call ``save()`` first, or the recording is gone.

        Example::

            from evn import Motor, DataLog

            arm = Motor(3)
            log = DataLog()
            log.add(arm, "angle")
            log.start()
            arm.run_angle(200, 90)
            arm.stop()
            log.stop()
            print(log.save())
            log.close()

        Stop and free the RAM, WITHOUT saving (``save()`` first to keep the samples). Idempotent."""
    def __enter__(self) -> "DataLog": ...
    def __exit__(self, *args: object) -> None:
        """``with DataLog(...) as log:``: on exit the log is stopped, saved if it saves by itself (``autosave``
        and not saved yet, the motors coasting), then closed. While a motor still drives it is not saved, and
        the samples are lost."""
