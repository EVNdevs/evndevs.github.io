"""evn - the EVN ALPHA module, as the simulator runs it (docs/SIMULATOR.md).

The same names, signatures, units and errors as the firmware's bindings (stubs/evn.pyi) for what the simulated robot
has: Motor, DriveBase, ColorSensor, DistanceSensor, IMU, Servo, TouchArray, ADC, PID, wait, StopWatch, stop_all, battery,
button, led, UART, and the constants. The motors and the sensors are the simulator's (src/sim/engine, through the _evnsim module); everything
else of the firmware's API is present by name and says plainly that the simulated robot does not have it.
"""
import _evnsim as _s
import gc as _gc
import math as _math
import weakref as _weakref
import struct as _struct
from array import array as _array

_UNSET = object()   # "not given", where the binding's MP_OBJ_NULL tells an absent argument from None

# every runtime function bound once, at import: a call is then one global lookup, not a global and an attribute lookup
# on _evnsim (ledger HT-56). _evnsim is built once per interpreter (vm.ts CONTROL_PY) and evn is imported anew at every
# soft reset (boot.py reset()), so a binding is always the running interpreter's runtime.
_s_button, _s_interrupted, _s_led, _s_now_ms, _s_now_us = _s.button, _s.interrupted, _s.led, _s.now_ms, _s.now_us
_s_pack_mv, _s_stop_all, _s_version, _s_wait = _s.pack_mv, _s.stop_all, _s.version, _s.wait
_s_m_cal, _s_m_claim, _s_m_dc, _s_m_done, _s_m_full = _s.m_cal, _s.m_claim, _s.m_dc, _s.m_done, _s.m_full
_s_m_gen, _s_m_lib, _s_m_limits, _s_m_model, _s_m_run = _s.m_gen, _s.m_lib, _s.m_limits, _s.m_model, _s.m_run
_s_m_limit_at_cap = _s.m_limit_at_cap
_s_m_thermal = _s.m_thermal
_s_m_run_angle, _s_m_run_target, _s_m_run_time = _s.m_run_angle, _s.m_run_target, _s.m_run_time
_s_m_stall_tol, _s_m_stalled, _s_m_state, _s_m_stop = _s.m_stall_tol, _s.m_stalled, _s.m_state, _s.m_stop
_s_m_count = _s.m_count
# angle() reads the shaft through m_angle (m_state's angle, its charge), reset_angle() through m_count (the count without the
# encoder's jitter, ARM_NOISE.md; the same charge); load() through m_load (0, free):
# a level that lets a program read only angle() refuses m_state and m_load (design_drive.md section 5.2)
_s_m_angle, _s_m_load = _s.m_angle, _s.m_load
_s_m_tol, _s_m_track, _s_m_vcap, _s_m_volts, _s_m_wait = _s.m_tol, _s.m_track, _s.m_vcap, _s.m_volts, _s.m_wait
_s_db_close, _s_db_closed, _s_db_curve, _s_db_done = _s.db_close, _s.db_closed, _s.db_curve, _s.db_done
_s_db_drive, _s_db_new, _s_db_reset, _s_db_settings = _s.db_drive, _s.db_new, _s.db_reset, _s.db_settings
_s_db_resize, _s_hardware = _s.db_resize, _s.hardware
_s_db_stalled, _s_db_state, _s_db_stop, _s_db_straight = _s.db_stalled, _s.db_state, _s.db_stop, _s.db_straight
_s_db_turn, _s_db_wait, _s_db_wheels = _s.db_turn, _s.db_wait, _s.db_wheels
_s_db_push, _s_db_pushed, _s_cs_look, _s_ds_look = _s.db_push, _s.db_pushed, _s.cs_look, _s.ds_look
_s_db_until, _s_db_wheels_at = _s.db_until, _s.db_wheels_at
_s_cs_age, _s_cs_calibrate, _s_cs_expose, _s_cs_open = _s.cs_age, _s.cs_calibrate, _s.cs_expose, _s.cs_open
_s_cs_time, _s_ds_age, _s_ds_time = _s.cs_time, _s.ds_age, _s.ds_time
_s_cs_ranges, _s_cs_wait, _s_cs_bind = _s.cs_ranges, _s.cs_wait, _s.cs_bind
_s_cs_raw, _s_cs_norm, _s_cs_pct, _s_cs_rgb, _s_cs_hsv = _s.cs_raw, _s.cs_norm, _s.cs_pct, _s.cs_rgb, _s.cs_hsv
_s_ds_get, _s_ds_open, _s_ds_raw, _s_ds_set = _s.ds_get, _s.ds_open, _s.ds_raw, _s.ds_set
_s_imu_open, _s_imu_rate, _s_imu_state = _s.imu_open, _s.imu_rate, _s.imu_state
# HT-94 (runtime.ts FFI_OPTS): [0] the drive bases' epoch, [1..4] each port's motor generation, written by the runtime; None
# where the runtime does not offer it (the switch off, a run's wall), and every call is then today's
_GEN = getattr(_s, "_gens", None)
_s_adrc_new, _s_adrc_status, _s_adrc_free, _s_adrc_live = _s.adrc_new, _s.adrc_status, _s.adrc_free, _s.adrc_live
_s_adrc_limits, _s_adrc_dt_max, _s_adrc_set, _s_adrc_reset = _s.adrc_limits, _s.adrc_dt_max, _s.adrc_set, _s.adrc_reset
_s_adrc_update, _s_adrc_out, _s_adrc_f, _s_adrc_b = _s.adrc_update, _s.adrc_out, _s.adrc_f, _s.adrc_b
_s_pid_new, _s_pid_status, _s_pid_free, _s_pid_live = _s.pid_new, _s.pid_status, _s.pid_free, _s.pid_live
_s_pid_gains, _s_pid_filter, _s_pid_limits, _s_pid_ilimit = _s.pid_gains, _s.pid_filter, _s.pid_limits, _s.pid_ilimit
_s_pid_dt_max, _s_pid_reset, _s_pid_update, _s_pid_out = _s.pid_dt_max, _s.pid_reset, _s.pid_update, _s.pid_out
_s_pid_f, _s_pid_b = _s.pid_f, _s.pid_b

version = _s_version()

_ERR = "\x00"
_EXC = {"OSError": OSError, "ValueError": ValueError, "TypeError": TypeError, "RuntimeError": RuntimeError}


def _chk(r):
    """A result of the module, or the exception it stands for."""
    if type(r) is str and r and r[0] == _ERR:
        kind, _, msg = r[1:].partition(": ")
        raise _EXC.get(kind, RuntimeError)(msg)
    return r


def _num(v, what):
    if type(v) is bool or not isinstance(v, (int, float)):
        raise TypeError("%s must be a number" % what)
    if v != v or v in (float("inf"), float("-inf")):
        raise ValueError("%s must be a finite number" % what)
    return v


# a double rounds to float32's inf from 2**128 - 2**103 up (round to nearest even): the board's
# (float)mp_obj_get_float() then refuses it (evn_motor.c evn_mp_finite_float), and a big int (10**400) too, where a
# test on the double passes it (Razer simdrive N2: drive(10**400, 0) drove at the cap). Every Motor / DriveBase argument
# the board reads through evn_mp_finite_float takes _num32, under the board's name for it (w11-rev-w8 S3). The boundary
# is a double's: the board parses a literal straight to float32 and a big int with mpz_as_float, so within about 1 ulp
# of it the two may disagree (review w8-audit-a r1 N1)
_F32_INF = 3.4028235677973366e38
# ... and at the bottom: a value under float32's normal range (FLT_MIN, 2**-126) is +-0 there, so the board judges 1e-50
# as 0 (run_time(100, -1e-50) runs, DriveBase.settings(straight_speed=1e-50) is refused), where a test on the double
# judged its sign (verify w8-audit-a F3; lane w11fold-1203o). _num32 returns that 0 - every other value unchanged - and its
# callers judge what it returns. FLT_MIN, not 2**-150: the RP2040 bootrom's float routines treat a denormal as zero
# (RP2040 datasheet 2.8.3.2); 1e-50 is 0 on either reading, the band between them is not measured on a board
_F32_MIN = 1.1754943508222875e-38


def _num32(v, what):
    """evn_mp_finite_float: what mp_obj_get_float takes (a bool is 0 / 1; a str is "can't convert str to float"), then the
    float32 test: 'must be a finite number' past float32's range; under its normal range +-0"""
    if type(v) is not float and type(v) is not int:
        v = float(v) if type(v) is bool else _float_of(v)
    if not -_F32_INF < v < _F32_INF:   # a nan too
        raise ValueError("%s must be a finite number" % what)
    if v and -_F32_MIN < v < _F32_MIN:
        return _math.copysign(0.0, v)
    return v


def _float_of(v):
    """mp_obj_get_float past an exact float, int or bool (py/obj.c: MP_UNARY_OP_FLOAT_MAYBE, which an instance answers with
    its class's __float__ - py/objtype.c): the __float__ of the program's own classes, the MRO walk stopping at the first
    built-in type (a float or int subclass without one is refused there too), as boot.py's _user_int; else TypeError. An
    __float__ that gives no float is refused here (what the board makes of it is not pinned)"""
    for k in type(v).__mro__:
        if k.__module__ == "builtins":
            break
        f = k.__dict__.get("__float__")
        if f is not None:
            r = f(v)
            if type(r) is float:
                return r
            break
    raise TypeError("can't convert %s to float" % type(v).__name__)


def _as_f32(v):
    """v (finite, from _num32) as the board's float32; a product / quotient past float32's range is +-inf there"""
    if not -_F32_INF < v < _F32_INF:
        return _math.copysign(float("inf"), v)
    try:
        return _struct.unpack("f", _struct.pack("f", v))[0]
    except OverflowError:   # CPython's struct between FLT_MAX and _F32_INF; Pyodide's rounds
        return _math.copysign(3.4028234663852886e38, v)


def _int(v):
    """MicroPython's mp_obj_get_int: an int (or a bool); past one, MP_UNARY_OP_INT_MAYBE, which an instance answers with
    its class's __int__ (py/objtype.c) - the __int__ of the program's own classes, the MRO walk stopping at the first
    built-in type, as boot.py's _user_int and _float_of (TODO :6546); an __int__ that gives no exact int is refused here;
    else TypeError."""
    if not isinstance(v, int):
        for k in type(v).__mro__:
            if k.__module__ == "builtins":
                break
            f = k.__dict__.get("__int__")
            if f is not None:
                r = f(v)
                if type(r) is int:
                    return r
                break
        raise TypeError("can't convert %s to int" % type(v).__name__)
    return int(v)


def _await_sample(age, limit_ms, values=None):
    """Wait for a sensor's next sample, as the board's read() does: `age()` is the ms since the latest one, `values()`
    (when given) the sample's readings. Looked at every 1 ms (the world's tick), so read() returns at the sample, not
    on a polling grid.

    The sample's time is estimated as now - age: the age is whole ms and never negative (the world can be up to half
    a tick ahead of the program's clock), so the estimate is within -0.5 .. +1 ms of the sample, and an estimate
    1.5 ms later than the first one is a later sample. A sensor that samples faster than that (the IMU's raw rates,
    up to 1000 Hz) passes `values`: its readings carry the sensor's noise, so a new sample reads differently."""
    stamp = _s_now_ms() - age()
    v0 = values() if values else None
    waited = 0.0
    while waited < limit_ms:
        # to the world's next tick (whole ms), where a sample can come: not 1 ms plus the calls' own cost
        step = 1.0 - _s_now_ms() % 1.0
        _s_wait(step)
        waited += step
        if _s_now_ms() - age() > stamp + 1.5 or (values and values() != v0):
            return


class Port:
    A = 1
    B = 2
    C = 3
    D = 4


class Direction:
    CLOCKWISE = 0
    COUNTERCLOCKWISE = 1


class Stop:
    COAST = 0
    BRAKE = 1
    HOLD = 2
    NONE = 3
    COAST_SMART = 4


class SpeedUnit:
    DEG_S = 0
    PERCENT = 1


class Side:
    TOP = 0
    BOTTOM = 1
    LEFT = 2
    RIGHT = 3
    FRONT = 4
    BACK = 5


def wait(time):
    """Pause the program for `time` ms (a fraction included)."""
    if type(time) is not float and type(time) is not int:   # what mp_obj_get_float takes, in its words (pybricks_compat.c)
        time = float(time) if type(time) is bool else _float_of(time)
    _num(time, "time")
    _s_wait(time)


class StopWatch:
    def __init__(self):
        self._t0 = _s_now_ms()
        self._held = None

    def time(self):
        now = self._held if self._held is not None else _s_now_ms()
        return int(now - self._t0)

    def pause(self):
        if self._held is None:
            self._held = _s_now_ms()

    def resume(self):
        if self._held is not None:
            self._t0 += _s_now_ms() - self._held
            self._held = None

    def reset(self):
        now = _s_now_ms()
        self._t0 = now
        if self._held is not None:
            self._held = now


def stop_all():
    """Coast every motor."""
    _s_stop_all()


# ---------------------------------------------------------------- colours

class Color:
    def __init__(self, h, s=100, v=100):
        self.h = int(h) % 360
        self.s = max(0, min(100, int(s)))
        self.v = max(-100, min(100, int(v)))   # evn_color_hsv: a negative v pushes a "no colour" candidate away
        self._name = None

    def __repr__(self):
        # evn_color.c color_print: a value equal to a named colour prints as its name (hsv() on a calibrated white is
        # Color.WHITE there), the table's first match (s1106z simcolor Left)
        name = self._name or _COLOR_NAMES.get((self.h, self.s, self.v))
        if name:
            return "Color." + name
        return "Color(h=%d, s=%d, v=%d)" % (self.h, self.s, self.v)

    def __eq__(self, other):
        return isinstance(other, Color) and self.h == other.h and self.s == other.s and self.v == other.v

    def __hash__(self):
        return hash((self.h, self.s, self.v))

    def __rshift__(self, d):
        return Color(self.h + d, self.s, self.v)

    def __lshift__(self, d):
        return Color(self.h - d, self.s, self.v)

    def __mul__(self, f):
        return Color(self.h, self.s, self.v * _num32(f, "scale"))

    __rmul__ = __mul__

    def __truediv__(self, f):
        return Color(self.h, self.s, self.v / _num32(f, "divisor"))


_COLOR_NAMES = {}   # (h, s, v) -> the first named colour of hal_color.h's table with that value
for _n, _h, _sat, _v in (("NONE", 0, 0, 0), ("BLACK", 0, 0, 10), ("GRAY", 0, 0, 50), ("WHITE", 0, 0, 100),
                         ("RED", 0, 100, 100), ("BROWN", 30, 100, 50), ("ORANGE", 30, 100, 100),
                         ("YELLOW", 60, 100, 100), ("GREEN", 120, 100, 100), ("CYAN", 180, 100, 100),
                         ("BLUE", 240, 100, 100), ("VIOLET", 270, 100, 100), ("MAGENTA", 300, 100, 100)):
    _c = Color(_h, _sat, _v)
    _c._name = _n
    setattr(Color, _n, _c)
    _COLOR_NAMES.setdefault((_c.h, _c.s, _c.v), _n)


# ---------------------------------------------------------------- motors

_motors = [None, None, None, None, None]


def _ratio(gears):
    """gears_scale (evn_motor.c:676-698): each train's last gear over its first, each read through evn_mp_finite_float
    ("gear": a float is a tooth count too, 10**400 refused), the gears between them not read; the ratio judged at the
    end as the board's float32 (finite and > 0, else "invalid gear ratio": a zero gear, one sign negative). It was ints
    only, each > 0, under messages of its own (verify w8-audit-a F2; lane w11fold-1203o). The ratio returned is the
    double the simulator always used"""
    if gears is None or len(gears) == 0:
        return 1.0
    if isinstance(gears[0], (list, tuple)):
        trains = gears
    elif len(gears) < 2:
        raise ValueError("gears needs at least two gears")
    else:
        trains = [gears]
    r = scale = 1.0
    for t in trains:
        if len(t) < 2:
            raise ValueError("each gear train needs at least two gears")
        last, first = _as_f32(_num32(t[-1], "gear")), _as_f32(_num32(t[0], "gear"))
        if first == 0:   # C's x / 0: +-inf or NaN, and the scale after it inf or NaN
            scale = float("nan")
            continue
        scale = _as_f32(scale * _as_f32(last / first))
        r *= t[-1] / t[0]
    if not (scale > 0 and scale != float("inf")):
        raise ValueError("invalid gear ratio")
    return r


# the firmware's per-model figures the simulator needs for the Python side of a Motor (motion/motor_models.c):
# d_torque_d_voltage and d_voltage_d_torque (the observer's scales)
_MODEL_FIG = {
    "EV3 Large": (3587, 107106), "EV3 Medium": (7806, 49219), "NXT": (2896, 132663),
    "JGA25-370 6V 77RPM": (1766, 217567), "Pololu 25D 9.7:1 HP 12V": (5615, 68428),
    "CHR-GM16-030PA 9V 1:63": (9124, 42110), "CM22-2230 12V 1:49": (1698, 226340),
}
_OBS_DEF = (50000, 50, 500, 50, 45, 200, 5000, 20000)    # motion/motion_engine.c: the observer's settings
# the electrothermal limit's promoted figures (motor_models.c s_specs, thermal_promoted 1): limit_ms, hold_mv, cool_ratio
_THERMAL_FIG = {"Pololu 25D 9.7:1 HP 12V": (2000, 2100, 15), "CM22-2230 12V 1:49": (2000, 1584, 28)}


def _v_to_torque(name, mv):
    """evn_observer_voltage_to_torque (motion/observer.c), mNm"""
    k = _MODEL_FIG.get(name, _MODEL_FIG["EV3 Large"])[0]
    return (178956 * min(int(mv), 12000) // k) / 1000.0


def _torque_to_v(name, mnm):
    """evn_observer_torque_to_voltage, mV"""
    k = _MODEL_FIG.get(name, _MODEL_FIG["EV3 Large"])[1]
    return 2147 * min(int(mnm * 1000.0), 1000000) // k


class Control:
    def __init__(self, m):
        self._m = m
        # the tolerances in output deg/s, as the firmware keeps them (a SpeedUnit changes how they read, not them)
        self._tol = [50.0, 1.0]
        self._stall = [50.0, 50]

    @property
    def scale(self):
        return self._m._ratio

    def thermal(self, on=_UNSET, /):
        """control_thermal. The switch, the figures and the state are the board's: on, a motor engaged and stalled at a cap
        looser than the hold heats for limit_ms (x cool_ratio counts) and is then derated to hold_mv until it has cooled
        (motion_engine.c thermal_step; the simulator's Axis.thermalStep, docs/SIMULATOR.md)."""
        m = self._m
        m._live()
        fig = _THERMAL_FIG.get(_s_m_model(m.port))
        if on is not _UNSET:
            if fig is not None:
                _s_m_thermal(m.port, 1 if on else 0, fig[1], fig[0], fig[2])
            elif on:
                raise ValueError("thermal(True): no thermal figures for this motor model")
            return None
        if fig is None:
            return (False, False, 0, 0, 0, 0)
        st = _s_m_thermal(m.port, -1)
        return (bool(st[0]), bool(st[1]), int(st[2]), fig[0], fig[1], fig[2])

    def limits(self, speed=None, acceleration=None, torque=None):
        m = self._m
        m._live()
        k = m._ratio
        if speed is None and acceleration is None and torque is None:
            sp, ac, dc = _s_m_limits(m.port, -1, -1, -1)
            acc = int(round(ac / k)) if ac == dc else (int(round(ac / k)), int(round(dc / k)))
            return (int(round(m._out_speed(sp / k))), acc, int(round(m._torque_now())))
        sp = ac = dc = -1
        if speed is not None:
            speed = _num32(speed, "speed limit")
            if not speed > 0:
                raise ValueError("speed limit must be positive")
            sp = m._in_speed(speed) * k
        if acceleration is not None:
            if isinstance(acceleration, (tuple, list)):
                if len(acceleration) != 2:
                    raise ValueError("acceleration must be a number or (accel, decel)")
                up, down = _num32(acceleration[0], "acceleration"), _num32(acceleration[1], "deceleration")
            else:
                up = down = _num32(acceleration, "acceleration")
            if not (up > 0 and down > 0):
                raise ValueError("acceleration must be positive")
            ac, dc = up * k, down * k
        if torque is not None:
            torque = _num32(torque, "torque limit")
            if not torque > 0:
                raise ValueError("torque limit must be positive")
        _s_m_limits(m.port, sp, ac, dc)
        if torque is not None:
            m._torque = float(torque)
            m._apply_cap()

    def _apply(self):
        m = self._m
        k = m._ratio
        # the binding's done() is speed <= tolerance, the engine's speed < tolerance: a tolerance of 0 (allowed) is sent
        # as the simulator's speed resolution, 1 deg/s, or a move would never be done
        _s_m_tol(m.port, max(self._tol[0], 1.0) * k, self._tol[1] * k)
        _s_m_stall_tol(m.port, self._stall[0] * k, self._stall[1])

    def target_tolerances(self, speed=None, position=None):
        m = self._m
        if speed is None and position is None:
            return (float(m._out_speed(self._tol[0])), float(self._tol[1]))
        if speed is not None:
            speed = _num32(speed, "speed tolerance")
            if speed < 0:
                raise ValueError("speed tolerance must not be negative")
        if position is not None:
            position = _num32(position, "position tolerance")
            if not position > 0:
                raise ValueError("position tolerance must be positive")
        if speed is not None:
            self._tol[0] = float(m._in_speed(speed))
        if position is not None:
            self._tol[1] = float(position)
        self._apply()

    def stall_tolerances(self, speed=None, time=None):
        m = self._m
        if speed is None and time is None:
            return (float(m._out_speed(self._stall[0])), int(self._stall[1]))
        if speed is not None:
            speed = _num32(speed, "stall speed")
            if speed < 0:
                raise ValueError("stall speed must not be negative")
        if time is not None:
            t = _int(time)
            if not 0 <= t <= 10000:
                raise ValueError("stall time must be 0..10000 ms")
        if speed is not None:
            self._stall[0] = float(m._in_speed(speed))
        if time is not None:
            self._stall[1] = t
        self._apply()

    def state(self, *, measured=False):
        """(reference_deg, x1_deg, x2_degs, x3_degs2, applied_mv, hold, assist), and measured_deg with measured=True.
        The simulator has no ESO: the estimates are the measured angle and speed, x3 is 0, hold is done(), assist
        False."""
        m = self._m
        m._live()
        th, w = _s_m_state(m.port)
        ang = th * m._sign / m._ratio - m._off
        st = (float(ang), float(ang), float(w * m._sign / m._ratio), 0.0,
              int(round(_s_m_volts(m.port) * 1000 * m._sign)), bool(_s_m_done(m.port)), False)
        return st + (float(ang),) if measured else st

    def done(self):
        return self._m.done()

    def stalled(self):
        return self._m.stalled()

    def load(self, *, output=False):
        return self._m.load(output=output)


class Model:
    """motor.model: the observer's state and settings. The simulated motor is the simulator's own plant: state()
    reads the measured angle and speed (current 0: not simulated); settings() are stored and read back."""

    def __init__(self, m=None):
        if not isinstance(m, Motor):
            raise TypeError("cannot create 'Model' instances")
        self._m = m
        self._set = list(_OBS_DEF)

    def state(self):
        m = self._m
        m._live()
        th, w = _s_m_state(m.port)
        return (float(th * m._sign / m._ratio - m._off), float(w * m._sign / m._ratio), 0.0,
                bool(_s_m_stalled(m.port)))

    def settings(self, values=None, /):
        self._m._live()
        if values is None:
            return tuple(self._set)
        v = [_int(x) for x in values]
        if len(v) < 4:
            raise ValueError("settings needs at least 4 values")
        if len(v) > 4 and (len(v) != 8 or v[4:] != self._set[4:]):
            raise ValueError("observer gains are fixed model constants")
        self._set[:4] = v[:4]


# evn_motor.c EVN_AIM_CHAIN_MAX_DEG: a relative move counts from a completed move's held aim while the shaft is within
# this many output degrees of it, else from the measured angle (relative_start_user_deg)
_AIM_MAX = 45.0


class Motor:
    def __init__(self, port, positive_direction=Direction.CLOCKWISE, gears=None, reset_angle=True, profile=None,
                 speed_unit=SpeedUnit.DEG_S, *, model=None):
        speed_unit = _int(speed_unit)
        if speed_unit not in (SpeedUnit.DEG_S, SpeedUnit.PERCENT):
            raise ValueError("speed_unit must be a SpeedUnit value")
        port = _int(port)
        if not 1 <= port <= 4:
            raise ValueError("port must be 1..4 (Port.A..Port.D)")
        positive_direction = _int(positive_direction)
        if positive_direction not in (Direction.CLOCKWISE, Direction.COUNTERCLOCKWISE):
            raise ValueError("positive_direction must be a Direction value")
        if profile is not None and _num32(profile, "profile") <= 0:
            raise ValueError("profile must be positive")
        self._ratio = _ratio(gears)
        if model is not None:
            name = _s_m_lib(str(model))
            if name is None:
                raise ValueError("unknown motor model: %s" % model)
            have = _s_m_model(port)
            if name != have:
                print("WARNING: Motor(%d): the simulated robot has a %s on port %d (the hardware configurator); "
                      "model=%r is not applied" % (port, have, port, model))
        self.port = port
        self._sign = -1 if positive_direction == Direction.COUNTERCLOCKWISE else 1
        self._unit = speed_unit
        self._closed = False
        self._base = None
        self._full_k = 1.0
        self._torque = 0.0
        self._off = 0.0
        old = _motors[port]
        if old is not None and old is not self:
            base = old._base
            if base is not None:
                # the base closes with it (evn_mp_drivebase_wheel_replaced): both wheels coast, both links go; the time
                # is the Motor() call's (m_claim)
                _s_db_close(base._id, base.left._closed, base.right._closed, False)
                for m in (base.left, base.right):
                    if m._base is base:
                        m._base = None
                base._drop_pose()
                base._why = "drive base closed: Motor(%d) was replaced by a newer Motor(%d); create a new DriveBase" % (port, port)
        self._gen = _s_m_claim(port)
        _motors[port] = self
        # max_voltage: 9000 mV on every library motor, its rating no cap (evn_default_max_voltage_mv; the simulated
        # robot has no custom motor, the one kind a rating caps)
        self._vmax = 9000
        # a calibrated port (every simulated one reads as calibrated: evn.calibration()) raises a fixed limit to the
        # measured no-load speed at the present pack, and a limit at the cap takes it (evn_motor.c:953-965, motor_make_new:
        # `if (fs > m->speed_limit) m->speed_limit = fs`, then speed_limit_at_cap), so run(100) in PERCENT is not clamped
        _s_m_limit_at_cap(port, self._full_shaft(), True)
        self.control = Control(self)
        self.model = Model(self)
        if profile is not None:
            self.control._tol[1] = float(profile)
        if profile is not None or self._ratio != 1.0:
            self.control._apply()
        self._stall_timeout = 1000
        if reset_angle:
            self.reset_angle(0)

    # the program's units <-> the shaft's
    def _live(self):
        if self._closed:
            raise RuntimeError("motor closed; create a new Motor")
        if (_s_m_gen(self.port) if _GEN is None else _GEN[self.port]) != self._gen:
            raise RuntimeError("Motor(%d) was replaced by a newer Motor(%d)" % (self.port, self.port))

    def _full_shaft(self):
        """100 %, shaft deg/s: the model's at the pack or max_voltage, scaled by what full_speed(deg_s) set (the board
        stores that per volt, so it moves with the supply)"""
        return self._full_k * _s_m_full(self.port, self._vmax / 1000.0)

    def _in_speed(self, v):
        v = _num32(v, "speed")
        if self._unit == SpeedUnit.PERCENT:
            return v * self._full_shaft() / self._ratio / 100.0
        return v

    def _out_speed(self, v):
        if self._unit == SpeedUnit.PERCENT:
            return v * 100.0 * self._ratio / self._full_shaft()
        return v

    def _mag(self, speed):
        """motor_speed_mag (evn_motor.c): a move's speed, output deg/s, at least 1"""
        v = abs(self._in_speed(speed))
        return v if v >= 1.0 else 1.0

    def _torque_now(self):
        """torque_limit_effective_mnm: the torque limit, else the torque of max_voltage"""
        return self._torque if self._torque > 0 else _v_to_torque(_s_m_model(self.port), self._vmax)

    def _cap_mv(self):
        """apply_voltage_cap: min(max_voltage, the torque limit's voltage), at least 1 mV"""
        cap = self._vmax
        if self._torque > 0:
            cap = min(cap, _torque_to_v(_s_m_model(self.port), self._torque))
        return max(1, cap)

    def _apply_cap(self):
        cap = self._cap_mv()
        _s_m_vcap(self.port, cap / 1000.0 if cap < 9000 else 0)

    def _then(self, then):
        if then not in (Stop.COAST, Stop.BRAKE, Stop.HOLD, Stop.NONE, Stop.COAST_SMART):
            raise ValueError("then must be a Stop value")
        return then

    def _wait(self):
        _s_m_wait(self.port, self._stall_timeout)

    # measuring
    def angle(self):
        # _live() inlined (HT-94: the getter a polling program calls most, PERF_DESIGN.md §4.2's poll shape): the same
        # checks, in its order, with its messages
        if self._closed:
            raise RuntimeError("motor closed; create a new Motor")
        p = self.port
        if (_s_m_gen(p) if _GEN is None else _GEN[p]) != self._gen:
            raise RuntimeError("Motor(%d) was replaced by a newer Motor(%d)" % (p, p))
        th = _s_m_angle(self.port)
        return int(round(th * self._sign / self._ratio - self._off))

    def reset_angle(self, angle=None, /):
        self._live()
        a = 0 if angle is None else _num32(angle, "angle")   # judged first: a refused call changes nothing
        # the count without the encoder's jitter (docs/design/ARM_NOISE.md: a reset on a noisy reading would bias the run)
        th = _s_m_count(self.port)
        self._off = th * self._sign / self._ratio - a
        _dl_motor_reframe(self)

    def speed(self):
        self._live()
        if _GEN is None:
            w = _s_m_state(self.port)[1]
        else:
            # HT-94: the numbers in _cs_f (a float where the JS Array gave an int: the same value in every sum below)
            r = _s_m_state(self.port, _cs_g)
            w = _cs_f[1] if r == _cs_g else _ffi_again(r, _s_m_state, 2, self.port)[1]
        return int(round(self._out_speed(w * self._sign / self._ratio)))

    def load(self, *, output=False):
        self._live()
        return _s_m_load(self.port)

    def stalled(self):
        self._live()
        return _s_m_stalled(self.port)

    def done(self):
        self._live()
        return _s_m_done(self.port)

    # stopping
    def stop(self):
        self._live()
        _s_m_stop(self.port, Stop.COAST)

    def brake(self):
        self._live()
        _s_m_stop(self.port, Stop.BRAKE)

    def hold(self):
        self._live()
        _s_m_stop(self.port, Stop.HOLD)

    # running
    def run(self, speed, /):
        self._live()
        _chk(_s_m_run(self.port, self._in_speed(speed) * self._sign * self._ratio))

    def dc(self, duty, /):
        self._live()
        _chk(_s_m_dc(self.port, _num32(duty, "duty") * self._sign))

    def run_time(self, speed, time, then=Stop.HOLD, wait=True):
        self._live()
        # then, speed, time: the board's order (evn_motor.c:1329-1330, then 1335-1353), one message for a call with two bad
        # arguments (verify w8-audit-a F1; lane w11fold-1203o)
        then = self._then(then)
        speed = self._in_speed(speed)
        # the board's two paths (evn_motor.c:1335-1356): an int judged exactly, a float through evn_mp_finite_float and
        # then as its float32 (2147483647.0 rounds up to 2147483648.0 there), each with the board's message
        if type(time) is not int:
            time = _num32(time, "time")
            if time < 0:
                raise ValueError("time must not be negative")
            if _struct.unpack("f", _struct.pack("f", time))[0] >= 2147483648.0:
                raise ValueError("time must be at most 2147483647 ms (24.8 days); a float this large rounds to 2147483648 "
                                 "in this port's 32-bit floats - pass an int for the exact bound")
        elif time < 0:
            raise ValueError("time must not be negative")
        elif time > 2147483647:
            raise ValueError("time must be at most 2147483647 ms (24.8 days)")
        _chk(_s_m_run_time(self.port, speed * self._sign * self._ratio, time, then, _AIM_MAX * self._ratio))
        if wait:
            self._wait()

    def run_angle(self, speed, rotation_angle, then=Stop.HOLD, wait=True):
        self._live()
        # then, speed, rotation_angle: the board's order (evn_motor.c:1397-1399; verify w8-audit-a F1), the speed's sign
        # its float32's (F3)
        then = self._then(then)
        speed = _num32(speed, "speed")
        v = self._mag(speed) * (-1 if speed < 0 else 1)
        rotation_angle = _num32(rotation_angle, "rotation_angle")
        _chk(_s_m_run_angle(self.port, v * self._ratio, rotation_angle * self._ratio * self._sign, then, _AIM_MAX * self._ratio))
        if wait:
            self._wait()

    def run_target(self, speed, target_angle, then=Stop.HOLD, wait=True):
        self._live()
        # then, speed, target_angle: the board's order (evn_motor.c:1413-1415; verify w8-audit-a F1)
        then = self._then(then)
        v = self._mag(speed)
        target_angle = _num32(target_angle, "target_angle")
        shaft = (target_angle + self._off) * self._ratio * self._sign
        _chk(_s_m_run_target(self.port, v * self._ratio, shaft, then))
        if wait:
            self._wait()

    def run_until_stalled(self, speed, then=Stop.COAST, duty_limit=None):
        self._live()
        # both `then` checks, the speed, duty_limit: the board's order (evn_motor.c motor_run_until_stalled), each refused
        # before anything moves
        self._then(then)
        if then == Stop.NONE:
            raise ValueError("run_until_stalled cannot continue after a stall: then=Stop.NONE is not allowed")
        speed = _num32(speed, "speed")
        if duty_limit is not None:
            # held to 0..100, a share of the cap in force: settings()' max_voltage (9000 mV from the start, whatever the pack
            # gives) or a torque limit's voltage; never under 1 mV (0 % pushes with nothing, it is no "uncapped")
            d = max(0.0, min(100.0, _num32(duty_limit, "duty_limit")))
            _s_m_vcap(self.port, max(1, int(self._cap_mv() * d / 100.0)) / 1000.0)
        try:
            self.run(speed)
            sw = StopWatch()
            while not (sw.time() > 150 and _s_m_stalled(self.port)):
                _s_wait(5)
                if _s_interrupted():
                    break
            a = self.angle()
            _s_m_stop(self.port, then)
        finally:
            self._apply_cap()   # put back on a Ctrl-C too
        return a

    def track_target(self, target_angle, /):
        self._live()
        _chk(_s_m_track(self.port, (_num32(target_angle, "target") + self._off) * self._ratio * self._sign))

    def speed_unit(self, unit=None, /):
        """motor_speed_unit: mp_obj_get_int, then the board's message"""
        self._live()
        if unit is None:
            return self._unit
        unit = _int(unit)
        if unit not in (SpeedUnit.DEG_S, SpeedUnit.PERCENT):
            raise ValueError("speed_unit must be a SpeedUnit value")
        self._unit = unit

    def full_speed(self, deg_s=None, /):
        self._live()
        if deg_s is None:
            return int(round(self._full_shaft() / self._ratio))
        v = _num32(deg_s, "full speed")
        if not v > 0:
            raise ValueError("full speed must be positive")
        self._full_k = v * self._ratio / _s_m_full(self.port, self._vmax / 1000.0)

    def calibrate(self, wait=True):
        self._live()
        r = _s_m_cal(self.port)
        if not wait:
            # the board returns with the run started (evn_motor.c:1644-1647) and applies nothing: the 100 % model and the
            # limit follow the record at a waited calibrate() that collects it, or at the next Motor(port) (review sim75
            # r1 N4: applied here at once)
            return None
        # the 100 % model is the calibration's again; the limit rises to its figure, and one at the cap takes it (evn_motor.c)
        self._full_k = 1.0
        _s_m_limit_at_cap(self.port, self._full_shaft(), True)
        return (r[0], r[1], r[2], r[3])

    def settings(self, max_voltage=None, *, stall_timeout=None):
        self._live()
        if max_voltage is None and stall_timeout is None:
            return (self._vmax, self._stall_timeout)
        if stall_timeout is not None:
            ms = _num32(stall_timeout, "stall_timeout")
            if ms < 0 or ms > 60000 or 0 < ms < 1:
                raise ValueError("stall_timeout must be 0 (wait forever) or 1..60000 ms")
            self._stall_timeout = int(ms + 0.5)
        if max_voltage is not None:
            # judged as the board's float32 before any truncation (evn_motor.c:1775-1776): -0.5 and 12000.5 are refused,
            # where int() first let them in (verify w8-audit-a F4; lane w11fold-1203o)
            mv = _as_f32(_num32(max_voltage, "max_voltage"))
            if not 0 <= mv <= 12000:
                raise ValueError("max_voltage must be 0..12000 mV")
            v = int(mv)
            self._vmax = max(v, 1)    # 0 mV is the smallest cap, not "uncapped" (evn_motor.c), and settings() reads it
            self._apply_cap()
            _s_m_limit_at_cap(self.port, self._full_shaft())

    def close(self):
        if self._closed or _motors[self.port] is not self:
            self._closed = True
            return
        _s_m_stop(self.port, Stop.COAST)
        self._closed = True
        _motors[self.port] = None

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


# ---------------------------------------------------------------- the drive base

def _db_near_rel(a, b):
    """evn_drivebase.c near_rel, in float32: |a - b| <= 1e-3 |b|"""
    a, b = _as_f32(a), _as_f32(b)
    return abs(_as_f32(a - b)) <= _as_f32(_as_f32(1e-3) * abs(b))


def _db_owns(m, p):
    """wheel_base_owns_live_pose: the Motor's open base built the Pose p"""
    b = m._base
    return b is not None and p is not None and not b._why and b._owns_pose and b.pose is p


def _db_pose_matches(left, right, wd, at, split, what):
    """check_pose_matches: the running Pose on the same physics as the base, each wheel's diameter too"""
    c = _ps_config()
    if c is None:
        raise ValueError("%s: the Pose is not running" % what)
    if int(c[0]) != left.port - 1 or int(c[1]) != right.port - 1:
        raise ValueError("%s: the Pose must use this base's left and right motors, in that order" % what)
    if int(c[2]) != (-1 if left._sign < 0 else 1) or int(c[3]) != (-1 if right._sign < 0 else 1):
        raise ValueError("%s: the Pose's reverse_left / reverse_right must match the motors' positive_direction" % what)
    if not _db_near_rel(c[4], left._ratio) or not _db_near_rel(c[4], right._ratio):
        raise ValueError("%s: the Pose's gear_ratio must equal the motors' gears" % what)
    if (not _db_near_rel(c[6], at) or not _db_near_rel(c[5] - c[12], wd - split) or
            not _db_near_rel(c[5] + c[12], wd + split)):
        raise ValueError("%s: the Pose's wheel_diameter and axle_track must equal the base's (rebuild the DriveBase "
                         "with the measured values; it builds its Pose from them)" % what)


# --- the sizes a drive base measured and keeps (#390; hal/hal_drivebase_rec.h). The record of a run's start is the robot
# as the simulator tells it (_evnsim.hardware(): on a level that draws its robot the nominal one, never the draw), as its
# IMU starts calibrated; what a program stores or clears lasts until evn is loaded anew.
_db_rec = _UNSET


def _db_record():
    global _db_rec
    if _db_rec is _UNSET:
        import json as _json
        hw = _json.loads(_s_hardware())
        b = hw.get("driveBase") or {}
        d, t = b.get("wheelDiameter", 0), b.get("axleTrack", 0)
        ok = 10 <= d <= 200 and 30 <= t <= 500
        _db_rec = {"ports": (b["leftPort"], b["rightPort"]), "wheels": (float(d), float(d)), "track": float(t),
                   "flags": 7, "spreads": (0.0, 0.0), "imu": (hw.get("imu") or {}).get("port", 0),
                   "dirs": tuple(Direction.COUNTERCLOCKWISE if b.get(k) else Direction.CLOCKWISE
                                 for k in ("leftMirrored", "rightMirrored"))} if ok else None
    return _db_rec


def _db_stored(lp, rp):
    """hal_drivebase_rec_sizes: (the record, its wheels, its track) for these two motors - swapped when they are given the
    other way round - or None"""
    r = _db_record()
    if r is not None and r["ports"] == (lp, rp):
        return r, r["wheels"], r["track"]
    if r is not None and r["ports"] == (rp, lp):
        return r, r["wheels"][::-1], r["track"]
    return None


def _imu_bare(o):
    """hal_mpu6500_bare_heading: a new IMU(port) would report the heading this one does"""
    return (o._top, o._front, o._settings[2]) == ("z", "x", 360.0)


def _db_um(mm):
    """a length as the record keeps it: whole micrometres"""
    return _math.floor(mm * 1000.0 + 0.5) / 1000.0


def _line_args(level, edge):
    """level= and edge= of straight(until=) and Pose.correct_line() (evn_colorsensor.c evn_mp_line_level, evn_mp_line_way)"""
    if level is None or type(level) is str:   # until=(eye, "dark"): the edge where the level goes
        raise TypeError("level must be a number, 20..80: until=(eye, 50, 'dark') or level=50, edge='dark'")
    level = _num32(level, "level")
    if not 20 <= level <= 80:
        raise ValueError("level must be 20..80")
    if edge not in ("dark", "light", "any"):
        raise ValueError("edge must be 'dark', 'light' or 'any'")
    return level, {"dark": -1, "light": 1, "any": 0}[edge]


class DriveBase:
    def __init__(self, left_motor, right_motor, wheel_diameter=None, axle_track=None, *, imu=None, compass=None,
                 declination=None, pose=None, speed_unit=SpeedUnit.DEG_S):
        # the SpeedUnit first, an int keyword (MP_ARG_INT), before the wheels are looked at (evn_drivebase.c:910-915)
        speed_unit = _int(speed_unit)
        if speed_unit not in (SpeedUnit.DEG_S, SpeedUnit.PERCENT):
            raise ValueError("speed_unit must be a SpeedUnit value")
        # each wheel as evn_drivebase.c:917-918 takes it (evn_mp_motor_from_obj: an evn.Motor, then open), the left one
        # first, then the two told apart (:919); then both sizes, judged together on open ranges (:928-931)
        for m in (left_motor, right_motor):
            # the board's mp_obj_is_type: an evn.Motor itself, never a Python subclass of it (review sim-motor2 r1 N3)
            if type(m) is not Motor:
                raise TypeError("expected an evn.Motor")
            m._live()
        if left_motor is right_motor:
            raise ValueError("left_motor and right_motor must be different motors")
        # as the board's float (evn_mp_finite_float: float32) before the test (review sim-motor2 r1 N3: 999.99999 rounds
        # to 1000 there and is refused; past float32's range it is inf there: "must be a finite number", verify V1)
        # review sim-motor2 r1 N3's rest: mp_obj_get_float takes an exact float or int, or a bool, or an instance whose class
        # has __float__ (_float_of; rule-10 review S1 of lane fold1113b-1203o), and says "can't convert <type> to float" for
        # anything else (a str, a float or int subclass without one)
        def f32(v, what):
            if type(v) not in (float, int, bool):
                v = _float_of(v)
            try:
                f = _struct.unpack("f", _struct.pack("f", v))[0]
            except OverflowError:   # CPython's struct; Pyodide's gives inf
                f = float("inf")
            if f != f or f in (float("inf"), float("-inf")):
                raise ValueError("%s must be a finite number" % what)
            return f
        # what is typed is what the base gets, what is not is the stored one (evn_drivebase.c sizes_or_raise, #390)
        kept, flags = None, 0
        if wheel_diameter is None or axle_track is None:
            kept = _db_stored(left_motor.port, right_motor.port)
            if kept is None:
                raise OSError("no stored drive base for Motor(%d) and Motor(%d): give wheel_diameter and axle_track, "
                              "then calibrate() or store() keeps them" % (left_motor.port, right_motor.port))
        if wheel_diameter is None:
            wdl, wdr = kept[1]
            flags = kept[0]["flags"] & 6
        elif type(wheel_diameter) in (tuple, list):
            if len(wheel_diameter) != 2:
                raise ValueError("wheel_diameter: one number, or (left, right)")
            wdl, wdr = f32(wheel_diameter[0], "wheel_diameter"), f32(wheel_diameter[1], "wheel_diameter")
        else:
            wdl = wdr = f32(wheel_diameter, "wheel_diameter")
        if axle_track is not None:
            at = f32(axle_track, "axle_track")
        else:
            at = kept[2]
            if kept[0]["flags"] & 1:
                flags |= 1
                if wheel_diameter is not None:   # the IMU measured the track over the wheel
                    at = at * (wdl + wdr) / (kept[1][0] + kept[1][1])
        if not (1 < wdl < 1000 and 1 < wdr < 1000 and 1 < at < 2000):
            raise ValueError("wheel_diameter 1..1000 mm, axle_track 1..2000 mm")
        wd = (wdl + wdr) / 2
        if abs(wdl - wdr) > 0.1 * wd:
            raise ValueError("wheel_diameter (left, right): the two must be within a tenth of each other")
        # what the next store() needs of the record: its IMU and the spreads of what was measured
        self._flags = flags | (kept[0]["flags"] & 32 if kept is not None else 0)
        self._imu = kept[0]["imu"] if kept is not None else 0
        self._spreads = kept[0]["spreads"] if kept is not None else (0.0, 0.0)
        self._unsaved = False
        # the numbers as typed where they were typed, so a base given its sizes runs as it always did
        if type(wheel_diameter) in (float, int):
            wd = wheel_diameter
        if type(axle_track) in (float, int):
            at = axle_track
        # the base's Pose (evn_drivebase.c:1016-1088): given (pose=), or built from the base's geometry (imu= /
        # compass=: build_own_pose, through Pose itself) - everything that can raise judged before an old base goes
        want_own = imu is not None or compass is not None
        if pose is not None:
            if want_own or declination is not None:
                raise ValueError("pose= or imu= / compass= / declination=, not both")
            if type(pose) is not Pose:
                raise TypeError("pose must be an evn.Pose")
            if not pose._open():
                raise ValueError("pose= is closed")
        if declination is not None:
            if compass is None:
                raise ValueError("declination= needs compass=")
            d = f32(declination, "declination")
            if d < -180.0 or d > 180.0:
                raise ValueError("declination must be -180..180 degrees")
        if want_own:
            if imu is not None:
                _ps_imu_port(imu)
            if compass is not None:
                _ps_compass_port(compass)
            # wheels with different gears are allowed: the binding refuses them only when it builds a Pose
            if not _db_near_rel(left_motor._ratio, right_motor._ratio):
                raise ValueError("the two wheels must have the same gears for the base to build a Pose")
            live = _ps_live_obj()
            if live is not None and not _db_owns(left_motor, live) and not _db_owns(right_motor, live):
                live = None     # no strong reference of ours through the collection
                _ps_collect()   # evn_drivebase.c: a dropped Pose the collector has not reached is not "existing"
                live = _ps_live_obj()
                if live is not None and not _db_owns(left_motor, live) and not _db_owns(right_motor, live):
                    raise OSError("a Pose object already exists: pass it as pose=, or close() it")
        if pose is not None:
            _db_pose_matches(left_motor, right_motor, wd, at, (wdr - wdl) / 2, "pose")
        # a Pose an old base built and this one is given is handed over, ownership included
        handed = False
        if pose is not None:
            for m in (left_motor, right_motor):
                if _db_owns(m, pose):
                    m._base._owns_pose = False
                    handed = True
        olds = []
        for m in (left_motor, right_motor):
            if m._base is not None:
                m._base._why = "drive base closed: a newer DriveBase took Motor(%d)" % m.port
                if m._base not in olds:
                    olds.append(m._base)
        self.left = left_motor
        self.right = right_motor
        self._d = wd
        self._t = at
        self._c = (1.0, 1.0) if wdl == wdr else (wd / wdl, wd / wdr)   # each wheel's degrees per mean wheel's
        self._unit = speed_unit
        self._why = None
        self.pose = None
        self._owns_pose = False
        # _chk: a body rig course refuses a drive base (the runtime's ERR, raised here: lane lb4bw review w1 r1 S6)
        self._id = _chk(_s_db_new(left_motor.port, right_motor.port, left_motor._sign * left_motor._ratio * self._c[0],
                                  right_motor._sign * right_motor._ratio * self._c[1], wd, at))
        # the older bases of these two Motor objects close, as drivebase_close: a closed Motor's port is left alone, both
        # links go. By the Motor, not the port: a new Motor on a closed wheel's port leaves that base as it is. The same
        # instant as db_new's charge, which is the call's
        for b in olds:
            _s_db_close(b._id, b.left._closed, b.right._closed, False)
            for m in (b.left, b.right):
                if m._base is b:
                    m._base = None
            b._drop_pose()
        if pose is not None:
            self.pose, self._owns_pose = pose, handed
        elif want_own:
            kw = {"imu": imu} if imu is not None else {}
            self.pose = Pose(left_motor.port, right_motor.port, axle_track=at,
                             wheel_diameter=wd if wdl == wdr else (wdl, wdr),
                             gear_ratio=left_motor._ratio, reverse_left=left_motor._sign < 0,
                             reverse_right=right_motor._sign < 0, **kw)
            self._owns_pose = True
        left_motor._base = self
        right_motor._base = self

    # HT-94: the bases' epoch at this base's last open answer from db_closed (-1: none yet)
    _ep = -1

    def _live(self):
        if self._why:
            raise RuntimeError(self._why)
        # db_closed answers the same while no base has been made, closed or reset since (the runtime moves the epoch at each)
        if _GEN is None or _GEN[0] != self._ep:
            # the epoch read before the call (review simspeed r1 N2): an answer is never filed under a later epoch
            ep = -1 if _GEN is None else _GEN[0]
            why = _s_db_closed(self._id)
            if why:
                raise RuntimeError(why)
            self._ep = ep
        # a wheel closed behind the base's back raises its own "motor closed" (evn_drivebase.c db_self)
        self.left._live()
        self.right._live()

    def _full(self):
        full = min(self.left._full_shaft() / self.left._ratio, self.right._full_shaft() / self.right._ratio)
        return full * 3.14159265 * self._d / 360.0, full * self._d / self._t

    def _go(self):
        """a command: the base is live (the runtime puts its wheels under it, out of a dc())"""
        self._live()

    def _then(self, then, straight=True):
        if then == Stop.NONE:
            raise ValueError("then=Stop.NONE is not supported by DriveBase (use drive())")
        if then not in (Stop.COAST, Stop.BRAKE, Stop.HOLD, Stop.COAST_SMART):
            raise ValueError("then must be a Stop value")
        return then

    def _wait(self):
        # the wheels' stall timeout as evn_drivebase.c wait_done takes it: the shorter of the two that is not 0 (0 on both:
        # wait forever) - min() let one wheel's 0 turn the other's off (Razer simmech_r2 SF1)
        tl, tr = self.left._stall_timeout, self.right._stall_timeout
        _s_db_wait(self._id, tr if tr != 0 and (tl == 0 or tr < tl) else tl)

    def straight(self, distance, then=Stop.HOLD, wait=True, *, until=None):
        self._go()
        if until is not None:
            return self._straight_until(_num32(distance, "distance"), then, wait, until)
        _chk(_s_db_straight(self._id, _num32(distance, "distance"), self._then(then)))
        if wait:
            self._wait()

    def _straight_until(self, distance, then, wait, until):
        # evn_drivebase.c until_arg, until_wait (#394 P2b); the leg's new end is world.ts untilEdge
        if type(until) not in (tuple, list) or len(until) not in (2, 3):
            raise ValueError("until must be (eye, level) or (eye, level, edge)")
        eye = until[0]
        if type(eye) is not ColorSensor:
            raise TypeError("until needs a ColorSensor")
        level, want = _line_args(until[1], until[2] if len(until) == 3 else "dark")
        eye._line_ready()
        if not wait:
            raise ValueError("until= watches the sensor while straight() waits: wait must be True")
        then = self._then(then)
        eye._line_new, eye._held = 1, None
        _chk(_s_db_straight(self._id, distance, then))
        if abs(distance) < 0.0005:
            return False
        leg = tuple(_s_db_wheels_at(self._id))[2:]
        tl, tr = self.left._stall_timeout, self.right._stall_timeout
        timeout = tr if tr != 0 and (tl == 0 or tr < tl) else tl
        way = stalled = 0
        held = ()
        try:
            while not _s_db_done(self._id):
                if not held and leg and tuple(_s_db_wheels_at(self._id))[2:] != leg:
                    leg, way = None, 0          # a callback's move has the wheels: no line ends it
                if leg and not way:
                    w = _s_db_wheels(self._id)
                    got, at_us, sigma = eye._line_step(level, (abs(w[2]) + abs(w[3])) * 0.5 * _math.pi * self._d / 360.0)
                    if got and (not want or got == want):
                        way = got
                if leg and way and not held:
                    held = _s_db_until(self._id, at_us)
                _s_wait(2)
                self._live()
                if timeout and _s_db_stalled(self._id):
                    stalled = stalled or _s_now_ms()
                    if _s_now_ms() - stalled >= timeout:
                        _s_db_stop(self._id, Stop.HOLD)
                        return way != 0
                else:
                    stalled = 0
        except (ValueError, OSError):       # the sensor's own error: both wheels held where they are
            _s_db_stop(self._id, Stop.HOLD)
            raise
        if held:
            eye._held = (self._id, self.left.port, self.right.port, level, way, _f32(sigma), *held)
        return way != 0

    def turn(self, angle, then=Stop.HOLD, wait=True):
        self._go()
        _chk(_s_db_turn(self._id, _num32(angle, "angle"), self._then(then)))
        if wait:
            self._wait()

    def curve(self, radius, angle, then=Stop.HOLD, wait=True):
        self._go()
        radius = _num32(radius, "radius")
        angle = _num32(angle, "angle")
        path = abs(radius) * abs(angle) * 3.14159265 / 180.0
        sgn = -1 if radius < 0 else 1
        # forwards along a positive radius; a positive angle turns clockwise (to the right)
        turn = abs(angle) * (1 if angle >= 0 else -1) * sgn
        _chk(_s_db_curve(self._id, sgn * path, turn, self._then(then)))
        if wait:
            self._wait()

    def arc(self, radius, distance=None, angle=None, then=Stop.HOLD, wait=True):
        self._go()
        radius = _num32(radius, "radius")
        if not abs(radius) > 0:
            raise ValueError("radius must not be zero (use turn())")
        if (distance is None) == (angle is None):
            raise ValueError("give exactly one of distance= and angle=")
        if distance is not None:
            path = _num32(distance, "distance")
        else:
            path = _num32(angle, "angle") * 3.14159265 / 180.0 * abs(radius)
        # to the right for a positive radius: the heading turns clockwise as the path goes forward
        turn = path / abs(radius) * 180.0 / 3.14159265 * (1 if radius > 0 else -1)
        _chk(_s_db_curve(self._id, path, turn, self._then(then)))
        if wait:
            self._wait()

    def drive(self, *args, **kw):
        """drive(speed, turn_rate) in SpeedUnit.DEG_S, drive(speed, steering) / drive(speed, steering=) in
        SpeedUnit.PERCENT: the binding's argument rules (evn_drivebase.c drivebase_drive)."""
        # the common form - drive(speed, turn_rate) in SpeedUnit.DEG_S, two finite numbers - goes straight to db_drive,
        # which refuses a closed base itself before the call is charged, as db_closed did (ledger HT-67); every other
        # call, and any call with a wheel's Motor closed (db_self), takes the checks below in their order, a closed base first
        if len(args) == 2 and not kw and not self._why and not self.left._closed and not self.right._closed and self._unit != SpeedUnit.PERCENT:
            speed, turn = args
            ts, tt = type(speed), type(turn)
            if (ts is float or ts is int) and (tt is float or tt is int) and -_F32_INF < speed < _F32_INF and -_F32_INF < turn < _F32_INF:
                _chk(_s_db_drive(self._id, speed, turn))
                return
        names = ("speed", "turn_rate", "steering")
        if len(args) > 2:
            raise TypeError("function takes at most 3 positional arguments")
        a = dict(zip(names, args))
        for k, v in kw.items():
            if k not in names:
                raise TypeError("unexpected keyword argument '%s'" % k)
            if k in a:
                raise TypeError("argument '%s' given twice" % k)
            a[k] = v
        if "speed" not in a:
            raise TypeError("'speed' argument required")
        self._go()
        pct = self._unit == SpeedUnit.PERCENT
        second = a.get("turn_rate")
        if "steering" in a:
            if second is not None or not pct:
                raise TypeError("drive(): steering in SpeedUnit.PERCENT, turn_rate in SpeedUnit.DEG_S")
            second = a["steering"]
        elif "turn_rate" in kw and pct:
            raise TypeError("drive(): steering in SpeedUnit.PERCENT, turn_rate in SpeedUnit.DEG_S")
        if second is None:
            raise TypeError("drive() missing steering" if pct else "drive() missing turn_rate")
        speed = _num32(a["speed"], "speed")
        if pct:
            st = _num32(second, "steering")
            sp = max(-100.0, min(100.0, speed))
            st = max(-100.0, min(100.0, st))
            full_mm, _ = self._full()
            k = 360.0 / (3.14159265 * self._d)
            outer = sp / 100.0 * full_mm
            inner = outer * (1 - 2 * abs(st) / 100.0)
            # positive steering: the right wheel is the inner one
            vl, vr = (outer, inner) if st >= 0 else (inner, outer)
            v = (vl + vr) / 2
            w = (vl - vr) / 2 * k / (self._t / self._d)
            _chk(_s_db_drive(self._id, v, w))
            return
        _chk(_s_db_drive(self._id, speed, _num32(second, "turn_rate")))

    def stop(self):
        self._go()
        _chk(_s_db_stop(self._id, Stop.COAST))

    def brake(self):
        self._go()
        _chk(_s_db_stop(self._id, Stop.BRAKE))

    def hold(self):
        self._go()
        _chk(_s_db_stop(self._id, Stop.HOLD))

    def _state(self):
        """db_state's four numbers: a JS Array, or (HT-94) _cs_f itself, read at once (state() copies it) - floats where the
        JS Array gave an int, the same values, each taken through int(round()) or float() below"""
        if _GEN is None:
            return _s_db_state(self._id)
        r = _s_db_state(self._id, _cs_g)
        return _cs_f if r == _cs_g else _ffi_again(r, _s_db_state, 4, self._id)

    def distance(self):
        self._live()
        return int(round(self._state()[0]))

    def angle(self):
        self._live()
        return int(round(self._state()[2]))

    def state(self):
        self._live()
        s = self._state()
        if s is _cs_f:
            s = s[:4]
        if self._unit == SpeedUnit.PERCENT:
            fm, ft = self._full()
            return (float(s[0]), float(s[1] * 100.0 / fm), float(s[2]), float(s[3] * 100.0 / ft))
        return (float(s[0]), float(s[1]), float(s[2]), float(s[3]))

    def reset(self, distance=0, angle=0):
        self._live()
        _chk(_s_db_reset(self._id, _num32(distance, "distance"), _num32(angle, "angle")))

    def done(self):
        self._live()
        return _s_db_done(self._id)

    def stalled(self):
        self._live()
        return _s_db_stalled(self._id)

    def use_gyro(self, use_gyro=_UNSET, *, wait=_UNSET, timeout=_UNSET):
        """drivebase_use_gyro's arguments and refusals. The gyro-held drive (drive_follow.c, the follower) is not
        simulated yet (SIMAPI SA-4b, the drive-train module's increment 4): use_gyro() reads False, use_gyro(True) on
        a base with no pose ends as the board's does, and on one with a pose says so; the base's pose (base.pose) runs."""
        self._live()
        kw = wait is not _UNSET or timeout is not _UNSET
        if use_gyro is _UNSET:
            if kw:
                raise TypeError("use_gyro: wait= / timeout= need use_gyro=True")
            return False
        if not use_gyro and kw:
            raise TypeError("use_gyro: wait= / timeout= need use_gyro=True")
        if timeout is not _UNSET:
            if wait is not _UNSET and not wait:
                raise TypeError("use_gyro: timeout= needs wait=True")
            if _int(timeout) < 0:
                raise ValueError("timeout must be >= 0 ms")
        if not use_gyro:
            return None
        if _ps_live_obj() is None:
            raise ValueError("use_gyro needs a pose: DriveBase(..., imu=port) builds one, pose= takes yours")
        _db_pose_matches(self.left, self.right, self._d, self._t, self._split(), "use_gyro")   # check_pose_matches
        raise OSError("use_gyro(True): the gyro-held drive is not simulated yet - the simulated base drives on its "
                      "encoders; read its pose (base.pose.heading()) to correct the drive yourself")

    def settings(self, straight_speed=None, straight_acceleration=None, turn_rate=None, turn_acceleration=None):
        self._live()
        pct = self._unit == SpeedUnit.PERCENT

        # each value as drivebase_settings takes it, in its order and with its messages (evn_drivebase.c:1713-1782): a
        # speed through evn_mp_finite_float and positive, an acceleration through parse_accel (a number or (accel, decel),
        # each part finite under the argument's name, both positive)
        def speed(v, what):
            if v is not None:
                v = _num32(v, what)
                if not v > 0:
                    raise ValueError("%s must be positive" % what)
            return v

        def pair(a, what):
            if a is None:
                return -1, -1
            if isinstance(a, (tuple, list)):
                if len(a) != 2:
                    raise ValueError("acceleration must be a number or (accel, decel)")
                up, down = _num32(a[0], what), _num32(a[1], what)
            else:
                up = down = _num32(a, what)
            if not (up > 0 and down > 0):
                raise ValueError("acceleration must be positive")
            return up, down

        fm, ft = self._full()
        if straight_speed is None and straight_acceleration is None and turn_rate is None and turn_acceleration is None:
            r = _s_db_settings(self._id, -1, -1, -1, -1, -1, -1)
            sa = int(round(r[1])) if abs(r[1] - r[2]) < 0.5 else (int(round(r[1])), int(round(r[2])))
            ta = int(round(r[4])) if abs(r[4] - r[5]) < 0.5 else (int(round(r[4])), int(round(r[5])))
            ss = r[0] * 100.0 / fm if pct else r[0]
            tr = r[3] * 100.0 / ft if pct else r[3]
            return (int(round(ss)), sa, int(round(tr)), ta)
        straight_speed = speed(straight_speed, "straight_speed")
        sa, sd = pair(straight_acceleration, "straight_acceleration")
        turn_rate = speed(turn_rate, "turn_rate")
        ta, td = pair(turn_acceleration, "turn_acceleration")
        ss = -1 if straight_speed is None else (straight_speed * fm / 100.0 if pct else straight_speed)
        tr = -1 if turn_rate is None else (turn_rate * ft / 100.0 if pct else turn_rate)
        _s_db_settings(self._id, ss, sa, sd, tr, ta, td)

    def speed_unit(self, unit=None, /):
        """drivebase_speed_unit: db_self first (a closed base, or a wheel's Motor closed, raises before the read or the
        set), mp_obj_get_int, then the board's message"""
        self._live()
        if unit is None:
            return self._unit
        unit = _int(unit)
        if unit not in (SpeedUnit.DEG_S, SpeedUnit.PERCENT):
            raise ValueError("speed_unit must be a SpeedUnit value")
        self._unit = unit

    # --- the base measures its own sizes (#390): evn_drivebase.c's calibrate() and motion/drivebase_cal.c, step by step,
    # by the simulated robot's own moves and gyro
    def _split(self):
        """wheel_split: half of (right - left) of the wheels' diameters, 0 for one number"""
        return (self._d / self._c[1] - self._d / self._c[0]) / 2

    def _resize(self, wl, wr, track):
        self._d, self._t = (wl + wr) / 2, track
        self._c = (self._d / wl, self._d / wr)
        _chk(_s_db_resize(self._id, self.left._sign * self.left._ratio * self._c[0],
                          self.right._sign * self.right._ratio * self._c[1], self._d, track))
        p = self.pose
        if p is not None and p._open():
            _s_ps_geometry(self._d, track, (wr - wl) / 2)

    def _note_imu(self):
        """db_note_imu: the running Pose's IMU is the robot's, and whether a bare IMU(port) starts as it runs
        (hal_mpu6500_bare_heading)"""
        c = _ps_config() if self.pose is not None and self.pose._open() else None
        if c is not None and int(c[7]):
            self._imu = int(c[7])
            o = _imu_live[self._imu]
            self._flags = self._flags & ~32 | (0 if _imu_bare(o) else 32)

    def _keep(self):
        """db_store_sizes: this robot as DriveBase.stored() builds it again"""
        global _db_rec
        self._note_imu()
        geared = self.left._ratio != 1.0 or self.right._ratio != 1.0
        _db_rec = {"ports": (self.left.port, self.right.port), "wheels": (_db_um(self._d / self._c[0]), _db_um(self._d / self._c[1])),
                   "track": _db_um(self._t), "flags": self._flags | (8 if geared else 0), "spreads": self._spreads, "imu": self._imu,
                   "dirs": tuple(Direction.COUNTERCLOCKWISE if m._sign < 0 else Direction.CLOCKWISE for m in (self.left, self.right))}
        self._unsaved = False

    def _standing(self, what):
        """db_standing_or_raise"""
        w = _s_db_wheels(self._id)
        if not _s_db_done(self._id) or abs(w[2]) > 10 or abs(w[3]) > 10:
            raise RuntimeError("%s: the robot is still moving or in drive(): stop() it first" % what)

    def store(self):
        self._live()
        self._standing("store")
        if not (all(10 <= self._d / c <= 200 for c in self._c) and 30 <= self._t <= 500):
            raise ValueError("store: the board keeps wheels of 10..200 mm and an axle track of 30..500 mm")
        _s_db_stop(self._id, Stop.COAST)
        self._keep()
        return self.calibration()

    @staticmethod
    def stored():
        r = _db_record()
        if r is None:
            raise OSError("no stored drive base: build it with its sizes once, DriveBase(left, right, wheel_diameter, "
                          "axle_track), then store()")
        if r["flags"] & 8:
            raise RuntimeError("stored: this robot has motors with gears= or another kind of IMU: build those yourself, "
                               "Motor(%d, ...) and Motor(%d, ...) with the direction and gears= they had, then "
                               "DriveBase(left, right%s) has the stored sizes%s"
                               % (r["ports"] + (", imu=port" if r["imu"] else "",
                                                "; set that IMU's axes() or heading_correction first" if r["flags"] & 32 else "")))
        port = r["imu"]
        # judged before a Motor is taken over (evn_drivebase.c pose_of_the_program)
        for collected in (False, True):
            live = _ps_live_obj()
            if not port or live is None or any(m is not None and _db_owns(m, live) for m in (_motors[p] for p in r["ports"])):
                break
            if collected:
                raise OSError("stored: the robot has its own Pose, and one of yours is open: close() it first")
            live = None
            _ps_collect()
        if port:
            if r["flags"] & 32 and (port not in _imu_live or _imu_bare(_imu_live[port])):
                raise RuntimeError("stored: this robot's IMU has its own axes() or heading_correction: build IMU(%d) and "
                                   "set them first; if it was calibrated since, store() the robot again" % port)
            if port not in _imu_live:
                IMU(port)
        left, right = [Motor(p, d) for p, d in zip(r["ports"], r["dirs"])]
        return DriveBase(left, right, imu=port or None)

    @staticmethod
    def _stored():
        r = _db_record()
        return None if r is None else (*r["ports"], *r["dirs"], *r["wheels"], r["track"], r["imu"], r["flags"])

    def calibration(self):
        self._live()
        kept = _db_stored(self.left.port, self.right.port)
        if self._unsaved:   # measured with store=False
            kept = {"flags": self._flags, "spreads": self._spreads}, (self._d / self._c[0], self._d / self._c[1]), self._t
        has = kept is not None
        flags, spreads = (kept[0]["flags"], kept[0]["spreads"]) if has else (0, (0.0, 0.0))
        return {"calibrated": has, "stored": has and not self._unsaved, "pending": False, "wheel_diameter": tuple(kept[1]) if has else None,
                "axle_track": kept[2] if has else None, "gyro_calibrated": bool(flags & 2),
                "distance_calibrated": bool(flags & 4), "track_spread": spreads[0] if flags & 1 else None,
                "wheel_spread": spreads[1] if flags & 2 else None}

    def clear_calibration(self):
        global _db_rec
        self._live()
        self._unsaved = False
        if _db_stored(self.left.port, self.right.port) is not None:
            _db_rec = None
        return True

    def calibrate(self, distance=None, turns=2, *, store=True):
        self._live()
        turns = _int(turns)
        wl, wr = self._d / self._c[0], self._d / self._c[1]
        mean, track = self._d, self._t
        pi = _math.pi
        least = 1020.0 * pi * max(wl, wr) / 360.0
        if distance is None:
            distance = max(800.0, least)
        else:
            distance = _num32(distance, "distance")
            if not distance >= least:
                raise ValueError("distance must be at least %d mm on these wheels" % int(least + 1.0))
        if not (10 <= mean <= 200 and 30 <= track <= 500 and 1 <= turns <= 10 and distance <= 3000):   # the wheels as they were
            raise ValueError("calibrate: distance up to 3000 mm, turns 1..10, wheels of 10..200 mm, a track of 30..500 mm")
        c = _ps_config() if self.pose is not None and self.pose._open() else None
        port = int(c[7]) if c is not None else 0
        if not port:
            raise ValueError("calibrate needs an IMU: DriveBase(..., imu=port)")
        _s_db_stop(self._id, Stop.COAST)   # the IMU settles only on a robot at rest
        t0 = _s_now_ms()
        while not _imu_live[port].ready():
            if _s_now_ms() - t0 >= 35000:
                raise OSError("calibrate: the IMU is not ready - keep the robot still and its motors stopped until IMU.ready()")
            _s_wait(20)

        def halted():
            raise RuntimeError("calibrate: a move was not finished - give the robot room and try again")

        def move(mm, cw):
            if mm:
                _chk(_s_db_straight(self._id, mm, Stop.HOLD))
            else:
                _chk(_s_db_turn(self._id, cw, Stop.HOLD))
            if not _s_db_wait(self._id, 500):
                halted()

        def read():
            _s_wait(500)
            imu = _imu_live.get(port)
            if imu is None or imu._closed:
                raise RuntimeError("calibrate: the IMU stopped answering")
            w = _s_db_wheels(self._id)
            return w[0] * self._c[0], w[1] * self._c[1], imu.heading()

        lead = 41.0 * mean / track   # of the wheel: 15 robot degrees on the standard robot

        def half(mm, cw, first=False):
            # the lead-in takes the gears' play up the way the measured part goes
            a = read() if first else None
            move(_math.copysign(30.0, mm) if mm else 0.0, _math.copysign(lead, cw) if cw else 0.0)
            b = read()
            follows(not first or b[2] - a[2] >= 0.45 * lead)   # one motor's direction wrong and the turn is a straight
            a = b
            move(mm, cw)
            b = read()
            l, r, h = b[0] - a[0], b[1] - a[1], a[2] - b[2]   # h: counterclockwise
            arc = track * pi * cw / 360.0
            for got, want in ((l, (mm + arc) * 360.0 / (pi * wl)), (r, (mm - arc) * 360.0 / (pi * wr))):
                if not abs(got - want) <= 0.05 * abs(want):
                    halted()
            return l, r, h

        def track_of(dl, dr):
            # hal_drivebase_track_from_spin: wheel_mm (right - left) / (2 heading), each way
            t = [(r * dr - l * dl) / (2.0 * h) for l, r, h in spins]
            m = (t[0] + t[1]) / 2
            return m, abs(t[0] - t[1]) / m

        def follows(ok):
            if not ok:
                raise RuntimeError("calibrate: the IMU's heading does not follow the wheels - check each motor's "
                                   "Direction, imu.axes(), and that wheel_diameter and axle_track are roughly right")

        user = list(_s_db_settings(self._id, -1, -1, -1, -1, -1, -1))
        top = list(_s_db_settings(self._id, 1e9, 1e9, 1e9, 1e9, 1e9, 1e9))
        try:
            _s_db_settings(self._id, *[min(u, m * f) for u, m, f in zip(user, top, (1 / 3, 0.25, 0.25) * 2)])
            deg = 360.0 * turns
            spins = [half(0.0, deg, True)]
            follows(0.8 < -spins[0][2] / deg < 1.0 / 0.75)   # judged before the straights
            spins.append(half(0.0, -deg))
            follows(spins[1][2] > 0)
            t, ts = track_of(wl, wr)
            follows(abs(t - track) <= 0.25 * track)
            if ts > 0.01:
                raise RuntimeError("calibrate: the two spins disagree by over 1 % (a slipping wheel, a bump): try again")
            lines = [half(distance, 0.0), half(-distance, 0.0)]
            dl, dr = wl, wr
            for i in range(3):   # the ratio needs the track, the track the ratio
                if i:
                    t, ts = track_of(dl, dr)
                k = t / mean
                rho = [(l + h * k) / (r - h * k) for l, r, h in lines]
                m = (rho[0] + rho[1]) / 2
                dl = 2.0 * mean / (1.0 + m)
                dr = dl * m
                ps = abs(rho[0] - rho[1]) / m
            if not (abs(dl - dr) <= 0.1 * mean and 30 <= t <= 500):
                raise RuntimeError("calibrate: the sizes found are out of range: measure the wheels and the track, build the "
                                   "DriveBase with them, and try again")
            if ps > 0.005:
                raise RuntimeError("calibrate: the two straights disagree by over 0.5 % (a slipping wheel, a bump): try again")
        finally:   # every way out: both wheels coast, the settings are the program's again
            if not self._why:
                _s_db_stop(self._id, Stop.COAST)
                _s_db_settings(self._id, *user)
        self._note_imu()
        self._resize(dl, dr, t)
        self._flags |= 3
        self._spreads, self._unsaved = (ts * 100.0, ps * 100.0), True
        _s_db_reset(self._id, 0, 0)
        if store:
            self._keep()
        return self.calibration()

    def square_up(self, duty=40, *, distance=200):
        # evn_drivebase.c drivebase_square_up on motion/pose_fixes.c's state machine (#394 P3)
        self._live()
        duty = 40.0 if duty is None else _num32(duty, "duty")
        distance = 200.0 if distance is None else _num32(distance, "distance")
        if not 1 <= abs(duty) <= 100:
            raise ValueError("square_up: duty must be 1..100 %, or -1..-100 backwards")
        if not 10 <= distance <= 2000:
            raise ValueError("square_up: distance must be 10..2000 mm")
        if not _s_ps_ok():
            raise OSError("the simulator's pose module did not load")
        k = _math.pi * self._d / 360.0      # _s_db_wheels: the mean wheel's degrees
        stands = False
        try:
            w = _s_db_wheels(self._id)
            _chk(_s_db_push(self._id, duty))
            _s_ps_square_start(w[0] * k, w[1] * k, distance, _s_now_ms())
            while True:
                _s_wait(2)
                self._live()
                if not _s_db_pushed(self._id):
                    raise RuntimeError("square_up: stopped by another command to the robot")
                w = _s_db_wheels(self._id)
                step = _s_ps_square(w[0] * k, w[1] * k, _s_now_ms())
                if step == 1:               # EVN_SQUARE_RAISE
                    duty = min(duty + 30.0, 100.0) if duty > 0 else max(duty - 30.0, -100.0)
                    _chk(_s_db_push(self._id, duty))
                elif step:
                    stands = step == 2      # EVN_SQUARE_STANDS
                    return stands
        finally:                            # every way out: both wheels held on True, else coasting
            if not self._why:
                _s_db_stop(self._id, Stop.HOLD if stands else Stop.COAST)

    def calibrate_distance(self, distance, /, *, store=True):
        self._live()
        measured = _num32(distance, "distance")
        self._standing("calibrate_distance")
        s = self._state()
        read, turned = s[0], s[2]
        if abs(turned) > 5:
            raise ValueError("calibrate_distance: reset(), one straight, then the distance measured (angle() is not 0)")
        f = measured / read if abs(read) >= 300 else 0.0
        t = self._t * f if self._flags & 1 else self._t
        if not (abs(f - 1.0) <= 0.1 and 10 <= self._d * f <= 200 and 30 <= t <= 500):
            raise ValueError("calibrate_distance: distance() reads %d mm since reset(): drive 300 mm or more and give the "
                             "distance measured, within a tenth of it" % _math.floor(read + 0.5))
        _s_db_stop(self._id, Stop.COAST)
        self._resize(self._d / self._c[0] * f, self._d / self._c[1] * f, t)
        self._flags |= 4
        self._unsaved = True
        if store:
            self._keep()
        return self.calibration()

    def close(self):
        _s_db_close(self._id, self.left._closed, self.right._closed)
        self._why = "drive base closed; create a new DriveBase"
        for m in (self.left, self.right):
            if m._base is self:
                m._base = None
        self._drop_pose()

    def _drop_pose(self):
        """drivebase_close's end: a Pose the base built goes with it; one it was given stays the program's"""
        p, own = self.pose, self._owns_pose
        self.pose, self._owns_pose = None, False
        if own and p is not None:
            p.close()

    def _wheels(self):
        w = _s_db_wheels(self._id)
        return (w[0], w[1], w[2], w[3])

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


# ---------------------------------------------------------------- the colour sensor (TCS34725)

_GAINS = (1, 4, 16, 60)


# The board's classifier, hal/hal_color.c (Pybricks' pbio/color.h), line for line: the table it is held to is
# scripts/fixtures/color_match_board.json, printed by the real C (test_simulator.js colorMatch). The palette all ideal
# (the default one: no grey but h 0 s 0, every colour s 100 v 100), the saturation heuristic: a saturated reading takes
# the nearest hue however dark it is, a grey one the nearest value. Otherwise the squared distance in the bicone.


def _trig_1e4(f, deg):
    x = f(deg * 0.017453292519943295) * 10000.0
    return int(x + 0.5) if x >= 0 else -int(0.5 - x)   # lroundf


def _color_ideal(c):
    return (c.s == 0 and c.h == 0) or (c.s == 100 and c.v == 100)


def _color_heuristic(m, k):
    grey = k.s == 0 and k.h == 0
    hue = abs(k.h - m.h)
    if hue > 180:
        hue = 360 - hue
    value = abs(k.v - m.v)
    if m.s <= 40 or m.v <= 1:
        return value if grey else 1000 + hue
    return 1000 + value if grey else hue


def _color_bicone(a, b):
    ra = max(a.v, 0) * a.s
    rb = max(b.v, 0) * b.s
    dz = (200 - b.s) * b.v - (200 - a.s) * a.v
    dx = rb * _trig_1e4(_math.cos, b.h) - ra * _trig_1e4(_math.cos, a.h)
    dy = rb * _trig_1e4(_math.sin, b.h) - ra * _trig_1e4(_math.sin, a.h)
    dx = dx // 10000 if dx >= 0 else -(-dx // 10000)   # C's division, towards 0
    dy = dy // 10000 if dy >= 0 else -(-dy // 10000)
    return dx * dx + dy * dy + dz * dz


def _color_match(m, candidates):
    """evn_color_match_confidence: (the index of the candidate nearest the reading m or -1, the confidence)"""
    n = len(candidates)
    if n == 0:
        return -1, 0.0
    ideal = True
    for k in candidates:
        if not _color_ideal(k):
            ideal = False
            break
    cost = _color_heuristic if ideal else _color_bicone
    best = -1
    first = second = 2147483647
    for i in range(n):
        d = cost(m, candidates[i])
        if d < first:
            second = first
            first = d
            best = i
        elif d < second:
            second = d
    if n >= 2:
        c = 1.0 - first / second if second > 0 else 0.0   # both 0: a duplicate palette entry, a tie
    else:
        c = 1.0 - first / (90.0 if ideal else 1.0e8)
    return best, max(0.0, min(1.0, c))


# The getters' numbers come back in these two arrays, written by the runtime into the wasm heap (Pyodide's buffer API),
# not as a JS Array through a JsProxy and its indexings (ledger HT-60): percent() / normalized() in floats (always, a
# clamped 0.0 / 100.0 too: the firmware's mp_obj_new_float, micropython/modules/evn_colorsensor.c colorsensor_percent /
# colorsensor_normalized), raw() / rgb() / hsv() in ints. A getter returns the binding's number when it wrote them;
# -1 (charged nothing) when this module's arrays are not the binding in force - an evn imported since, or a soft reset
# - and they are bound again and the call made again; else the error.
_cs_f = _array("d", bytes(32))
_cs_i = _array("i", bytes(16))
_cs_g = _s_cs_bind(_cs_f, _cs_i)


def _cs_again(r, f, b, n, *a):
    """a getter's slow path, its n numbers from array b: the arrays bound again (r == -1), or the error r stands
    for"""
    global _cs_g
    if r == -1:
        _cs_g = _s_cs_bind(_cs_f, _cs_i)
        r = f(_cs_g, *a)
    if r == _cs_g:
        return tuple(b[:n])
    _chk(r)
    raise RuntimeError("colour sensor: the runtime returned %r" % (r,))


def _ffi_again(r, f, n, *a):
    """HT-94's getters' slow path (m_state, db_state, ds_get: the binding is their LAST argument, review simspeed r1 B1):
    the arrays bound again (r == -1) and the call made again, its n numbers from _cs_f; or the error r stands for"""
    global _cs_g
    if r == -1:
        _cs_g = _s_cs_bind(_cs_f, _cs_i)
        r = f(*a, _cs_g)
    if r == _cs_g:
        return tuple(_cs_f[:n])
    _chk(r)
    raise RuntimeError("the runtime returned %r" % (r,))


class ColorSensor:
    def __init__(self, port, /):
        port = _int(port)
        if not 1 <= port <= 16:
            raise ValueError("port must be 1..16")
        _chk(_s_cs_open(port))
        _s.dl_dev(3, port, 1)       # the driver attached: hal_datalog_source_open
        self.port = port
        self._closed = False
        self._wait_ms = 0.0
        self._gain = 16
        self._steps = 1
        self._detect = (Color.RED, Color.YELLOW, Color.GREEN, Color.BLUE, Color.WHITE, Color.NONE)
        self._line_new = 1      # the watch of the line under it starts with the object
        self._held = None       # the edge the last straight(until=) ended at

    def _line_ready(self):
        self._live()
        if self.black_reference() is None or self.white_reference() is None:
            raise ValueError("the colour sensor on port %d has no black and white: calibrate_black() and calibrate_white() first" % self.port)
        if self._steps * 2.4 + self._wait_ms > 20.05:
            raise ValueError("a line needs integration_time() and wait_time() of 20 ms or less together")

    def _line_step(self, level, speed):
        # evn_mp_colorsensor_line_step: (the edge taken now: -1 dark, 1 light, 0 none, its time, its error)
        self._live()
        v, mid = _chk(_s_cs_look(self.port))
        r = _s_ps_line(self.port, self._line_new, level, v, mid, speed)
        self._line_new = 0
        return r

    def _held_once(self, level, want, left, right):
        # motion/drive_until.h evn_held_edge_gone: (mm forward since the edge, its error), or None
        h, self._held = self._held, None
        if h is None or h[3] != level or (want and want != h[4]) or (h[1], h[2]) != (left, right):
            return None
        w = _s_db_wheels_at(h[0])
        if not w or (w[2], w[3]) != (h[8], h[9]) or abs((w[0] - h[6]) - (w[1] - h[7])) > 5:
            return None
        turn = 0.2 * ((w[0] - h[6]) - (w[1] - h[7]))
        gone = 0.5 * (w[0] - h[6] + w[1] - h[7])
        return gone, _math.sqrt(h[5] * h[5] + 1e-4 * gone * gone + turn * turn)

    def _live(self):
        if self._closed:
            raise ValueError("colour sensor is closed")

    def raw(self):
        if self._closed:
            self._live()
        r = _s_cs_raw(_cs_g, self.port)
        if r != _cs_g:
            return _cs_again(r, _s_cs_raw, _cs_i, 4, self.port)
        a = _cs_i
        return (a[0], a[1], a[2], a[3])

    def read(self):
        self._live()
        port = self.port
        _await_sample(lambda: _chk(_s_cs_age(port)), 1000)
        r = _s_cs_raw(_cs_g, port)
        if r != _cs_g:
            return _cs_again(r, _s_cs_raw, _cs_i, 4, port)
        a = _cs_i
        return (a[0], a[1], a[2], a[3])

    def percent(self):
        if self._closed:
            self._live()
        r = _s_cs_pct(_cs_g, self.port)
        if r != _cs_g:
            return _cs_again(r, _s_cs_pct, _cs_f, 4, self.port)
        a = _cs_f
        return (a[0], a[1], a[2], a[3])

    def normalized(self):
        if self._closed:
            self._live()
        r = _s_cs_norm(_cs_g, self.port)
        if r != _cs_g:
            return _cs_again(r, _s_cs_norm, _cs_f, 4, self.port)
        a = _cs_f
        return (a[0], a[1], a[2], a[3])

    def rgb(self):
        self._live()
        r = _s_cs_rgb(_cs_g, self.port)
        if r != _cs_g:
            return _cs_again(r, _s_cs_rgb, _cs_i, 3, self.port)
        a = _cs_i
        return (a[0], a[1], a[2])

    def hsv(self, normalized=True):
        if self._closed:
            self._live()
        normalized = bool(normalized)
        r = _s_cs_hsv(_cs_g, self.port, normalized)
        a = _cs_i if r == _cs_g else _cs_again(r, _s_cs_hsv, _cs_i, 3, self.port, normalized)
        return Color(a[0], a[1], a[2])

    def _match(self):
        # the calibrated reading, as hal_tcs34725_match: the classifier is above
        i, conf = _color_match(self.hsv(), self._detect)
        return (self._detect[i] if i >= 0 else None), conf

    def color(self):
        return self._match()[0]

    def color_match(self):
        return self._match()

    def detectable_colors(self, colors=None, /):
        if colors is None:
            return self._detect
        for c in colors:
            if not isinstance(c, Color):
                raise TypeError("detectable colours must be Color objects")
        self._detect = tuple(colors)

    def ranges(self, *, clear=(), red=(), green=(), blue=()):
        self._live()
        given = (clear, red, green, blue)
        if all(g == () for g in given):
            r = _chk(_s_cs_ranges(self.port, -1, 0, 0))
            return tuple(None if r[2 * c] is None else (int(r[2 * c]), int(r[2 * c + 1])) for c in range(4))
        for g in given:
            if g not in ((), None) and not (len(g) == 2 and 0 <= g[0] < g[1] <= 65535):
                raise ValueError("a range is (low, high) with 0 <= low < high <= 65535")
        for c, g in enumerate(given):
            if g == ():
                continue
            if g is None:
                _s_cs_ranges(self.port, c, -1, -1)
            else:
                _s_cs_ranges(self.port, c, g[0], g[1])

    def calibrate_black(self):
        self._live()
        _chk(_s_cs_calibrate(self.port, False))
        self._no_black = False

    def calibrate_white(self, auto=None, *, target=None, min_rate=100, flicker=0):
        self._live()
        _chk(_s_cs_calibrate(self.port, True))
        self._no_white = False

    def black_reference(self, *value):
        """The black in force (counts), or None; black_reference(None) clears it (the lows: 0)."""
        self._live()
        r = _chk(_s_cs_ranges(self.port, -1, 0, 0))
        if value:
            if len(value) != 1 or value[0] is not None:
                raise ValueError("black_reference() takes only None (to clear it)")
            for c in range(4):
                if r[2 * c + 1] is not None:
                    _s_cs_ranges(self.port, c, 0, r[2 * c + 1])
            self._no_black = True
            return
        if r[0] is None or getattr(self, "_no_black", False):
            return None
        return tuple(float(r[2 * c]) for c in range(4))

    def white_reference(self, *value):
        """The white in force (counts), or None; white_reference(None) clears it (the highs: full scale)."""
        self._live()
        r = _chk(_s_cs_ranges(self.port, -1, 0, 0))
        if value:
            if len(value) != 1 or value[0] is not None:
                raise ValueError("white_reference() takes only None (to clear it)")
            for c in range(4):
                if r[2 * c] is not None:
                    _s_cs_ranges(self.port, c, r[2 * c], min(65535, 1024 * self._steps))
            self._no_white = True
            return
        if r[1] is None or getattr(self, "_no_white", False):
            return None
        return tuple(float(r[2 * c + 1]) for c in range(4))

    def stored_calibration(self):
        return {"port": self.port, "calibrated": True, "chip": "TCS34725", "stored": True,
                "note": "simulated: calibrated on the course's own black and white"}

    def clear_calibration(self):
        self._live()
        _s_cs_ranges(self.port, -2, 0, 0)
        return True

    def ambient(self):
        return int(self.percent()[0] * 0.05)

    def lux(self):
        # hal_tcs34725.c hal_tcs34725_lux: ams DN40 for the TCS3472, inf from its saturation line on (75 % of full
        # scale below 150 ms of integration, 63 steps)
        c, r, g, b = self.raw()
        if c == 0:
            return 0.0
        line = min(65535, 1024 * self._steps)
        if self._steps < 63:
            line -= line // 4
        if c >= line:
            return float("inf")
        ir = (r + g + b - c) / 2
        cpl = self._steps * 2.4 * self._gain / 310.0
        return max(0.0, (0.136 * (r - ir) + (g - ir) - 0.444 * (b - ir)) / cpl)

    def color_temperature(self):
        r = self.raw()
        if max(r[1:]) >= min(65535, 1024 * self._steps):
            return 0   # a clipped channel, as hal_tcs34725_color_temperature_k
        x = -0.14282 * r[1] + 1.54924 * r[2] - 0.95641 * r[3]
        y = -0.32466 * r[1] + 1.57837 * r[2] - 0.73191 * r[3]
        z = -0.68202 * r[1] + 0.77073 * r[2] + 0.56332 * r[3]
        s = x + y + z
        if s <= 0:
            return 0
        den = 0.1858 - y / s
        if abs(den) < 1e-3:
            return 0   # on the pole
        n = (x / s - 0.3320) / den
        if abs(n) > 10:
            return 0   # far outside McCamy's fit
        return int(min(65535, max(0, 449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33)) + 0.5)

    def age(self):
        self._live()
        return _chk(_s_cs_age(self.port))

    def sample_time(self):
        self._live()
        return _chk(_s_cs_time(self.port))

    def gain(self, x=None, /):
        self._live()
        if x is None:
            return self._gain
        x = _int(x)
        if x not in _GAINS:
            raise ValueError("gain must be 1, 4, 16 or 60")
        _chk(_s_cs_expose(self.port, x, -1))
        self._gain = x

    def integration_time(self, ms=None, /):
        self._live()
        if ms is None:
            return self._steps * 2.4
        steps = int(round(_num(ms, "ms") / 2.4))
        if not 1 <= steps <= 256:
            raise ValueError("integration_time must be 2.4 .. 614.4 ms")
        _chk(_s_cs_expose(self.port, -1, steps))
        self._steps = steps
        return steps * 2.4

    def wait_time(self, ms=None, /):
        self._live()
        # the firmware's 0 is an int, any other time a float (evn_colorsensor.c colorsensor_wait_time)
        if ms is None:
            return self._wait_ms or 0
        steps = int(round(_num(ms, "ms") / 2.4))
        if not 0 <= steps <= 256:
            raise ValueError("wait_time must be 0 .. 614.4 ms")
        self._wait_ms = steps * 2.4
        _chk(_s_cs_wait(self.port, self._wait_ms))
        return self._wait_ms or 0

    def id(self):
        return 0x44

    def close(self):
        if not self._closed:
            _s.dl_dev(3, self.port, 0)
        self._closed = True


# ---------------------------------------------------------------- the distance sensor (VL53L0X)

class DistanceSensor:
    """A VL53L0X looking where the configurator points it: a range a timing budget, None when nothing is in range."""

    def __init__(self, port, /):
        port = _int(port)
        if not 1 <= port <= 16:
            raise ValueError("port must be 1..16")
        _chk(_s_ds_open(port))
        _s.dl_dev(4, port, 1)
        self.port = port
        self._closed = False
        self._budget = 33.0
        self._inter = 0
        self._signal = 0.25
        self._vcsel = (14, 10)
        self._wall_used = None  # the sample a Pose.correct_wall() took

    def _live(self):
        if self._closed:
            raise ValueError("distance sensor is closed")

    def distance(self):
        self._live()
        if _GEN is None:
            r = _chk(_s_ds_get(self.port))
            return None if r[0] is None else int(r[0])
        # HT-94: the range in _cs_f[0], NaN for none (a range is an integer or none, never NaN: runtime.ts ds_get)
        r = _s_ds_get(self.port, _cs_g)
        v = _cs_f[0] if r == _cs_g else _ffi_again(r, _s_ds_get, 1, self.port)[0]
        return None if v != v else int(v)

    def read(self):
        self._live()
        port = self.port
        _await_sample(lambda: _chk(_s_ds_get(port))[2], 2000)
        r = _chk(_s_ds_get(port))[0]
        return None if r is None else int(r)

    def raw(self):
        self._live()
        r = _chk(_s_ds_raw(self.port))
        return (int(r[0]), r[1], int(r[2]), float(r[3]), float(r[4]), float(r[5]))

    def status(self):
        self._live()
        return _chk(_s_ds_get(self.port))[1]

    def _set(self, what, a, b=0):
        r = _chk(_s_ds_set(self.port, what, a, b))
        self._budget, self._inter, self._signal = float(r[0]), int(r[1]), float(r[2])
        self._vcsel = (int(r[3]), int(r[4]))

    def timing_budget(self, ms=None, /):
        self._live()
        if ms is None:
            return self._budget
        if not 20 <= _num(ms, "ms") <= 1000:
            raise ValueError("timing_budget must be 20..1000 ms")
        self._set("budget", ms)

    def signal_rate_limit(self, mcps=None, /):
        self._live()
        if mcps is None:
            return self._signal
        if not 0 <= _num(mcps, "mcps") <= 511.99:
            raise ValueError("signal_rate_limit must be 0..511.99 MCPS")
        self._set("signal", mcps)

    def vcsel_periods(self, *a):
        self._live()
        if not a:
            return self._vcsel
        if len(a) != 2:
            raise TypeError("vcsel_periods(pre, final)")
        if a[0] not in (12, 14, 16, 18) or a[1] not in (8, 10, 12, 14):
            raise ValueError("pre must be 12, 14, 16 or 18; final 8, 10, 12 or 14")
        self._set("vcsel", a[0], a[1])

    def inter_measurement(self, ms=None, /):
        self._live()
        if ms is None:
            return self._inter
        if type(ms) is not int:
            raise TypeError("can't convert %s to int" % type(ms).__name__)
        if not 0 <= ms <= 60000:
            raise ValueError("inter_measurement must be 0..60000 ms")
        self._set("inter", ms)

    def profile(self, name, /):
        self._live()
        if name not in ("default", "high_speed", "high_accuracy", "long_range"):
            raise ValueError("profile must be 'default', 'high_speed', 'high_accuracy' or 'long_range'")
        self._set("profile", name)

    def age(self):
        self._live()
        return _chk(_s_ds_age(self.port))

    def sample_time(self):
        self._live()
        return _chk(_s_ds_time(self.port))

    def close(self):
        if not self._closed:
            _s.dl_dev(4, self.port, 0)
        self._closed = True

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


# ---------------------------------------------------------------- the IMU (MPU-6500 with its DMP)

_AXES = {"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1), "-x": (-1, 0, 0), "-y": (0, -1, 0), "-z": (0, 0, -1)}
_imu_gen = {}
_imu_live = {}      # port -> the IMU object running it (a newer IMU(port) takes it over)
_IMU_STATE = ("_dmp", "_gyro_cal", "_rate", "_raw_rate", "_ranges", "_filter", "_top", "_front", "_settings", "_ready", "_yaw0")


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _imu_cal(port, top, front):
    """The simulated IMU's calibration: perfect, stored (IMU.calibration(), evn.imu_calibration())."""
    return {"port": port, "calibrated": True, "busy": False, "stored": True, "stamp": 0,
            "gyro": (0.0, 0.0, 0.0), "accel": (0.0, 0.0, 0.0), "top": top, "front": front,
            "temperature": 30.0, "error": None, "pending": False, "accel_calibrated": True, "tilt": 0.0,
            "warning": None, "two_pose": False, "slope": None, "waiting": False}


class IMU:
    """The simulated robot's MPU-6500, lying flat on it (x forward, y left, z up): the chassis' own motion. Its
    calibration is perfect (calibrate() returns at once); ready() after a second of stillness. A second IMU(port) takes
    the running IMU over (its heading, settings and ready() go on; the older object is replaced), as on the board;
    calibrate=True starts it again."""

    def __init__(self, port, *, calibrate=False):
        port = _int(port)
        if not 1 <= port <= 16:
            raise ValueError("port must be 1..16")
        old = _imu_live.get(port)
        self.port = port
        if old is not None and not calibrate:
            _chk(_s_imu_state(port))
            _imu_gen[port] = _imu_gen.get(port, 0) + 1
            self._gen = _imu_gen[port]
            self._closed = False
            for k in _IMU_STATE:
                setattr(self, k, getattr(old, k))
            _imu_live[port] = self
            _ps_imu_sync()
            _dl_imu_sync(port)
            return
        if old is not None:
            _s.dl_imu(port, 0, 0.0, 360.0, 2000.0, 2.0)     # the driver starts again: a logged IMU gives nothing till it runs
        _chk(_s_imu_open(port))
        _imu_gen[port] = _imu_gen.get(port, 0) + 1
        self._gen = _imu_gen[port]
        _imu_live[port] = self
        self._closed = False
        self._dmp = True
        self._gyro_cal = True
        # two rates, as the board's config: the DMP's (dmp_rate_hz, 200) and the raw registers' (sample_rate_hz, 1000;
        # hal_mpu6500_default_config); sample_rate() reads and sets the one of the mode in force
        self._rate = 200
        self._raw_rate = 1000
        self._ranges = (2000, 2)
        self._filter = (41, 41)
        self._top, self._front = "z", "x"
        self._settings = [2.0, 2500.0, 360.0]
        self._ready = False
        r = self._row()
        self._yaw0 = r[0]
        _ps_imu_sync()      # the driver's state, as a Pose reads it (hal_mpu6500_state)
        _dl_imu_sync(port)

    def _live(self):
        if self._closed:
            raise ValueError("IMU is closed")
        if _imu_gen.get(self.port) != self._gen:
            raise ValueError("IMU(%d) was replaced by a newer IMU(%d)" % (self.port, self.port))

    def _row(self):
        return _chk(_s_imu_state(self.port))

    def _need_dmp(self):
        if not self._dmp:
            raise ValueError("orientation needs the DMP: imu.dmp(True)")

    def _body(self, v):
        """a vector of the chip's frame (the robot's) in the body frame axes() names"""
        t, f = _AXES[self._top], _AXES[self._front]
        return (_dot(v, f), _dot(v, _cross(t, f)), _dot(v, t))

    def _gravity(self, r):
        p, q = r[1] * 0.017453292519943295, r[2] * 0.017453292519943295
        return self._body((_math.sin(p), _math.cos(p) * _math.sin(q), _math.cos(p) * _math.cos(q)))

    def _turn(self, r):
        # the turn about the body's up axis since the zero (a module whose top is not up sees a part of it)
        return (r[0] - self._yaw0) * _AXES[self._top][2] * 360.0 / self._settings[2]

    def heading(self):
        self._live()
        return -self._turn(self._row())

    def reset_heading(self, angle=0, /):
        self._live()
        r = self._row()
        self._yaw0 = r[0] + _num(angle, "angle") * self._settings[2] / 360.0 * _AXES[self._top][2]
        _dl_imu_sync(self.port)

    def quaternion(self):
        self._live()
        self._need_dmp()
        r = self._row()
        y, p, q = self._turn(r) * 0.008726646259971648, -r[1] * 0.008726646259971648, r[2] * 0.008726646259971648
        cy, sy, cp, sp, cr, sr = _math.cos(y), _math.sin(y), _math.cos(p), _math.sin(p), _math.cos(q), _math.sin(q)
        return (cy * cp * cr + sy * sp * sr, cy * cp * sr - sy * sp * cr, cy * sp * cr + sy * cp * sr, sy * cp * cr - cy * sp * sr)

    def tilt(self):
        self._live()
        self._need_dmp()
        g = self._gravity(self._row())
        pitch = _math.degrees(_math.atan2(g[0], _math.sqrt(g[1] * g[1] + g[2] * g[2])))
        roll = _math.degrees(_math.atan2(g[1], g[2]))
        if g[2] < 0:
            pitch = 180.0 - pitch if pitch > 0 else -180.0 - pitch
        return (pitch, roll)

    def euler(self):
        self._live()
        p, r = self.tilt()
        y = -self._turn(self._row())
        y = (y + 180.0) % 360.0 - 180.0
        return (y, p, r)

    def _acc(self, r):
        # the accelerometer saturates at its range (+-2 g under the DMP): every reading made from its counts - acceleration(),
        # linear_acceleration(), read(), raw() - reads at most the range, as on the board (evn_imu.c: all from s.accel)
        lim = 9810.0 * self._ranges[1]
        return tuple(max(-lim, min(lim, v)) for v in self._body((r[6], r[7], r[8])))

    def _gyr(self, r):
        # the gyro saturates at its range (deg/s; +-2000 under the DMP)
        lim = float(self._ranges[0])
        return tuple(max(-lim, min(lim, v)) for v in self._body((r[3], r[4], r[5])))

    def acceleration(self):
        self._live()
        return self._acc(self._row())

    def linear_acceleration(self):
        self._live()
        self._need_dmp()
        r = self._row()
        a, g = self._acc(r), self._gravity(r)
        return tuple(a[i] - 9810.0 * g[i] for i in range(3))

    def gravity(self):
        self._live()
        self._need_dmp()
        return self._gravity(self._row())

    def angular_velocity(self):
        self._live()
        return self._gyr(self._row())

    def raw(self):
        self._live()
        r = self._row()
        a, g = self._acc(r), self._gyr(r)
        ka, kg = 32768.0 / self._ranges[1] / 9810.0, 32768.0 / self._ranges[0]
        clip = lambda v: max(-32768, min(32767, int(v)))
        return (tuple(clip(v * ka) for v in a), tuple(clip(v * kg) for v in g))

    def read(self):
        self._live()
        port = self.port
        _await_sample(lambda: _chk(_s_imu_state(port))[9], 1000, lambda: tuple(_chk(_s_imu_state(port))[3:9]))
        r = self._row()
        if self._dmp:
            return self.euler()
        return (tuple(v / 9810.0 for v in self._acc(r)), self._gyr(r))

    def up(self):
        """The Side that faces up (Side.TOP when level)."""
        self._live()
        r = self._row()
        # with the DMP off the board reads the side from the accelerometer (hal_mpu6500_up, up_from), it does not raise
        g = self._gravity(r) if self._dmp else self._acc(r)
        a = max(range(3), key=lambda i: abs(g[i]))
        return ((Side.FRONT, Side.LEFT, Side.TOP) if g[a] >= 0 else (Side.BACK, Side.RIGHT, Side.BOTTOM))[a]

    def stationary(self):
        self._live()
        return self._row()[10] >= 250

    def ready(self):
        self._live()
        if not self._ready:
            r = self._row()
            self._ready = r[10] >= 1000
        return self._ready

    def heading_confidence(self):
        self._live()
        return 1.0 if self.ready() else 0.0

    def settings(self, *, angular_velocity_threshold=None, acceleration_threshold=None, heading_correction=None):
        self._live()
        given = (angular_velocity_threshold, acceleration_threshold, heading_correction)
        if all(v is None for v in given):
            return tuple(self._settings)
        for i, v in enumerate(given):
            if v is None:
                continue
            if _num(v, "setting") <= 0:
                raise ValueError("settings must be positive")
            self._settings[i] = float(min(3600, max(1, v))) if i == 2 else float(v)
        _dl_imu_sync(self.port)

    def temperature(self):
        self._live()
        return 30.0

    def tap(self):
        self._live()
        return None

    def screen_orientation(self):
        self._live()
        return None

    def calibrate_gyro(self, samples=500, /):
        self._live()
        if not 1 <= samples <= 65535:
            raise ValueError("samples must be 1..65535")
        return None if (self._dmp and self._gyro_cal) else (0, 0, 0)

    def calibrate(self, wait=True, *, pose=0):
        self._live()
        if pose not in (0, 1, 2):
            raise ValueError("pose must be 1 or 2 (two-pose), or 0 (one pose)")
        return self.calibration() if wait else None

    def calibration(self):
        self._live()
        return _imu_cal(self.port, self._top, self._front)

    def clear_calibration(self):
        self._live()
        return True

    def cancel_calibration(self):
        self._live()

    def find_front(self):
        # the board's refusal type (RuntimeError "IMU find_front: ..."): the simulated robot stays level on its
        # mat, so the nose-down tip the board waits for never comes; the axes stay as they are
        self._live()
        raise RuntimeError("IMU find_front: the simulated robot cannot be tipped - run it on the board")

    def ranges(self, *, gyro=None, accel=None):
        self._live()
        if gyro is None and accel is None:
            return self._ranges
        if gyro is not None and gyro not in (250, 500, 1000, 2000):
            raise ValueError("gyro range must be 250, 500, 1000 or 2000")
        if accel is not None and accel not in (2, 4, 8, 16):
            raise ValueError("accel range must be 2, 4, 8 or 16")
        g, a = gyro or self._ranges[0], accel or self._ranges[1]
        if self._dmp and (g != 2000 or a != 2):
            raise ValueError("the DMP runs at 2000 dps / 2 g; use dmp(False) for other ranges")
        self._ranges = (g, a)
        _dl_imu_sync(self.port)

    def filter(self, *, gyro=None, accel=None):
        self._live()
        if gyro is None and accel is None:
            return self._filter
        if gyro is not None and gyro not in (184, 92, 41, 20, 10, 5):
            raise ValueError("gyro filter must be 184, 92, 41, 20, 10 or 5 Hz")
        if accel is not None and accel not in (460, 184, 92, 41, 20, 10, 5):
            raise ValueError("accel filter must be 460, 184, 92, 41, 20, 10 or 5 Hz")
        self._filter = (gyro or self._filter[0], accel or self._filter[1])

    def sample_rate(self, hz=None, /):
        self._live()
        if hz is None:
            return self._rate if self._dmp else self._raw_rate
        if self._dmp and not 12 <= hz <= 200:
            raise ValueError("DMP rate must be 12..200 Hz")
        if not self._dmp and not 4 <= hz <= 1000:
            raise ValueError("sample_rate must be 4..1000 Hz")
        if self._dmp:
            self._rate = int(hz)
        else:
            self._raw_rate = int(hz)
        self._apply_rate()

    def _apply_rate(self):
        # the DMP runs at 200 Hz over a whole number, a raw rate at 1000 Hz over one (hal_mpu6500.c dmp_divider,
        # raw_divider, period_of): a raw 400 Hz runs at 500 Hz
        if self._dmp:
            _s_imu_rate(self.port, 200.0 / max(1, int(200 // self._rate)))
        else:
            _s_imu_rate(self.port, 1000.0 / max(1, int(1000 // self._raw_rate)))

    def dmp(self, *a, rate=None, tap=True, orientation=True, gyro_cal=True):
        self._live()
        if not a:
            return self._dmp
        # the rate is checked before anything changes, in either mode (evn_imu.c imu_dmp: dmp(False, rate=5) raises
        # "rate must be 12..200 Hz"); rate=None keeps the DMP's own rate (dmp_rate_hz), never the raw one
        if rate is not None and not 12 <= rate <= 200:
            raise ValueError("rate must be 12..200 Hz")
        was = self._dmp
        self._dmp = bool(a[0])
        self._gyro_cal = bool(gyro_cal)
        if rate is not None:
            self._rate = int(rate)     # hal_mpu6500_set_dmp stores dmp_rate_hz whether it enables or not
        # the DMP pins 2000 dps / 2 g (hal_mpu6500.c clamp_cfg); LEAVING a DMP that was on puts raw mode back at the
        # maxima, 2000 dps / 16 g (hal_mpu6500_set_dmp: `if (!enable && in->cfg.dmp)`); dmp(False) with the DMP already
        # off keeps the ranges() given
        if not self._dmp and was:
            self._ranges = (2000, 16)
        if self._dmp:
            self._ranges = (2000, 2)
        # leaving the DMP samples at the raw sample_rate() again (hal_mpu6500.c reconfigure / period_of), not at 200 Hz
        self._apply_rate()
        _ps_imu_sync()
        _dl_imu_sync(self.port)

    def axes(self, *, top=None, front=None):
        self._live()
        if top is None and front is None:
            return (self._top, self._front)
        for v in (top, front):
            if v is not None and v not in _AXES:
                raise ValueError("axis must be 'x', 'y', 'z' or '-x', '-y', '-z'")
        t, f = top or self._top, front or self._front
        if t.strip("-") == f.strip("-"):
            raise ValueError("top and front must be different axes")
        self._top, self._front = t, f
        _ps_imu_sync()      # the driver's remap: a Pose reads the body frame's packets (hal_mpu6500_set_axes)
        _dl_imu_sync(self.port)

    def age(self):
        self._live()
        return self._row()[9]

    def close(self):
        # an object a newer IMU(port) replaced closes nothing: the IMU is the newer object's
        if not self._closed and _imu_gen.get(self.port) == self._gen:
            _imu_gen[self.port] = self._gen + 1
            _imu_live.pop(self.port, None)
            self._closed = True
            _ps_imu_sync()      # the driver parked: a Pose's IMU source goes (pose_service imu_state_now)
            _dl_imu_sync(self.port)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


# ---------------------------------------------------------------- ADRC and PID (motion/user_ctrl.c in WebAssembly)

# micropython/modules/evn_ctrl.c's message table: one per evn_uctrl_status_t code, in the enum's order (index 0 = OK is
# never raised; tools/host_tests/test_simapi_adrc.py holds it to the C file and motion/user_ctrl.h)
_CTRL_MSG = (
    "ok",
    "kp must be a number",
    "ki must be a number",
    "kd must be a number",
    "b0 must be a number",
    "wc must be a number",
    "wo must be a number",
    "filter must be a number",
    "dt_max must be a number",
    "limits must be numbers",
    "integral_limit must be a number",
    "b0 must not be 0",
    "wc must be positive",
    "wo must be positive",
    "filter must be 0 or positive",
    "dt_max must be positive",
    "integral_limit must be positive",
    "limits must be positive",
    "limits: (low, high) with low < high",
    "order must be 1 or 2",
    "setpoint must be a number",
    "measurement must be a number",
    "dt must be a positive number of ms",
    "dt exceeds dt_max",
    "updates further apart than dt_max: raise dt_max",
)
_CTRL_E_LIMIT_NAN = 9
_CTRL_E_ILIMIT_NAN = 10
_CTRL_E_LIMITS_ORDER = 18
_CTRL_REFUSED, _CTRL_FULL = -1, -2      # tools/simwasm/ctrl/exports.c adrc_new / pid_new
# exports.c adrc_f / adrc_b's indexes
_AF_B0, _AF_WC, _AF_WO, _AF_LO, _AF_HI, _AF_DT_MAX = 0, 1, 2, 3, 4, 5
_AF_ESTIMATE, _AF_RATE, _AF_DISTURBANCE, _AF_OUTPUT, _AF_ERROR = 6, 7, 8, 9, 10
_AB_ORDER, _AB_LIM_MODE, _AB_SATURATED, _AB_RESTARTED = 0, 1, 2, 3
# exports.c pid_f / pid_b's indexes (SA-2)
_PF_KP, _PF_KI, _PF_KD, _PF_FILTER, _PF_LO, _PF_HI, _PF_ILIM, _PF_DT_MAX = 0, 1, 2, 3, 4, 5, 6, 7
_PF_P, _PF_I, _PF_D, _PF_OUTPUT, _PF_ERROR = 8, 9, 10, 11, 12
_PB_LIM_MODE, _PB_ILIM_ON, _PB_SATURATED, _PB_RESTARTED = 0, 1, 2, 3


def _f32(bits):
    """a float32 the module returned, from its bits (ctrl.ts); exact in a Python float, -0.0 kept"""
    return _struct.unpack("<f", _struct.pack("<I", bits))[0]


def _ctrl_check(st):
    if st:
        raise ValueError(_CTRL_MSG[st])


def _ctrl_limits(o):
    """evn_ctrl.c ctrl_limits_shape: None / False -> OFF (0); a number -> SYM (1, the magnitude: C makes (-a, a));
    a 2-sequence -> PAIR (2); True is not a number"""
    if o is None or o is False:
        return 0, 0.0, 0.0
    if o is True:
        _ctrl_check(_CTRL_E_LIMIT_NAN)
    if isinstance(o, (int, float)):
        return 1, _flt(o), 0.0
    if not isinstance(o, (tuple, list)):
        raise TypeError("object '%s' isn't a tuple or list" % type(o).__name__)
    if len(o) != 2:
        _ctrl_check(_CTRL_E_LIMITS_ORDER)
    return 2, _flt(o[0]), _flt(o[1])


class ADRC:
    """evn.ADRC (stubs/evn.pyi; docs/MICROPYTHON_API.md section 6b): the firmware's own motion/user_ctrl.c, compiled to
    WebAssembly (src/sim/engine/ctrl.ts; docs/curriculum/SIMAPI_DESIGN.md SA-1; OD-16). This class is
    micropython/modules/evn_ctrl.c's part, step for step: the arguments' shapes and conversions, the clock read once an
    update, the messages. The maths and the state are the module's; nothing here computes. Every float the module
    returns crosses as its float32 bits (_f32): Pyodide gives a whole-valued JS number to Python as an int and -0 as 0,
    the board a float (review r1 S1). An ADRC cannot be copied (its state is one slot of the module, review r1 S2)."""

    __slots__ = ("_k",)

    def __init__(self, b0, wc, *, order=1, wo=None, limits=None, dt_max=_UNSET):
        old = getattr(self, "_k", None)        # __init__ called again (review r1 S2, r2): the new slot is made and
        self._k = old                          # checked first; only then is the old one freed, so a refused call
        order = _int(order)                    # MP_ARG_INT: converted while the arguments are parsed
        if not -2147483648 <= order <= 2147483647:
            raise OverflowError("overflow converting long int to machine word")
        b0 = _flt(b0)
        wc = _flt(wc)
        wo_given = wo is not None
        wo = _flt(wo) if wo_given else 0.0
        k = _s_adrc_new(order, b0, wc, 1 if wo_given else 0, wo)
        if k == _CTRL_FULL:
            raise MemoryError("the simulator holds at most 1024 ADRC objects at once")
        if k == _CTRL_REFUSED:
            _ctrl_check(_s_adrc_status())
        try:
            mode, la, lb = _ctrl_limits(limits)
            _ctrl_check(_s_adrc_limits(k, mode, la, lb))
            if dt_max is not _UNSET:
                _ctrl_check(_s_adrc_dt_max(k, _flt(dt_max)))
        except BaseException:
            _s_adrc_free(k)
            raise
        self._k = k                            # leaves the object as it was
        if old is not None:
            _s_adrc_free(old)

    def __copy__(self):
        raise TypeError("an ADRC can't be copied: make a new one")

    def __deepcopy__(self, memo):
        raise TypeError("an ADRC can't be copied: make a new one")

    def __reduce_ex__(self, protocol):
        raise TypeError("an ADRC can't be copied: make a new one")

    def __del__(self):
        k = self._k
        if k is not None:
            self._k = None
            try:
                _s_adrc_free(k)
            except Exception:
                pass

    def update(self, setpoint, measurement, dt=None):
        r = _flt(setpoint)
        y = _flt(measurement)
        given = dt is not None
        dt_ms = _flt(dt) if given else 0.0
        _ctrl_check(_s_adrc_update(self._k, r, y, 1 if given else 0, dt_ms, _s_now_us()))
        return _f32(_s_adrc_out())

    def reset(self):
        _s_adrc_reset(self._k)

    def settings(self, b0=_UNSET, wc=_UNSET, wo=_UNSET, *, limits=_UNSET, dt_max=_UNSET):
        """settings() -> (b0, wc, wo, order, limits, dt_max); with arguments, changes only what is given (None =
        keep, limits=False removes them), in that order, stopping at the first invalid one"""
        k = self._k
        if b0 is _UNSET and wc is _UNSET and wo is _UNSET and limits is _UNSET and dt_max is _UNSET:
            lim = None if not _s_adrc_b(k, _AB_LIM_MODE) else (_f32(_s_adrc_f(k, _AF_LO)), _f32(_s_adrc_f(k, _AF_HI)))
            return (_f32(_s_adrc_f(k, _AF_B0)), _f32(_s_adrc_f(k, _AF_WC)), _f32(_s_adrc_f(k, _AF_WO)),
                    int(_s_adrc_b(k, _AB_ORDER)), lim, _f32(_s_adrc_f(k, _AF_DT_MAX)))
        mask = 0
        g = [0.0, 0.0, 0.0]
        for i, v in enumerate((b0, wc, wo)):
            if v is not _UNSET and v is not None:
                mask |= 1 << i
                g[i] = _flt(v)
        _ctrl_check(_s_adrc_set(k, mask, g[0], g[1], g[2]))
        if limits is not _UNSET and limits is not None:
            mode, la, lb = _ctrl_limits(limits)
            _ctrl_check(_s_adrc_limits(k, mode, la, lb))
        if dt_max is not _UNSET and dt_max is not None:
            _ctrl_check(_s_adrc_dt_max(k, _flt(dt_max)))

    @property
    def estimate(self):
        return _f32(_s_adrc_f(self._k, _AF_ESTIMATE))

    @property
    def rate(self):
        return _f32(_s_adrc_f(self._k, _AF_RATE))

    @property
    def disturbance(self):
        return _f32(_s_adrc_f(self._k, _AF_DISTURBANCE))

    @property
    def output(self):
        return _f32(_s_adrc_f(self._k, _AF_OUTPUT))

    @property
    def error(self):
        return _f32(_s_adrc_f(self._k, _AF_ERROR))

    @property
    def saturated(self):
        return bool(_s_adrc_b(self._k, _AB_SATURATED))

    @property
    def restarted(self):
        return bool(_s_adrc_b(self._k, _AB_RESTARTED))


class PID:
    """evn.PID (stubs/evn.pyi; docs/MICROPYTHON_API.md section 6b): the firmware's own motion/user_ctrl.c, compiled to
    WebAssembly with the ADRC (src/sim/engine/ctrl.ts; docs/curriculum/SIMAPI_DESIGN.md SA-2; OD-16: "evn.PID's maths
    is hidden too where it can be"). This class is micropython/modules/evn_ctrl.c's PID part, step for step: the
    arguments' shapes and conversions (pid_make_new's order: kp, ki, kd, then filter, limits, integral_limit, dt_max),
    the clock read once an update, the messages. The maths and the state are the module's; nothing here computes.
    Results cross as float32 bits (_f32), and a PID cannot be copied, as the ADRC's (review r1 S1, S2)."""

    __slots__ = ("_k",)

    def __init__(self, kp, ki=_UNSET, kd=_UNSET, *, filter=_UNSET, limits=None, integral_limit=None, dt_max=_UNSET):
        old = getattr(self, "_k", None)        # __init__ called again: the new slot is made and checked first, then
        self._k = old                          # the old one freed (the ADRC's rule, review r2)
        kp = _flt(kp)
        ki = _flt(ki) if ki is not _UNSET else 0.0
        kd = _flt(kd) if kd is not _UNSET else 0.0
        k = _s_pid_new(kp, ki, kd)
        if k == _CTRL_FULL:
            raise MemoryError("the simulator holds at most 1024 PID objects at once")
        if k == _CTRL_REFUSED:
            _ctrl_check(_s_pid_status())
        try:
            if filter is not _UNSET:
                _ctrl_check(_s_pid_filter(k, _flt(filter)))
            mode, la, lb = _ctrl_limits(limits)
            _ctrl_check(_s_pid_limits(k, mode, la, lb))
            _pid_ilimit(k, integral_limit)
            if dt_max is not _UNSET:
                _ctrl_check(_s_pid_dt_max(k, _flt(dt_max)))
        except BaseException:
            _s_pid_free(k)
            raise
        self._k = k
        if old is not None:
            _s_pid_free(old)

    def __copy__(self):
        raise TypeError("a PID can't be copied: make a new one")

    def __deepcopy__(self, memo):
        raise TypeError("a PID can't be copied: make a new one")

    def __reduce_ex__(self, protocol):
        raise TypeError("a PID can't be copied: make a new one")

    def __del__(self):
        k = self._k
        if k is not None:
            self._k = None
            try:
                _s_pid_free(k)
            except Exception:
                pass

    def update(self, setpoint, measurement, dt=None):
        r = _flt(setpoint)
        y = _flt(measurement)
        given = dt is not None
        dt_ms = _flt(dt) if given else 0.0
        _ctrl_check(_s_pid_update(self._k, r, y, 1 if given else 0, dt_ms, _s_now_us()))
        return _f32(_s_pid_out())

    def reset(self):
        _s_pid_reset(self._k)

    def settings(self, kp=_UNSET, ki=_UNSET, kd=_UNSET, *, filter=_UNSET, limits=_UNSET, integral_limit=_UNSET,
                 dt_max=_UNSET):
        """settings() -> (kp, ki, kd, filter, limits, integral_limit, dt_max); with arguments, changes only what is
        given (None = keep; limits=False / integral_limit=False remove them), in that order, stopping at the first
        invalid one; the state is kept"""
        k = self._k
        if kp is _UNSET and ki is _UNSET and kd is _UNSET and filter is _UNSET and limits is _UNSET \
                and integral_limit is _UNSET and dt_max is _UNSET:
            lim = None if not _s_pid_b(k, _PB_LIM_MODE) else (_f32(_s_pid_f(k, _PF_LO)), _f32(_s_pid_f(k, _PF_HI)))
            il = _f32(_s_pid_f(k, _PF_ILIM)) if _s_pid_b(k, _PB_ILIM_ON) else None
            return (_f32(_s_pid_f(k, _PF_KP)), _f32(_s_pid_f(k, _PF_KI)), _f32(_s_pid_f(k, _PF_KD)),
                    _f32(_s_pid_f(k, _PF_FILTER)), lim, il, _f32(_s_pid_f(k, _PF_DT_MAX)))
        mask = 0
        g = [0.0, 0.0, 0.0]
        for i, v in enumerate((kp, ki, kd)):
            if v is not _UNSET and v is not None:
                mask |= 1 << i
                g[i] = _flt(v)
        _ctrl_check(_s_pid_gains(k, mask, g[0], g[1], g[2]))
        if filter is not _UNSET and filter is not None:
            _ctrl_check(_s_pid_filter(k, _flt(filter)))
        if limits is not _UNSET and limits is not None:
            mode, la, lb = _ctrl_limits(limits)
            _ctrl_check(_s_pid_limits(k, mode, la, lb))
        if integral_limit is not _UNSET and integral_limit is not None:
            _pid_ilimit(k, integral_limit)
        if dt_max is not _UNSET and dt_max is not None:
            _ctrl_check(_s_pid_dt_max(k, _flt(dt_max)))

    @property
    def p(self):
        return _f32(_s_pid_f(self._k, _PF_P))

    @property
    def i(self):
        return _f32(_s_pid_f(self._k, _PF_I))

    @property
    def d(self):
        return _f32(_s_pid_f(self._k, _PF_D))

    @property
    def output(self):
        return _f32(_s_pid_f(self._k, _PF_OUTPUT))

    @property
    def error(self):
        return _f32(_s_pid_f(self._k, _PF_ERROR))

    @property
    def saturated(self):
        return bool(_s_pid_b(self._k, _PB_SATURATED))

    @property
    def restarted(self):
        return bool(_s_pid_b(self._k, _PB_RESTARTED))


def _pid_ilimit(k, o):
    """evn_ctrl.c pid_set_ilimit: None / False -> off; True is not a number; a number -> on"""
    if o is True:
        _ctrl_check(_CTRL_E_ILIMIT_NAN)
    if o is None or o is False:
        _ctrl_check(_s_pid_ilimit(k, 0, 0.0))
    else:
        _ctrl_check(_s_pid_ilimit(k, 1, _flt(o)))


# ---------------------------------------------------------------- the board

class battery:
    @staticmethod
    def voltage():
        return _s_pack_mv()

    @staticmethod
    def cells():
        v = _s_pack_mv()
        return (v // 2 + 6, v - v // 2 - 6)

    @staticmethod
    def age():
        return 0

    @staticmethod
    def present():
        return True

    @staticmethod
    def low(threshold=6600):
        return _s_pack_mv() < threshold


class button:
    @staticmethod
    def pressed():
        return _s_button()


class led:
    _on = False

    @staticmethod
    def on():
        led._on = True
        _s_led(True)

    @staticmethod
    def off():
        led._on = False
        _s_led(False)

    @staticmethod
    def toggle():
        led._on = not led._on
        _s_led(led._on)

    @staticmethod
    def set(value, /):
        led._on = bool(value)
        _s_led(led._on)


def motor_config(port):
    if type(port) is not int or not 1 <= port <= 4:
        raise ValueError("port must be 1..4")
    return {"port": port, "model": _s_m_model(port), "custom": False, "stored": True, "session": False}


def configure_motor(port, model, **kw):
    raise OSError("the simulated robot's motors are set in the hardware configurator (EVN: Configure the simulated robot)")


def calibration(port):
    r = _s_m_cal(port)
    return {"port": port, "calibrated": True, "stored": True, "busy": False, "b0": r[0], "tau_ms": r[1],
            "v_break_mv": r[2], "v_f_mv": r[3], "warning": None, "error": None}


def clear_calibration(port):
    pass


def color_calibration(port):
    return {"port": port, "calibrated": True, "chip": "TCS34725", "stored": True}


def imu_calibration(port):
    if type(port) is not int or not 1 <= port <= 16:
        raise ValueError("port must be 1..16")
    imu = _imu_live.get(port)
    return _imu_cal(port, *((imu._top, imu._front) if imu is not None else ("z", "x")))


def compass_calibration(port):
    port = _int(port)
    if not 1 <= port <= 16:
        raise ValueError("port must be 1..16")
    return _cp_dict(port)


def vl53l1x_calibration(port):
    raise OSError("the simulated robot has no VL53L1X distance sensor")


def core1_status():
    return None


def reset_cause():
    return "simulator"


def clock(seconds=None):
    return 0


def autostart(on=None):
    return False


def set_stop_button(b, /):
    # evn_periph.c evn_set_stop_button: evn.button = the stop on, None = off for this run (the button an input only), a
    # tuple / list / set of evn.button on, an empty one off; anything else TypeError. The stop itself: runtime.ts
    # BUTTON_STOP_OPTS (s1113r sim-mech2; off by default, an owner item: the button stays an input either way)
    on = b is button
    if not on and b is not None:
        if type(b) not in (tuple, list, set):
            raise TypeError("set_stop_button: evn.button or None")
        for x in b:
            if x is not button:
                raise TypeError("set_stop_button: evn.button or None")
            on = True
    _s.stop_button(1 if on else 0)


def reset(*, start=False):
    raise OSError("the simulator resets from the Simulator panel")


def bootloader():
    raise OSError("the simulator has no bootloader")


# ---------------------------------------------------------------- the data logger (SIMAPI SA-3)

# evn.DataLog: micropython/modules/evn_datalog.c's part - the argument shapes, the messages, the file's text - over the
# firmware's record core (hal/hal_datalog_core.inc: the tables, the sizing, "only new readings", the fold, the halving,
# the rows) in WebAssembly (src/sim/engine/datalog.ts; docs/curriculum/SIMAPI_DESIGN.md §3c). The sources are the
# world's, written into the module's feed after every world tick: a Motor, evn.battery, evn.button, log()'s rows and the
# robot's sensors (SA-3b, src/sim/engine/datalogSensors.ts). A tree whose datalogWasm.ts holds no module raises OSError
# at DataLog().
_s_dl_ok, _s_dl_alloc, _s_dl_open, _s_dl_add, _s_dl_src = _s.dl_ok, _s.dl_alloc, _s.dl_open, _s.dl_add, _s.dl_src
_s_dl_start, _s_dl_secs, _s_dl_stop, _s_dl_free, _s_dl_forget = _s.dl_start, _s.dl_secs, _s.dl_stop, _s.dl_free, _s.dl_forget
_s_dl_running, _s_dl_row, _s_dl_l, _s_dl_c, _s_dl_rate = _s.dl_running, _s.dl_row, _s.dl_l, _s.dl_c, _s.dl_rate
_s_dl_recs, _s_dl_table, _s_dl_head, _s_m_driving = _s.dl_recs, _s.dl_table, _s.dl_head, _s.m_driving
_s_dl_live, _s_dl_reframe = _s.dl_live, _s.dl_reframe
_s_dl_src_sensor, _s_dl_dev_open, _s_dl_dev_hz, _s_dl_adc_input = _s.dl_src_sensor, _s.dl_dev_open, _s.dl_dev_hz, _s.dl_adc_input

# hal_datalog.h evn_datalog_kind_t; tools/simwasm/datalog/exports.c's getter indexes (LF_*, CF_*)
_DL_MOTOR, _DL_BATTERY, _DL_BUTTON, _DL_USER = 0, 1, 2, 11
_DL_COLOR, _DL_DISTANCE, _DL_COMPASS, _DL_IMU, _DL_TOUCH, _DL_ADC = 3, 4, 7, 8, 9, 10
_LF_RUNNING, _LF_START_US, _LF_STOP_US, _LF_POLLS, _LF_COST_MAX, _LF_COST_TOTAL = 0, 4, 5, 6, 7, 8
_CF_KIND, _CF_PORT, _CF_QUANTITY, _CF_PARTS, _CF_CFG_PERIOD = 0, 1, 2, 3, 4
_CF_HALVINGS, _CF_N, _CF_DROPPED, _CF_TAKEN, _CF_SAME = 9, 11, 13, 14, 15
_DL_F_TEXT, _DL_F_INT = 1, 2
_DL_FOLDER = "/data"
_dl_tables = None    # [(kind name, ((quantity, parts, unit, flags, part names), ...)), ...]: hal_datalog_quantities
_dl_active = None    # MP_STATE_PORT(evn_datalog_active): the recording log (and a stopped one still owed its autosave)


def _dl_table():
    global _dl_tables
    if _dl_tables is None:
        _dl_tables = tuple((str(k[0]), tuple((str(q[0]), int(q[1]), str(q[2]), int(q[3]), str(q[4])) for q in k[1]))
                           for k in _s_dl_table().to_py())
    return _dl_tables


def _dl_imu_sync(port):
    """the IMU object in force on `port` to the logger, which reads the driver's live state at each reading
    (hal_datalog.c acquire_imu): called wherever that state changes"""
    o = _imu_live.get(port)
    if o is None:
        _s.dl_imu(port, 0, 0.0, 360.0, 2000.0, 2.0)
        return
    t, f = _AXES[o._top], _AXES[o._front]
    _s.dl_imu(port, 2 if o._dmp else 1, float(o._yaw0), float(o._settings[2]), float(o._ranges[0]), float(o._ranges[1]),
              *(f + _cross(t, f) + t))


def _dl_motor_reframe(m):
    """evn_datalog.c evn_mp_datalog_motor_reframe: the recording's channels of this Motor take its new offset (#492)"""
    d = _dl_active
    if d is None or not d._recording():
        return
    first = 1 if d._user >= 0 else 0    # the row channel has no source
    for i, src in enumerate(d._sources):
        if src is m:
            _s_dl_reframe(i + first, float(m._off))


def _dl_kind_of(o):
    """evn_datalog.c kind_of(): the source's kind, or None"""
    if o is battery:
        return _DL_BATTERY
    if o is button:
        return _DL_BUTTON
    for cls, kind in ((Motor, 0), (ColorSensor, 3), (DistanceSensor, 4), (Compass, 7), (IMU, 8), (TouchArray, 9), (ADC, 10)):
        if isinstance(o, cls):
            return kind
    return None


def _f32v(v):
    """C's (float) of a double: round to float32, an overflow to an infinity (struct would raise)"""
    return _array("f", (v,))[0]


def _dl_driving():
    """the flash guard: a motor drives (hal_flash_writes_allowed(), boot.py _driving)"""
    return any(_s_m_driving(p) for p in range(1, 5))


def _dl_rest():
    """a coast just issued is given 5 ms to land (evn_datalog.c: 5000 us of polls); True when no motor drives"""
    for _ in range(5):
        if not _dl_driving():
            return True
        _s_wait(1)
    return not _dl_driving()


def _dl_g(v, digits):
    """MicroPython's %.<digits>g of a float32 value"""
    return "%.*g" % (digits, v)


class DataLog:
    """The data logger recorded on the board (docs/MICROPYTHON_API.md DataLog): the firmware's record core."""

    def __init__(self, *headers, name="log", timestamp=True, extension="csv", append=False, size=32768,
                 autosave=True, on_full="halve"):
        if not _s_dl_ok():
            raise OSError("the simulated robot has no data logger yet (DataLog runs the firmware's record core: its "
                          "module is built on a PC, docs/curriculum/SIMAPI_DESIGN.md SA-3)")
        size = _int(size)
        if len(headers) > 8:
            raise ValueError("at most 8 headers")
        if not all(isinstance(h, str) for h in headers):
            raise TypeError("headers must be strings")
        if not isinstance(name, str) or not isinstance(extension, str):
            raise TypeError("name and extension must be strings")
        if size < 1024 or size > 1000000:
            raise ValueError("size must be 1024..1000000 bytes")
        if not isinstance(on_full, str):
            raise TypeError("can't convert '%s' object to str implicitly" % type(on_full).__name__)
        if on_full not in ("halve", "drop"):
            raise ValueError("on_full must be 'halve' or 'drop'")
        self._k = None                  # the module's block (evn_datalog.c self->mem), at the first start
        self._l = False                 # a logger laid out in it (self->l)
        self._size = size
        self._cfgs = []                 # [kind, port, quantity, parts, arg, period_us, rate hint, palette]
        self._sources = []
        self._headers = tuple(headers)
        self._name, self._extension = name, extension
        self._timestamp, self._append, self._autosave = bool(timestamp), bool(append), bool(autosave)
        self._on_full = 0 if on_full == "halve" else 1
        self._user = -1
        self._saved = False
        self._closed = False
        if headers:                     # the program's own rows: one channel, its parts the headers
            self._cfgs.append([_DL_USER, 0, 0, len(headers), 0, 0, 100.0, ()])
            self._user = 0

    def __repr__(self):
        n = len(self._cfgs)
        state = "closed" if self._closed else "recording" if self._recording() else "idle"
        return "DataLog(%s, %u channel%s, %s)" % (self._name, n, "" if n == 1 else "s", state)

    def __del__(self):
        try:
            if self._k is not None:
                _s_dl_free(self._k)
                self._k = None
        except Exception:               # noqa: BLE001 - the interpreter is going: nothing to free
            pass

    def __copy__(self):
        raise TypeError("can't copy a DataLog")

    def __deepcopy__(self, memo):
        raise TypeError("can't copy a DataLog")

    def __reduce_ex__(self, protocol):
        raise TypeError("can't pickle a DataLog")

    def _open(self):
        if self._closed:
            raise ValueError("DataLog is closed")

    def _recording(self):
        return self._l and bool(_s_dl_l(self._k, _LF_RUNNING))

    def add(self, source, quantity, rate=0, *, input=None):
        self._open()
        if self._recording():
            raise RuntimeError("stop() the DataLog before adding a channel")
        if len(self._cfgs) >= 16:
            raise ValueError("at most 16 channels")
        kind = _dl_kind_of(source)
        if kind is None:
            raise TypeError("source must be a Motor, evn.battery, evn.button or a sensor object")
        if not isinstance(quantity, str):
            raise TypeError("quantity must be a string (a method name: 'angle', 'heading', ...)")
        kname, qs = _dl_table()[kind]
        q = next((i for i, e in enumerate(qs) if e[0] == quantity), -1)
        if q < 0:
            raise ValueError("%s has no loggable '%s' (see DataLog.quantities)" % (kname, quantity))
        r = _f32v(_flt(rate))
        if r != r or r in (float("inf"), float("-inf")):
            raise ValueError("rate must be a finite number")
        if r < 0:
            raise ValueError("rate must be >= 0 (0 = every new reading)")
        # (uint32_t) of the float, which saturates on the board (__aeabi_f2uiz) where a tiny rate's period passes 2^32
        period = (1000 if r >= 1000 else min(int(_f32v(_f32v(1.0e6 / r) + 0.5)), 0xFFFFFFFF)) if r > 0 else 0
        port = 0
        if kind == _DL_MOTOR:
            source._live()              # evn_mp_motor_from_obj: a closed Motor raises
            port = source.port - 1
        elif kind not in (_DL_BATTERY, _DL_BUTTON):
            if kind == _DL_IMU:
                source._live()          # evn_mp_imu_check: a closed or replaced IMU raises, as its own calls do
            port = source._port if kind in (_DL_COMPASS, _DL_TOUCH, _DL_ADC) else source.port
            if not _s_dl_dev_open(kind, port):
                raise ValueError("%s on port %d is closed" % (kname, port))
        # a colour channel's palette is the sensor's detectable_colors() now, at most 16
        pal = source._detect[:16] if kind == _DL_COLOR and quantity == "color" else ()
        arg = 0
        if kind == _DL_ADC:
            if input is not None:
                arg = _int(input)
                if not 0 <= arg <= 7:
                    raise ValueError("input must be 0..7")
            else:
                arg = _s_dl_adc_input(port)     # as voltage() picks it
        elif input is not None:
            raise ValueError("input= is for an ADC")
        self._cfgs.append([kind, port, q, 0, arg, period, 0.0, pal])
        self._sources.append(source)
        return len(self._cfgs) - 1

    @staticmethod
    def quantities(source):
        kind = _dl_kind_of(source)
        if kind is None:
            raise TypeError("source must be a Motor, evn.battery, evn.button or a sensor object")
        return tuple(e[0] for e in _dl_table()[kind][1])

    @staticmethod
    def _before_settle():
        """evn_datalog.c before_settle(): it hands nothing back, so start() has no name that keeps the log before, and its room"""
        global _dl_active
        before = _dl_active
        if before is not None:
            before._autosave_if_due()   # a stopped log still owed its autosave: written now, not lost
            _dl_active = None

    def start(self):
        global _dl_active
        self._open()
        if self._recording():
            return None
        if not self._cfgs:
            raise ValueError("nothing to log: add() a channel or give DataLog() headers")
        if _s_dl_running():
            raise RuntimeError("another DataLog is recording (one at a time: stop() it first)")
        if _dl_active is not self:
            DataLog._before_settle()
        if self._k is None:
            k = _s_dl_alloc(self._size)
            if k < 0:
                raise MemoryError("memory allocation failed, allocating %u bytes" % (_s_dl_head() + self._size))
            self._k = k
        frames = []                     # a motor's frame (positive_direction, gears, reset_angle) as it is now
        si = 0
        for c in self._cfgs:
            if c[0] == _DL_USER:
                frames.append((0, 1.0, 1.0, 0.0))
                continue
            src = self._sources[si]
            si += 1
            if c[0] == _DL_MOTOR:
                src._live()
                frames.append((src.port, float(src._sign), float(src._ratio), float(src._off)))
            else:
                frames.append((0, 1.0, 1.0, 0.0))
        if not _s_dl_open(self._k):
            raise RuntimeError("DataLog: could not lay the buffer out")
        for i, c in enumerate(self._cfgs):
            sensor = c[0] not in (_DL_MOTOR, _DL_BATTERY, _DL_BUTTON, _DL_USER)
            hz = _s_dl_dev_hz(c[0], c[1]) if sensor else {_DL_MOTOR: 1000, _DL_BATTERY: 25, _DL_BUTTON: 1000}.get(c[0], 100)   # hal_datalog_source_hz
            if not _s_dl_add(self._k, c[0], c[1], c[2], c[3], c[4], c[5], c[6], hz):
                raise ValueError("channel %d cannot be logged (is its device still open?)" % i)
            f = frames[i]
            if sensor:
                _s_dl_src_sensor(i, c[0], c[2], c[1], c[4], *[x for p in c[7] for x in (p.h, p.s, p.v)])
            else:
                _s_dl_src(i, c[0], c[2], f[0], f[1], f[2], f[3])
        if not _s_dl_start(self._k, self._on_full, len(self._cfgs)):
            raise ValueError("size is too small for these channels (each needs room for 8 samples)")
        self._l = True
        self._saved = False
        _dl_active = self
        return _f32(_s_dl_secs())

    def _stop_quiet(self):
        global _dl_active
        if self._l:
            _s_dl_stop(self._k)
        if _dl_active is self and not (self._autosave and not self._saved and self._l):
            _dl_active = None

    def stop(self):
        self._open()
        self._stop_quiet()

    def running(self):
        return not self._closed and self._recording()

    def close(self):
        if not self._closed:
            self._stop_quiet()
            if self._k is not None:
                _s_dl_free(self._k)
            self._k = None
            self._l = False
            self._closed = True

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        if not self._closed:
            self._stop_quiet()
            self._autosave_if_due()
        self.close()

    def log(self, *values):
        self._open()
        if len(values) > 8:
            raise TypeError("function expected at most 9 arguments, got %d" % (len(values) + 1))
        if self._user < 0:
            raise ValueError("DataLog() was made without headers: log() has no columns")
        parts = self._cfgs[self._user][3]
        if len(values) != parts:
            raise ValueError("log() takes %d values (the headers)" % parts)
        row = []
        for v in values:
            if v is None:
                row.append(float("nan"))
            elif v is True or v is False:
                row.append(1.0 if v else 0.0)
            elif isinstance(v, int):
                row.append(_f32v(float(v)))
            else:
                row.append(_f32v(_flt(v)))
        if not self._recording():
            if self._l:
                raise RuntimeError("the DataLog is stopped: start() again for a new recording")
            self.start()                # Pybricks: a log() needs no start()
        _s_dl_row(self._k, self._user, len(row), *row)

    def info(self):
        self._open()
        d = {"running": self._recording(), "size": self._size, "saved": self._saved}
        chans = []
        if self._l:
            k = self._k
            L = lambda w: _s_dl_l(k, w)
            start = L(_LF_START_US)
            end = (_s_now_us() & 0xFFFFFFFF) if L(_LF_RUNNING) else L(_LF_STOP_US)
            d["seconds"] = _f32v(_f32v((end - start) & 0xFFFFFFFF) / 1.0e6)
            polls = L(_LF_POLLS)
            d["polls"] = polls
            d["cost_us"] = L(_LF_COST_MAX)
            d["cost_mean_us"] = _f32v(_f32v(L(_LF_COST_TOTAL)) / _f32v(polls)) if polls else 0.0
            for i in range(len(self._cfgs)):
                C = lambda w: _s_dl_c(k, i, w)
                kind = C(_CF_KIND)
                kname, qs = _dl_table()[kind]
                q = qs[C(_CF_QUANTITY)]
                port = C(_CF_PORT)
                chans.append({"device": kname, "port": port + 1 if kind == _DL_MOTOR else port if port else None,
                              "quantity": q[0], "unit": q[2], "rate": _f32(_s_dl_rate(k, i)),
                              "halvings": C(_CF_HALVINGS), "samples": C(_CF_N), "taken": C(_CF_TAKEN),
                              "same": C(_CF_SAME), "dropped": C(_CF_DROPPED)})
        d["channels"] = chans
        return d

    def save(self, path=None, /):
        import os as _os
        self._open()
        if not self._l:
            raise ValueError("nothing recorded yet")
        if self._recording():
            raise RuntimeError("stop() the DataLog before saving it")
        if not _dl_rest():
            raise _MpErrno(16, "EBUSY")
        if path is not None:
            if not isinstance(path, str):
                raise TypeError("can't convert '%s' object to str implicitly" % type(path).__name__)
            target = path
        else:
            _dl_folder()
            stem = "%s/%s" % (_DL_FOLDER, self._name)    # no clock in the simulator: evn.clock() is 0, no date
            target = "%s.%s" % (stem, self._extension)
            if not self._append:        # a name not taken yet, so a run never overwrites the last one
                k = 1
                while k < 1000 and _os.path.exists(target):
                    target = "%s_%d.%s" % (stem, k, self._extension)
                    k += 1
        header = not self._append or not _os.path.exists(target) or _os.path.getsize(target) == 0
        text = self._csv(header)
        with open(target, "a" if self._append else "w") as f:
            f.write(text)
        self._saved = True
        return target

    def _csv(self, header):
        """evn_datalog.c datalog_save's text: the # lines, the column names in a new file, then one line per record and part"""
        k = self._k
        out = []
        n = len(self._cfgs)
        chans = []
        for i in range(n):
            C = lambda w, i=i: _s_dl_c(k, i, w)
            kind, parts = C(_CF_KIND), C(_CF_PARTS)
            kname, qs = _dl_table()[kind]
            chans.append((kind, kname, qs[C(_CF_QUANTITY)], C(_CF_PORT), parts, C(_CF_CFG_PERIOD), C(_CF_HALVINGS),
                          C(_CF_N), C(_CF_TAKEN), i))
        out.append("# EVN ALPHA data log\n")
        out.append("# board: EVN ALPHA, firmware %s (the simulator)\n" % version)
        out.append("# mode: recorded on the board by evn.DataLog (%u kB of RAM; a full channel halves its rate)\n"
                   % (self._size // 1024))
        for kind, kname, q, port, parts, period, halv, nrec, taken, i in chans:
            if kind == _DL_USER:
                out.append("# channel: log | %d columns | %u rows\n" % (parts, nrec))
                continue
            s = "# channel: %s" % kname
            if kind == _DL_MOTOR:
                s += " %d" % (port + 1)
            elif port:
                s += " %d" % port
            s += " | %s | %s | " % (q[0], q[2])
            s += "every new reading" if period == 0 else "%s Hz" % _dl_g(_f32v(1.0e6 / _f32v(period)), 6)
            if halv:
                s += " (halved %d time%s: %s Hz)" % (halv, "" if halv == 1 else "s", _dl_g(_f32(_s_dl_rate(k, i)), 6))
            s += " | %u rows of %u samples\n" % (nrec, taken)
            out.append(s)
        if header:                      # the column names once a file; the # lines at every save, so a run shows (#505)
            out.append("time_s,device,port,quantity,value,unit,note\n")
        for kind, kname, q, port, parts, period, halv, nrec, taken, i in chans:
            dev = "log" if kind == _DL_USER else kname
            portno = port + 1 if kind == _DL_MOTOR else port
            pnames = q[4].split(",") if kind != _DL_USER and q[4] else []
            flags = 0 if kind == _DL_USER else q[3]
            words = _s_dl_recs(k, i).to_py()
            rw = 1 + parts
            t64 = prev = 0
            for r in range(nrec):
                t = words[r * rw]
                t64 = t if r == 0 else t64 + ((t - prev) & 0xFFFFFFFF)   # unwrapped: records are in time order
                prev = t
                stamp = "%u.%06u" % divmod(t64, 1000000)
                for j in range(parts):
                    if kind == _DL_USER:
                        label = _dl_csv_text(self._headers[j] if j < len(self._headers) else "value")
                    elif parts > 1:
                        label = "%s.%s" % (q[0], pnames[j] if j < len(pnames) else "?")
                    else:
                        label = q[0]
                    out.append("%s,%s,%s,%s,%s,%s,\n" % (stamp, dev, portno if portno else "", label,
                                                         _dl_value(_f32(words[r * rw + 1 + j]), flags, kind, self._cfgs[i][7]),
                                                         "" if kind == _DL_USER else q[2]))
        return "".join(out)

    def _autosave_if_due(self):
        """Save if the log saves by itself and has not been (evn_datalog.c autosave_if_due); never raises."""
        if not (self._autosave and not self._saved and self._l and not self._closed):
            return
        if not _dl_rest():
            print("DataLog: not saved (a motor is still driving; stop it and call save())")
            return
        try:
            print("DataLog saved: %s" % self.save())
        except Exception as e:          # noqa: BLE001 - reported, as the board prints its exception
            print("DataLog: not saved (%s: %s)" % (type(e).__name__, e))


_DL_SIDES = ("FRONT", "BACK", "LEFT", "RIGHT", "TOP", "BOTTOM")
_DL_STATUS = ("valid", "sigma fail", "signal fail", "phase fail", "hardware fail", "min range fail")


def _dl_text(kind, palette, i):
    """hal_datalog_text: a text quantity's value `i` as its name, or None (an own colour of the palette prints its number)"""
    if kind == _DL_IMU:
        return _DL_SIDES[i] if 0 <= i < 6 else None
    if kind == _DL_DISTANCE:
        return _DL_STATUS[i] if 0 <= i < 6 else "no update"
    if kind == _DL_COLOR and 0 <= i < len(palette):
        c = palette[i]
        return _COLOR_NAMES.get((c.h, c.s, c.v))
    return None


def _dl_value(v, flags, kind=_DL_USER, palette=()):
    """evn_datalog.c print_value() for a CSV cell: empty for NaN / infinite, a text quantity's name, an integer for an
    integer quantity, an integral value as one, else %.7g"""
    if v != v or v in (float("inf"), float("-inf")):
        return ""
    if flags & _DL_F_TEXT:
        name = _dl_text(kind, palette, int(v))
        return "%d" % int(v) if name is None else name
    if flags & _DL_F_INT:
        return "%d" % _dl_lroundf(v)
    if abs(v) < 1.0e6 and v == int(v):
        return "%d" % int(v)
    return _dl_g(v, 7)


def _dl_lroundf(v):
    """C's lroundf: halves away from zero"""
    return int(v + 0.5) if v >= 0 else -int(-v + 0.5)


def _dl_csv_text(s):
    """a text cell of the CSV: quoted when it holds a comma, a quote or a line break (RFC 4180)"""
    if not any(c in s for c in ',"\r\n'):
        return s
    return '"' + s.replace('"', '""') + '"'


def _dl_folder():
    """the board's /data: on the simulator's flash (/flash/data), and reachable as /data, as the board's absolute path"""
    import os as _os
    try:
        _os.makedirs("/flash/data", exist_ok=True)
        if not _os.path.lexists("/data"):
            _os.symlink("/flash/data", "/data")
    except OSError:
        pass


def _program_end():
    """evn_mp_datalog_program_end: the recording log stopped and autosaved once the motors coast (boot.py reset() calls
    it before the soft reset's sweep; the board at main.py's end, the editor's Run end and a soft reboot)"""
    global _dl_active
    o = _dl_active
    try:
        _s_dl_forget()
    except Exception:                   # noqa: BLE001 - no module: nothing records
        return
    if o is None:
        return
    o._stop_quiet()
    o._autosave_if_due()
    if o._k is not None:
        _s_dl_free(o._k)
    o._k = None
    o._l = False
    _dl_active = None


# ---------------------------------------------------------------- the compass

# evn.Compass: micropython/modules/evn_compass.c's part - the checks in its order, its words, its waits - over the
# firmware's own driver, fit and calibration store in WebAssembly on a simulated QMC5883L (src/sim/engine/compass.ts;
# docs/curriculum/SIMAPI_DESIGN.md §3e, SA-5). The module is asked for only when a program uses it (_s.cp_*).
_CP_NOTE_BUSY = ("calibrated for now, but not stored: a motor is driving and another calibration waits for the flash - "
                 "stop the motors and calibrate again")
_CP_NOTE_FAILED = ("calibrated, but the flash write failed: the record is kept for now and the next "
                   "stored_calibration() retries the write (a power-off before that loses it)")
_cp_notes = {}       # s_store_note: port -> why storing the last calibration there did not work


def _cp_axis_name(a):
    return ("-z", "-y", "-x", "?", "x", "y", "z")[a + 3]


def _cp_axis(v):
    if not isinstance(v, str):
        raise TypeError("can't convert '%s' object to str implicitly" % type(v).__name__)
    s, sign = v, 1
    if s[:1] in ("-", "+"):
        sign = -1 if s[0] == "-" else 1
        s = s[1:]
    if s in ("x", "X", "y", "Y", "z", "Z"):
        return sign * ("xyz".index(s.lower()) + 1)
    raise ValueError("axis must be 'x', 'y', 'z' or '-x', '-y', '-z'")


def _cp_array(v, what, n=3):
    if not isinstance(v, (tuple, list)):
        raise TypeError("object '%s' isn't a tuple or list" % type(v).__name__)
    if len(v) != n:
        raise ValueError(what)
    return v


def _cp_dict(port):
    """evn_compass.c cal_dict(): a port's stored calibration (a change a motor kept out of flash is written first)"""
    r = [x for x in _s.cp_rec(port)]
    valid, waits = bool(r[0]), bool(r[1])
    if _cp_notes.get(port) is _CP_NOTE_FAILED and not waits:
        _cp_notes.pop(port)
    return {
        "port": port, "calibrated": valid, "busy": bool(r[2]), "stored": valid and not waits, "pending": waits,
        "stamp": int(r[3]), "planar": bool(r[4]), "coverage": _f32v(r[5] / r[6]) if valid and r[6] else None,
        "residual": float(r[11]) if valid else None, "field": float(r[12]) if valid else None, "samples": int(r[7]),
        "chip": ("none", "QMC5883L", "HMC5883L")[int(r[8])] if valid else None,
        "top": _cp_axis_name(int(r[9])) if valid else None, "front": _cp_axis_name(int(r[10])) if valid else None,
        "offset": (float(r[13]), float(r[14]), float(r[15])), "error": _cp_notes.get(port),
    }


class Compass:
    """A QMC5883L compass on I2C port 1..16, flat on the robot: the firmware's driver on a simulated chip. The field is
    level, north the mat's top, with no iron in it."""

    def __init__(self, port, /):
        port = _int(port)
        if not 1 <= port <= 16:
            raise ValueError("port must be 1..16")
        if not _s.cp_fitted() or not _s.cp_probe(port):
            raise OSError("no QMC5883L/HMC5883L on port %d (I2C 0x0d/0x1e)" % port)
        self._port = port
        if not _s.cp_attach(port):
            raise OSError(_PS_EIO)
        budget = int(_s.cp_info(port)[9]) // 1000 + 50
        t0 = _s_now_ms()
        while not len(_s.cp_row(port)):
            if _s_now_ms() - t0 > budget:
                _s.cp_detach(port)
                raise OSError(110)            # MP_ETIMEDOUT
            _s_wait(1)

    def _gone(self):
        raise OSError("compass on port %d not responding" % self._port)

    def _cfg(self):
        c = _s.cp_info(self._port)
        if not c[0]:
            raise ValueError("Compass is closed")
        return c

    def _qmc(self):
        c = self._cfg()
        if not c[8]:
            self._gone()
        return c

    def _row(self):
        self._cfg()
        r = _s.cp_row(self._port)
        if not len(r):
            self._gone()
        return r

    def _wait_new(self, seq, budget):
        t0 = _s_now_ms()
        while not _s.cp_new(self._port, seq):
            if _s_now_ms() - t0 > budget:
                self._gone()
            _s_wait(1)

    def __repr__(self):
        c = _s.cp_info(self._port)
        if not c[0]:
            return "Compass(%d, closed)" % self._port
        return "Compass(%d, %s, data_rate=%d, range=%d G, oversampling=%d, top=%s, front=%s, calibrated=%s)" % (
            self._port, ("none", "QMC5883L", "HMC5883L")[int(c[8])], c[1], c[2], c[3], _cp_axis_name(int(c[4])),
            _cp_axis_name(int(c[5])), bool(c[6]))

    def raw(self):
        r = self._row()
        return (int(r[0]), int(r[1]), int(r[2]))

    def field(self):
        r = self._row()
        return (float(r[6]), float(r[7]), float(r[8]))

    def field_strength(self):
        return float(self._row()[9])

    def heading_confidence(self):
        return float(self._row()[10])

    def heading(self):
        return float(self._row()[11])

    def read(self):
        c = self._cfg()
        self._wait_new(_s.cp_seq(self._port), (int(c[11]) + 3 * int(c[10])) // 1000 + 50)
        return float(_s.cp_heading(self._port))         # of the sample it waited for

    def north(self, heading=0, /):
        self._row()                                     # the sample the module turns into `heading`
        _s.cp_north(self._port, float(_num32(heading, "heading")))

    def temperature(self):
        self._qmc()
        return float(self._row()[12])

    def overflow(self):
        return bool(self._row()[3])

    def overrun(self):
        return bool(self._row()[4])

    def chip(self):
        return ("none", "QMC5883L", "HMC5883L")[int(self._cfg()[8])]

    def axes(self, **kw):
        c = self._cfg()
        t, f = int(c[4]), int(c[5])
        if not kw:
            return (_cp_axis_name(t), _cp_axis_name(f))
        top, front = self._axes_kw(**kw)
        t = t if top is None else _cp_axis(top)
        f = f if front is None else _cp_axis(front)
        if not _s.cp_axes(self._port, t, f):
            raise ValueError("top and front must be different axes")

    @staticmethod
    def _axes_kw(top=None, front=None):
        return top, front

    def _setting(self, what, v, words):
        seq = _s.cp_seq(self._port)
        ok = _s.cp_set(self._port, what, v) if 0 <= v <= 1000 else -1
        if ok < 0:
            raise ValueError(words)
        if not ok:
            self._gone()
        self._wait_new(seq, 3 * int(_s.cp_info(self._port)[10]) // 1000 + 400)

    def data_rate(self, hz=_UNSET, /):
        c = self._qmc()
        if hz is _UNSET:
            return float(c[1])
        hz = _num32(hz, "data_rate")
        self._setting(1, int(hz + 0.5) if hz >= 0 else -1, "QMC5883L data_rate must be 10, 50, 100 or 200")

    def range(self, g=_UNSET, /):
        c = self._qmc()
        if g is _UNSET:
            return float(c[2])
        g = _num32(g, "range")
        self._setting(2, int(g + 0.5) if g >= 0 else -1, "QMC5883L range must be 2 or 8")

    def oversampling(self, n=_UNSET, /):
        c = self._qmc()
        if n is _UNSET:
            return int(c[3])
        self._setting(3, _int(n), "QMC5883L oversampling must be 64, 128, 256 or 512")

    def bias(self, n=_UNSET, /):
        self._qmc()
        raise ValueError("bias is an HMC5883L feature")

    def self_test(self, *, negative=False, raw=False):
        self._qmc()
        raise ValueError("self_test is an HMC5883L feature")

    def calibrate(self, planar=False):
        self._cfg()
        if not _s.cp_cal_start(self._port, bool(planar)):
            self._gone()

    def calibrate_progress(self):
        self._cfg()
        p = _s.cp_cal_progress(self._port)
        return (int(p[0]), _f32v(p[1] / p[2]))

    def calibrate_directions(self):
        if not self._cfg()[7]:
            raise ValueError("calibrate() was not started")
        p = _s.cp_cal_progress(self._port)
        return (int(p[3]), int(p[4]), bool(p[5]))

    def calibrate_stop(self):
        if not self._cfg()[7]:
            raise ValueError("calibrate() was not started")
        total = _s.cp_cal_progress(self._port)[2]
        fit = _s.cp_cal_stop(self._port)
        if not len(fit):
            raise ValueError("calibration refused: not enough samples or directions (still collecting - turn through "
                             "more orientations and stop again)")
        _cp_notes.pop(self._port, None)
        stored = _s.cp_store(self._port, clock())
        if stored == -2:
            _cp_notes[self._port] = _CP_NOTE_BUSY
        elif stored < 0:
            _cp_notes[self._port] = _CP_NOTE_FAILED
        return (float(fit[0]), _f32v(fit[1] / total), int(fit[2]))

    def calibrate_cancel(self):
        self._cfg()
        _s.cp_cal_cancel(self._port)

    def stored_calibration(self):
        self._cfg()
        return _cp_dict(self._port)

    def clear_calibration(self):
        self._cfg()
        st = _s.cp_store_clear(self._port)
        if st == -2:
            raise RuntimeError("a motor is driving and another calibration waits for the flash: stop the motors and "
                               "clear again")
        _s.cp_cal_cancel(self._port)
        _cp_notes.pop(self._port, None)
        _s.cp_cal_set(self._port)
        if st < 0:
            raise OSError(_PS_EIO)
        return st > 0

    def calibration(self, offset=_UNSET, matrix=_UNSET, /):
        self._cfg()
        if offset is _UNSET:
            v = [float(x) for x in _s.cp_cal_get(self._port)]
            return (tuple(v[:3]), (tuple(v[3:6]), tuple(v[6:9]), tuple(v[9:12]))) if v else None
        if offset is None and matrix is _UNSET:
            _s.cp_cal_set(self._port)
            return None
        off = [float(_num32(x, "offset")) for x in _cp_array(offset, "offset must have 3 values")]
        mat = [1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0]
        if matrix is not _UNSET and matrix is not None:
            mat = [float(_num32(x, "matrix")) for row in _cp_array(matrix, "matrix must be 3 rows of 3")
                   for x in _cp_array(row, "matrix must be 3 rows of 3")]
        _s.cp_cal_set(self._port, *off, *mat)

    def age(self):
        return int(self._row()[5])

    def close(self):
        _s.cp_detach(self._port)


# ---------------------------------------------------------------- what the simulated robot does not have (yet)

def _absent(name, what):
    def __init__(self, port=None, *a, **k):
        if port is None:
            raise OSError("the simulated robot has no %s" % what)
        raise OSError("no %s on port %s: the simulated robot has a drive base, colour and distance sensors, an IMU, "
                      "a compass, servos, touch arrays, ADCs, LED matrices and RGB LED strips (Configure robot)" % (what, port))
    return type(name, (), {"__init__": __init__})


GestureSensor = _absent("GestureSensor", "APDS-9960 gesture sensor")
EnvSensor = _absent("EnvSensor", "BME280 environment sensor")
SevenSegmentLED = _absent("SevenSegmentLED", "seven-segment display")
Display = _absent("Display", "OLED display")
Bluetooth = _absent("Bluetooth", "Bluetooth module")
I2C = _absent("I2C", "I2C device")
HiTechnicColorSensor = _absent("HiTechnicColorSensor", "HiTechnic colour sensor")
HiTechnicCompass = _absent("HiTechnicCompass", "HiTechnic compass")
HuskyLens = _absent("HuskyLens", "HuskyLens")
VL53L1X = _absent("VL53L1X", "VL53L1X distance sensor")
TCS3430 = _absent("TCS3430", "TCS3430 colour sensor")
Flash = _absent("Flash", "flash block device (its files are the Simulator panel's)")


# ---------------------------------------------------------------- the robot's lights: MatrixLED, RGBLED, Icon
# The bindings of micropython/modules/evn_ht16k33.c, evn_rgbled.c and evn_params.c (their arguments, the order of their
# checks and their messages) over src/sim/engine/lights.ts (lane studio422). A light is a look: no sensor reads it.

_s_mx_open, _s_mx_cfg, _s_mx_set, _s_mx_do, _s_mx_text = _s.mx_open, _s.mx_cfg, _s.mx_set, _s.mx_do, _s.mx_text
_s_mx_get, _s_mx_ram, _s_mx_animating, _s_mx_keys = _s.mx_get, _s.mx_ram, _s.mx_animating, _s.mx_keys
_s_rg_open, _s_rg_holds, _s_rg_cfg, _s_rg_set, _s_rg_list = _s.rg_open, _s.rg_holds, _s.rg_cfg, _s.rg_set, _s.rg_list
_s_rg_get, _s_rg_do, _s_rg_show, _s_lt_hsv = _s.rg_get, _s.rg_do, _s.rg_show, _s.lt_hsv


def _lt_array(o):
    """mp_obj_get_array: a list or a tuple."""
    if not isinstance(o, (list, tuple)):
        raise TypeError("object '%s' isn't a tuple or list" % type(o).__name__)
    return o


def _lt_args(n, least, most):
    """mp_arg_check_num: a method that takes from `least` to `most` arguments, itself counted."""
    if n < least:
        raise TypeError("function missing %d required positional arguments" % (least - n))
    if n > most:
        raise TypeError("function expected at most %d arguments, got %d" % (most, n))


def _lt_cells(b):
    """hal_text_cells.h (#523): one display cell a character, so no cell for a UTF-8 continuation byte; the drivers draw what
    is outside 32..126 blank"""
    return "".join(chr(c) for c in b if c & 0xC0 != 0x80)


def _lt_str(o):
    """mp_obj_str_get_data: a str's UTF-8 bytes or a bytes object's"""
    if isinstance(o, str):
        o = o.encode()
    elif not isinstance(o, bytes):
        raise TypeError("can't convert '%s' object to str implicitly" % type(o).__name__)
    return o


class Icon:
    """The Pybricks icon set at 8 x 8, for MatrixLED.icon(): each a bytes of 8 rows (bit 7 the leftmost)."""

    def __new__(cls, *a, **k):
        raise TypeError("cannot create 'Icon' instances")


for _n in str(_s.lt_icons()).split(","):
    setattr(Icon, _n.split(":")[0], bytes.fromhex(_n.split(":")[1]))


def _mx_rows(o):
    """rows_from_obj: 8 bytes, 8 ints, or 8 rows of 8 values -> 16 hex digits."""
    try:
        b = bytes(memoryview(o))
    except TypeError:
        b = None
    if b is not None:
        if len(b) < 8:
            raise ValueError("bitmap must be 8 bytes")
        return b[:8].hex()
    rows = _lt_array(o)
    if len(rows) != 8:
        raise ValueError("image must have 8 rows")
    out = []
    for r in rows:
        if isinstance(r, int):
            out.append(int(r) & 255)
            continue
        if len(_lt_array(r)) != 8:
            raise ValueError("image rows must have 8 values")
        out.append(sum(128 >> x for x, v in enumerate(r) if v))
    return bytes(out).hex()


def _mx_coord(v):
    v = _int(v)
    if not 0 <= v <= 7:
        raise ValueError("row and column must be 0..7")
    return v


class MatrixLED:
    """The 8 x 8 LED matrix (HT16K33) on I2C port 1..16. Two objects on one port drive one matrix, as on the board."""

    _BLINK = (0.0, 2.0, 1.0, 0.5)
    _UP = {(False, False, False): 0, (True, False, True): 3, (True, True, False): 1, (False, True, True): 2}

    def __init__(self, port, addr=None):
        port = _int(port)
        addr = 0x71 if addr is None else _int(addr)
        if not 1 <= port <= 16:
            raise ValueError("port must be 1..16")
        if not 0x71 <= addr <= 0x77:
            raise ValueError("addr must be 0x71..0x77 (0x70 is the board's I2C multiplexer)")
        _chk(_s_mx_open(port, addr))
        self._port = port

    def _cfg(self):
        c = _s_mx_cfg(self._port)
        if not c[0]:
            raise ValueError("MatrixLED is closed")
        return c

    def _do(self, op, a=None, b=None):
        _chk(_s_mx_do(self._port, op, a, b))

    def __repr__(self):
        c = _s_mx_cfg(self._port)
        if not c[0]:
            return "MatrixLED(%d, closed)" % self._port
        return "MatrixLED(%d, addr=0x%02x, brightness=%d, blink=%d, on=%s)" % (self._port, c[1], c[2], c[3], bool(c[4]))

    def brightness(self, level=_UNSET, /):
        c = self._cfg()
        if level is _UNSET:
            return int(c[2])
        level = _int(level)
        if not 1 <= level <= 16:
            raise ValueError("brightness must be 1..16")
        _chk(_s_mx_set(self._port, "brightness", level, 0, 0))

    def blink(self, hz=_UNSET, /):
        c = self._cfg()
        if hz is _UNSET:
            return self._BLINK[int(c[3])]
        hz = _flt(hz)
        if hz not in self._BLINK:
            raise ValueError("blink must be 0, 2, 1 or 0.5 Hz")
        _chk(_s_mx_set(self._port, "blink", self._BLINK.index(hz), 0, 0))

    def on(self, on=True, /):
        _chk(_s_mx_set(self._port, "on", bool(on), 0, 0))

    def off(self):
        _chk(_s_mx_set(self._port, "on", False, 0, 0))

    def clear(self):
        self._do("clear")

    def fill(self):
        self._do("fill")

    def show(self):
        self._do("show")

    def raw(self, led=_UNSET, on=_UNSET, /):
        self._cfg()
        if led is _UNSET:
            return bytes.fromhex(_chk(_s_mx_ram(self._port)))
        if on is _UNSET:
            try:
                b = bytes(memoryview(led))
            except TypeError:
                raise TypeError("object with buffer protocol required") from None
            if len(b) != 16:
                raise ValueError("frame must be 16 bytes")
            self._do("frame", b.hex())
            return
        led = _int(led)
        if not 0 <= led <= 127:
            raise ValueError("led must be 0..127")
        self._do("raw", led, bool(on))

    def keys(self, enable=_UNSET, /):
        self._cfg()
        if enable is not _UNSET:
            _chk(_s_mx_set(self._port, "keys", bool(enable), 0, 0))
            return
        if not _chk(_s_mx_keys(self._port)):
            raise ValueError("key scan is off: keys(True)")
        return bytes(6)      # nothing is wired to the matrix's key lines

    def close(self):
        if _s_mx_cfg(self._port)[0]:
            self._do("close")

    def pixel(self, row, column, brightness=True):
        self._cfg()
        r, c = _mx_coord(row), _mx_coord(column)
        self._do("rect", "%d,%d,%d,%d" % (c, r, c, r), bool(brightness))

    def get(self, row, column, /):
        self._cfg()
        r, c = _mx_coord(row), _mx_coord(column)
        return bool(_chk(_s_mx_get(self._port, c, r)))

    def hline(self, row, col0, col1, on=True, /):
        self._cfg()
        r, a, b = _mx_coord(row), _mx_coord(col0), _mx_coord(col1)
        self._do("rect", "%d,%d,%d,%d" % (a, r, b, r), bool(on))

    def vline(self, column, row0, row1, on=True, /):
        self._cfg()
        c, a, b = _mx_coord(column), _mx_coord(row0), _mx_coord(row1)
        self._do("rect", "%d,%d,%d,%d" % (c, a, c, b), bool(on))

    def rect(self, row0, col0, row1, col1, on=True, /):
        self._cfg()
        r0, c0, r1, c1 = _mx_coord(row0), _mx_coord(col0), _mx_coord(row1), _mx_coord(col1)
        self._do("rect", "%d,%d,%d,%d" % (c0, r0, c1, r1), bool(on))

    def bitmap(self, rows, /):
        self._cfg()
        self._do("image", _mx_rows(rows))

    image = icon = bitmap

    def char(self, c, /):
        self._cfg()
        c = _lt_str(c)
        if len(c) != 1 and (c[:1] < b"\xc0" or len(_lt_cells(c)) != 1):
            raise ValueError("char() takes a single character")
        self._do("char", chr(c[0]))

    def number(self, n, /):
        self._cfg()
        n = _int(n)
        if not -99 <= n <= 99:
            raise ValueError("number must be -99..99")
        self._do("number", n)

    def text(self, text, on=500, off=50, *, wait=True):
        self._cfg()
        on, off = _int(on), _int(off)
        text = _lt_cells(_lt_str(text).partition(b"\0")[0])
        if on < 1:
            raise ValueError("on must be >= 1 ms")
        if off < 0:
            raise ValueError("off must be >= 0 ms")
        if len(text) > 63:
            raise ValueError("text is limited to 63 characters")
        _chk(_s_mx_text(self._port, text, on, off, bool(wait)))

    def animate(self, matrices, interval, /):
        self._cfg()
        interval = _int(interval)
        if interval < 1:
            raise ValueError("interval must be >= 1 ms")
        if not 1 <= len(_lt_array(matrices)) <= 32:
            raise ValueError("animate() takes 1..32 images")
        self._do("animate", ",".join([_mx_rows(m) for m in matrices]), interval)

    def animating(self):
        return bool(_chk(_s_mx_animating(self._port)))

    def stop(self):
        self._do("stop")

    def orientation(self, up=_UNSET, *, invert_x=_UNSET, invert_y=_UNSET, swap_xy=_UNSET):
        c = self._cfg()
        if up is _UNSET and invert_x is _UNSET and invert_y is _UNSET and swap_xy is _UNSET:
            t = (bool(c[5]), bool(c[6]), bool(c[7]))
            return self._UP.get(t, t)
        if up is not None and up is not _UNSET:
            for t, side in self._UP.items():
                if type(up) is int and side == up:
                    break
            else:
                raise ValueError("up must be Side.TOP, RIGHT, BOTTOM or LEFT")
        else:
            t = tuple(v is not _UNSET and bool(v) for v in (invert_x, invert_y, swap_xy))
        _chk(_s_mx_set(self._port, "turn", *t))


def _rg_colour(a):
    """parse_colour: r, g, b or (r, g, b) or a Color -> 0xRRGGBB."""
    if len(a) == 1:
        if isinstance(a[0], Color):
            return int(_s_lt_hsv(a[0].h, a[0].s, max(0, a[0].v)))
        a = _lt_array(a[0])
        if len(a) != 3:
            raise ValueError("colour must be (r, g, b) or a Color")
    elif len(a) != 3:
        raise TypeError("colour must be r, g, b or (r, g, b) or a Color")
    c = 0
    for v in a:
        v = _int(v)
        if not 0 <= v <= 255:
            raise ValueError("colour components must be 0..255")
        c = c * 256 + v
    return c


class RGBLED:
    """A strip of WS2812B RGB LEDs on servo port 1..4."""

    def __init__(self, port, count=8, *, invert=False):
        port, count = _int(port), _int(count)
        self._closed = True
        if not 1 <= port <= 4:
            raise ValueError("servo port must be 1..4")
        if not 1 <= count <= 64:
            raise ValueError("count must be 1..64")
        _chk(_s_rg_open(port, count, bool(invert)))
        self._port = port
        self._closed = False

    def _cfg(self):
        if self._closed:
            raise ValueError("RGBLED is closed")
        return _chk(_s_rg_cfg(self._port))

    def _led(self, v):
        n = self._cfg()[0]
        v = _int(v)
        if not 0 <= v < n:
            raise ValueError("led index out of range")
        return v

    def _do(self, op, a=None, b=None):
        if self._closed:
            raise ValueError("RGBLED is closed")
        _chk(_s_rg_do(self._port, op, a, b))

    def __repr__(self):
        if self._closed:
            return "RGBLED(%d, closed)" % self._port
        c = self._cfg()
        return "RGBLED(%d, count=%d, brightness=%d, invert=%s)" % (self._port, c[0], c[1], bool(c[2]))

    def set(self, led, *colour):
        _lt_args(len(colour) + 2, 3, 5)
        led = self._led(led)
        _chk(_s_rg_set(self._port, led, led, _rg_colour(colour)))

    def fill(self, *colour):
        _lt_args(len(colour) + 1, 2, 4)
        n = self._cfg()[0]
        _chk(_s_rg_set(self._port, 0, n - 1, _rg_colour(colour)))

    def range(self, first, last, *colour):
        _lt_args(len(colour) + 3, 4, 6)
        first, last = self._led(first), self._led(last)
        _chk(_s_rg_set(self._port, first, last, _rg_colour(colour)))

    def clear(self):
        n = self._cfg()[0]
        _chk(_s_rg_set(self._port, 0, n - 1, 0))

    off = clear

    def get(self, led, /):
        c = int(_chk(_s_rg_get(self._port, self._led(led))))
        return (c >> 16, c >> 8 & 255, c & 255)

    def brightness(self, value=_UNSET, /):
        c = self._cfg()
        if value is _UNSET:
            return int(c[1])
        value = _int(value)
        if not 0 <= value <= 255:
            raise ValueError("brightness must be 0..255")
        self._do("brightness", value)

    def count(self, n=_UNSET, /):
        c = self._cfg()
        if n is _UNSET:
            return int(c[0])
        n = _int(n)
        if not 1 <= n <= 64:
            raise ValueError("count must be 1..64")
        self._do("count", n)

    def invert(self, on=_UNSET, /):
        c = self._cfg()
        if on is _UNSET:
            return bool(c[2])
        self._do("invert", bool(on))

    def show(self):
        self._cfg()
        _chk(_s_rg_show(self._port))

    def hsv(self, h, s, v, /):
        self._cfg()
        h, s, v = _int(h), _int(s), _int(v)
        if not (0 <= s <= 100 and 0 <= v <= 100):
            raise ValueError("s and v must be 0..100")
        c = int(_s_lt_hsv(h % 360, s, v))
        return (c >> 16, c >> 8 & 255, c & 255)

    def on(self, colors, /):
        n = self._cfg()[0]
        if colors is None:
            return self.clear()
        if not isinstance(colors, Color):
            _lt_array(colors)
        if isinstance(colors, Color) or (len(colors) == 3 and isinstance(colors[0], int)):
            _chk(_s_rg_set(self._port, 0, n - 1, _rg_colour((colors,))))
            return
        _chk(_s_rg_list(self._port, ",".join([str(0 if c is None else _rg_colour((c,))) for c in colors[:int(n)]])))

    def blink(self, color, durations, /):
        self._cfg()
        c = _rg_colour((color,))
        _lt_array(durations)
        if len(durations) < 2 or len(durations) & 1 or len(durations) > 16:
            raise ValueError("durations must be [on, off, ...] pairs, 2..16 entries")
        ms = [_int(d) for d in durations]
        if min(ms) < 2:
            raise ValueError("durations must be >= 2 ms")
        self._do("blink", c, ",".join([str(d) for d in ms]))

    def animate(self, colors, interval, /):
        self._cfg()
        interval = _int(interval)
        if interval < 2:
            raise ValueError("interval must be >= 2 ms")
        if not 1 <= len(_lt_array(colors)) <= 16:
            raise ValueError("animate() takes 1..16 colours")
        self._do("animate", ",".join([str(0 if c is None else _rg_colour((c,))) for c in colors]), interval)

    def pattern(self):
        p = self._cfg()[3]
        return str(p) or None

    def stop(self):
        self._do("stop")

    def close(self):
        if not self._closed:
            self._do("close")
            self._closed = True


# ---------------------------------------------------------------- evn.Pose: the firmware's pose stack (SA-4)
# The binding of micropython/modules/evn_pose.c (its arguments, their order of checks and its messages) over the
# firmware's own motion/pose_service.c, pose_core1.c, pose_ekf.c and pose_xfer.c compiled to WebAssembly
# (src/sim/engine/pose.ts, tools/simwasm/pose/; docs/curriculum/SIMAPI_DESIGN.md SA-4; OQ 420 re-ruled (b) by the
# owner 2026-12-20). The estimate is the firmware's: the wheels' encoders and the IMU's packets are fed to it as the
# board's tick and driver hand them over. Not simulated: a compass source (SA-5b: the module's compass driver answers LOST), the follower
# of DriveBase.use_gyro(True) (drive_follow.c: increment 4), Pose(_test=True) and _step() (a bench hook).

_s_ps_ok, _s_ps_imu_mode, _s_ps_start, _s_ps_stop, _s_ps_end = _s.ps_ok, _s.ps_imu_mode, _s.ps_start, _s.ps_stop, _s.ps_end
_s_ps_active, _s_ps_state, _s_ps_live, _s_ps_configured = _s.ps_active, _s.ps_state, _s.ps_live, _s.ps_configured
_s_ps_config, _s_ps_reset, _s_ps_geometry, _s_ps_noise = _s.ps_config, _s.ps_reset, _s.ps_geometry, _s.ps_noise
_s_ps_correct, _s_ps_line, _s_ps_wall = _s.ps_correct, _s.ps_line, _s.ps_wall
_s_ps_square_start, _s_ps_square = _s.ps_square_start, _s.ps_square
_s_ps_noise_check, _s_ps_set_noise = _s.ps_noise_check, _s.ps_set_noise
_s_ps_stats, _s_ps_bias, _s_ps_slices = _s.ps_stats, _s.ps_bias, _s.ps_slices

# The Pose object the service runs for (evn_pose.c s_live_obj), held WEAKLY as the board's is not a GC root (B-008): a
# Pose dropped without close() is finalised and stops its service; _ps_token names the live one (a finaliser that runs
# after the weak reference has gone still knows whether it was), _ps_live_obj() reads it.
_ps_ref = None
_ps_token = 0
_ps_next = 0
_ps_modes = {}          # the IMU modes last handed to the module: port -> 2 DMP, 1 raw
_PS_NOISE = ("gyro_noise", "compass_noise", "accel_noise", "lateral_noise", "gyro_bias_walk", "accel_bias_walk")
_PS_SRC = ((1, "wheels"), (2, "imu"), (4, "compass"))
_PS_EIO = 5             # MP_EIO


def _ps_no_answer():
    """raise_no_answer(): the motor core gave no answer"""
    return _MpErrno(_PS_EIO, "EIO", "the motor core did not answer: call evn.reset(), or switch the board off and on")


def _ps_live_obj():
    """evn_mp_pose_live: the live Pose while the service runs, else None (a world started again stops it)"""
    o = _ps_ref() if _ps_ref is not None else None
    if o is None or o._closed or o._token != _ps_token or not _s_ps_active():
        return None
    return o


def _ps_collect():
    """gc_collect() before an "already exists" decision (evn_pose.c B-008-fix, evn_drivebase.c): a dropped Pose in a
    reference cycle is finalised now, never later"""
    if _s_ps_active():
        _gc.collect()


def _ps_imu_sync():
    """the IMU objects' modes to the module, as the MPU-6500 driver's state says them to the Pose (hal_mpu6500_state:
    RUNNING_DMP, RUNNING, PARKED once closed): called after IMU(), dmp() and close()"""
    now = {}
    for p, o in _imu_live.items():
        t, f = _AXES[o._top], _AXES[o._front]
        now[p] = (2 if o._dmp else 1,) + f + _cross(t, f) + t    # the mode, then the body rows (IMU._body's)
    for p in set(now) | set(_ps_modes):
        if now.get(p, 0) != _ps_modes.get(p, 0):
            _s_ps_imu_mode(p, *(now.get(p) or (0,)))
    _ps_modes.clear()
    _ps_modes.update(now)


def _ps_float(v):
    """(float)mp_obj_get_float(v): an exact float, int or bool, or an instance's __float__; float32 (inf past its range,
    NaN kept)"""
    if type(v) not in (float, int, bool):
        v = _float_of(v)
    try:
        v = float(v)
    except OverflowError:               # an int past a double: mpz_as_float gives inf
        v = float("inf") if v > 0 else float("-inf")
    return v if v != v else _as_f32(v)


def _ps_finite(v):
    return v == v and v not in (float("inf"), float("-inf"))


def _ps_imu_port(v):
    """imu=: an I2C port with a live IMU object on it (evn_pose.c / evn_drivebase.c, the shipping MPU-6500 side)"""
    p = _int(v)
    if not 1 <= p <= 16:
        raise ValueError("imu must be an I2C port 1..16")
    if p not in _imu_live:
        raise OSError("no IMU object on port %d (build evn.IMU(%d) first)" % (p, p))
    return p


def _ps_compass_port(v):
    p = _int(v)
    if not 1 <= p <= 16:
        raise ValueError("compass must be an I2C port 1..16")
    if not _s.cp_fitted() or not _s.cp_info(p)[0]:
        raise OSError("no Compass object on port %d (build evn.Compass(%d) first)" % (p, p))
    raise OSError("a Pose or DriveBase with a compass is not simulated yet (Compass(%d) itself is)" % p)


def _ps_names(bits):
    return tuple(n for b, n in _PS_SRC if bits & b)


def _ps_config():
    c = _s_ps_config()
    return None if len(c) < 13 else [_f32(c[i]) for i in range(13)]


def _ps_wheels(o):
    """evn_pose.c wheels_or_raise: (the diameter, or the mean of (left, right); half of right - left)"""
    if type(o) not in (tuple, list):
        return _ps_float(o), 0.0
    if len(o) != 2:
        raise ValueError("wheel_diameter: one number, or (left, right)")
    l, r = _ps_float(o[0]), _ps_float(o[1])
    if not (1.0 < l < 1000.0 and 1.0 < r < 1000.0):
        raise ValueError("wheel_diameter 1..1000 mm, axle_track 1..2000 mm")
    mean = _as_f32((l + r) / 2)
    if abs(l - r) > 0.1 * mean:
        raise ValueError("wheel_diameter (left, right): the two must be within a tenth of each other")
    return mean, _as_f32((r - l) / 2)


class Pose:
    """evn.Pose on the simulated robot: the firmware's estimator (wheels and the IMU's gyro; no compass source in the
    simulator). One per robot; a second on the same sources takes the first over."""

    def __init__(self, left=None, right=None, wheel_diameter=None, axle_track=None, *, gear_ratio=None, imu=None,
                 compass=None, reverse_left=False, reverse_right=False, declination=None, imu_offset=None, _test=False):
        global _ps_ref, _ps_token, _ps_next
        self._closed = True
        self._replaced = False
        self._token = 0
        _ps_collect()   # evn_pose.c: a dropped, uncollected Pose stops its service first (B-008-fix)
        la = ra = 255
        ls = -1 if reverse_left else 1
        rs = -1 if reverse_right else 1
        gear, wd, at, ip, cp, decl, ox, oy, split = 1.0, 56.0, 112.0, 0, 0, 0.0, 0.0, 0.0, 0.0
        have_left, have_right = left is not None, right is not None
        if have_left != have_right:
            raise ValueError("give both left and right motor ports, or neither")
        if have_left:
            l, r = _int(left), _int(right)
            if not (1 <= l <= 4 and 1 <= r <= 4):
                raise ValueError("motor ports must be 1..4")
            if l == r:
                raise ValueError("left and right must be different ports")
            la, ra = l - 1, r - 1
            if wheel_diameter is None or axle_track is None:
                raise ValueError("wheel_diameter and axle_track (mm) are needed with motor ports")
            wd, split = _ps_wheels(wheel_diameter)
            at = _ps_float(axle_track)
            if not (1.0 < wd < 1000.0 and 1.0 < at < 2000.0):
                raise ValueError("wheel_diameter 1..1000 mm, axle_track 1..2000 mm")
            if gear_ratio is not None:
                gear = _ps_float(gear_ratio)
                if not (gear > 0.0) or not _ps_finite(gear):
                    raise ValueError("gear_ratio must be > 0")
        else:
            ls = rs = 1     # pose_service_default_config's: the signs are read only with motor ports
        if imu is not None:
            ip = _ps_imu_port(imu)
        if compass is not None:
            cp = _ps_compass_port(compass)
        if imu_offset is not None:
            if ip == 0:
                raise ValueError("imu_offset needs imu=")
            if have_left:
                raise ValueError("imu_offset applies only to a Pose without motor ports (with wheels the accelerometer "
                                 "is not used)")
            if not isinstance(imu_offset, (tuple, list)):
                raise TypeError("object '%s' isn't a tuple or list" % type(imu_offset).__name__)
            if len(imu_offset) != 2:
                raise ValueError("imu_offset must be (x_mm, y_mm): forward and left of the axle mid-point")
            fx, fy = _ps_float(imu_offset[0]), _ps_float(imu_offset[1])
            if not (_ps_finite(fx) and _ps_finite(fy)) or abs(fx) > 1000.0 or abs(fy) > 1000.0:
                raise ValueError("imu_offset within +-1000 mm")
            ox, oy = _as_f32(fx * _as_f32(0.001)), _as_f32(fy * _as_f32(0.001))     # ox * 0.001f in float32
        if declination is not None:
            decl = _ps_float(declination)
            if not _ps_finite(decl) or decl < -180.0 or decl > 180.0:
                raise ValueError("declination must be -180..180 degrees")
        if _test:
            raise OSError("Pose(_test=True) is a bench hook the simulated robot does not have")
        # one Pose per robot; a live one on the same sources is taken over (evn_pose.c, OPEN_QUESTIONS #25)
        old = _ps_live_obj()
        if old is not None:
            c = _ps_config()
            if c is None or int(c[0]) != la or int(c[1]) != ra or int(c[7]) != ip or int(c[8]) != cp or int(c[9]) != 0:
                raise OSError("a Pose object already exists (one per robot; close() it first)")
            old._closed = True
            old._replaced = True
            _ps_ref, _ps_token = None, 0
            _s_ps_stop()
        if not _s_ps_ok():
            raise OSError("the simulator's pose module did not load")
        _ps_imu_sync()
        rc = _s_ps_start(la, ra, ls, rs, gear, wd, at, ip, cp, decl, ox, oy, split)
        if rc == -2:
            raise _ps_no_answer()
        if rc != 0:
            raise ValueError("Pose needs at least one source: motor ports, imu= or compass=")
        self._closed = False
        _ps_next += 1
        self._token = _ps_token = _ps_next
        _ps_ref = _weakref.ref(self)

    def _live(self):
        if self._replaced:
            raise ValueError("Pose was replaced by a newer Pose on the same sources")
        if self._closed or self._token != _ps_token or not _s_ps_active():
            raise ValueError("Pose is closed")      # the token: a world started again ran another Pose (sim only)

    def _open(self):
        """evn_mp_pose_open: not closed, the service running, and this the object it runs for"""
        return _ps_live_obj() is self

    def _out(self):
        self._live()
        r = _s_ps_state()
        if not r[0]:
            raise _ps_no_answer()
        return [_f32(r[i]) for i in range(1, 12)] + [r[12], r[13]]

    def __repr__(self):
        if self._replaced:
            return "Pose(replaced)"
        if self._closed or self._token != _ps_token or not _s_ps_active():
            return "Pose(closed)"
        c = _ps_config()
        s = "Pose("
        if c[0] < 4:
            s += "left=%d, right=%d, wheel_diameter=%d, axle_track=%d" % (c[0] + 1, c[1] + 1, int(c[5]), int(c[6]))
        else:
            s += "no wheels"
        if c[7]:
            s += ", imu=%d" % c[7]
        if c[10] != 0.0 or c[11] != 0.0:
            s += ", imu_offset=(%d, %d)" % (int(_as_f32(c[10] * 1000.0)), int(_as_f32(c[11] * 1000.0)))
        if c[8]:
            s += ", compass=%d" % c[8]
        s += ", live=" + ("+".join(_ps_names(_s_ps_live())) or "none")
        r = _s_ps_state()
        if r[0]:
            s += ", x=%d mm, y=%d mm, heading=%d deg" % (int(_f32(r[1])), int(_f32(r[2])), int(_f32(r[3])))
        return s + ")"

    def position(self):
        o = self._out()
        return (o[0], o[1])

    def heading(self):
        return self._out()[2]

    def velocity(self):
        o = self._out()
        return (o[3], o[4])

    def state(self):
        o = self._out()
        return (o[0], o[1], o[2], o[3], o[4])

    def covariance(self):
        o = self._out()
        return (o[5], o[6], o[7])

    def parameters(self):
        o = self._out()
        return (o[8], o[9], o[10])

    def bounded(self):
        return bool(self._out()[12])

    def sources(self):
        self._live()
        return _ps_names(_s_ps_live())

    def configured(self):
        self._live()
        return _ps_names(_s_ps_configured())

    def settings(self, *, wheel_diameter=None, axle_track=None, gyro_noise=None, compass_noise=None, accel_noise=None,
                 lateral_noise=None, gyro_bias_walk=None, accel_bias_walk=None):
        self._live()
        c = _ps_config()
        given = (gyro_noise, compass_noise, accel_noise, lateral_noise, gyro_bias_walk, accel_bias_walk)
        vals = [0.0] * 6
        mask = 0
        for i, v in enumerate(given):
            if v is not None:
                vals[i] = _ps_float(v)
                mask |= 1 << i
        geometry = wheel_diameter is not None or axle_track is not None
        if not geometry and mask == 0:
            return (c[5], c[6])               # the mean of two wheels; parameters() has each one's
        r = _s_ps_noise_check(mask, *vals)
        if r[0] == -2:
            raise _ps_no_answer()
        if r[0] >= 0:
            raise ValueError("%s must be %g..%g" % (_PS_NOISE[r[0]], _f32(r[1]), _f32(r[2])))
        if geometry:
            if c[0] > 3:
                raise ValueError("settings() needs motor ports")
            wd, split = (c[5], c[12]) if wheel_diameter is None else _ps_wheels(wheel_diameter)
            at = c[6] if axle_track is None else _ps_float(axle_track)
            rc = _s_ps_geometry(wd, at, split)
            if rc == -2:
                raise _ps_no_answer()
            if rc != 0:
                raise ValueError("wheel_diameter 1..1000 mm, axle_track 1..2000 mm")
        if mask:
            rc = _s_ps_set_noise(mask, *vals)
            if rc == -2:
                raise _ps_no_answer()
            if rc != 0:
                raise ValueError("settings(): a noise figure out of range")
        return None

    def noise(self):
        self._live()
        n = _s_ps_noise()
        if len(n) < 6:
            raise _ps_no_answer()
        return tuple(_f32(n[i]) for i in range(6))

    def reset(self, x=None, y=None, heading=None):
        self._live()
        x = 0.0 if x is None else _ps_float(x)
        y = 0.0 if y is None else _ps_float(y)
        h = 0.0 if heading is None else _ps_float(heading)
        if not (_ps_finite(x) and _ps_finite(y) and _ps_finite(h)):
            raise ValueError("values must be finite")
        if not _s_ps_reset(x, y, h):
            raise _ps_no_answer()

    def correct(self, x=None, y=None, heading=None, *, position_error=None, heading_error=None, at=None, point=None):
        # evn_pose.c pose_correct (#394): None: not measured; the checks in its order, its texts
        self._live()
        fix = []
        for v in (x, y, heading):
            f = float("nan") if v is None else _ps_float(v)
            if v is not None and not _ps_finite(f):
                raise ValueError("correct: x, y and heading must be finite (None leaves one out)")
            fix.append(f)
        pe = self._position_error(position_error, 1.0)
        he = 0.5 if heading_error is None else _ps_float(heading_error)
        if not (_as_f32(0.01) <= he <= 180.0):
            raise ValueError("correct: heading_error must be 0.01..180 degrees")
        ticks = 0 if at is None else _int(at) & 0xFFFFFFFF
        pt = self._point(point, "correct")
        if pt is not None and x is None and y is None:
            raise ValueError("correct: point= needs x or y")
        rc = _s_ps_correct(fix[0], fix[1], fix[2], pe, he, 0 if at is None else 1, ticks, 1 << 30, *((1, *pt) if pt else ()))
        if rc == -2:
            raise _ps_no_answer()
        if at is not None and rc in (1, 4) and (_s_now_us() - ticks * 1000) & 0xFFFFFFFF < 4000000:
            raise ValueError("correct: at= looks like time.ticks_ms(): pass the time.ticks_us() the reading was taken at")
        if rc == 1:
            raise ValueError("correct: at= is too long ago for the Pose (it remembers the last 0.07 s or more), or from before a reset() or the compass's start")
        if rc == 2:
            raise ValueError("correct: more than 4 corrections since at=: use a newer reading")
        if rc == 4:
            raise ValueError("correct: at= is in the future (pass the time.ticks_us() the reading was taken at)")
        if rc != 0:
            raise ValueError("Pose is closed")

    # what a line or a wall of known place says (#394 P2b P3): evn_pose.c fix_point .. pose_correct_wall, its checks in its
    # order, its texts; the arithmetic is motion/pose_fixes.c's (pose.ts ps_line, ps_wall)
    @staticmethod
    def _point(o, what):
        if o is None:
            return None
        if type(o) in (tuple, list) and len(o) == 2:
            p = (_num32(o[0], "point"), _num32(o[1], "point"))
            if abs(p[0]) <= 1000 and abs(p[1]) <= 1000:
                return p
        raise ValueError("%s: point must be (forward, left) in mm, each at most 1000" % what)

    @staticmethod
    def _position_error(o, otherwise):
        pe = otherwise if o is None else _as_f32(_num32(o, "position_error"))
        if not (_as_f32(0.01) <= pe <= 10000.0):
            raise ValueError("position_error must be 0.01..10000 mm")
        return pe

    @staticmethod
    def _axis(x, y):
        x = None if x is None else _num32(x, "x")
        y = None if y is None else _num32(y, "y")
        if (x is None) == (y is None):
            raise ValueError("give x= or y=, one of them")
        nan = float("nan")
        return nan if x is None else x, nan if y is None else y

    @staticmethod
    def _feature(x, y, sigma, at_us, pt):
        sigma = min(sigma, 10000.0)
        rc = _s_ps_correct(x, y, float("nan"), sigma, 1.0, 1, at_us & 0x3FFFFFFF, 1 << 30, 1, *pt)
        if rc == -2:
            raise _ps_no_answer()
        if rc in (1, 2):
            return None
        if rc != 0:
            raise ValueError("Pose is closed")
        return sigma

    @staticmethod
    def _speed_at(pt):
        r = _s_ps_state()
        return abs(_f32(r[4])) + abs(_f32(r[5])) * 0.0174533 * _math.hypot(*pt) if r[0] else 0.0

    def correct_line(self, eye, /, *, x=None, y=None, point, level=50, edge="dark"):
        self._live()
        if type(eye) is not ColorSensor:
            raise TypeError("correct_line needs a ColorSensor")
        x, y = self._axis(x, y)
        pt = self._point(point, "correct_line")
        if pt is None:
            raise ValueError("correct_line: point must say where the sensor is")
        level, want = _line_args(50.0 if level is None else level, edge)
        eye._line_ready()
        c = _s_ps_config()
        held = eye._held_once(level, want, int(_f32(c[0])) + 1, int(_f32(c[1])) + 1)
        if held:                            # a straight(until=) just ended at it: that far behind the sensor now
            return self._feature(x, y, _as_f32(held[1]), _s_now_us(), (_as_f32(pt[0] - held[0]), pt[1]))
        way, at_us, sigma = eye._line_step(level, self._speed_at(pt))
        if way == 0 or (want and way != want):
            return None
        return self._feature(x, y, _f32(sigma), at_us, pt)

    def correct_wall(self, sonic, /, *, x=None, y=None, point, facing=0, position_error=None):
        self._live()
        if type(sonic) is not DistanceSensor:
            raise TypeError("correct_wall needs a DistanceSensor")
        x, y = self._axis(x, y)
        mount = self._point(point, "correct_wall")
        if mount is None:
            raise ValueError("correct_wall: point must say where the sensor is")
        facing = 0.0 if facing is None else _num32(facing, "facing")
        if not abs(facing) <= 360:
            raise ValueError("facing must be -360..360 degrees")
        sigma = self._position_error(position_error, 1.0)
        sonic._live()
        if sonic._budget > 40:
            raise ValueError("correct_wall: timing_budget() must be 40 ms or less")
        mm, n, mid = _chk(_s_ds_look(sonic.port))
        if mm is None or n == sonic._wall_used:
            return None
        sonic._wall_used = n
        f, l, e = _s_ps_wall(*mount, mm, facing, 0.0)
        pt = (_f32(f), _f32(l))
        if position_error is None:
            sigma = _f32(e)                 # the simulated sample is of one instant: no travel in its width
        return self._feature(x, y, sigma, mid, pt)

    def close(self):
        global _ps_ref, _ps_token
        if not self._closed:
            self._closed = True
            if self._token and self._token == _ps_token:
                _ps_ref, _ps_token = None, 0
                _s_ps_stop()

    def __del__(self):
        # the board's finaliser is close() (B-008): a dropped Pose stops its service (at once here: the live Pose is
        # held weakly, as the board's s_live_obj is not a GC root)
        try:
            self.close()
        except Exception:               # noqa: BLE001 - the interpreter going away
            pass

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()

    def _step(self, *a):
        self._live()
        raise ValueError("_step needs Pose(_test=True)")

    def _stats(self):
        self._live()
        return tuple(_s_ps_stats())

    def _bias(self):
        self._live()
        b = _s_ps_bias()
        return (_f32(b[0]), _f32(b[1]))

    def _slices(self):
        self._live()
        return tuple(_s_ps_slices())


_program_end_dl = _program_end


def _program_end():
    """the program's end (boot.py reset() before the soft reset's sweep): the Pose service stopped, as the board's
    soft reset stops it (pose_service_stop), then the DataLog's end (evn_mp_datalog_program_end)"""
    global _ps_ref, _ps_token
    o = _ps_ref() if _ps_ref is not None else None
    if o is not None:
        o._closed = True
    _ps_ref, _ps_token = None, 0
    try:
        _s_ps_end()
    except Exception:                   # noqa: BLE001 - no module: no Pose ran
        pass
    _ps_modes.clear()
    _program_end_dl()


# ---------------------------------------------------------------- servos, touch arrays and ADCs (peripherals.ts)
# The bindings' checks and messages (micropython/modules/evn_periph.c Servo, evn_toucharray.c, evn_adc.c); the driver's
# state is the simulator's (src/sim/engine/peripherals.ts). A limit switch or bumper is an ADC input or a touch-array
# electrode, as on the board (it has no switch class): docs/SIMULATOR.md "Servos, touch arrays, ADCs and switches".

_s_sv_open, _s_sv_owned, _s_sv_get, _s_sv_do, _s_sv_wait = _s.sv_open, _s.sv_owned, _s.sv_get, _s.sv_do, _s.sv_wait
_s_ta_open, _s_ta_get, _s_ta_events, _s_ta_data = _s.ta_open, _s.ta_get, _s.ta_events, _s.ta_data
_s_ta_cfg, _s_ta_set, _s_ta_close = _s.ta_cfg, _s.ta_set, _s.ta_close
_s_ad_open, _s_ad_cfg, _s_ad_get, _s_ad_read, _s_ad_set, _s_ad_close = _s.ad_open, _s.ad_cfg, _s.ad_get, _s.ad_read, _s.ad_set, _s.ad_close

# hal/hal_servo.c's profiles: range (0: continuous), min_us, max_us, start, max_dps
_SERVO_PROFILES = {
    "generic": (180, 500, 2500, 90.0, 500.0),
    "geekservo_270": (270, 600, 2400, 135.0, 500.0),
    "geekservo_cr": (0, 600, 2400, 0.0, 0.0),
    "geekservo_360": (360, 500, 2500, 180.0, 400.0),
}


def _flt(v):
    """MicroPython's mp_obj_get_float: an int, a float or a bool, else TypeError."""
    if not isinstance(v, (int, float)):
        raise TypeError("can't convert %s to float" % type(v).__name__)
    return float(v)


def _finite(v, what):
    v = _flt(v)
    if v != v or v in (float("inf"), float("-inf")):
        raise ValueError("%s must be a finite number" % what)
    return v


class Servo:
    """A hobby servo on servo port 1..4: the pulse the program sets, the tracked position the board reports (it has no
    encoder: angle() is where the pulse sends the horn, not where a load holds it)."""

    def __init__(self, port, profile=None, reverse=False, *, range=None, min_us=None, max_us=None, start=None, max_dps=None):
        n = _int(port)
        if not 1 <= n <= 4:
            raise ValueError("servo must be 1..4")
        if _s_rg_holds(n):
            raise OSError("servo port %d is used by an RGBLED strip" % n)
        if profile is None:
            name = "geekservo_270"
        elif not isinstance(profile, str):
            raise TypeError("can't convert '%s' object to str implicitly" % type(profile).__name__)
        elif profile in _SERVO_PROFILES:
            name = profile
        else:
            raise ValueError("profile must be 'generic', 'geekservo_270', 'geekservo_360' or 'geekservo_cr'")
        rng, lo, hi, st, dps = _SERVO_PROFILES[name]
        if range is not None:
            r = _int(range)
            if r < 0 or r > 3600:
                raise ValueError("range must be 0 (continuous) .. 3600 degrees")
            rng = r
            if start is None:
                st = r * 0.5
        if min_us is not None:
            lo = _int(min_us)
            if not 200 <= lo <= 2800:
                raise ValueError("min_us must be 200..2800")
        if max_us is not None:
            hi = _int(max_us)
            if not 200 <= hi <= 2800:
                raise ValueError("max_us must be 200..2800")
        if lo < 200 or hi > 2800 or lo >= hi:
            raise ValueError("pulse range must satisfy 200 <= min_us < max_us <= 2800")
        if start is not None:
            st = _finite(start, "start")
        if max_dps is not None:
            dps = _finite(max_dps, "max_dps")
        if rng and (st < 0 or st > rng):
            raise ValueError("start must be within the range")
        if rng and dps < 1:
            raise ValueError("max_dps must be >= 1")
        self._port = n
        self._closed = False
        self._token = _s_sv_open(n, name, rng, lo, hi, st, dps, bool(reverse))

    def _check(self):
        if self._closed:
            raise ValueError("Servo is closed")
        if not _s_sv_owned(self._port, self._token):
            raise ValueError("Servo(%d) was replaced by a newer Servo(%d)" % (self._port, self._port))

    def _fixed(self):
        st = _s_sv_get(self._port)
        if st[5] == 0:
            raise TypeError("continuous-rotation servo: use duty()")
        return st

    def __repr__(self):
        p = self._port
        if self._closed or not _s_sv_owned(p, self._token):
            return "Servo(%d, %s)" % (p, "closed" if self._closed else "replaced")
        st = _s_sv_get(p)
        if st[5] == 0:
            return "Servo(%d, profile='%s', continuous, %d..%d us, duty=%d%%)" % (p, st[4], st[6], st[7], int(st[3]))
        return "Servo(%d, profile='%s', range=%d, %d..%d us, position=%d, %s)" % (
            p, st[4], st[5], st[6], st[7], int(st[1]), "reverse" if st[10] else "direct")

    def pulse(self, us=_UNSET, /):
        self._check()
        if us is _UNSET:
            return int(_s_sv_get(self._port)[0])
        us = _int(us)
        if not 200 <= us <= 2800:
            raise ValueError("pulse must be 200..2800 us")
        _s_sv_do(self._port, "us", us, 0)

    def angle(self, degrees=_UNSET, reverse=False, /):
        self._check()
        st = self._fixed()
        if degrees is _UNSET:
            return float(st[1])
        d = _finite(degrees, "angle")
        if d < 0 or d > st[5]:
            raise ValueError("angle must be 0..%d" % st[5])
        _s_sv_do(self._port, "angle", d, bool(reverse))

    def move(self, angle, speed=None, wait=True):
        self._check()
        st = self._fixed()
        d = _finite(angle, "angle")
        if d < 0 or d > st[5]:
            raise ValueError("angle must be 0..%d" % st[5])
        dps = abs(st[9] if speed is None else _finite(speed, "speed"))
        if dps == 0:
            raise ValueError("speed must be non-zero (use angle() to jump)")
        _s_sv_do(self._port, "move", d, dps)
        if wait:
            _s_sv_wait(self._port)

    def done(self):
        self._check()
        return not _s_sv_get(self._port)[2]

    def duty(self, percent=_UNSET, /):
        self._check()
        st = _s_sv_get(self._port)
        if st[5] != 0:
            raise TypeError("fixed-range servo: use angle() / move()")
        if percent is _UNSET:
            return float(st[3])
        d = _finite(percent, "duty")
        if d < -100 or d > 100:
            raise ValueError("duty must be -100..100")
        _s_sv_do(self._port, "duty", d, 0)

    def stop(self):
        self._check()
        _s_sv_do(self._port, "stop", 0, 0)

    def profile(self):
        self._check()
        st = _s_sv_get(self._port)
        return (st[4], int(st[5]), int(st[6]), int(st[7]), float(st[8]), float(st[9]), bool(st[10]))

    def set_range(self, min_us, max_us, /):
        self._check()
        lo, hi = _int(min_us), _int(max_us)
        if lo < 200 or hi > 2800 or lo >= hi:
            raise ValueError("range must satisfy 200 <= min < max <= 2800 us")
        _s_sv_do(self._port, "range", lo, hi)

    def enable(self):
        self._check()
        _s_sv_do(self._port, "enable", 0, 0)

    def disable(self):
        self._check()
        _s_sv_do(self._port, "disable", 0, 0)

    def close(self):
        if not self._closed and _s_sv_owned(self._port, self._token):
            _s_sv_do(self._port, "close", 0, 0)
            self._closed = True


_TA_CDT = (0.0, 0.5, 1.0, 2.0, 4.0, 8.0, 16.0, 32.0)


def _ta_channel(c):
    c = _int(c)
    if not 0 <= c <= 12:
        raise ValueError("channel must be 0..12 (12 = proximity)")
    return c


class TouchArray:
    """An MPR121 touch array on I2C port 1..16: its electrodes read the configurator's switches (or a mechanism's
    contacts); a closed contact is a touch of ~500 counts against the 12 / 6 thresholds."""

    def __init__(self, port, /):
        port = _int(port)
        if not 1 <= port <= 16:
            raise ValueError("port must be 1..16")
        _chk(_s_ta_open(port))
        self._port = port

    def _cfg(self):
        return _chk(_s_ta_cfg(self._port))

    def _get(self):
        return _chk(_s_ta_get(self._port))

    def __repr__(self):
        r = _s_ta_cfg(self._port)
        if type(r) is str:
            return "TouchArray(%d, closed)" % self._port
        return "TouchArray(%d, electrodes=%d, proximity=%d, thresholds=(%d, %d), update=%d ms)" % (
            self._port, r[0], r[1], r[14], r[27], r[6] * r[5])

    def touched(self):
        return int(self._get()[0])

    def read(self, channel, /):
        c = _ta_channel(channel)
        return bool(int(self._get()[0]) & (1 << c))

    def pressed(self):
        return bool(int(self._get()[0]) & 0x0FFF)

    def proximity(self):
        return bool(int(self._get()[0]) & 0x1000)

    def events(self):
        r = _chk(_s_ta_events(self._port))
        return (int(r[0]), int(r[1]))

    def data(self, channel, /):
        c = _ta_channel(channel)
        r = _chk(_s_ta_data(self._port, c))
        return (int(r[0]), int(r[1]))

    def thresholds(self, *args, **kw):
        cfg = self._cfg()
        for k in kw:
            if k not in ("touch", "release", "channel"):
                raise TypeError("unexpected keyword argument '%s'" % k)
        if len(args) > 2:
            raise TypeError("function takes 3 positional arguments but %d were given" % (len(args) + 1))
        read_one = len(args) == 1 and "release" not in kw
        if read_one and "channel" in kw:
            raise TypeError("thresholds(channel) or thresholds(touch, release, channel=)")
        v = {"touch": None, "release": None}
        for name, a in zip(("touch", "release"), args):
            if name in kw:
                raise TypeError("argument '%s' given twice" % name)
            v[name] = a
        for name in ("touch", "release"):
            if name in kw:
                v[name] = kw[name]
        if read_one:
            c = _ta_channel(v["touch"])
            return (int(cfg[14 + c]), int(cfg[27 + c]))
        ch = -1 if kw.get("channel") is None else _ta_channel(kw["channel"])
        i = 0 if ch < 0 else ch
        if v["touch"] is None and v["release"] is None:
            return (int(cfg[14 + i]), int(cfg[27 + i]))
        t = int(cfg[14 + i]) if v["touch"] is None else _int(v["touch"])
        r = int(cfg[27 + i]) if v["release"] is None else _int(v["release"])
        if not (0 <= t <= 255 and 0 <= r <= 255):
            raise ValueError("thresholds must be 0..255")
        _chk(_s_ta_set(self._port, "thr", ch, t, r, 0, 0))

    def debounce(self, *a):
        cfg = self._cfg()
        if not a:
            return (int(cfg[2]), int(cfg[3]))
        if len(a) != 2:
            raise TypeError("debounce(touch, release)")
        t, r = _int(a[0]), _int(a[1])
        if not (0 <= t <= 7 and 0 <= r <= 7):
            raise ValueError("debounce must be 0..7")
        _chk(_s_ta_set(self._port, "deb", t, r, 0, 0, 0))

    def electrodes(self, count=None, proximity=None):
        cfg = self._cfg()
        if count is None and proximity is None:
            return (int(cfg[0]), int(cfg[1]))
        n = int(cfg[0]) if count is None else _int(count)
        p = int(cfg[1]) if proximity is None else _int(proximity)
        if not 1 <= n <= 12:
            raise ValueError("count must be 1..12")
        if not 0 <= p <= 3:
            raise ValueError("proximity must be 0..3")
        _chk(_s_ta_set(self._port, "ele", n, p, 0, 0, 0))

    def sampling(self, *a):
        cfg = self._cfg()
        if not a:
            return (int(cfg[4]), int(cfg[5]), int(cfg[6]))
        if len(a) != 3:
            raise TypeError("sampling(first, second, interval_ms)")
        f, s2, ms = _int(a[0]), _int(a[1]), _int(a[2])
        ffi = (6, 10, 18, 34).index(f) if f in (6, 10, 18, 34) else -1
        sfi = (4, 6, 10, 18).index(s2) if s2 in (4, 6, 10, 18) else -1
        esi = (1, 2, 4, 8, 16, 32, 64, 128).index(ms) if ms in (1, 2, 4, 8, 16, 32, 64, 128) else -1
        if ffi < 0:
            raise ValueError("first must be 6, 10, 18 or 34")
        if sfi < 0:
            raise ValueError("second must be 4, 6, 10 or 18")
        if esi < 0:
            raise ValueError("interval must be 1, 2, 4, 8, 16, 32, 64 or 128 ms")
        _chk(_s_ta_set(self._port, "smp", ffi, sfi, esi, 0, 0))

    def charge(self, *a):
        cfg = self._cfg()
        if not a:
            return (int(cfg[7]), float(cfg[8]))
        if len(a) != 2:
            raise TypeError("charge(current_uA, time_us)")
        cdc, us = _int(a[0]), _flt(a[1])
        cdt = _TA_CDT.index(us) if us in _TA_CDT else -1
        if not 0 <= cdc <= 63:
            raise ValueError("current must be 0..63 uA")
        if cdt < 0:
            raise ValueError("time must be 0, 0.5, 1, 2, 4, 8, 16 or 32 us")
        _chk(_s_ta_set(self._port, "chg", cdc, cdt, 0, 0, 0))

    def autoconfig(self, enable=None, reconfig=None, vdd=None):
        cfg = self._cfg()
        if enable is None:
            return (bool(cfg[9]), bool(cfg[10]), int(cfg[11]), int(cfg[12]), int(cfg[13]))
        usl, tl, lsl = int(cfg[11]), int(cfg[12]), int(cfg[13])
        if vdd is not None:
            v = _num32(vdd, "vdd")
            if v < 1.71 or v > 3.6:
                raise ValueError("vdd must be 1.71..3.6 V")
            u = min(255.0, (v - 0.7) / v * 256.0)
            usl, tl, lsl = int(u + 0.5), int(u * 0.9 + 0.5), int(u * 0.65 + 0.5)
        en = bool(enable)
        re = en if reconfig is None else bool(reconfig)
        _chk(_s_ta_set(self._port, "auto", int(en), int(re), usl, tl, lsl))

    def out_of_range(self):
        self._get()
        return 0

    def overcurrent(self):
        self._get()
        return False

    def clear_overcurrent(self):
        self._cfg()
        _chk(_s_ta_set(self._port, "clroc", 0, 0, 0, 0, 0))

    def age(self):
        return int(self._get()[1])

    def close(self):
        _s_ta_close(self._port)


_ADC_FSR_MV = (6144, 4096, 2048, 1024, 512, 256)
_ADC_SPS = (8, 16, 32, 64, 128, 250, 475, 860)


class ADC:
    """An ADS1115 on I2C port 1..16: AIN0..3 read the configurator's volts and switches (or a mechanism's sources)."""

    def __init__(self, port, /):
        port = _int(port)
        if not 1 <= port <= 16:
            raise ValueError("port must be 1..16")
        _chk(_s_ad_open(port))
        self._port = port

    def _cfg(self):
        return _chk(_s_ad_cfg(self._port))

    def _input(self, a):
        cfg = self._cfg()
        if a is not _UNSET:
            i = _int(a)
            if not 0 <= i <= 7:
                raise ValueError("input must be 0..7")
            return i
        if cfg[3] >= 0:
            return int(cfg[3])
        for i in range(8):
            if cfg[2] & (1 << i):
                return i
        return 0

    def _get(self, a):
        return _chk(_s_ad_get(self._port, self._input(a)))

    def __repr__(self):
        r = _s_ad_cfg(self._port)
        if type(r) is str:
            return "ADC(%d, closed)" % self._port
        s = "ADC(%d, inputs=0x%02x, range=%d mV, data_rate=%d" % (self._port, r[2], _ADC_FSR_MV[r[0]], _ADC_SPS[r[1]])
        if r[3] >= 0:
            s += ", continuous=%d" % r[3]
        return s + ")"

    def raw(self, input=_UNSET, /):
        return int(self._get(input)[0])

    def voltage(self, input=_UNSET, /):
        return float(self._get(input)[1])

    def read(self, input=_UNSET, /):
        i = self._input(input)
        r = _chk(_s_ad_get(self._port, i))
        return float(_chk(_s_ad_read(self._port, i, r[3])))

    def inputs(self, seq=_UNSET, /):
        cfg = self._cfg()
        if seq is _UNSET:
            return tuple(i for i in range(8) if cfg[2] & (1 << i))
        mask = 0
        # a bool is not an int to the binding (mp_obj_is_int), and mp_obj_get_array refuses it: TypeError (review r1 N5)
        if isinstance(seq, int) and not isinstance(seq, bool):
            v = _int(seq)
            if not 0 <= v <= 7:
                raise ValueError("input must be 0..7")
            mask = 1 << v
        else:
            if not isinstance(seq, (list, tuple)):
                raise TypeError("object '%s' isn't a tuple or list" % type(seq).__name__)
            for x in seq:
                v = _int(x)
                if not 0 <= v <= 7:
                    raise ValueError("input must be 0..7")
                mask |= 1 << v
        if mask == 0:
            raise ValueError("at least one input")
        _chk(_s_ad_set(self._port, "inputs", mask))

    def range(self, volts=_UNSET, /):
        cfg = self._cfg()
        if volts is _UNSET:
            return _ADC_FSR_MV[cfg[0]] / 1000.0
        v = _num32(volts, "range")
        mv = int(v * 1000.0 + 0.5) if v >= 0 else -1
        if mv not in _ADC_FSR_MV:
            raise ValueError("range must be 6.144, 4.096, 2.048, 1.024, 0.512 or 0.256")
        _chk(_s_ad_set(self._port, "fsr", _ADC_FSR_MV.index(mv)))

    def data_rate(self, sps=_UNSET, /):
        cfg = self._cfg()
        if sps is _UNSET:
            return _ADC_SPS[cfg[1]]
        s = _int(sps)
        if s not in _ADC_SPS:
            raise ValueError("data_rate must be 8, 16, 32, 64, 128, 250, 475 or 860")
        _chk(_s_ad_set(self._port, "dr", _ADC_SPS.index(s)))

    def continuous(self, input=_UNSET, /):
        cfg = self._cfg()
        if input is _UNSET:
            return int(cfg[3]) if cfg[3] >= 0 else None
        i = -1
        if input is not None:
            i = _int(input)
            if not 0 <= i <= 7:
                raise ValueError("input must be 0..7")
        _chk(_s_ad_set(self._port, "cont", i))

    def age(self, input=_UNSET, /):
        return int(self._get(input)[2])

    def close(self):
        _s_ad_close(self._port)


# ---------------------------------------------------------------- UART (uart.ts)
# micropython/modules/evn_periph.c l.1091-1558 (the owner, 2026-09-28: "Follow machine uart"): the constructor, init()
# and every method with the binding's arguments, ranges, errors and messages; py/stream.c's read / readinto / readall /
# write / iteration over the binding's read, as the board runs them. The port - rings, FIFOs, the wire's timing in
# simulated time, what carries across Stop / Run - is the simulator's (src/sim/engine/uart.ts, SIMULATOR_SBC_DESIGN.md
# §4.1, §5.6). No link to a process yet (S2): what a program writes goes nowhere and nothing arrives.

_s_ua_open, _s_ua_init, _s_ua_close, _s_ua_fmt, _s_ua_write = _s.ua_open, _s.ua_init, _s.ua_close, _s.ua_fmt, _s.ua_write
_s_ua_read, _s_ua_readline, _s_ua_any, _s_ua_txdone, _s_ua_flush = _s.ua_read, _s.ua_readline, _s.ua_any, _s.ua_txdone, _s.ua_flush
_s_ua_break, _s_ua_flush_rx, _s_ua_overflow, _s_ua_repl = _s.ua_break, _s.ua_flush_rx, _s.ua_overflow, _s.ua_repl
_s_ua_ring, _s_ua_ring_size = _s.ua_ring, _s.ua_ring_size

_UART_PINS = ((0, 1), (8, 9))   # Serial1 = uart0 GP0 / GP1, Serial2 = uart1 GP8 / GP9 (hal_uart.c l.12-15)
_UART_BUF = 256                 # py/stream.c DEFAULT_BUFFER_SIZE: read()'s chunk


class _MpErrno(OSError):
    """MicroPython's OSError(n): str `[Errno 110] ETIMEDOUT`, args (n,), named OSError; OSError(n, text) adds `: text`."""

    def __init__(self, n, name, text=None):
        super().__init__(n, name)
        self.args = (n,) if text is None else (n, text)
        self._name = name if text is None else "%s: %s" % (name, text)

    def __str__(self):
        return "[Errno %d] %s" % (self.errno, self._name)

    def __repr__(self):
        return "OSError(%d,)" % self.errno if len(self.args) == 1 else "OSError%r" % (self.args,)


_MpErrno.__name__ = _MpErrno.__qualname__ = "OSError"


def _uchk(r):
    if type(r) is str and r == _ERR + "OSError: ETIMEDOUT":
        raise _MpErrno(110, "ETIMEDOUT")   # mp_raise_OSError(MP_ETIMEDOUT): the queued bytes did not leave in time
    return _chk(r)


def _uart_ms(v, err):
    v = _int(v)
    if v < 0:
        raise ValueError(err)
    return v


def _rbuf(buf):
    """mp_get_buffer_raise(.., MP_BUFFER_READ): a str's UTF-8 bytes, any buffer's bytes, else TypeError."""
    if isinstance(buf, str):
        return buf.encode()
    try:
        return bytes(memoryview(buf).cast("B"))
    except TypeError:
        raise TypeError("object with buffer protocol required")


def _uart_parse(f, t, baudrate, bits, parity, stop, timeout, timeout_char, invert, txbuf, rxbuf):
    """uart_parse: into f = [baud, bits, parity (0 none, 1 even, 2 odd), stop, invert] and t = [timeout, timeout_char],
    which hold the current settings; every refusal raises before anything is applied. Returns the receive ring asked
    for, bytes; 0 = not given (evn_mp_uart_rxbuf_arg: rp2 treats a size <= 0 as not given)."""
    ring = 0
    if baudrate is not _UNSET:
        b = _int(baudrate)
        if b < 300 or b > 3000000:
            raise ValueError("baudrate out of range")
        f[0] = b
    if bits is not _UNSET:
        b = _int(bits)
        if b < 5 or b > 8:
            raise ValueError("bits must be 5, 6, 7 or 8")
        f[1] = b
    if parity is not _UNSET:
        if parity is None:
            f[2] = 0
        else:
            p = _int(parity)
            if p != 0 and p != 1:
                raise ValueError("parity must be None, 0 (even) or 1 (odd)")
            f[2] = 2 if p else 1
    if stop is not _UNSET:
        s = _int(stop)
        if s != 1 and s != 2:
            raise ValueError("stop must be 1 or 2")
        f[3] = s
    if timeout is not _UNSET:
        t[0] = _uart_ms(timeout, "timeout must be >= 0 ms")
    if timeout_char is not _UNSET:
        t[1] = _uart_ms(timeout_char, "timeout_char must be >= 0 ms")
    if invert is not _UNSET:
        i = _int(invert)
        if i & ~3:
            raise ValueError("bad inversion mask")
        f[4] = i
    if txbuf is not _UNSET and _int(txbuf) > 1023:
        raise ValueError("txbuf too large: the transmit ring holds 1023 bytes")
    if rxbuf is not _UNSET:
        ring = _int(rxbuf)
        if ring > 16384:
            raise ValueError("rxbuf must be at most 16384 bytes")
    floor = 13000 // f[0] + 1   # hal_uart_char_ms: one 13-bit character + 1 ms at the (new) baud
    if t[1] < floor:
        t[1] = floor
    return ring if ring > 0 else 0


class UART:
    """A serial header as machine.UART: id 1 = Serial1 (GP0 / GP1), 2 = Serial2 (GP8 / GP9)."""

    INV_TX = 1
    INV_RX = 2

    def __init__(self, id, baudrate=_UNSET, bits=_UNSET, parity=_UNSET, stop=_UNSET, *, timeout=_UNSET,
                 timeout_char=_UNSET, invert=_UNSET, txbuf=_UNSET, rxbuf=_UNSET):
        self._closed = True
        self._id = 0
        n = _int(id)
        if n < 1 or n > 2:
            raise ValueError("uart must be 1 (Serial1) or 2 (Serial2)")
        f = [115200, 8, 0, 1, 0]
        t = [0, 0]
        ring = _uart_parse(f, t, baudrate, bits, parity, stop, timeout, timeout_char, invert, txbuf, rxbuf)
        self._id = n
        self._timeout, self._tchar = t
        _uchk(_s_ua_open(n, f[0], f[1], f[2], f[3], f[4]))
        if ring:                # not given: the static 255 bytes, where close() and a Stop left every closed port
            _s_ua_ring(n, ring)
        self._closed = False

    def _live(self):
        if self._closed:
            raise ValueError("UART is closed")

    def _fmt(self):
        return [int(x) for x in _s_ua_fmt(self._id).split(",")]

    def __repr__(self):
        n = self._id
        if self._closed:
            return "UART(%d, closed)" % n
        b, bits, par, st, inv = self._fmt()
        return ("UART(%d, baudrate=%d, bits=%d, parity=%s, stop=%d, tx=%d, rx=%d, txbuf=1023, rxbuf=%d, timeout=%d, "
                "timeout_char=%d, invert=%s)" % (n, b, bits, ("None", "0", "1")[par if par <= 2 else 0], st,
                                                 _UART_PINS[n - 1][0], _UART_PINS[n - 1][1], _s_ua_ring_size(n),
                                                 self._timeout, self._tchar,
                                                 ("None", "INV_TX", "INV_RX", "INV_TX|INV_RX")[inv & 3]))

    def init(self, baudrate=_UNSET, bits=_UNSET, parity=_UNSET, stop=_UNSET, *, timeout=_UNSET, timeout_char=_UNSET,
             invert=_UNSET, txbuf=_UNSET, rxbuf=_UNSET):
        self._live()
        f = self._fmt()
        t = [self._timeout, self._tchar]
        ring = _uart_parse(f, t, baudrate, bits, parity, stop, timeout, timeout_char, invert, txbuf, rxbuf)
        _uchk(_s_ua_init(self._id, f[0], f[1], f[2], f[3], f[4]))
        if ring:                # not given: the ring stays as it is
            _s_ua_ring(self._id, ring)
        self._timeout, self._tchar = t

    def deinit(self):
        if not self._closed:
            _s_ua_close(self._id)
            self._closed = True

    close = deinit

    def _rw(self, size):
        """mp_stream_rw over the binding's read: a short read calls again (one more `timeout`); None: nothing came."""
        out = b""
        while size > 0:
            r = _s_ua_read(self._id, size, self._timeout, self._tchar)
            if r is None:
                return out if out else None
            r = r.encode("latin-1")
            out += r
            size -= len(r)
        return out

    def _readall(self):
        """py/stream.c stream_readall: 256-byte chunks until a read finds nothing."""
        out = b""
        cur = _UART_BUF
        while True:
            r = _s_ua_read(self._id, cur, self._timeout, self._tchar)
            if r is None:
                return out if out else None
            r = r.encode("latin-1")
            out += r
            cur = cur - len(r) if len(r) < cur else _UART_BUF

    def read(self, nbytes=None, /):
        n = -1
        if nbytes is not None:
            n = _int(nbytes)
            if n < -1:
                raise ValueError("nbytes must not be negative")
        if n == 0:
            return b""      # py/stream.c never calls the stream's read for 0 bytes: no closed check (as the board)
        self._live()
        return self._readall() if n == -1 else self._rw(n)

    def readinto(self, buf, nbytes=_UNSET, /):
        try:
            mv = memoryview(buf)
        except TypeError:
            raise TypeError("object with buffer protocol required")
        if mv.readonly:
            raise TypeError("object with buffer protocol required")
        mv = mv.cast("B")
        ln = mv.nbytes
        if nbytes is not _UNSET:
            k = _int(nbytes)
            ln = ln if k < 0 or k > ln else k   # an mp_uint_t: a negative count is more than the buffer
        if ln == 0:
            return 0        # mp_stream_rw with size 0 never reaches uart_live (as the board)
        self._live()
        r = self._rw(ln)
        if r is None:
            return None
        mv[:len(r)] = r
        return len(r)

    def readline(self, size=None, *, timeout=None):
        self._live()
        mx = -1
        if size is not None:
            mx = _int(size)
            if mx < -1:
                raise ValueError("size must not be negative")
        to = self._timeout if timeout is None else _uart_ms(timeout, "timeout must be >= 0 ms")
        if mx == 0:
            return b""
        r = _s_ua_readline(self._id, mx, to)
        return None if r is None else r.encode("latin-1")

    def write(self, buf, *a):
        if len(a) > 2:
            raise TypeError("function takes at most 4 positional arguments")
        data = _rbuf(buf)
        off, mx = 0, len(data)
        if len(a) == 1:
            mx = _int(a[0])
        elif len(a) == 2:
            off, mx = _int(a[0]), _int(a[1])
        if off < 0 or off > len(data):
            off = len(data)
        data = data[off:] if mx < 0 else data[off:off + mx]
        if not data:
            return 0
        self._live()
        _s_ua_write(self._id, data.decode("latin-1"))
        return len(data)

    def any(self):
        self._live()
        return int(_s_ua_any(self._id))

    def txdone(self):
        self._live()
        return bool(_s_ua_txdone(self._id))

    def flush(self):
        self._live()
        if not _s_ua_flush(self._id):
            raise _MpErrno(110, "ETIMEDOUT")

    def sendbreak(self):
        self._live()
        _uchk(_s_ua_break(self._id))

    def flush_rx(self):
        self._live()
        _s_ua_flush_rx(self._id)

    def overflow(self):
        self._live()
        return int(_s_ua_overflow(self._id))

    def repl(self, enable=_UNSET, /):
        self._live()
        if enable is _UNSET:
            return bool(_s_ua_repl(self._id))
        _s_ua_repl(self._id, 1 if enable else 0)

    def __iter__(self):
        return self

    def __next__(self):
        line = self.readline()
        if not line:
            raise StopIteration
        return line
