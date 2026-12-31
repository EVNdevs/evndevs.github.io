"use strict";var r=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var l=Object.getOwnPropertyNames;var m=Object.prototype.hasOwnProperty;var s=(t,e)=>r(t,"name",{value:e,configurable:!0});var d=(t,e)=>{for(var n in e)r(t,n,{get:e[n],enumerable:!0})},c=(t,e,n,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of l(e))!m.call(t,o)&&o!==n&&r(t,o,{get:()=>e[o],enumerable:!(i=h(e,o))||i.enumerable});return t};var p=t=>c(r({},"__esModule",{value:!0}),t);var g={};d(g,{evnApi:()=>f,evnApiReady:()=>u});module.exports=p(g);var a={module:"The parts of your robot, for your program: motors, sensors, the battery, the light and the button. The program's first line brings in the names that you use.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run_angle(200, 90)  # a quarter turn
wait(500)               # half a second`,entries:{version:{k:"attribute",t:"str",doc:"The version of the board's EVN program, as text.",ex:`import evn

print(evn.version)`},Port:{k:"class",doc:"The motor ports by letter: `Port.A` is motor port 1, `Port.B` 2, `Port.C` 3 and `Port.D` 4. The numbers do the same: `Motor(Port.C)` is `Motor(3)`.",ex:`from evn import Motor, Port

arm = Motor(Port.C)
arm.run_angle(200, 90)
print(arm.angle())  # about 90`},"Port.A":{k:"constant",t:"int",doc:"= 1 motor port 1 (M1)"},"Port.B":{k:"constant",t:"int",doc:"= 2 motor port 2 (M2)"},"Port.C":{k:"constant",t:"int",doc:"= 3 motor port 3 (M3)"},"Port.D":{k:"constant",t:"int",doc:"= 4 motor port 4 (M4)"},Direction:{k:"class",doc:"Which way a motor counts up. On most robots the left wheel's motor is built in the other way round: give that one `Direction.COUNTERCLOCKWISE`, and both wheels drive forward. If the robot drives backwards, give it to the other motor instead.",ex:`from evn import Motor, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)`},"Direction.CLOCKWISE":{k:"constant",t:"int",doc:"= 0 clockwise counts up, seen from the shaft's end (what a motor does by itself)"},"Direction.COUNTERCLOCKWISE":{k:"constant",t:"int",doc:"= 1 the other way counts up: for the motor that is built in the other way round. It flips angle, speed, load, duty and targets"},Stop:{k:"class",doc:"What a motor does when its move ends. Give it as `then=`: `Stop.HOLD` keeps it there, `Stop.BRAKE` brakes it, `Stop.COAST` lets it go.",ex:`from evn import Motor, Stop

arm = Motor(3)
arm.run_angle(200, 90, then=Stop.COAST)`},"Stop.COAST":{k:"constant",t:"int",doc:"= 0 let go: release the motor, and it rolls to a stop"},"Stop.BRAKE":{k:"constant",t:"int",doc:"= 1 brake: it stops sooner and is hard to turn, but does not go back to its place"},"Stop.HOLD":{k:"constant",t:"int",doc:"= 2 stay at the target and push back (what a move does when you say nothing)"},"Stop.NONE":{k:"constant",t:"int",doc:"= 3 no deceleration: reach the target at speed and keep running"},"Stop.COAST_SMART":{k:"constant",t:"int",doc:"= 4 let go, as COAST; the next move by an angle or a distance counts from this move's target while the shaft is still near it, else from where it is"},SpeedUnit:{k:"class",doc:"What a motor or a robot counts its speeds in: `SpeedUnit.DEG_S`, degrees a second (what it does by itself; a robot also mm a second), or `SpeedUnit.PERCENT`, % of its full speed.",ex:`from evn import Motor, SpeedUnit, wait

arm = Motor(3, speed_unit=SpeedUnit.PERCENT)
arm.run(50)  # half of its full speed
wait(1000)
arm.stop()`},"SpeedUnit.DEG_S":{k:"constant",t:"int",doc:"= 0 degrees a second: what a motor counts in when you say nothing (a robot: mm and degrees a second)"},"SpeedUnit.PERCENT":{k:"constant",t:"int",doc:"= 1 percent of `full_speed()`, the no-load speed at the present battery voltage (a DriveBase: of its slower wheel's)"},Control:{k:"class",doc:"The motor's limits and its state, reached as `arm.control`: how fast it may turn, how close to its target counts as done, and when it counts as stalled.",ex:`from evn import Motor

arm = Motor(3)
arm.control.limits(speed=300)  # at most 300 degrees a second
arm.run_angle(500, 360)        # it turns at 300
print("Control limits:", arm.control.limits())`},"Control.scale":{k:"attribute",t:"float",doc:"How many degrees the motor turns for one degree of the arm, from the `gears` that you gave. It is 1 without gears.",ex:`from evn import Motor

arm = Motor(3, gears=[12, 36])
print(arm.control.scale)  # 3.0`},"Control.limits":{k:"method",sig:["limits() -> Tuple[int, Union[int, Tuple[int, int]], int]","limits(speed: Optional[float] = None, acceleration: Union[float, Tuple[float, float], None] = None, torque: Optional[float] = None) -> None"],doc:"With no numbers it gives (speed, acceleration, torque). With names it sets them: the top `speed` in degrees a second, how much the speed may change in each second (`acceleration`), and `torque`, the turning force, in mNm.",u:{speed:"deg/s|%",acceleration:"deg/s^2",torque:"mNm: the turning force"},ex:`from evn import Motor

arm = Motor(3)
arm.control.limits(speed=300, acceleration=600)
print(arm.control.limits())`},"Control.target_tolerances":{k:"method",sig:["target_tolerances() -> Tuple[float, float]","target_tolerances(speed: Optional[float] = None, position: Optional[float] = None) -> None"],doc:"How close to its target a move must end to be done: `position` in degrees, and `speed` in degrees a second. With no numbers it gives both, as (speed, position).",u:{speed:"deg/s|%",position:"deg"},ex:`from evn import Motor

arm = Motor(3)
arm.control.target_tolerances(position=3)
print(arm.control.target_tolerances())`},"Control.stall_tolerances":{k:"method",sig:["stall_tolerances() -> Tuple[float, int]","stall_tolerances(speed: Optional[float] = None, time: Optional[int] = None) -> None"],doc:"When the motor counts as stalled: it pushes as hard as it may, but turns slower than `speed` degrees a second for `time` milliseconds (0 to 10000). Both are 50 at the start. With no numbers it gives the two.",u:{speed:"deg/s|%",time:"ms"},ex:`from evn import Motor

arm = Motor(4)
arm.control.stall_tolerances(speed=20, time=200)
arm.run_until_stalled(100, duty_limit=30)
print(arm.angle())`},"Control.done":{k:"method",sig:["done() -> bool"],doc:"`True` when the last move has ended and the shaft is at its target. It is the same as the motor's own `done()`.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run_angle(200, 90, wait=False)
while not arm.control.done():
    wait(10)
print(arm.angle())  # about 90`},"Control.stalled":{k:"method",sig:["stalled() -> bool"],doc:"`True` while the motor pushes as hard as it may and the shaft still does not turn: something holds it. It is the same as the motor's own `stalled()`.",ex:`from evn import Motor, wait

arm = Motor(4)
arm.run(100)
while not arm.control.stalled():
    wait(10)
arm.stop()`},"Control.thermal":{k:"method",sig:["thermal() -> Tuple[bool, bool, int, int, int, int]","thermal(on: bool, /) -> None"],doc:"You seldom need this: `thermal(True)` protects a motor that is stuck from getting too hot. After about 2 seconds at full push the board pushes less, until it has cooled. Only the CM22-2230 and the Pololu 25D motor have it. With no value it gives six numbers. The first two say: is it on, and does it push less now?",ex:`from evn import Motor

arm = Motor(3)
state = arm.control.thermal()
print("on:", state[0], "pushes less:", state[1])`},"Control.load":{k:"method",sig:["load(*, output: bool = False) -> int"],doc:"How hard something works against the motor now, in mNm (a thousandth of a newton metre). Above 0 it works against a turn that counts up. With `output=True` it is the load on the arm, behind the `gears`. Otherwise it is the same as the motor's own `load()`.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(500)
print(arm.control.load())
arm.stop()`},"Control.state":{k:"method",sig:["state(*, measured: Literal[False] = False) -> Tuple[float, float, float, float, int, bool, bool]","state(*, measured: Literal[True]) -> Tuple[float, float, float, float, int, bool, bool, float]"],doc:"What the motor's controller works with now. First the angle it wants, then the angle and the speed it believes in (degrees, degrees a second), the push it works against (as a change of speed, in degrees a second each second) and the voltage it gives (mV). Then two for experts: is it holding, and is it helping a start.",ex:`from evn import Motor

arm = Motor(3)
wanted, angle, speed, push, mv, hold, start = arm.control.state()
print(wanted, angle)`},Model:{k:"class",doc:"What the board works out about a motor from its voltage and its angle, reached as `arm.model`. You seldom need it: it is for testing how the motor is controlled.",ex:`from evn import Motor

arm = Motor(3)
angle, speed, current, stalled = arm.model.state()
print("Model angle and speed:", angle, speed)`},"Model.state":{k:"method",sig:["state() -> Tuple[float, float, float, bool]"],doc:"What the board works out about the motor now, as four values: the angle in degrees, the speed in degrees a second, the current in mA (a thousandth of an ampere), and `True` when it is stalled. No part measures the current: it is an estimate.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(500)
angle, speed, current, stalled = arm.model.state()
print(speed, current)
arm.stop()`},"Model.settings":{k:"method",sig:["settings() -> Tuple[int, int, int, int, int, int, int, int]","settings(values: Sequence[int], /) -> None"],doc:"You seldom need this: the eight whole numbers behind `model.state()`, for testing. Only the first four can be changed. To say when a motor counts as stalled, use `control.stall_tolerances()`.",ex:`from evn import Motor

arm = Motor(3)
print(arm.model.settings())`},Motor:{k:"class",sig:["Motor(port: int, positive_direction: int = Direction.CLOCKWISE, gears: _Gears = None, reset_angle: bool = True, profile: Optional[float] = None, speed_unit: int = SpeedUnit.DEG_S, *, model: Optional[str] = None)"],doc:"An EV3/NXT motor, or another that EVN knows, on motor port 1 to 4. Angles are in degrees (360 is one turn), speeds in degrees a second.",ex:`from evn import Motor

arm = Motor(3)
arm.run_angle(200, 90)  # a quarter turn
print(arm.angle())`,init:"`positive_direction`: which way counts up. `gears=[12, 36]`: the teeth from the motor to the arm, and every angle and speed is then the arm's. `reset_angle=False` goes on from the old count; without it the angle starts at 0. `model`: the motor's name, when it is not the one the board was set to.",u:{profile:"deg: how close to its target counts as done"}},"Motor.control":{k:"attribute",t:"Control",doc:"The motor's limits: its top speed, how fast it speeds up, and how close to its target counts as done.",ex:`from evn import Motor

arm = Motor(3)
arm.control.limits(speed=300)  # never faster than 300 degrees a second`},"Motor.model":{k:"attribute",t:"Model",doc:"What the board works out about this motor from its voltage and its angle. You seldom need it: `angle()`, `speed()` and `load()` tell you more.",ex:`from evn import Motor

arm = Motor(3)
arm.run_angle(200, 90)
print(arm.model.state())`},"Motor.angle":{k:"method",sig:["angle() -> int"],doc:"How far the shaft has turned, in whole degrees. 360 is one turn, and it goes on counting after that. It is 0 where the program made the motor, or where you called `reset_angle()`.",ex:`from evn import Motor

arm = Motor(3)
arm.run_angle(200, 90)
print(arm.angle())  # about 90`},"Motor.reset_angle":{k:"method",sig:["reset_angle(angle: Optional[float] = None, /) -> None"],doc:"Make the place where the shaft is now read 0, or the `angle` you give, in degrees. The motor does not move.",u:{angle:"deg"},ex:`from evn import Motor

arm = Motor(3)
arm.reset_angle()
print(arm.angle())  # 0`},"Motor.speed":{k:"method",sig:["speed() -> int"],doc:"How fast the shaft turns now, in degrees a second: 360 is one turn a second. Below 0 it turns the other way.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(500)
print(arm.speed())  # about 200
arm.stop()`},"Motor.load":{k:"method",sig:["load(*, output: bool = False) -> int"],doc:"How hard something works against the motor now, in mNm (a thousandth of a newton metre). Above 0 it works against a turn that counts up.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(500)
print(arm.load())
arm.stop()`},"Motor.stalled":{k:"method",sig:["stalled() -> bool"],doc:"`True` while the motor pushes as hard as it may and the shaft still does not turn: something holds it.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(500)
if arm.stalled():
    print("something is in the way")
arm.stop()`},"Motor.done":{k:"method",sig:["done() -> bool"],doc:"`True` when the last move has ended. Ask it after a move with `wait=False`, which lets the program go on meanwhile.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run_angle(200, 90, wait=False)
while not arm.done():
    wait(10)`},"Motor.stop":{k:"method",sig:["stop() -> None"],doc:"Let the motor go. It rolls to a stop, and then you can turn it by hand.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(1000)
arm.stop()`},"Motor.brake":{k:"method",sig:["brake() -> None"],doc:"Stop by braking. The motor stops sooner than with `stop()` and is hard to turn, but it does not go back to its place when something pushes it.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(1000)
arm.brake()
wait(3000)  # try to turn it`},"Motor.hold":{k:"method",sig:["hold() -> None"],doc:"Stop and hold this angle: when something pushes the shaft, the motor pushes back. It lets go at `stop()` or at the program's end.",ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(1000)
arm.hold()
wait(3000)  # try to turn it`},"Motor.run":{k:"method",sig:["run(speed: float, /) -> None"],doc:"Turn at `speed` degrees a second until the next command: 360 is one turn a second. The program goes on at once. A speed below 0 turns the other way.",u:{speed:"deg/s|%"},ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(1000)
arm.stop()`},"Motor.dc":{k:"method",sig:["dc(duty: float, /) -> None"],doc:"Push the motor with `duty` % of its full power, from -100 to 100, until the next command. It holds no speed: a load slows it down.",u:{duty:"%: of full power"},ex:`from evn import Motor, wait

arm = Motor(3)
arm.dc(50)
wait(1000)
arm.stop()`},"Motor.run_time":{k:"method",sig:["run_time(speed: float, time: float, then: _Then = Stop.HOLD, wait: bool = True) -> None"],doc:"Turn at `speed` degrees a second for `time` milliseconds, then stop and hold: 1000 is one second.",u:{speed:"deg/s|%",time:"ms: 1000 ms is 1 second"},ex:`from evn import Motor

arm = Motor(3)
arm.run_time(200, 1000)  # for one second`},"Motor.run_angle":{k:"method",sig:["run_angle(speed: float, rotation_angle: float, then: _Then = Stop.HOLD, wait: bool = True) -> None"],doc:"Turn by `rotation_angle` degrees at `speed` degrees a second, then stop and hold there: 360 is one turn. An angle below 0 turns the other way. With `wait=False` the program goes on at once.",u:{speed:"deg/s|%",rotation_angle:"deg: how far to turn: 360 is one turn"},ex:`from evn import Motor

arm = Motor(3)
arm.run_angle(200, 90)   # a quarter turn
arm.run_angle(200, -90)  # and back`},"Motor.run_target":{k:"method",sig:["run_target(speed: float, target_angle: float, then: _Then = Stop.HOLD, wait: bool = True) -> None"],doc:"Turn until `angle()` reads `target_angle` degrees, then stop and hold there. `speed` is in degrees a second; the target decides which way it turns.",u:{speed:"deg/s|%",target_angle:"deg: where to stop, on the count angle() gives"},ex:`from evn import Motor

arm = Motor(3)
arm.run_target(200, 90)  # to 90 degrees
arm.run_target(200, 0)   # back to where it started`},"Motor.run_until_stalled":{k:"method",sig:["run_until_stalled(speed: float, then: _Then = Stop.COAST, duty_limit: Optional[float] = None) -> int"],doc:"Turn at `speed` degrees a second until something stops the shaft, then let go, and give the angle reached, in degrees. `duty_limit` is how hard it pushes, in % of full power. With nothing in the way it goes on turning.",u:{speed:"deg/s|%",duty_limit:"%: of full power: how hard it pushes"},ex:`from evn import Motor

claw = Motor(4)
# until the claw closes on something
closed = claw.run_until_stalled(200, duty_limit=30)
print(closed)`},"Motor.track_target":{k:"method",sig:["track_target(target_angle: float, /) -> None"],doc:"Go to `target_angle` degrees as fast as it can, and let the program go on at once. Call it again and again to follow a target that moves.",u:{target_angle:"deg"},ex:`from evn import Motor, wait

arm = Motor(3)
for angle in range(0, 90, 2):
    arm.track_target(angle)
    wait(10)`},"Motor.speed_unit":{k:"method",sig:["speed_unit() -> int","speed_unit(unit: int, /) -> None"],doc:"Choose how you give and read this motor's speeds: `SpeedUnit.DEG_S` is degrees a second, `SpeedUnit.PERCENT` is % of its full speed. With no value it gives the choice now, as a number: 0 for degrees a second, 1 for %.",ex:`from evn import Motor, SpeedUnit, wait

arm = Motor(3)
arm.speed_unit(SpeedUnit.PERCENT)
arm.run(30)  # 30 % of its full speed
wait(1000)
arm.stop()`},"Motor.full_speed":{k:"method",sig:["full_speed() -> int","full_speed(deg_s: float, /) -> None"],doc:"The fastest the motor can turn with nothing on it, in degrees a second, with the battery as it is now.",u:{deg_s:"deg/s"},ex:`from evn import Motor

arm = Motor(3)
print(arm.full_speed())`},"Motor.calibrate":{k:"method",sig:["calibrate() -> Tuple[int, int, int, int]","calibrate(wait: bool = True) -> Optional[Tuple[int, int, int, int]]"],doc:"Let the board measure this motor. It takes about 13 seconds, and the shaft turns up to a turn and a half each way, so it must be free to turn. The board keeps the result for this motor port: do it once for each port, and again when you put another motor on it.",ex:`from evn import Motor

arm = Motor(3)
arm.calibrate()`},"Motor.settings":{k:"method",sig:["settings() -> Tuple[int, int]","settings(max_voltage: Optional[float] = None, *, stall_timeout: Optional[float] = None) -> None"],doc:"With no numbers: how hard the motor may push (`max_voltage`, in mV) and how long a blocked move waits before the program goes on (`stall_timeout`, in ms). With names it sets them.",u:{max_voltage:"mV: 1000 mV is 1 volt",stall_timeout:"ms"},ex:`from evn import Motor

arm = Motor(3)
arm.settings(max_voltage=5000)  # a gentler motor
print(arm.settings())`},"Motor.close":{k:"method",sig:["close() -> None"],doc:"Let go of the motor and free its port, so that another `Motor` can use the port. After that this one takes no more commands.",ex:`from evn import Motor

arm = Motor(3)
arm.run_angle(200, 90)
arm.close()`},DriveBase:{k:"class",sig:['DriveBase(left_motor: Motor, right_motor: Motor, wheel_diameter: Union[None, float, Tuple[float, float]] = None, axle_track: Optional[float] = None, *, imu: Optional[int] = None, compass: Optional[int] = None, declination: Optional[float] = None, pose: Optional["Pose"] = None, speed_unit: int = SpeedUnit.DEG_S)'],doc:"Two motors that drive the robot together. `wheel_diameter` is how wide a wheel is, `axle_track` the distance between the two wheels, both in mm. Then it drives in mm and turns in degrees.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.straight(200)
robot.turn(90)`,u:{wheel_diameter:"mm: across one wheel",axle_track:"mm: between the two wheels, middle to middle",declination:"deg"}},"DriveBase.pose":{k:"attribute",t:'Optional["Pose"]',doc:"Where the robot believes it is on the floor (a `Pose`: its place and which way it faces). It is `None` for a robot made without `imu=`, `compass=` or `pose=`.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
print(robot.pose)  # None: this one has no IMU`},"DriveBase.straight":{k:"method",sig:["straight(distance: float, then: int = Stop.HOLD, wait: bool = True, *, until: Optional[Tuple[Any, ...]] = None) -> Optional[bool]"],doc:"Drive straight for `distance` mm, then stop and hold: 100 mm is 10 cm. A distance below 0 drives backwards. With `wait=False` the program goes on at once.",u:{distance:"mm: below 0: backwards, with until at most this far"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.straight(200)   # 20 cm forward
robot.straight(-200)  # and back`},"DriveBase.turn":{k:"method",sig:["turn(angle: float, then: int = Stop.HOLD, wait: bool = True) -> None"],doc:"Turn on the spot by `angle` degrees, then stop and hold: 90 is a square corner. Above 0 it turns to the right, below 0 to the left.",u:{angle:"deg: above 0: to the right"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.turn(90)   # to the right
robot.turn(-90)  # and back`},"DriveBase.curve":{k:"method",sig:["curve(radius: float, angle: float, then: int = Stop.HOLD, wait: bool = True) -> None"],doc:"Drive part of a circle: `radius` is the circle's, in mm, and `angle` how much of it, in degrees. An angle below 0 curves to the left; a radius below 0 drives backwards.",u:{radius:"mm: of the circle it drives on",angle:"deg: how much of the circle: 360 is all of it"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.curve(150, 90)  # a quarter of a circle, to the right`},"DriveBase.arc":{k:"method",sig:["arc(radius: float, distance: Optional[float] = None, angle: Optional[float] = None, then: int = Stop.HOLD, wait: bool = True) -> None"],doc:"Drive along a circle of `radius` mm: to the right, or to the left with a radius below 0. Say how far in one of two ways: `distance` in mm along the circle, or `angle` in degrees.",u:{radius:"mm: of the circle it drives on",distance:"mm",angle:"deg: how much of the circle: 360 is all of it"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.arc(150, angle=90)  # a quarter of a circle, to the right`},"DriveBase.drive":{k:"method",sig:["drive(speed: float, turn_rate: float) -> None","drive(speed: float, *, steering: float) -> None"],doc:"Drive at `speed` mm a second and turn at `turn_rate` degrees a second (above 0: to the right), until the next command. The program goes on at once, so a loop can call it again and again to steer.",u:{speed:"mm/s|%",turn_rate:"deg/s|%: above 0: to the right",steering:"%: 0 straight, 100 spins, above 0 to the right"},ex:`from evn import Motor, DriveBase, Direction, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.drive(100, 0)  # straight on, 10 cm a second
wait(1000)
robot.stop()`},"DriveBase.stop":{k:"method",sig:["stop() -> None"],doc:"Let both wheels go. The robot rolls to a stop.",ex:`from evn import Motor, DriveBase, Direction, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.drive(100, 0)
wait(1000)
robot.stop()`},"DriveBase.brake":{k:"method",sig:["brake() -> None"],doc:"Stop by braking both wheels. The robot stops sooner than with `stop()`, but it does not go back when something pushes it.",ex:`from evn import Motor, DriveBase, Direction, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.drive(100, 0)
wait(1000)
robot.brake()
wait(3000)  # try to push it`},"DriveBase.hold":{k:"method",sig:["hold() -> None"],doc:"Stop here and hold this place: when something pushes the robot, its wheels push back.",ex:`from evn import Motor, DriveBase, Direction, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.drive(100, 0)
wait(1000)
robot.hold()
wait(3000)  # try to push it`},"DriveBase.distance":{k:"method",sig:["distance() -> int"],doc:"How far the robot has driven since the program made it or called `reset()`, in mm. Driving backwards counts down. The wheels count it, so a wheel that slips counts too.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.straight(200)
print(robot.distance())  # about 200`},"DriveBase.angle":{k:"method",sig:["angle() -> int"],doc:"How far the robot has turned since the program made it or called `reset()`, in degrees: above 0 is to the right. The wheels count it, so a wheel that slips counts too.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.turn(90)
print(robot.angle())  # about 90`},"DriveBase.state":{k:"method",sig:["state() -> Tuple[float, float, float, float]"],doc:"Four numbers at once: the distance in mm, the speed in mm a second, the angle in degrees and the turn rate in degrees a second.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
distance, speed, angle, turn_rate = robot.state()
print(distance, angle)`},"DriveBase.reset":{k:"method",sig:["reset(distance: float = 0, angle: float = 0) -> None"],doc:"Make `distance()` and `angle()` count from 0 again, or from the numbers you give (mm and degrees). The robot does not move.",u:{distance:"mm",angle:"deg"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.straight(100)
robot.reset()
print(robot.distance())  # 0`},"DriveBase.done":{k:"method",sig:["done() -> bool"],doc:"`True` when the last move has ended. Ask it after a move with `wait=False`. After `drive()` it stays `False`: that has no end of its own.",ex:`from evn import Motor, DriveBase, Direction, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.straight(200, wait=False)
while not robot.done():
    wait(10)`},"DriveBase.stalled":{k:"method",sig:["stalled() -> bool"],doc:"`True` while a wheel pushes as hard as it may and still does not turn: the robot is against something.",ex:`from evn import Motor, DriveBase, Direction, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.drive(100, 0)
wait(1000)
if robot.stalled():
    print("against a wall")
robot.stop()`},"DriveBase.use_gyro":{k:"method",sig:["use_gyro() -> bool","use_gyro(use_gyro: bool, *, wait: bool = True, timeout: int = 35000) -> None"],doc:"With `True` the motion sensor helps to steer: the robot corrects its way when a wheel slips. The robot needs `imu=`, the sensor's port, and must stand still until the sensor is ready: the program waits for that. With `False` only the wheels count. With no value it says which of the two it is.",u:{timeout:"ms"},ex:`from evn import Motor, DriveBase, Direction, IMU

imu = IMU(8)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
robot.use_gyro(True)
robot.straight(500)`},"DriveBase.follower":{k:"method",sig:["follower() -> Tuple[float, float, float, int, int, int, int, float, float, int]","follower(*, b: Optional[float] = None, zeta: Optional[float] = None, k_min: Optional[float] = None, correction_speed: Optional[float] = None, correction_rate: Optional[float] = None, trim_limit: Optional[float] = None, trim_slew: Optional[float] = None, position_tolerance: Optional[float] = None, heading_tolerance: Optional[float] = None, settle_time: Optional[float] = None) -> None"],doc:"You seldom need this: how `use_gyro(True)` corrects the robot's way. With no numbers it gives all ten settings, with names it sets them. `correction_speed` (mm a second) and `correction_rate` (degrees a second) are the most it may add; `position_tolerance` (mm) and `heading_tolerance` (degrees) say how close is close enough.",u:{correction_speed:"mm/s|%",correction_rate:"deg/s|%",trim_limit:"deg",trim_slew:"deg/s|%",position_tolerance:"mm",heading_tolerance:"deg",settle_time:"ms"},ex:`from evn import Motor, DriveBase, Direction, IMU

imu = IMU(8)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
robot.use_gyro(True)
robot.follower(correction_speed=100, position_tolerance=2)
robot.straight(500)
print(robot.follower())`},"DriveBase.pose_error":{k:"method",sig:["pose_error() -> Tuple[float, float, float, bool, float, float]"],doc:"How far the robot is from where it should be, while `use_gyro(True)` steers it: how far that place is ahead (mm) and to the left (mm), and how far to turn to the right (degrees). Then `True` when that is near enough, and by how much it corrects each wheel (degrees).",ex:`from evn import Motor, DriveBase, Direction, IMU

imu = IMU(8)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
robot.use_gyro(True)
robot.straight(500)
print(robot.pose_error())`},"DriveBase.settings":{k:"method",sig:["settings() -> Tuple[int, Union[int, Tuple[int, int]], int, Union[int, Tuple[int, int]]]","settings(straight_speed: Optional[float] = None, straight_acceleration: Union[None, float, Tuple[float, float]] = None, turn_rate: Optional[float] = None, turn_acceleration: Union[None, float, Tuple[float, float]] = None) -> None"],doc:"How fast its moves are. With no numbers it gives the four settings, with names it sets them: `straight_speed` in mm a second, `turn_rate` in degrees a second, and for each how much it may change in a second (`straight_acceleration`, `turn_acceleration`).",u:{straight_speed:"mm/s|%",straight_acceleration:"mm/s^2",turn_rate:"deg/s|%",turn_acceleration:"deg/s^2"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.settings(straight_speed=150, turn_rate=90)
robot.straight(200)`},"DriveBase.speed_unit":{k:"method",sig:["speed_unit() -> int","speed_unit(unit: int, /) -> None"],doc:"Choose how you give and read this robot's speeds: `SpeedUnit.DEG_S` is mm a second and degrees a second, `SpeedUnit.PERCENT` is % of its full speed. With no value it gives the choice now, as a number: 0 or, for %, 1.",ex:`from evn import Motor, DriveBase, Direction, SpeedUnit, wait

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.speed_unit(SpeedUnit.PERCENT)
robot.drive(30, 0)  # 30 % of its full speed, straight on
wait(1000)
robot.stop()`},"DriveBase.calibrate":{k:"method",sig:["calibrate(distance: Optional[float] = None, turns: int = 2, *, store: bool = True) -> Dict[str, Any]"],doc:"Let the robot measure its own `axle_track` and the difference between its wheels, and keep them on the board. It needs `imu=` and room to turn, and ahead a little more than `distance` (800 mm if you say nothing, up to 3000). It makes `turns` full turns each way (1 to 10), then drives that far out and back.",u:{distance:"mm: one way: it drives out and back"},ex:`from evn import Motor, DriveBase, Direction, IMU

imu = IMU(8)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
found = robot.calibrate()
print(found["axle_track"])`},"DriveBase.calibrate_distance":{k:"method",sig:["calibrate_distance(distance: float, /, *, store: bool = True) -> Dict[str, Any]"],doc:"Tell the robot how far it really drove since `reset()`: `distance` is in mm, as you measured it on the floor, at least 300. It corrects its wheel diameter by that. The board keeps it, but not with `store=False`. Drive one straight, let it stop, then measure.",u:{distance:"mm: measured on the floor"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.reset()
robot.straight(500)
found = robot.calibrate_distance(495, store=False)  # your tape's mm
print(found["wheel_diameter"])`},"DriveBase.square_up":{k:"method",sig:["square_up(duty: float = 40, *, distance: float = 200) -> bool"],doc:"Drive into a wall until both wheels stand against it: the robot is then square to the wall. `duty` is how hard it pushes, 1 to 100 % (below 0: backwards), `distance` how far it looks for the wall, 10 to 2000 mm. It gives `True` when both wheels stand there, else `False`.",u:{duty:"%: of full power",distance:"mm: at most this far"},ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
if robot.square_up(30, distance=300):
    print("square to the wall")
else:
    print("no wall")`},"DriveBase.store":{k:"method",sig:["store() -> Dict[str, Any]"],doc:"Keep this robot on the board, also when the power is off: its two motors, its motion sensor's port and its sizes. Later programs get it back with `DriveBase.stored()`. The board keeps one robot, the last one. Nothing moves, but both wheels are let go.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.store()`},"DriveBase.stored":{k:"method",sig:["stored() -> DriveBase"],doc:"The robot that the board keeps, ready to drive: you type no ports and no sizes. `store()` or `calibrate()` put it there. With nothing stored the program stops with an error.",ex:`from evn import DriveBase

robot = DriveBase.stored()
robot.straight(200)
robot.turn(90)`},"DriveBase.calibration":{k:"method",sig:["calibration() -> Dict[str, Any]"],doc:'What the board keeps about the sizes of this robot, each with its name: `"wheel_diameter"` (left and right) and `"axle_track"` in mm, and whether they are `"stored"`. The sizes are `None` when it keeps none for these two motors.',ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
kept = robot.calibration()
print(kept["wheel_diameter"], kept["axle_track"])`},"DriveBase.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Make the board forget the sizes that it keeps for these two motors. This robot goes on with the ones it has. It gives `True` when they are gone, and `False` while a motor still drives: stop it, then call `calibration()`.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
print(robot.clear_calibration())`},"DriveBase.close":{k:"method",sig:["close() -> None"],doc:"Let both wheels go and free their two motors, so that a new `DriveBase` can use them. The motors themselves stay open. A `Pose` that the robot made for itself is closed too.",ex:`from evn import Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.straight(200)
robot.close()
left.run_angle(200, 90)  # the motors still work`},PID:{k:"class",sig:["PID(kp: float, ki: float = 0, kd: float = 0, *, filter: float = 20, limits: Union[None, bool, float, Tuple[float, float]] = None, integral_limit: Union[None, bool, float] = None, dt_max: float = 200)"],doc:"Works out how hard to steer, from how far off you are. `kp` answers the error now, `ki` one that stays, `kd` how fast it changes. It moves nothing itself: you give its answer to a motor or to `drive()`.",ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
answer = pid.update(50, 30, dt=10)  # want 50, have 30
print(answer)`,u:{filter:"ms",dt_max:"ms"}},"PID.p":{k:"attribute",t:"float",doc:"The part of the last answer that `kp` made: it answers the error now.",ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
pid.update(50, 30, dt=10)
print(pid.p)  # 2 * (50 - 30) = 40`},"PID.i":{k:"attribute",t:"float",doc:"The part of the answer that `ki` made: it grows for as long as an error stays.",ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
pid.update(50, 30, dt=10)
pid.update(50, 30, dt=10)
print(pid.i)`},"PID.d":{k:"attribute",t:"float",doc:"The part of the last answer that `kd` made: it answers how fast the measurement changes, and slows the robot before it goes too far.",ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
pid.update(50, 30, dt=10)
pid.update(50, 32, dt=10)
print(pid.d)  # below 0: it holds back`},"PID.output":{k:"attribute",t:"float",doc:"The last answer of `update()`, kept inside the limits.",ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
pid.update(50, 30, dt=10)
print(pid.output)`},"PID.error":{k:"attribute",t:"float",doc:"How far off the last step was: what you wanted, less what you measured. It is in the unit of your measurement.",ex:`from evn import PID

pid = PID(kp=2)
pid.update(50, 30, dt=10)  # want 50, have 30
print(pid.error)  # 20.0`},"PID.saturated":{k:"attribute",t:"bool",doc:"`True` when the last answer was cut off at a limit: the error asked for more.",ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
pid.update(500, 0, dt=10)
print(pid.saturated)  # True`},"PID.restarted":{k:"attribute",t:"bool",doc:"`True` when the last step came too late, more than `dt_max` after the one before it (200 ms unless you set it). The `PID` then began afresh: the `kd` part is 0 for that step, and the `ki` part stays.",ex:`from evn import PID, wait

pid = PID(kp=2, ki=0.5, kd=0.1)
pid.update(50, 30)
wait(300)  # longer than 200 ms
pid.update(50, 30)
print(pid.restarted)  # True`},"PID.update":{k:"method",sig:["update(setpoint: float, measurement: float, dt: Optional[float] = None) -> float"],doc:"One step: give what you want (`setpoint`) and what you measured. It gives back how much to steer, kept inside `limits` when you gave them. `dt` is the time since the last step in ms; without it the board measures that.",u:{dt:"ms"},ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
answer = pid.update(50, 30, dt=10)  # want 50, have 30
print(answer)`},"PID.reset":{k:"method",sig:["reset() -> None"],doc:"Forget the earlier steps, before a new try. `kp`, `ki` and `kd` stay.",ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
pid.update(50, 30, dt=10)
pid.reset()
print(pid.i)`},"PID.settings":{k:"method",sig:["settings() -> Tuple[float, float, float, float, Optional[Tuple[float, float]], Optional[float], float]","settings(kp: Optional[float] = None, ki: Optional[float] = None, kd: Optional[float] = None, *, filter: Optional[float] = None, limits: Union[None, bool, float, Tuple[float, float]] = None, integral_limit: Union[None, bool, float] = None, dt_max: Optional[float] = None) -> None"],doc:"With no numbers it gives what the `PID` works with: `kp`, `ki`, `kd`, `filter` (ms), `limits`, `integral_limit` and `dt_max` (ms). With names it changes those, also while the robot drives. `limits=False` takes the limits away.",u:{filter:"ms",dt_max:"ms"},ex:`from evn import PID

pid = PID(kp=2, ki=0.5, kd=0.1, limits=100)
pid.settings(kp=3)
print(pid.settings())`},ADRC:{k:"class",sig:["ADRC(b0: float, wc: float, *, order: int = 1, wo: Optional[float] = None, limits: Union[None, bool, float, Tuple[float, float]] = None, dt_max: float = 200)"],doc:"Works out how hard to steer, as `PID` does, but it also estimates what pushes the robot off (friction, a slope, a hand) and works against it. It moves nothing itself: you give its answer to a motor or to `drive()`.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
answer = hold.update(0, 5, dt=10)  # want 0, have 5
print(answer)`,u:{wc:"rad/s",wo:"rad/s",dt_max:"ms"}},"ADRC.estimate":{k:"attribute",t:"float",doc:"What it takes the measurement to be, with the noise smoothed out.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
hold.update(0, 5, dt=10)
print(hold.estimate)`},"ADRC.rate":{k:"attribute",t:"float",doc:"How fast it takes the measurement to change, in your measurement's unit for each second. Only an `ADRC` made with `order=2` estimates this; with `order=1` it is 0.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, order=2, limits=100)
hold.update(0, 5, dt=10)
hold.update(0, 6, dt=10)
print(hold.rate)`},"ADRC.disturbance":{k:"attribute",t:"float",doc:"What it estimates as pushing against it: 0 when nothing does.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
hold.update(0, 5, dt=10)
print(hold.disturbance)`},"ADRC.output":{k:"attribute",t:"float",doc:"The last answer of `update()`, kept inside the limits.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
hold.update(0, 5, dt=10)
print(hold.output)`},"ADRC.error":{k:"attribute",t:"float",doc:"How far off the last step was: what you wanted, less what you measured. It is in the unit of your measurement.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
hold.update(0, 5, dt=10)  # want 0, have 5
print(hold.error)  # -5.0`},"ADRC.saturated":{k:"attribute",t:"bool",doc:"`True` when the last answer was cut off at a limit: it would have steered harder.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
hold.update(0, 500, dt=10)
print(hold.saturated)  # True`},"ADRC.restarted":{k:"attribute",t:"bool",doc:"`True` when the last step came too late, more than `dt_max` after the one before it (200 ms unless you set it). The `ADRC` then began afresh from the new measurement, but kept what it estimated as pushing against it.",ex:`from evn import ADRC, wait

hold = ADRC(b0=1, wc=6, limits=100)
hold.update(0, 5)
wait(300)  # longer than 200 ms
hold.update(0, 5)
print(hold.restarted)  # True`},"ADRC.update":{k:"method",sig:["update(setpoint: float, measurement: float, dt: Optional[float] = None) -> float"],doc:"One step: give what you want (`setpoint`) and what you measured. It gives back how much to steer, kept inside `limits` when you gave them. `dt` is the time since the last step in ms; without it the board measures that.",u:{dt:"ms"},ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
print(hold.update(0, 5, dt=10))`},"ADRC.reset":{k:"method",sig:["reset() -> None"],doc:"Forget the earlier steps, before a new try. What it estimated as pushing against it goes back to 0; `b0`, `wc` and the limits stay.",ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
hold.update(0, 5, dt=10)
hold.reset()
print(hold.disturbance)  # 0.0`},"ADRC.settings":{k:"method",sig:["settings() -> Tuple[float, float, float, int, Optional[Tuple[float, float]], float]","settings(b0: Optional[float] = None, wc: Optional[float] = None, wo: Optional[float] = None, *, limits: Union[None, bool, float, Tuple[float, float]] = None, dt_max: Optional[float] = None) -> None"],doc:"With no numbers it gives what the `ADRC` works with: `b0`, `wc`, `wo`, `order`, `limits` and `dt_max` (ms). `wc` and `wo` say how fast it answers and how fast it estimates, in radians a second. With names it changes those, all but `order`. `limits=False` takes the limits away.",u:{wc:"rad/s",wo:"rad/s",dt_max:"ms"},ex:`from evn import ADRC

hold = ADRC(b0=1, wc=6, limits=100)
hold.settings(wc=8)
print(hold.settings())`},battery:{k:"class",doc:"The battery: its voltage, and whether it is nearly empty.",ex:`import evn

print(evn.battery.voltage())`},"battery.voltage":{k:"method",sig:["voltage() -> int"],doc:"The battery's voltage in mV: 7400 is 7.4 V. It is 0 when the board cannot measure it. With no battery in, the number means nothing.",ex:`import evn

print(evn.battery.voltage() / 1000, "V")`},"battery.cells":{k:"method",sig:["cells() -> Optional[Tuple[int, int]]"],doc:"The voltages of the battery's two cells, in mV, or `None` when the board cannot measure them. They should be nearly the same.",ex:`import evn

cells = evn.battery.cells()
if cells is not None:
    print("difference:", abs(cells[0] - cells[1]), "mV")`},"battery.age":{k:"method",sig:["age() -> Optional[int]"],doc:"How old the last measurement of the battery is, in milliseconds, or `None` when the board cannot measure it.",ex:`import evn

print(evn.battery.age())`},"battery.present":{k:"method",sig:["present() -> bool"],doc:"`True` when the board can measure the battery. It does not promise that a battery is in: on the USB cable alone it can be `True` too. `voltage()` tells you more.",ex:`import evn

if evn.battery.present():
    print(evn.battery.voltage(), "mV")`},"battery.low":{k:"method",sig:["low(threshold: float = 6600) -> bool"],doc:"`True` when the battery is nearly empty: charge it. That is below 6600 mV, or below the `threshold` you give. Below 6600 mV the board warns too: its light flashes three times every 2 seconds, unless a program has used `evn.led` since the board started.",u:{threshold:"mV: 1000 mV is 1 volt"},ex:`import evn

if evn.battery.low():
    print("charge the battery")`},button:{k:"class",doc:"The button on the board. A press stops the program; `set_stop_button(None)` gives it to your program instead.",ex:`import evn

print(evn.button.pressed())`},"button.pressed":{k:"method",sig:["pressed() -> bool"],doc:"`True` while the button on the board is pressed. A press also stops the program: call `evn.set_stop_button(None)` first if your program is to use it.",ex:`import evn

evn.set_stop_button(None)
if evn.button.pressed():
    print("pressed")`},led:{k:"class",doc:"The light on the board. It blinks by itself until a program uses it.",ex:`import evn

evn.led.on()
evn.wait(1000)
evn.led.off()`},"led.on":{k:"method",sig:["on() -> None"],doc:"Switch the board's light on.",ex:`import evn

evn.led.on()
evn.wait(1000)`},"led.off":{k:"method",sig:["off() -> None"],doc:"Switch the board's light off.",ex:`import evn

evn.led.on()
evn.wait(1000)
evn.led.off()`},"led.toggle":{k:"method",sig:["toggle() -> None"],doc:"Switch the board's light on when it is off, and off when it is on.",ex:`import evn
from evn import wait

for i in range(10):
    evn.led.toggle()
    wait(200)`},"led.set":{k:"method",sig:["set(value: object, /) -> None"],doc:"Switch the board's light on with `True` and off with `False`.",ex:`import evn

evn.led.set(evn.battery.low())  # on when the battery is nearly empty`},Servo:{k:"class",sig:["Servo(port: int, profile: Optional[str] = None, reverse: bool = False, *, range: Optional[int] = None, min_us: Optional[int] = None, max_us: Optional[int] = None, start: Optional[float] = None, max_dps: Optional[float] = None)"],doc:"A servo on servo port 1 to 4: it turns to the angle you name, in degrees, and stays there. The kit's servo takes 0 to 270, and goes to its middle, 135, as soon as the program makes it.",ex:`from evn import Servo

claw = Servo(1)
claw.angle(90)`,u:{range:"deg",min_us:"us",max_us:"us",start:"deg",max_dps:"deg/s"}},"Servo.pulse":{k:"method",sig:["pulse() -> int","pulse(us: int, /) -> None"],doc:"How long the signal is that tells the servo where to go, in microseconds (\xB5s, a millionth of a second). The kit's servo takes 600 to 2400: do not go outside that. With no number it gives the one in use.",u:{us:"us"},ex:`from evn import Servo

claw = Servo(1)
claw.pulse(1500)  # about the middle
print(claw.pulse())`},"Servo.angle":{k:"method",sig:["angle() -> float","angle(degrees: float, reverse: bool = False, /) -> None"],doc:"With a number: send the servo to that angle at once, in degrees. With none: the angle it was sent to. The servo itself measures nothing.",ex:`from evn import Servo, wait

claw = Servo(1)
claw.angle(90)
wait(500)  # time to get there
print(claw.angle())`,u:{degrees:"deg"}},"Servo.move":{k:"method",sig:["move(angle: float, speed: Optional[float] = None, wait: bool = True) -> None"],doc:"Turn to `angle` degrees at `speed` degrees a second. The program waits until it is there; with `wait=False` it goes on at once.",u:{angle:"deg",speed:"deg/s"},ex:`from evn import Servo

claw = Servo(1)
claw.move(90, 60)  # slowly`},"Servo.done":{k:"method",sig:["done() -> bool"],doc:"`True` when the last `move()` has ended. Ask it after a move with `wait=False`. The servo itself measures nothing: when something blocks it, `done()` still becomes `True`.",ex:`from evn import Servo, wait

claw = Servo(1)
claw.move(90, 60, wait=False)
while not claw.done():
    wait(10)
print(claw.angle())  # 90.0`},"Servo.duty":{k:"method",sig:["duty() -> float","duty(percent: float, /) -> None"],doc:'How fast a servo that turns round and round goes, from -100 to 100 %: 0 stops it, and below 0 it turns the other way. It is for a `Servo` made with `"geekservo_cr"`; the kit\'s servo goes to an angle instead. With no number it gives the one in use.',u:{percent:"%"},ex:`from evn import Servo, wait

spinner = Servo(1, "geekservo_cr")
spinner.duty(50)
wait(1000)
spinner.duty(0)`},"Servo.stop":{k:"method",sig:["stop() -> None"],doc:"Stop a `move()` on its way: the servo stays where it is and holds. A servo that turns round and round stops turning.",ex:`from evn import Servo, wait

claw = Servo(1)
claw.move(270, 60, wait=False)
wait(1000)
claw.stop()
print(claw.angle())`},"Servo.profile":{k:"method",sig:["profile() -> Tuple[str, int, int, int, float, float, bool]"],doc:"What the board knows about this servo, as seven values: its name, how far it turns (degrees), its shortest and longest signal (microseconds), the angle it starts at (degrees), its top speed (degrees a second), and `True` when it is reversed.",ex:`from evn import Servo

claw = Servo(1)
print(claw.profile())`},"Servo.set_range":{k:"method",sig:["set_range(min_us: int, max_us: int, /) -> None"],doc:"The shortest and the longest signal this servo takes, in microseconds (\xB5s): they are the two ends of its turn.",u:{min_us:"us",max_us:"us"},ex:`from evn import Servo

claw = Servo(1)
claw.set_range(600, 2400)
claw.angle(90)`},"Servo.enable":{k:"method",sig:["enable() -> None"],doc:"Switch the servo's signal on again after `disable()`. The servo goes at once, at full speed, to the angle that you last sent, and holds it.",ex:`from evn import Servo, wait

claw = Servo(1)
claw.move(90)
claw.disable()  # now you can turn it by hand
wait(2000)
claw.enable()`},"Servo.disable":{k:"method",sig:["disable() -> None"],doc:"Switch the servo's signal off: it holds nothing, and you can turn it by hand. It stays off, whatever angle you send, until `enable()`.",ex:`from evn import Servo, wait

claw = Servo(1)
claw.move(90)
claw.disable()  # now you can turn it by hand
wait(2000)
claw.enable()`},"Servo.close":{k:"method",sig:["close() -> None"],doc:"Let go of the servo and free its port, so that another `Servo` or an `RGBLED` can use the port. The servo gets no more signal, and you can turn it by hand.",ex:`from evn import Servo

claw = Servo(1)
claw.move(90)
claw.close()`},I2C:{k:"class",sig:["I2C(port: int, /, *, freq: Optional[int] = None, timeout: int = 50000)"],doc:"Talks to a part that `evn` has no class for, on I2C port 1 to 16. You need the part's data sheet: it says at which address the part answers, and what its numbers mean.",ex:`from evn import I2C

bus = I2C(1)
print(bus.scan())`,init:"`freq` is how many bits go in a second, 10000 to 400000: give a lower one only for a part that needs it. Port 16 takes only 400000. `timeout` is how long one call may take, in microseconds (\xB5s, a millionth of a second).",u:{freq:"Hz",timeout:"us"}},"I2C.freq":{k:"method",sig:["freq() -> int"],doc:"How fast this port sends, in bits a second: 400000, unless you or a part's class made it slower.",ex:`from evn import I2C

bus = I2C(1, freq=100000)
print(bus.freq())`},"I2C.scan":{k:"method",sig:["scan() -> List[int]"],doc:"The addresses of all the parts that answer on this port, as a list of numbers. An empty list says that nothing answers: look at the cable. Data sheets write addresses with `0x`, as `hex()` shows them.",ex:`from evn import I2C

bus = I2C(1)
for address in bus.scan():
    print(hex(address))`},"I2C.probe":{k:"method",sig:["probe(addr: int, /) -> bool"],doc:"`True` when a part answers at the address `addr` on this port. It does not say which part: several kinds can have the same address.",ex:`from evn import I2C

bus = I2C(1)
if bus.probe(0x29):  # a colour or a distance sensor
    print("a part answers at 0x29")`},"I2C.readfrom":{k:"method",sig:["readfrom(addr: int, nbytes: int, stop: bool = True, /) -> bytes"],doc:"Read `nbytes` bytes from the part at address `addr`. Most parts first want to know what to read: tell them with `writeto()`, or use `readfrom_mem()`, which does both.",ex:`from evn import I2C

bus = I2C(1)
bus.writeto(0x29, b"\\x92")  # which place to read
print(bus.readfrom(0x29, 1))`},"I2C.readfrom_into":{k:"method",sig:["readfrom_into(addr: int, buf: Union[bytearray, memoryview], stop: bool = True, /) -> None"],doc:"Read bytes from the part at address `addr` into `buf`, a `bytearray` that you made before: as many as fit in it. `readfrom()` is easier; this one needs no new memory each time.",ex:`from evn import I2C

bus = I2C(1)
buf = bytearray(1)
bus.writeto(0x29, b"\\x92")  # which place to read
bus.readfrom_into(0x29, buf)
print(buf[0])`},"I2C.writeto":{k:"method",sig:["writeto(addr: int, buf: Union[bytes, bytearray, memoryview], stop: bool = True, /) -> int"],doc:"Send the bytes `buf` to the part at address `addr`. It gives how many bytes the part took.",ex:`from evn import I2C

bus = I2C(1)
bus.writeto(0x29, b"\\x92")  # which place to read
print(bus.readfrom(0x29, 1))`},"I2C.writevto":{k:"method",sig:["writevto(addr: int, vector: Union[Tuple[Union[bytes, bytearray, memoryview], ...], List[Union[bytes, bytearray, memoryview]]], stop: bool = True, /) -> int"],doc:"Send several pieces of data to the part at address `addr` as one message. `vector` is a list of them. It gives how many bytes the part took.",ex:`from evn import I2C

bus = I2C(1)  # with the colour sensor on port 1
place = b"\\x80"
value = b"\\x03"  # switches the colour sensor on
print(bus.writevto(0x29, [place, value]))`},"I2C.readfrom_mem":{k:"method",sig:["readfrom_mem(addr: int, memaddr: int, nbytes: int, *, addrsize: int = 8) -> bytes"],doc:"Read `nbytes` bytes from the part at address `addr`, starting at place `memaddr` in its memory. The part's data sheet lists those places and what is in them.",ex:`from evn import I2C

bus = I2C(1)
data = bus.readfrom_mem(0x29, 0x92, 1)  # the colour sensor's number
print(hex(data[0]))`},"I2C.readfrom_mem_into":{k:"method",sig:["readfrom_mem_into(addr: int, memaddr: int, buf: Union[bytearray, memoryview], *, addrsize: int = 8) -> None"],doc:"Read bytes from the part at address `addr`, starting at place `memaddr` in its memory, into `buf`, a `bytearray` that you made before: as many as fit in it. `readfrom_mem()` is easier; this one needs no new memory each time.",ex:`from evn import I2C

bus = I2C(1)
buf = bytearray(1)
bus.readfrom_mem_into(0x29, 0x92, buf)
print(buf[0])`},"I2C.writeto_mem":{k:"method",sig:["writeto_mem(addr: int, memaddr: int, buf: Union[bytes, bytearray, memoryview], *, addrsize: int = 8) -> None"],doc:"Write the bytes `buf` into the memory of the part at address `addr`, starting at place `memaddr`. The part's data sheet lists those places and what each one does.",ex:`from evn import I2C

bus = I2C(1)  # with the colour sensor on port 1
bus.writeto_mem(0x29, 0x80, b"\\x03")  # switches the colour sensor on`},"I2C.stats":{k:"method",sig:["stats() -> Tuple[Tuple[int, int, bool], Tuple[int, int, bool]]"],doc:"How often the two lines that the sensor ports share failed since the board was switched on: for ports 1 to 8, then for 9 to 16, each as (failed messages, restarts, still stuck).",ex:`from evn import I2C

port = I2C(1)
first, second = port.stats()
print(first)`},Side:{k:"class",doc:"Names for the sides of a part, such as `Side.TOP`. `MatrixLED.orientation()` takes the edge that is up on your robot, and `IMU.up()` gives the side of the sensor that points up.",ex:`from evn import MatrixLED, Icon, Side

matrix = MatrixLED(9)
matrix.orientation(Side.LEFT)
matrix.icon(Icon.HAPPY)`},"Side.TOP":{k:"constant",t:"int",doc:"the top: the upper edge of a matrix, the upper face of an IMU"},"Side.BOTTOM":{k:"constant",t:"int",doc:"the bottom: the lower edge of a matrix, the underside of an IMU"},"Side.FRONT":{k:"constant",t:"int",doc:"the front of an IMU; a matrix does not take it"},"Side.BACK":{k:"constant",t:"int",doc:"the back of an IMU; a matrix does not take it"},"Side.LEFT":{k:"constant",t:"int",doc:"the left edge of a matrix, the left side of an IMU"},"Side.RIGHT":{k:"constant",t:"int",doc:"the right edge of a matrix, the right side of an IMU"},Icon:{k:"class",doc:"Ready-made pictures for the 8 by 8 lights of a `MatrixLED`: faces, arrows, eyes and shapes. `icon()` shows one, and `animate()` shows several in turn.",ex:`from evn import MatrixLED, Icon

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)`},"Icon.UP":{k:"constant",t:"bytes",doc:"an arrowhead without a shaft, pointing up"},"Icon.DOWN":{k:"constant",t:"bytes",doc:"an arrowhead without a shaft, pointing down"},"Icon.LEFT":{k:"constant",t:"bytes",doc:"an arrowhead without a shaft, pointing left"},"Icon.RIGHT":{k:"constant",t:"bytes",doc:"an arrowhead without a shaft, pointing right"},"Icon.ARROW_RIGHT_UP":{k:"constant",t:"bytes",doc:"a slanting arrow, pointing to the top right corner"},"Icon.ARROW_RIGHT_DOWN":{k:"constant",t:"bytes",doc:"a slanting arrow, pointing to the bottom right corner"},"Icon.ARROW_LEFT_UP":{k:"constant",t:"bytes",doc:"a slanting arrow, pointing to the top left corner"},"Icon.ARROW_LEFT_DOWN":{k:"constant",t:"bytes",doc:"a slanting arrow, pointing to the bottom left corner"},"Icon.ARROW_UP":{k:"constant",t:"bytes",doc:"an arrow with a shaft, pointing up"},"Icon.ARROW_DOWN":{k:"constant",t:"bytes",doc:"an arrow with a shaft, pointing down"},"Icon.ARROW_LEFT":{k:"constant",t:"bytes",doc:"a thick arrow with a shaft, pointing left"},"Icon.ARROW_RIGHT":{k:"constant",t:"bytes",doc:"a thick arrow with a shaft, pointing right"},"Icon.HAPPY":{k:"constant",t:"bytes",doc:"a smiling face: two eyes and a mouth that curves up"},"Icon.SAD":{k:"constant",t:"bytes",doc:"a sad face: two eyes and a mouth that curves down"},"Icon.EYE_LEFT":{k:"constant",t:"bytes",doc:"the left eye, open: a small round spot left of the middle"},"Icon.EYE_RIGHT":{k:"constant",t:"bytes",doc:"the right eye, open: a small round spot right of the middle"},"Icon.EYE_LEFT_BLINK":{k:"constant",t:"bytes",doc:"the left eye, closed: a short flat line"},"Icon.EYE_RIGHT_BLINK":{k:"constant",t:"bytes",doc:"the right eye, closed: a short flat line"},"Icon.EYE_LEFT_BROW":{k:"constant",t:"bytes",doc:"the left eye, open, with a flat eyebrow over it"},"Icon.EYE_RIGHT_BROW":{k:"constant",t:"bytes",doc:"the right eye, open, with a flat eyebrow over it"},"Icon.EYE_LEFT_BROW_UP":{k:"constant",t:"bytes",doc:"the left eye, open, its eyebrow slanting up to the right"},"Icon.EYE_RIGHT_BROW_UP":{k:"constant",t:"bytes",doc:"the right eye, open, its eyebrow slanting up to the left"},"Icon.HEART":{k:"constant",t:"bytes",doc:"a filled heart"},"Icon.PAUSE":{k:"constant",t:"bytes",doc:"two upright bars, the sign for a pause"},"Icon.EMPTY":{k:"constant",t:"bytes",doc:"no light at all"},"Icon.FULL":{k:"constant",t:"bytes",doc:"every light on"},"Icon.SQUARE":{k:"constant",t:"bytes",doc:"an empty square: the lights along the four edges"},"Icon.TRIANGLE_RIGHT":{k:"constant",t:"bytes",doc:"a filled triangle, pointing right"},"Icon.TRIANGLE_LEFT":{k:"constant",t:"bytes",doc:"a filled triangle, pointing left"},"Icon.TRIANGLE_UP":{k:"constant",t:"bytes",doc:"a filled triangle, pointing up"},"Icon.TRIANGLE_DOWN":{k:"constant",t:"bytes",doc:"a filled triangle, pointing down"},"Icon.CIRCLE":{k:"constant",t:"bytes",doc:"a filled circle"},"Icon.CLOCKWISE":{k:"constant",t:"bytes",doc:"a round arrow that turns clockwise, its head at the bottom right"},"Icon.COUNTERCLOCKWISE":{k:"constant",t:"bytes",doc:"a round arrow that turns the other way, its head at the bottom left"},"Icon.TRUE":{k:"constant",t:"bytes",doc:"a tick, for right or yes"},"Icon.FALSE":{k:"constant",t:"bytes",doc:"a cross from corner to corner, for wrong or no"},Color:{k:"class",sig:["Color(h: int, s: int = 100, v: int = 100)"],doc:"A colour in three numbers: `h`, the hue, is which colour, in degrees round a circle of colours (0 red, 120 green, 240 blue), `s` how strong it is (0 to 100) and `v` how bright (0 to 100). The common ones have names: `Color.RED`.",ex:`from evn import Color

orange = Color(30, 100, 100)
print(orange == Color.ORANGE)  # True`,u:{h:"deg: the hue: 0 red, 120 green, 240 blue",s:"%: how strong the colour is",v:"%: how bright it is"}},"Color.h":{k:"attribute",t:"int",doc:"Which colour it is, in degrees round a circle of colours, 0 to 359: 0 is red, 60 yellow, 120 green, 240 blue, and then back to red.",ex:`from evn import Color

print(Color.GREEN.h)  # 120`},"Color.s":{k:"attribute",t:"int",doc:"How strong the colour is, 0 to 100 %: 0 is a grey.",ex:`from evn import Color

print(Color.RED.s)  # 100`},"Color.v":{k:"attribute",t:"int",doc:"How bright the colour is, 0 to 100 %: 0 is as dark as can be.",ex:`from evn import Color

print(Color.BROWN.v)  # 50`},"Color.NONE":{k:"constant",t:"Color",doc:"nothing there, or all dark: hue 0, saturation 0, value 0"},"Color.BLACK":{k:"constant",t:"Color",doc:"black: hue 0, saturation 0, value 10"},"Color.GRAY":{k:"constant",t:"Color",doc:"grey: hue 0, saturation 0, value 50"},"Color.WHITE":{k:"constant",t:"Color",doc:"white: hue 0, saturation 0, value 100"},"Color.RED":{k:"constant",t:"Color",doc:"red: hue 0, saturation 100, value 100"},"Color.BROWN":{k:"constant",t:"Color",doc:"brown: hue 30, saturation 100, value 50"},"Color.ORANGE":{k:"constant",t:"Color",doc:"orange: hue 30, saturation 100, value 100"},"Color.YELLOW":{k:"constant",t:"Color",doc:"yellow: hue 60, saturation 100, value 100"},"Color.GREEN":{k:"constant",t:"Color",doc:"green: hue 120, saturation 100, value 100"},"Color.CYAN":{k:"constant",t:"Color",doc:"cyan (blue-green): hue 180, saturation 100, value 100"},"Color.BLUE":{k:"constant",t:"Color",doc:"blue: hue 240, saturation 100, value 100"},"Color.VIOLET":{k:"constant",t:"Color",doc:"violet: hue 270, saturation 100, value 100"},"Color.MAGENTA":{k:"constant",t:"Color",doc:"magenta (pink-purple): hue 300, saturation 100, value 100"},ColorSensor:{k:"class",sig:["ColorSensor(port: int, /)"],doc:"A colour sensor on I2C port 1 to 16. It measures how much light comes back from the floor under it: all the light, and the red, the green and the blue in it.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.percent())
print(sensor.color())`},"ColorSensor.raw":{k:"method",sig:["raw() -> Tuple[int, int, int, int]"],doc:"The newest measurement as the sensor counts it: (clear, red, green, blue). Clear is all the light. More light gives a bigger number: up to 1024 as the sensor starts, and more with a longer `integration_time()`. `percent()` gives it from 0 to 100.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
clear, red, green, blue = sensor.raw()
print(clear)`},"ColorSensor.read":{k:"method",sig:["read() -> Tuple[int, int, int, int]"],doc:"Wait for a new measurement, then give its counts: (clear, red, green, blue), as `raw()`.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
clear, red, green, blue = sensor.read()
print(clear)`},"ColorSensor.percent":{k:"method",sig:["percent() -> Tuple[float, float, float, float]"],doc:"(clear, red, green, blue), each from 0 to 100 %: 100 is the most that the sensor can measure. Clear is all the light.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
clear, red, green, blue = sensor.percent()
print(clear)`},"ColorSensor.rgb":{k:"method",sig:["rgb() -> Tuple[int, int, int]"],doc:"The red, the green and the blue, each from 0 to 255: how big a part it is of all the light. So they say which colour it is, and not how bright.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
red, green, blue = sensor.rgb()
if red > green and red > blue:
    print("mostly red")`},"ColorSensor.color":{k:"method",sig:["color() -> Optional[Color]"],doc:"The colour that comes nearest to what the sensor sees, one of `detectable_colors()`. Compare it with `==`.",ex:`from evn import ColorSensor, Color

sensor = ColorSensor(1)
if sensor.color() == Color.RED:
    print("red")`},"ColorSensor.color_match":{k:"method",sig:["color_match() -> Tuple[Optional[Color], float]"],doc:"The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
color, sure = sensor.color_match()
if sure > 0.6:
    print(color)`},"ColorSensor.detectable_colors":{k:"method",sig:["detectable_colors() -> Sequence[Color]","detectable_colors(colors: Sequence[Color], /) -> None"],doc:"The colours that `color()` chooses from. With none given it shows them; give a list and it chooses from those alone.",ex:`from evn import ColorSensor, Color

sensor = ColorSensor(1)
sensor.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
print(sensor.color())`},"ColorSensor.hsv":{k:"method",sig:["hsv(normalized: bool = True) -> Color"],doc:"What the sensor sees as hue, saturation and value: `.h` is which colour (0 to 359), `.s` how strong it is (0 to 100) and `.v` how bright (0 to 100).",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
seen = sensor.hsv()
print(seen.h, seen.s, seen.v)`},"ColorSensor.ranges":{k:"method",sig:["ranges() -> Tuple[Optional[Tuple[int, int]], Optional[Tuple[int, int]], Optional[Tuple[int, int]], Optional[Tuple[int, int]]]","ranges(*, clear: Optional[Tuple[int, int]] = None, red: Optional[Tuple[int, int]] = None, green: Optional[Tuple[int, int]] = None, blue: Optional[Tuple[int, int]] = None) -> None"],doc:"Which counts of `raw()` are 0 and which are 100 for `normalized()`, as (low, high) for each colour. With none given it shows them. What you set here ends with the program.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.ranges(clear=(100, 900))
print(sensor.normalized())`},"ColorSensor.normalized":{k:"method",sig:["normalized() -> Tuple[float, float, float, float]"],doc:"(clear, red, green, blue), each from 0 to 100: 0 is the black and 100 the white that you calibrated the sensor on. Clear is all the light. For one that was never calibrated, 100 is the most that it can measure.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
clear, red, green, blue = sensor.normalized()
if clear < 50:
    print("dark")`},"ColorSensor.calibrate_black":{k:"method",sig:["calibrate_black() -> None"],doc:"Take what the sensor sees now as black: have nothing in front of it, or something black, where it will read colours. `normalized()`, `hsv()` and `color()` then count from there. The board keeps it for this port, after power-off too, so stop the motors first. Do `calibrate_white()` as well.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.calibrate_black()
print(sensor.black_reference())`},"ColorSensor.calibrate_white":{k:"method",sig:["calibrate_white(auto: Union[None, bool, str] = None, *, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> Optional[dict]"],doc:"Take what the sensor sees now as white: put white paper in front, where it will read colours. `normalized()`, `hsv()` and `color()` then use it. The board keeps it for this port, after power-off too, so stop the motors first. With `auto=True` it finds the best gain first and keeps that too.",u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.calibrate_white()
print(sensor.white_reference())`},"ColorSensor.exposure":{k:"method",sig:["exposure(mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict"],doc:'Does the light suit the sensor? It gives the answer in named parts: `"gain"`, `"integration_time"` in ms, `"levels"` (clear, red, green, blue, in % of the most that it can measure) and `"saturated"`, which is `True` when the light is too bright. It changes nothing.',u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.exposure())`},"ColorSensor.auto_exposure":{k:"method",sig:['auto_exposure(mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0, samples: int = 16) -> dict'],doc:"Find the best gain for the light that there is. Hold something white in front: it takes the highest gain at which white is not too bright. This ends with the program: `store_exposure()` keeps it.",u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.auto_exposure()
print(sensor.gain())`},"ColorSensor.store_exposure":{k:"method",sig:["store_exposure() -> None","store_exposure(forget: None, /) -> None"],doc:"Keep the gain and the `integration_time()` that are set now: every later program starts with them on this port, after power-off too. Stop the motors first. `store_exposure(None)` forgets them.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.gain(4)
sensor.store_exposure()`},"ColorSensor.calibrate_gains":{k:"method",sig:["calibrate_gains(samples: int = 8) -> Tuple[float, ...]"],doc:"Measure how many times each gain really strengthens the light, and keep that for this port. Hold something black still in front of the sensor. You seldom need this: with it, white still reads as white after your program changes the gain.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.calibrate_gains())`},"ColorSensor.black_reference":{k:"method",sig:["black_reference() -> Optional[Tuple[float, float, float, float]]","black_reference(value: None, /) -> None"],doc:"The black that `calibrate_black()` took: (clear, red, green, blue), as at gain 1, so smaller than in `raw()`. `None` when there is none. `black_reference(None)` forgets it, on the board too.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
if sensor.black_reference() is None:
    print("calibrate the black first")`},"ColorSensor.white_reference":{k:"method",sig:["white_reference() -> Optional[Tuple[float, float, float, float]]","white_reference(value: None, /) -> None"],doc:"The white that `calibrate_white()` took: (clear, red, green, blue), as at gain 1, so smaller than in `raw()`. `None` when there is none. `white_reference(None)` forgets it, on the board too.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
if sensor.white_reference() is None:
    print("calibrate the white first")`},"ColorSensor.stored_calibration":{k:"method",sig:["stored_calibration() -> dict"],doc:'What the board has kept for this port, each with its name. `"calibrated"` is `True` when there is a black or a white, `"black"` and `"white"` are the two, and `"chip"` is the kind of sensor that took them: a port keeps them for one sensor only. `"error"` says why the last one was not kept.',ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.stored_calibration()["calibrated"])`},"ColorSensor.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Forget the black and the white of this port, and the gain settings kept with them. Stop the motors first. It gives `True` when the board has nothing of them left, and `False` when a motor still drives: then call `stored_calibration()` after it has stopped.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.clear_calibration())`},"ColorSensor.ambient":{k:"method",sig:["ambient() -> int"],doc:"How much light reaches the sensor, from 0 to 100 %: 100 is the most that it can measure. The light that comes back from its own lamp counts too.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.ambient())`},"ColorSensor.lux":{k:"method",sig:["lux() -> float"],doc:"How bright the light on the sensor is, in lux. It is an estimate: good for comparing two places. `inf` says that the light is too bright to tell: use a lower `gain()`.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.gain(1)
print(sensor.lux())`},"ColorSensor.color_temperature":{k:"method",sig:["color_temperature() -> int"],doc:"How warm or cool the light on the sensor looks, in kelvin: about 2700 is a yellowish lamp, about 6500 is daylight. It is an estimate. 0 says that it cannot tell: too dark, too bright, or a light far from white.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.color_temperature())`},"ColorSensor.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.age())`},"ColorSensor.sample_time":{k:"method",sig:["sample_time() -> int"],doc:"When the measurement that you read last was taken, in microseconds on the clock of `time.ticks_us()`. Read the sensor first. You seldom need this: `correct()` of a `Pose` takes it as `at`, for a robot that is moving.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
clear = sensor.percent()[0]
print(clear, sensor.sample_time())`},"ColorSensor.gain":{k:"method",sig:["gain() -> int","gain(x: int, /) -> None"],doc:"How many times the sensor strengthens the light it measures: 1, 4, 16 or 60. With no number it gives the gain now. More helps in the dark; too much, and bright things all read 100 %.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.gain(4)  # for a bright floor
print(sensor.percent())`},"ColorSensor.integration_time":{k:"method",sig:["integration_time() -> float","integration_time(ms: float, /) -> float"],doc:"How long one measurement takes, in milliseconds: 2.4 to 614.4, and 2.4 if you never stored another. Longer gives finer numbers, but fewer of them a second. It gives the time that is set, in steps of 2.4.",u:{ms:"ms"},ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.integration_time(24))  # 24.0`},"ColorSensor.wait_time":{k:"method",sig:["wait_time() -> float","wait_time(ms: float, /) -> float"],doc:"A pause after each measurement, in milliseconds: 0 (none, as the sensor starts) to 7372.8. It gives the pause that is set. You seldom need this: it saves a little power, and new measurements come less often.",u:{ms:"ms"},ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.wait_time(24))  # 24.0`},"ColorSensor.thresholds":{k:"method",sig:["thresholds() -> Tuple[int, int, int]","thresholds(low: int, high: int, persistence: int = 1, /) -> None"],doc:"Give the sensor a range for its brightness, the clear of `raw()`: `interrupt()` turns `True` when it is below `low` or above `high` (0 to 65535), for `persistence` measurements in a row (1 if you do not say). You seldom need this: an `if` does the same.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.thresholds(100, 900)
print(sensor.thresholds())`},"ColorSensor.interrupt":{k:"method",sig:["interrupt() -> bool"],doc:"`True` once the brightness has left the range of `thresholds()`, even if it came back since. It stays `True` until `clear_interrupt()`. Set `thresholds()` first, then clear it once: before that it is `True` in any light.",ex:`from evn import ColorSensor, wait

sensor = ColorSensor(1)
sensor.thresholds(100, 900)
sensor.clear_interrupt()
wait(1000)
print(sensor.interrupt())`},"ColorSensor.clear_interrupt":{k:"method",sig:["clear_interrupt() -> None"],doc:"Make `interrupt()` read `False` again, until the brightness next leaves the range of `thresholds()`.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
sensor.thresholds(100, 900)
sensor.clear_interrupt()`},"ColorSensor.id":{k:"method",sig:["id() -> int"],doc:"The number inside the chip that says which one it is: 68 or 77. You seldom need this: it is for checking a sensor that you do not know.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.id())`},"ColorSensor.close":{k:"method",sig:["close() -> None"],doc:"Let go of the sensor and free its port, so that another sensor can use the port.",ex:`from evn import ColorSensor

sensor = ColorSensor(1)
print(sensor.color())
sensor.close()`},ADC:{k:"class",sig:["ADC(port: int, /)"],doc:"Four pins that measure a voltage, on I2C port 1 to 16: for a sensor that gives a voltage, such as a knob or a light sensor. The pins are 0 to 3, and only pin 0 is on at first: `inputs()` adds others. Never put more than 3.6 V on a pin.",ex:`from evn import ADC

volts = ADC(13)
print(volts.voltage(0), "V")`},"ADC.raw":{k:"method",sig:["raw(input: Optional[int] = None, /) -> int"],doc:"The newest measurement of pin `input` as the sensor counts it, from -32768 to 32767. The largest is the voltage that `range()` names. It is for a test of the sensor; use `voltage()` in your programs.",ex:`from evn import ADC

volts = ADC(13)
print(volts.raw(0))`},"ADC.voltage":{k:"method",sig:["voltage(input: Optional[int] = None, /) -> float"],doc:"The voltage on pin `input`, in V, as last measured: 0 to 3 for one pin, or 4 to 7 for the difference between two (see `inputs()`). With no number it takes the first pin that is on.",ex:`from evn import ADC

volts = ADC(13)
if volts.voltage(0) > 1:
    print("more than 1 V")`},"ADC.read":{k:"method",sig:["read(input: Optional[int] = None, /) -> float"],doc:"Wait for a new measurement of pin `input`, then give its voltage in V. With no number it takes the first pin that is on.",ex:`from evn import ADC

volts = ADC(13)
print(volts.read(0), "V")`},"ADC.inputs":{k:"method",sig:["inputs() -> Tuple[int, ...]","inputs(seq: Union[int, Sequence[int]], /) -> None"],doc:"Which pins are measured, in turn: 0 to 3. Only pin 0 is on until you set them. 4 to 7 measure how much higher one pin is than another: 4 is pin 0 less pin 1, 5 is 0 less 3, 6 is 1 less 3, 7 is 2 less 3. More pins make each one slower.",ex:`from evn import ADC

volts = ADC(13)
volts.inputs((0, 1))
print(volts.voltage(0), volts.voltage(1))`},"ADC.range":{k:"method",sig:["range() -> float","range(volts: float, /) -> None"],doc:"The highest voltage that it can measure, in V: 4.096 as it starts; choose 6.144, 4.096, 2.048, 1.024, 0.512 or 0.256. A smaller one sees smaller steps, but everything above it reads the same. Whatever you choose, never put more than 3.3 V or less than 0 V on a pin.",u:{volts:"V"},ex:`from evn import ADC

volts = ADC(13)
volts.range(2.048)
print(volts.voltage())`},"ADC.data_rate":{k:"method",sig:["data_rate() -> int","data_rate(sps: int, /) -> None"],doc:"About how many times a second it measures: 860 as it starts, or 8, 16, 32, 64, 128, 250 or 475. Fewer is steadier.",u:{sps:"samples/s"},ex:`from evn import ADC

volts = ADC(13)
volts.data_rate(8)  # slow and steady
print(volts.read())`},"ADC.continuous":{k:"method",sig:["continuous() -> Optional[int]","continuous(input: Optional[int], /) -> None"],doc:"Measure one pin only, again and again, as fast as it can. The pins of `inputs()` wait until you call it with `None`. With nothing in the brackets it gives the number of that pin, or `None`.",ex:`from evn import ADC

volts = ADC(13)
volts.continuous(0)
for n in range(5):
    print(volts.read())
volts.continuous(None)`},"ADC.age":{k:"method",sig:["age(input: Optional[int] = None, /) -> int"],doc:"How old the last measurement of pin `input` is, in milliseconds. With no number it takes the first pin that is on.",ex:`from evn import ADC

volts = ADC(13)
print(volts.age())`},"ADC.close":{k:"method",sig:["close() -> None"],doc:"Stop the sensor and free its port. A program seldom needs this.",ex:`from evn import ADC

volts = ADC(13)
print(volts.voltage())
volts.close()`},EnvSensor:{k:"class",sig:["EnvSensor(port: int, /)"],doc:"A sensor for the air, on I2C port 1 to 16: its temperature, its pressure and how damp it is. Leave the small hole in its metal lid open.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.temperature(), "degrees")
print(air.humidity(), "%")`},"EnvSensor.temperature":{k:"method",sig:["temperature() -> Optional[float]"],doc:"How warm it is at the sensor, in degrees Celsius. It is `None` only when `oversampling()` has switched the temperature off.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.temperature(), "degrees")`},"EnvSensor.pressure":{k:"method",sig:["pressure() -> Optional[float]"],doc:"The pressure of the air, in pascals: about 101325 at sea level, and less the higher you are. Divide it by 100 for the hPa of a weather report. It is `None` only when `oversampling()` has switched it, or the temperature, off.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.pressure() / 100, "hPa")`},"EnvSensor.humidity":{k:"method",sig:["humidity() -> Optional[float]"],doc:"How damp the air is, from 0 to 100 %: 100 is as much water as the air can hold. It is `None` only when `oversampling()` has switched it, or the temperature, off.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.humidity(), "%")`},"EnvSensor.all":{k:"method",sig:["all() -> Tuple[Optional[float], Optional[float], Optional[float]]"],doc:"All three from one measurement: (temperature, pressure, humidity), in degrees Celsius, pascals and %. It does not wait for a new one: `read()` does.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.all())`},"EnvSensor.read":{k:"method",sig:["read() -> Tuple[Optional[float], Optional[float], Optional[float]]"],doc:"Wait for a new measurement, then give all three: (temperature, pressure, humidity), in degrees Celsius, pascals and %.",ex:`from evn import EnvSensor

air = EnvSensor(12)
temperature, pressure, humidity = air.read()
print(temperature, pressure, humidity)`},"EnvSensor.raw":{k:"method",sig:["raw() -> Tuple[int, int, int]"],doc:"The newest measurement as the sensor counts it: three numbers, for temperature, pressure and humidity, before the board makes degrees, pascals and % of them. They are for a test of the sensor; use `all()` in your programs.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.raw())`},"EnvSensor.oversampling":{k:"method",sig:["oversampling() -> Tuple[int, int, int]","oversampling(*, temperature: Optional[int] = None, pressure: Optional[int] = None, humidity: Optional[int] = None) -> None"],doc:"How many times the sensor measures for one answer: 1, 2, 4, 8 or 16, or 0 to switch that part off. More is steadier, but slower. It starts at 2 for `temperature`, 16 for `pressure` and 1 for `humidity`. Without `temperature` the other two are `None` too.",ex:`from evn import EnvSensor

air = EnvSensor(12)
air.oversampling(humidity=4)
print(air.humidity())`},"EnvSensor.filter":{k:"method",sig:["filter() -> int","filter(coefficient: int, /) -> None"],doc:"How much the sensor smooths temperature and pressure: 0 (not at all), 2, 4, 8 or 16. It starts at 16, the smoothest; with a smaller number you see a change sooner.",ex:`from evn import EnvSensor

air = EnvSensor(12)
air.filter(4)
print(air.read())`},"EnvSensor.standby":{k:"method",sig:["standby() -> float","standby(ms: float, /) -> None"],doc:"How long the sensor rests between two measurements, in ms: 0.5 (as it starts), 10, 20, 62.5, 125, 250, 500 or 1000. You seldom need this.",u:{ms:"ms"},ex:`from evn import EnvSensor

air = EnvSensor(12)
air.standby(500)
print(air.read())`},"EnvSensor.forced":{k:"method",sig:["forced() -> int","forced(interval_ms: int, /) -> None"],doc:"You seldom need this: let the sensor sleep, and measure only once every `interval_ms` milliseconds, up to 2000000. 0, as it starts, measures again and again.",u:{interval_ms:"ms"},ex:`from evn import EnvSensor

air = EnvSensor(12)
air.forced(1000)  # once a second
print(air.read())`},"EnvSensor.measurement_time":{k:"method",sig:["measurement_time() -> float"],doc:"How long one measurement can take at most, in milliseconds. It grows with `oversampling()`. You seldom need this.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.measurement_time(), "ms")`},"EnvSensor.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.age())`},"EnvSensor.close":{k:"method",sig:["close() -> None"],doc:"Stop the sensor and free its port. A program seldom needs this.",ex:`from evn import EnvSensor

air = EnvSensor(12)
print(air.temperature())
air.close()`},Compass:{k:"class",sig:["Compass(port: int, /)"],doc:"A compass on I2C port 1 to 16: it tells which way the robot faces, in degrees from north. Magnets and iron disturb it, so mount it away from the motors and calibrate it once on the robot.",ex:`from evn import Compass

compass = Compass(10)
print(compass.heading())`},"Compass.raw":{k:"method",sig:["raw() -> Tuple[int, int, int]"],doc:"The newest measurement as the sensor counts it: three numbers, one for each of the sensor's own directions x, y and z. They are for a test of the compass; use `heading()` in your programs.",ex:`from evn import Compass

compass = Compass(10)
x, y, z = compass.raw()
print(x, y, z)`},"Compass.field":{k:"method",sig:["field() -> Tuple[float, float, float]"],doc:"The magnetic field along three lines, in gauss: (forward, left, up). `heading()` is worked out from the first two.",ex:`from evn import Compass

compass = Compass(10)
forward, left, up = compass.field()
print(forward, left, up)`},"Compass.heading":{k:"method",sig:["heading() -> float"],doc:"Which way the robot faces, from 0 to 360 degrees: 0 is north, 90 east, 180 south. After `north()`, 0 is the way that you chose. Keep the compass level, and calibrate it first.",ex:`from evn import Compass

compass = Compass(10)
print(compass.heading())`},"Compass.heading_confidence":{k:"method",sig:["heading_confidence() -> float"],doc:"How far you can trust `heading()`, from 0 to 1. Near 1 the magnetic field is as strong as when you calibrated; 0 says that something disturbs it, such as a motor or a steel table. Without a calibration it is 0.5 at most.",ex:`from evn import Compass

compass = Compass(10)
if compass.heading_confidence() == 0:
    print("do not trust the compass here")`},"Compass.field_strength":{k:"method",sig:["field_strength() -> float"],doc:"How strong the magnetic field is, in gauss. The Earth's is 0.25 to 0.65; much more or much less says that a magnet or iron is near. After a calibration with `planar=True` it is only the level part, which is smaller.",ex:`from evn import Compass

compass = Compass(10)
print(compass.field_strength(), "gauss")`},"Compass.read":{k:"method",sig:["read() -> float"],doc:"Wait for a new measurement, then give the heading: which way the robot faces, from 0 to 360 degrees.",ex:`from evn import Compass

compass = Compass(10)
print(compass.read())`},"Compass.north":{k:"method",sig:["north(heading: float = 0, /) -> None"],doc:"Make the way that the robot faces now read 0, or the `heading` you give, in degrees. From then on `heading()` counts from there, until `close()`.",u:{heading:"deg"},ex:`from evn import Compass

compass = Compass(10)
compass.north()
print(compass.heading())`},"Compass.temperature":{k:"method",sig:["temperature() -> float"],doc:"How warm the compass chip is, in degrees Celsius, but only roughly: use it to see a change. The EVN compass cannot measure it and stops the program with an error; the other kind of compass can.",ex:`from evn import Compass

compass = Compass(10)
if compass.chip() == "QMC5883L":
    print(compass.temperature())`},"Compass.overflow":{k:"method",sig:["overflow() -> bool"],doc:"`True` when the last measurement was more than the compass can measure: a magnet is too near. Move the compass away from it, or choose a larger `range()`.",ex:`from evn import Compass

compass = Compass(10)
if compass.overflow():
    print("a magnet is too near")`},"Compass.overrun":{k:"method",sig:["overrun() -> bool"],doc:"`True` when the compass made a measurement that the board did not fetch in time. You seldom need this. On the EVN compass it is always `False`.",ex:`from evn import Compass

compass = Compass(10)
print(compass.overrun())`},"Compass.chip":{k:"method",sig:["chip() -> str"],doc:"Which chip is in the compass: `'HMC5883L'` in the EVN compass, `'QMC5883L'` in the other kind. A few settings take other numbers on each.",ex:`from evn import Compass

compass = Compass(10)
print(compass.chip())`},"Compass.axes":{k:"method",sig:["axes() -> Tuple[str, str]","axes(*, top: Optional[str] = None, front: Optional[str] = None) -> None"],doc:"Which of the sensor's own directions point up and forward: `'x'`, `'-x'`, `'y'` and so on, as printed on the compass. Set them with `top=` and `front=` when it is not mounted flat with its x to the front, then calibrate again: a change drops the calibration.",ex:`from evn import Compass

compass = Compass(10)
top, front = compass.axes()
print("up:", top, "forward:", front)`},"Compass.data_rate":{k:"method",sig:["data_rate() -> float","data_rate(hz: float, /) -> None"],doc:"How many times a second the compass measures. The EVN compass starts at 75, its most, and takes 0.75, 1.5, 3, 7.5, 15, 30 or 75; the other kind starts at 200 and takes 10, 50, 100 or 200. You seldom need to change it.",u:{hz:"Hz"},ex:`from evn import Compass

compass = Compass(10)
print(compass.data_rate(), "times a second")`},"Compass.range":{k:"method",sig:["range() -> float","range(gauss: float, /) -> None"],doc:"The strongest magnetic field that the compass can measure, in gauss; the Earth's is about half a gauss. The EVN compass starts at 1.3 and takes 0.88, 1.3, 1.9, 2.5, 4, 4.7, 5.6 or 8.1; the other kind takes 2 or 8. Choose a larger one when `overflow()` is `True`.",u:{gauss:"gauss"},ex:`from evn import Compass

compass = Compass(10)
print(compass.range(), "gauss")`},"Compass.oversampling":{k:"method",sig:["oversampling() -> int","oversampling(n: int, /) -> None"],doc:"How much the compass smooths each measurement: more is steadier. The EVN compass takes the average of 1, 2, 4 or 8 measurements and starts at 1; the other kind takes 64, 128, 256 or 512 and starts at 512.",ex:`from evn import Compass

compass = Compass(10)
print(compass.oversampling())`},"Compass.bias":{k:"method",sig:["bias() -> int","bias(mode: int, /) -> None"],doc:"You seldom need this: the EVN compass can make a small magnetic field of its own, to test itself. 0 is off, 1 and 2 are on, one each way round. `self_test()` does the whole test for you.",ex:`from evn import Compass

compass = Compass(10)
if compass.chip() == "HMC5883L":
    print(compass.bias())`},"Compass.self_test":{k:"method",sig:["self_test(*, negative: bool = False, raw: bool = False) -> Tuple[object, object, object]"],doc:"Let the EVN compass test itself. It gives three answers, for x, y and z: `True` when that part works. With `raw=True` you get the numbers it measured instead. The other kind of compass has no such test.",ex:`from evn import Compass

compass = Compass(10)
if compass.chip() == "HMC5883L":
    print(compass.self_test())`},"Compass.calibrate":{k:"method",sig:["calibrate(planar: bool = False) -> None"],doc:"Start measuring the iron and the magnets of the robot, so that the compass can leave them out. With `planar=True`, let your program turn the robot round on the floor a few times, as here. Without it, turn the robot every way by hand: onto each side and upside down too. Then call `calibrate_stop()`.",ex:`from evn import Compass, Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
compass = Compass(10)
compass.calibrate(planar=True)
robot.turn(720)
compass.calibrate_stop()`},"Compass.calibrate_progress":{k:"method",sig:["calibrate_progress() -> Tuple[int, float]"],doc:"How far the calibration is: how many measurements it has, and how many of the directions it has seen, from 0 to 1 (1 is all of them).",ex:`from evn import Compass, Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
compass = Compass(10)
compass.calibrate(planar=True)
robot.turn(180)
count, seen = compass.calibrate_progress()
print("seen:", seen * 100, "%")
compass.calibrate_cancel()`},"Compass.calibrate_directions":{k:"method",sig:["calibrate_directions() -> Tuple[int, int, bool]"],doc:"Which directions the calibration has seen, for a program that draws them. It gives three answers: a number that adds up the directions seen, the direction seen last (-1 for none) and whether it is a calibration on the floor. You seldom need this: `calibrate_progress()` is simpler.",ex:`from evn import Compass

compass = Compass(10)
compass.calibrate(planar=True)
seen, last, on_floor = compass.calibrate_directions()
print(seen, last, on_floor)
compass.calibrate_cancel()`},"Compass.calibrate_stop":{k:"method",sig:["calibrate_stop() -> Tuple[float, float, int]"],doc:"End the calibration and use it. Stop the motors first: then the board keeps it for this port, and later programs start with it. It gives three numbers: the error that is left (0.02 is 2 %), how many of the directions it saw (1 is all) and how many measurements. Too few directions stop the program with an error.",ex:`from evn import Compass, Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
compass = Compass(10)
compass.calibrate(planar=True)
robot.turn(720)
error, seen, count = compass.calibrate_stop()
print("error:", error * 100, "%")`},"Compass.calibrate_cancel":{k:"method",sig:["calibrate_cancel() -> None"],doc:"Give up a calibration that `calibrate()` started. The compass goes on with the one it had before.",ex:`from evn import Compass

compass = Compass(10)
compass.calibrate(planar=True)
compass.calibrate_cancel()
print(compass.heading())`},"Compass.stored_calibration":{k:"method",sig:["stored_calibration() -> dict"],doc:'The calibration that the board keeps for this port, as a dictionary. `"calibrated"` is `True` when there is one, `"planar"` says whether it was made on the floor, and `"error"` why the last one was not kept.',ex:`from evn import Compass

compass = Compass(10)
if not compass.stored_calibration()["calibrated"]:
    print("calibrate the compass first")`},"Compass.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Forget the calibration of this port, on the board too. Then calibrate again before you trust `heading()`. `True` says that it is gone; `False` that the board still has to erase it, because a motor is running.",ex:`from evn import Compass

compass = Compass(10)
print(compass.clear_calibration())  # True`},"Compass.calibration":{k:"method",sig:["calibration() -> Optional[Tuple[Tuple[float, float, float], Tuple[Tuple[float, float, float], Tuple[float, float, float], Tuple[float, float, float]]]]","calibration(offset: Optional[Sequence[float]], matrix: Optional[Sequence[Sequence[float]]] = None, /) -> None"],doc:"The correction that the compass uses now: what it takes off, and a table of nine numbers, or `None` with no calibration. You can give the two back to use them again; the board does not keep those. You seldom need this: `calibrate_stop()` does it all.",ex:`from evn import Compass

compass = Compass(10)
if compass.calibration() is None:
    print("not calibrated")`},"Compass.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import Compass

compass = Compass(10)
print(compass.age())`},"Compass.close":{k:"method",sig:["close() -> None"],doc:"Stop the compass and free its port. It forgets what you gave `north()`; the board keeps the calibration. A program seldom needs this.",ex:`from evn import Compass

compass = Compass(10)
print(compass.heading())
compass.close()`},TouchArray:{k:"class",sig:["TouchArray(port: int, /)"],doc:"Twelve touch pads on I2C port 1 to 16, numbered 0 to 11. A pad feels a finger, and so does a wire or a piece of foil joined to it.",ex:`from evn import TouchArray

pads = TouchArray(6)
if pads.read(0):
    print("pad 0 is touched")`},"TouchArray.touched":{k:"method",sig:["touched() -> int"],doc:"All twelve pads in one number: pad 0 adds 1, pad 1 adds 2, pad 2 adds 4, and so on, twice as much each time. 0 says that none is touched.",ex:`from evn import TouchArray

pads = TouchArray(6)
if pads.touched() == 0:
    print("no pad is touched")`},"TouchArray.read":{k:"method",sig:["read(channel: int, /) -> bool"],doc:"`True` while pad `channel` is touched (0 to 11).",ex:`from evn import TouchArray

pads = TouchArray(6)
print(pads.read(0))`},"TouchArray.pressed":{k:"method",sig:["pressed() -> bool"],doc:"`True` while any of the pads is touched.",ex:`from evn import TouchArray

pads = TouchArray(6)
if pads.pressed():
    print("a pad is touched")`},"TouchArray.proximity":{k:"method",sig:["proximity() -> bool"],doc:"`True` while a hand is near the pads, even if it touches none. Switch it on first with `electrodes(proximity=3)`.",ex:`from evn import TouchArray

pads = TouchArray(6)
pads.electrodes(proximity=3)
if pads.proximity():
    print("a hand is near")`},"TouchArray.events":{k:"method",sig:["events() -> Tuple[int, int]"],doc:"Which pads were touched and which were let go since you last asked: two numbers, added up as in `touched()`. Asking clears them.",ex:`from evn import TouchArray

pads = TouchArray(6)
touched, let_go = pads.events()
print(touched, let_go)`},"TouchArray.data":{k:"method",sig:["data(channel: int, /) -> Tuple[int, int]"],doc:"What pad `channel` measures now, and what it measures at rest. A touch pulls the first number below the second.",ex:`from evn import TouchArray

pads = TouchArray(6)
now, rest = pads.data(0)
print(rest - now)  # grows with a touch`},"TouchArray.thresholds":{k:"method",sig:["thresholds() -> Tuple[int, int]","thresholds(channel: int, /) -> Tuple[int, int]","thresholds(*, channel: int) -> Tuple[int, int]","thresholds(touch: Optional[int] = None, release: Optional[int] = None, *, channel: Optional[int] = None) -> None"],doc:"How far the number of a pad must fall below its rest before it counts as touched (`touch`, 12 at first) and at which smaller distance it is let go (`release`, 6): 0 to 255. Smaller numbers feel a finger through a cover. `channel=` sets one pad only; one number alone reads that pad's two.",ex:`from evn import TouchArray

pads = TouchArray(6)
pads.thresholds(8, 4)
print(pads.thresholds())  # (8, 4)`},"TouchArray.debounce":{k:"method",sig:["debounce() -> Tuple[int, int]","debounce(touch: int, release: int, /) -> None"],doc:"How many measurements one after another must say the same before a touch counts, and before a let-go counts: 0 to 7 each. Both start at 0, the quickest; more helps when a pad flickers.",ex:`from evn import TouchArray

pads = TouchArray(6)
pads.debounce(2, 2)
print(pads.debounce())  # (2, 2)`},"TouchArray.electrodes":{k:"method",sig:["electrodes() -> Tuple[int, int]","electrodes(count: Optional[int] = None, proximity: Optional[int] = None) -> None"],doc:"How many pads are measured, 1 to 12 from pad 0 on, and whether they feel a hand that is near. For that, `proximity` joins pads to one big one: 1 joins pads 0 and 1, 2 joins 0 to 3, 3 joins all twelve, and 0 is off, as at first.",ex:`from evn import TouchArray

pads = TouchArray(6)
pads.electrodes(4)  # only pads 0 to 3
print(pads.electrodes())  # (4, 0)`},"TouchArray.sampling":{k:"method",sig:["sampling() -> Tuple[int, int, int]","sampling(first: int, second: int, interval_ms: int, /) -> None"],doc:"You seldom need this: how much the pads smooth. `first` is 6, 10, 18 or 34 measurements and `second` 4, 6, 10 or 18, one every `interval_ms` milliseconds: 1, 2, 4 and so on, doubling up to 128. It starts at 6, 4 and 1. Larger numbers are steadier but slower.",u:{interval_ms:"ms"},ex:`from evn import TouchArray

pads = TouchArray(6)
pads.sampling(6, 10, 1)
print(pads.sampling())  # (6, 10, 1)`},"TouchArray.charge":{k:"method",sig:["charge() -> Tuple[int, float]","charge(current_uA: int, time_us: float, /) -> None"],doc:"You seldom need this: how much electricity a pad gets for each measurement. `current_uA` is 0 to 63 millionths of an ampere; `time_us` is 0, 0.5, 1, 2, 4, 8, 16 or 32 microseconds. The pads find this by themselves, so it counts only after `autoconfig(False)`.",u:{current_uA:"uA",time_us:"us"},ex:`from evn import TouchArray

pads = TouchArray(6)
pads.autoconfig(False)
pads.charge(20, 1)
print(pads.charge())`},"TouchArray.autoconfig":{k:"method",sig:["autoconfig() -> Tuple[bool, bool, int, int, int]","autoconfig(enable: bool, reconfig: Optional[bool] = None, vdd: Optional[float] = None) -> None"],doc:"You seldom need this: do the pads set themselves up for what is joined to them? They do at first. `False` stops it, and then `charge()` counts. `vdd` is the voltage the sensor runs on, 1.71 to 3.6 V. With nothing in the brackets it gives the settings.",u:{vdd:"V"},ex:`from evn import TouchArray

pads = TouchArray(6)
on = pads.autoconfig()[0]
print(on)  # True`},"TouchArray.out_of_range":{k:"method",sig:["out_of_range() -> int"],doc:"Which pads could not set themselves up, in one number that adds up as in `touched()`. 0 says that all are good. Look here when a pad with a long wire or a large piece of foil does not work.",ex:`from evn import TouchArray

pads = TouchArray(6)
if pads.out_of_range() != 0:
    print("a pad has too much joined to it")`},"TouchArray.overcurrent":{k:"method",sig:["overcurrent() -> bool"],doc:"`True` when the sensor once took too much current since the program made it, or since `clear_overcurrent()`. The board starts it again by itself. If it happens again, the sensor may be damaged.",ex:`from evn import TouchArray

pads = TouchArray(6)
if pads.overcurrent():
    print("the sensor took too much current")`},"TouchArray.clear_overcurrent":{k:"method",sig:["clear_overcurrent() -> None"],doc:"Make `overcurrent()` say `False` again, until the next time. The sensor starts again with your settings.",ex:`from evn import TouchArray

pads = TouchArray(6)
pads.clear_overcurrent()
print(pads.overcurrent())  # False`},"TouchArray.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import TouchArray

pads = TouchArray(6)
print(pads.age())`},"TouchArray.close":{k:"method",sig:["close() -> None"],doc:"Stop the touch pads and free their port. A program seldom needs this.",ex:`from evn import TouchArray

pads = TouchArray(6)
print(pads.pressed())
pads.close()`},GestureSensor:{k:"class",sig:["GestureSensor(port: int, /)"],doc:"A sensor on I2C port 1 to 16 that sees which way a hand waves over it: up, down, left or right. It also measures how near something is, and the colour of the light that falls on it.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.read_gesture())`},"GestureSensor.gesture":{k:"method",sig:["gesture() -> Optional[str]"],doc:"Which way a hand has waved over the sensor since you last asked: `'up'`, `'down'`, `'left'` or `'right'`, or `None` for no new wave. Up is from the bottom edge to the top edge, as you read the label. It does not wait.",ex:`from evn import GestureSensor, wait

hand = GestureSensor(7)
for i in range(100):
    way = hand.gesture()
    if way is not None:
        print(way)
    wait(20)`},"GestureSensor.read_gesture":{k:"method",sig:["read_gesture(timeout: Optional[int] = 5000) -> Optional[str]"],doc:"Wait for a wave over the sensor, then say which way it went: `'up'`, `'down'`, `'left'` or `'right'`. It waits at most `timeout` milliseconds, 5000 if you do not say, and then gives `None`. A wave that you have not asked about yet counts too.",u:{timeout:"ms: 1000 ms is 1 second"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
print("wave now")
way = hand.read_gesture(timeout=3000)
if way == "left":
    print("to the left")`},"GestureSensor.gesture_detail":{k:"method",sig:["gesture_detail() -> Tuple[Optional[str], Optional[str], Optional[str], int, int, int, bool]"],doc:"How the sensor worked out the last wave, for testing: the wave, its up or down, its left or right, how strong each of the two was, how many measurements it had, and `True` when some were lost. `gesture()` is what a program needs.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.gesture_detail())`},"GestureSensor.proximity":{k:"method",sig:["proximity() -> int"],doc:"How near something is, from 0 to 255: bigger is nearer. It is not a distance in mm. The number stops changing while something stays close, because the sensor waits for the end of a wave. Switch the waves off, as here, and it goes on.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.engines(gesture=False)
if hand.proximity() > 50:
    print("something is close")`},"GestureSensor.raw":{k:"method",sig:["raw() -> Tuple[int, int, int, int]"],doc:"The newest colour measurement as the sensor counts it: (clear, red, green, blue). Clear is all the light. More light gives a bigger number: up to 1025 as the sensor starts, and more with a longer `integration_time()`.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
clear, red, green, blue = hand.raw()
print(clear)`},"GestureSensor.rgb":{k:"method",sig:["rgb() -> Tuple[int, int, int]"],doc:"The red, the green and the blue, each from 0 to 255: how big a part it is of all the light. So they say which colour it is, and not how bright.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
red, green, blue = hand.rgb()
if red > green and red > blue:
    print("mostly red")`},"GestureSensor.hsv":{k:"method",sig:["hsv(normalized: bool = True) -> Color"],doc:"What the sensor sees as hue, saturation and value: `.h` is which colour (0 to 359 degrees), `.s` how strong it is (0 to 100 %) and `.v` how bright (0 to 100 %).",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.hsv())`},"GestureSensor.color":{k:"method",sig:["color() -> Optional[Color]"],doc:"The colour that comes nearest to what the sensor sees, one of `detectable_colors()`. Compare it with `==`. Calibrate the sensor once first.",ex:`from evn import GestureSensor, Color

hand = GestureSensor(7)
if hand.color() == Color.RED:
    print("red")`},"GestureSensor.color_match":{k:"method",sig:["color_match() -> Tuple[Optional[Color], float]"],doc:"The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.color_match())`},"GestureSensor.calibrate_black":{k:"method",sig:["calibrate_black() -> None"],doc:"Take what the sensor sees now as black: cover it completely with your hand or something black. `hsv()` and `color()` then count from there. The board keeps it for this port, after power-off too, so stop the motors first. Switch the waves off first, as here.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.engines(gesture=False)
hand.calibrate_black()
print(hand.black_reference())`},"GestureSensor.calibrate_white":{k:"method",sig:["calibrate_white(auto: Union[None, bool, str] = None, *, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> Optional[dict]"],doc:"Take what the sensor sees now as white: put white paper a few cm in front, in the light of the room, where it will read colours. `hsv()` and `color()` then use it. The board keeps it for this port, after power-off too, so stop the motors first. Switch the waves off first, as here.",u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.engines(gesture=False)
hand.calibrate_white()
print(hand.white_reference())`},"GestureSensor.exposure":{k:"method",sig:["exposure(mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict"],doc:'Does the light suit the sensor? It gives the answer in named parts: `"gain"`, `"integration_time"` in ms, `"levels"` (clear, red, green, blue, in % of the most that it can measure) and `"saturated"`, which is `True` when the light is too bright. It changes nothing.',u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.exposure())`},"GestureSensor.auto_exposure":{k:"method",sig:['auto_exposure(mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0, samples: int = 16) -> dict'],doc:'Set the sensor for the light that there is. Hold white paper a few cm in front, with the waves switched off. With `"gain"` the gain stays, and in a dim room it measures for longer; without it, it looks for the best gain. This ends with the program: `store_exposure()` keeps it.',u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.engines(gesture=False)
hand.auto_exposure("gain")
print(hand.integration_time())`},"GestureSensor.store_exposure":{k:"method",sig:["store_exposure() -> None","store_exposure(forget: None, /) -> None"],doc:"Keep the colour gain and the `integration_time()` that are set now: every later program starts with them on this port, after power-off too. Stop the motors first. `store_exposure(None)` forgets them.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.gain(colour=16)
hand.store_exposure()`},"GestureSensor.calibrate_gains":{k:"method",sig:["calibrate_gains(samples: int = 8) -> Tuple[float, ...]"],doc:"Measure how many times each gain really strengthens the light, and keep that for this port. Switch the waves off and cup a hand over the sensor, without touching it. You seldom need this: with it, white still reads as white after your program changes the gain.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.engines(gesture=False)
print(hand.calibrate_gains())`},"GestureSensor.black_reference":{k:"method",sig:["black_reference() -> Optional[Tuple[float, float, float, float]]","black_reference(value: None, /) -> None"],doc:"The black that `calibrate_black()` took: (clear, red, green, blue), as at gain 1, so smaller than in `raw()`. `None` when there is none. `black_reference(None)` forgets it, on the board too.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
if hand.black_reference() is None:
    print("calibrate the black first")`},"GestureSensor.white_reference":{k:"method",sig:["white_reference() -> Optional[Tuple[float, float, float, float]]","white_reference(value: None, /) -> None"],doc:"The white that `calibrate_white()` took: (clear, red, green, blue), as at gain 1, so smaller than in `raw()`. `None` when there is none. `white_reference(None)` forgets it, on the board too.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
if hand.white_reference() is None:
    print("calibrate the white first")`},"GestureSensor.stored_calibration":{k:"method",sig:["stored_calibration() -> dict"],doc:'What the board has kept for this port, each with its name. `"calibrated"` is `True` when there is a black or a white, `"black"` and `"white"` are the two, and `"chip"` is the kind of sensor that took them: a port keeps them for one sensor only. `"error"` says why the last one was not kept.',ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.stored_calibration())`},"GestureSensor.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Forget the black and the white of this port, and the gain settings kept with them. Stop the motors first. It gives `True` when the board has nothing of them left, and `False` when a motor still drives: then call `stored_calibration()` after it has stopped.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.clear_calibration())`},"GestureSensor.detectable_colors":{k:"method",sig:["detectable_colors() -> Sequence[Color]","detectable_colors(colors: Sequence[Color], /) -> None"],doc:"The colours that `color()` chooses from. With none given it shows them; give a list and it chooses from those alone.",ex:`from evn import GestureSensor, Color

hand = GestureSensor(7)
hand.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
print(hand.color())`},"GestureSensor.ambient":{k:"method",sig:["ambient() -> int"],doc:"How much light of the room reaches the sensor, from 0 to 100 %: 100 is the most that it can measure.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.ambient())`},"GestureSensor.engines":{k:"method",sig:["engines() -> Tuple[bool, bool, bool]","engines(*, colour: Optional[bool] = None, proximity: Optional[bool] = None, gesture: Optional[bool] = None) -> None"],doc:"Switch the three jobs of the sensor on or off with `True` or `False`: `colour`, `proximity` and `gesture` (the waves). All three are on at the start. With nothing given it shows them, in that order.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.engines(gesture=False)
print(hand.engines())`},"GestureSensor.gain":{k:"method",sig:["gain() -> Tuple[int, int, int]","gain(*, colour: Optional[int] = None, proximity: Optional[int] = None, gesture: Optional[int] = None) -> None"],doc:"How many times the sensor strengthens what it measures: 1, 4, 16 or 64 for `colour`, and 1, 2, 4 or 8 for `proximity` and `gesture`. With nothing given it shows the three, which are 4 each unless you stored another for the colour.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.gain(colour=16)  # for a dim room
print(hand.raw())`},"GestureSensor.integration_time":{k:"method",sig:["integration_time() -> float","integration_time(ms: float, /) -> float"],doc:"How long one colour measurement takes, in milliseconds: 2.78 to 711.7, and 2.78 if you never stored another. Longer gives finer numbers, but fewer of them a second. It gives the time that is set, in steps of 2.78.",u:{ms:"ms"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.integration_time(100))`},"GestureSensor.led":{k:"method",sig:["led() -> Tuple[float, float, int]","led(*, proximity: Optional[float] = None, gesture: Optional[float] = None, boost: Optional[int] = None) -> None"],doc:"How strongly the sensor shines the light that you cannot see: 100, 50, 25 or 12.5 mA for `proximity` and for `gesture`, and `boost` makes both stronger, 100, 150, 200 or 300 %. More light sees a hand from further away. With nothing given it shows the three.",u:{proximity:"mA",gesture:"mA",boost:"%"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.led(proximity=50)
print(hand.led())`},"GestureSensor.pulses":{k:"method",sig:["pulses() -> Tuple[Tuple[int, int], Tuple[int, int]]","pulses(*, proximity: Optional[Tuple[int, int]] = None, gesture: Optional[Tuple[int, int]] = None) -> None"],doc:"How many flashes of light the sensor sends for one measurement, 1 to 64, and how long each is: 4, 8, 16 or 32 microseconds. Give both for `proximity` or for `gesture`. More light sees further. You seldom need this.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.pulses(proximity=(16, 16))
print(hand.pulses())`},"GestureSensor.gesture_config":{k:"method",sig:["gesture_config() -> Tuple[int, int, int, int, float, int, int]","gesture_config(*, entry: Optional[int] = None, exit: Optional[int] = None, fifo_threshold: Optional[int] = None, dimensions: Optional[int] = None, wait: Optional[float] = None, exit_mask: Optional[int] = None, exit_persistence: Optional[int] = None) -> None"],doc:"When a wave begins and ends: it begins when `proximity()` is above `entry` (30 as the sensor starts) and ends when what the sensor sees falls below `exit` (20), each from 0 to 255. The other settings are for testing. You seldom need this.",u:{wait:"ms"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.gesture_config(entry=60)  # only hands that are nearer
print(hand.gesture_config())`},"GestureSensor.thresholds":{k:"method",sig:["thresholds() -> Tuple[int, int, int, int, int, int]","thresholds(*, als: Optional[Tuple[int, int, int]] = None, proximity: Optional[Tuple[int, int, int]] = None) -> None"],doc:"The chip's own alarm, for testing: a lowest number, a highest number and how many measurements in a row, for the light (`als`) or for `proximity`. The alarm may never go off on this board, so use an `if` with `proximity()` instead.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.thresholds(proximity=(0, 50, 2))
print(hand.thresholds())`},"GestureSensor.status":{k:"method",sig:["status() -> Tuple[bool, bool, bool, bool, bool]"],doc:"Five answers, each `True` or `False`, for testing: the alarm for light, the alarm for nearness, too much light for the colours, too much light for the nearness, and is it watching a wave now?",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print("watching a wave:", hand.status()[4])`},"GestureSensor.clear_interrupts":{k:"method",sig:["clear_interrupts() -> None"],doc:"Make both alarms of `thresholds()` show `False` again in `status()`, until the next time. You seldom need this.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.clear_interrupts()
print(hand.status())`},"GestureSensor.offsets":{k:"method",sig:["offsets() -> Tuple[int, int, int, int, int, int]","offsets(prox_ur: int, prox_dl: int, g_up: int, g_down: int, g_left: int, g_right: int, /) -> None"],doc:"Six corrections for a sensor that sits behind a cover, where the cover throws some light back: two for nearness, four for the waves. 1 to 127 corrects one way, 129 to 255 the other, 0 not at all. With none given it shows them. You seldom need this.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.offsets(10, 10, 0, 0, 0, 0)
print(hand.offsets())`},"GestureSensor.photodiodes":{k:"method",sig:["photodiodes() -> Tuple[int, bool]","photodiodes(mask: Optional[int] = None, compensate: Optional[bool] = None) -> None"],doc:"Which of the four eyes of the sensor do not measure nearness: `mask` is 0 for none (as it starts), and 1, 2, 4 or 8 for one of them, or their sum. `compensate=True` makes up for the missing ones. You seldom need this.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
hand.photodiodes(1, True)
print(hand.photodiodes())`},"GestureSensor.wait_time":{k:"method",sig:["wait_time() -> float","wait_time(ms: float, /) -> float"],doc:"A pause after each measurement of colour and nearness, in milliseconds: 0 (none, as the sensor starts) to 8540. It gives the pause that is set. You seldom need this: it saves a little power, and new measurements come less often.",u:{ms:"ms"},ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.wait_time(100))`},"GestureSensor.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds. It grows while something stays close above the sensor: it then waits for the end of a wave, and measures nothing else.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.age())`},"GestureSensor.id":{k:"method",sig:["id() -> int"],doc:"The number inside the chip that says which one it is: 171 or 168. You seldom need this: it is for checking a sensor that you do not know.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.id())`},"GestureSensor.close":{k:"method",sig:["close() -> None"],doc:"Let go of the sensor and free its port, so that another sensor can use the port.",ex:`from evn import GestureSensor

hand = GestureSensor(7)
print(hand.color())
hand.close()`},DistanceSensor:{k:"class",sig:["DistanceSensor(port: int, /)"],doc:"A distance sensor on I2C port 1 to 16. It sends out light that you cannot see and measures, in mm, how far away the nearest thing in front of it is.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
print(front.distance())`},"DistanceSensor.distance":{k:"method",sig:["distance() -> Optional[int]"],doc:"How far away the thing in front is, in mm, or `None` when the sensor has no good measurement. Often nothing is near enough then, but `None` does not promise that the way is free. Ask for `None` first: Python cannot compare it with a number.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
gap = front.distance()
if gap is not None and gap < 100:
    print("closer than 10 cm")`},"DistanceSensor.read":{k:"method",sig:["read() -> Optional[int]"],doc:"Wait for a new measurement, then give it: the distance in mm, or `None` when the measurement was not good.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
print(front.read())`},"DistanceSensor.raw":{k:"method",sig:["raw() -> Tuple[int, str, int, float, float, float]"],doc:"The newest measurement as the sensor gives it, good or not: the distance in mm, the word of `status()`, the sensor's own status number, how much light came back, how much other light there was, and how many of its light cells it used. It is for a test of the sensor; use `distance()` in your programs.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
print(front.raw())`},"DistanceSensor.status":{k:"method",sig:["status() -> str"],doc:"Was the last measurement good? `'valid'` says yes. Every other word says why there is no distance.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
if front.status() != "valid":
    print("no distance:", front.status())`},"DistanceSensor.timing_budget":{k:"method",sig:["timing_budget() -> float","timing_budget(ms: float, /) -> None"],doc:"How long one measurement takes, in ms: 33 as the sensor starts, and you can choose 20 to 1000. Longer is more exact, but gives fewer measurements.",u:{ms:"ms"},ex:`from evn import DistanceSensor

front = DistanceSensor(5)
front.timing_budget(200)  # slow and exact
print(front.read())`},"DistanceSensor.signal_rate_limit":{k:"method",sig:["signal_rate_limit() -> float","signal_rate_limit(mcps: float, /) -> None"],doc:"How much light must come back before a distance counts, in million counts a second: 0.25 as the sensor starts, and you can choose 0 to 511.99. With a smaller number it sees farther, but gives more wrong distances. You seldom need this: `profile()` sets it for you.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
front.signal_rate_limit(0.1)
print(front.read())`},"DistanceSensor.vcsel_periods":{k:"method",sig:["vcsel_periods() -> Tuple[int, int]","vcsel_periods(pre: int, final: int, /) -> None"],doc:'The time between the sensor\'s light pulses, in ticks of its own clock, for its two steps. The first takes 12, 14, 16 or 18, the second 8, 10, 12 or 14; it starts at 14 and 10. Longer sees farther. You seldom need this: `profile("long_range")` sets it for you.',ex:`from evn import DistanceSensor

front = DistanceSensor(5)
front.vcsel_periods(18, 14)
print(front.read())`},"DistanceSensor.inter_measurement":{k:"method",sig:["inter_measurement() -> int","inter_measurement(ms: int, /) -> None"],doc:"The time from the start of one measurement to the start of the next, in ms: 0 to 60000. 0, as the sensor starts, measures without a pause. With 100 it measures 10 times a second. You seldom need this.",u:{ms:"ms"},ex:`from evn import DistanceSensor

front = DistanceSensor(5)
front.inter_measurement(100)  # 10 times a second
print(front.read())`},"DistanceSensor.profile":{k:"method",sig:["profile(name: str, /) -> None"],doc:"How the sensor measures: `'default'`, `'high_speed'` (sooner, less exact), `'high_accuracy'` (later, more exact) or `'long_range'` (farther).",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
front.profile("high_accuracy")
print(front.read())`},"DistanceSensor.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
print(front.age())`},"DistanceSensor.sample_time":{k:"method",sig:["sample_time() -> int"],doc:"When the last distance that you read was measured, in microseconds on the clock of `time.ticks_us()`. You need it only for `pose.correct()`, which takes it as `at=`. Read a distance first.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
print(front.distance())
print(front.sample_time())`},"DistanceSensor.close":{k:"method",sig:["close() -> None"],doc:"Stop the sensor and free its port. A program seldom needs this.",ex:`from evn import DistanceSensor

front = DistanceSensor(5)
print(front.distance())
front.close()`},IMU:{k:"class",sig:["IMU(port: int, *, calibrate: bool = False)"],doc:"A motion sensor on I2C port 1 to 16: it knows which way the robot faces and how it leans. Keep the robot still until `ready()` is `True`.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
print(imu.heading())`,init:"`calibrate=True` measures the sensor again first: about 2 seconds, with the robot still on a level floor. The board keeps the result, so later programs do not need it."},"IMU.calibrate":{k:"method",sig:["calibrate(wait: bool = True, *, pose: int = 0) -> Optional[dict]"],doc:'Measure the sensor\'s own errors: about 2 seconds, with the robot still on a level floor. The board keeps the result for this port, so later programs start with it. It gives the same answer as `calibration()`. With `wait=False` the program goes on at once: then ask `calibration()` until `"busy"` is `False`, or nothing is kept.',ex:`from evn import IMU

imu = IMU(8)
print("keep still")
imu.calibrate()
print("done")`},"IMU.calibration":{k:"method",sig:["calibration() -> dict"],doc:'The calibration that the board keeps for this port, as a dictionary. `"calibrated"` is `True` when there is one, `"busy"` while `calibrate(wait=False)` still measures. `"error"` says why the last one failed, `"warning"` what it had to leave out.',ex:`from evn import IMU

imu = IMU(8)
if not imu.calibration()["calibrated"]:
    print("calibrate the sensor first")`},"IMU.find_front":{k:"method",sig:["find_front() -> str"],doc:"Find which way the sensor faces on the robot. Call `calibrate()` first, on a level floor. Then, when this waits, tip the robot nose down by 20 to 45 degrees and hold it still for 2 seconds. It gives the sensor's direction that points forward, such as `'x'`, and the board keeps it with the calibration.",ex:`from evn import IMU

imu = IMU(8)
imu.calibrate()
print("lift the back of the robot and hold it still")
print(imu.find_front())`},"IMU.cancel_calibration":{k:"method",sig:["cancel_calibration() -> None"],doc:"Give up a calibration that `calibrate(wait=False)` started. The sensor goes on with the one it had before.",ex:`from evn import IMU

imu = IMU(8)
imu.calibrate(wait=False)
imu.cancel_calibration()`},"IMU.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Forget the calibration of this port, on the board too. The robot must then stand still for longer before `ready()`. `True` says that it is gone; `False` that the board still has to erase it, because a motor is running.",ex:`from evn import IMU

imu = IMU(8)
print(imu.clear_calibration())  # True`},"IMU.quaternion":{k:"method",sig:["quaternion() -> Tuple[float, float, float, float]"],doc:"How the robot stands, as four numbers from -1 to 1: (w, x, y, z). You seldom need this: it is for programs that calculate in three dimensions. `heading()` and `tilt()` say the same in degrees.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
w, x, y, z = imu.quaternion()
print(w, x, y, z)`},"IMU.heading":{k:"method",sig:["heading() -> float"],doc:"Which way the robot faces, in degrees. It starts at 0; a turn to the right counts up, a turn to the left down, and it goes on past 360. Wait for `ready()` first.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
print(imu.heading())`},"IMU.reset_heading":{k:"method",sig:["reset_heading(angle: float = 0, /) -> None"],doc:"Make the way that the robot faces now read 0, or the `angle` you give, in degrees. The robot does not move.",u:{angle:"deg"},ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
imu.reset_heading()
print(imu.heading())  # about 0`},"IMU.up":{k:"method",sig:["up() -> int"],doc:"Which side of the robot is up now, as a `Side`: `Side.TOP` when it stands on its wheels, `Side.LEFT` when it lies on its right side.",ex:`from evn import IMU, Side, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
if imu.up() == Side.TOP:
    print("on its wheels")`},"IMU.stationary":{k:"method",sig:["stationary() -> bool"],doc:"`True` when the robot has stood still for the last quarter of a second. `settings()` says what counts as still.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.stationary():
    wait(10)
print("it stands still")`},"IMU.ready":{k:"method",sig:["ready() -> bool"],doc:"`True` once the sensor has settled and `heading()` can be trusted. Until then keep the robot still, with its motors stopped. With no stored calibration that can take half a minute.",ex:`from evn import IMU, wait

imu = IMU(8)
print("keep still")
while not imu.ready():
    wait(10)
print("ready")`},"IMU.heading_confidence":{k:"method",sig:["heading_confidence() -> float"],doc:"How steady `heading()` is: 0 before `ready()`, 0.5 when it may still creep a little, 1 when the sensor has measured its own error. For the best heading, keep the robot still until it is 1, for up to 30 seconds, then call `reset_heading()`.",ex:`from evn import IMU, StopWatch, wait

imu = IMU(8)
watch = StopWatch()
while imu.heading_confidence() < 1 and watch.time() < 30000:
    wait(10)
imu.reset_heading()
print(imu.heading_confidence())`},"IMU.settings":{k:"method",sig:["settings() -> Tuple[float, float, float]","settings(*, angular_velocity_threshold: Optional[float] = None, acceleration_threshold: Optional[float] = None, heading_correction: Optional[float] = None) -> None"],doc:"What counts as still, and a correction for turns. The first two numbers are how much a still robot's readings may change: 2 degrees a second, and 2500 mm a second each second, until you set them. `heading_correction` is what `heading()` really read after one full turn, in degrees: 360 until you set it.",u:{angular_velocity_threshold:"deg/s",acceleration_threshold:"mm/s^2",heading_correction:"deg"},ex:`from evn import IMU

imu = IMU(8)
imu.settings(heading_correction=362)
print(imu.settings())`},"IMU.tilt":{k:"method",sig:["tilt() -> Tuple[float, float]"],doc:"How the robot leans, in degrees: (pitch, roll). Pitch is above 0 with the nose up, roll with the left side up. Both are 0 on a level floor.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
pitch, roll = imu.tilt()
print(pitch, roll)`},"IMU.euler":{k:"method",sig:["euler() -> Tuple[float, float, float]"],doc:"How the robot stands, as three angles in degrees: (yaw, pitch, roll). Yaw is `heading()`, but only from -180 to 180: above 0 is to the right. Pitch is above 0 with the nose up, roll with the left side up.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
yaw, pitch, roll = imu.euler()
print(yaw, pitch, roll)`},"IMU.acceleration":{k:"method",sig:["acceleration() -> Tuple[float, float, float]"],doc:"How hard the robot is pushed along three lines: (forward, left, up), in mm/s\xB2. Standing still on a level floor it reads about 9800 up: that is gravity.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
forward, left, up = imu.acceleration()
print(up)`},"IMU.linear_acceleration":{k:"method",sig:["linear_acceleration() -> Tuple[float, float, float]"],doc:"How hard the robot speeds up along three lines, without the Earth's pull: (forward, left, up), in mm/s\xB2. All three are near 0 while it stands still, and also while it drives straight on at one speed.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
forward, left, up = imu.linear_acceleration()
print(forward)`},"IMU.gravity":{k:"method",sig:["gravity() -> Tuple[float, float, float]"],doc:"Which way is up, seen from the robot: three numbers from -1 to 1, (forward, left, up). On a level floor they are 0, 0 and 1; with the nose straight up, 1, 0 and 0.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
forward, left, up = imu.gravity()
print(up)  # about 1`},"IMU.angular_velocity":{k:"method",sig:["angular_velocity() -> Tuple[float, float, float]"],doc:"How fast the robot turns round three lines, in degrees a second: (x, y, z). The third is turning on the floor: above 0 is to the left.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
x, y, z = imu.angular_velocity()
print(z)`},"IMU.raw":{k:"method",sig:["raw() -> Tuple[Tuple[int, int, int], Tuple[int, int, int]]"],doc:"The newest measurement as the sensor counts it: three numbers for the push and three for the turning, each along the robot's forward, left and up, as `axes()` says the sensor sits. They are for a test of the sensor; use `acceleration()` and `angular_velocity()` in your programs.",ex:`from evn import IMU

imu = IMU(8)
push, turning = imu.raw()
print(push)
print(turning)`},"IMU.read":{k:"method",sig:["read() -> Union[Tuple[float, float, float], Tuple[Tuple[float, float, float], Tuple[float, float, float]]]"],doc:"Wait for a new measurement, then give how the robot stands, in degrees: (yaw, pitch, roll), as `euler()` does. After `dmp(False)` it gives two groups of three instead: the push along three lines (1 is the Earth's pull) and the turning in degrees a second.",ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
yaw, pitch, roll = imu.read()
print(yaw, pitch, roll)`},"IMU.temperature":{k:"method",sig:["temperature() -> float"],doc:"How warm the sensor's chip is, in degrees Celsius. It warms itself a little, so this is not the temperature of the room.",ex:`from evn import IMU

imu = IMU(8)
print(imu.temperature())`},"IMU.tap":{k:"method",sig:["tap() -> Optional[Tuple[str, int]]"],doc:"Was the sensor tapped? It gives the direction, such as `'z up'`, and 1 or 2 taps, or `None` when there was no new one. x is forward, y left and z up. Tap it firmly. Each tap is told once.",ex:`from evn import IMU, StopWatch, wait

imu = IMU(8)
watch = StopWatch()
while watch.time() < 5000:  # for five seconds
    tap = imu.tap()
    if tap is not None:
        print(tap)
    wait(10)`},"IMU.screen_orientation":{k:"method",sig:["screen_orientation() -> Optional[str]"],doc:"Which way round a screen on the sensor would be, as on a phone: `'portrait'`, `'landscape'`, `'reverse portrait'` or `'reverse landscape'`. It tells each change once, and is `None` when nothing changed. You seldom need this on a robot: `up()` says which side is up.",ex:`from evn import IMU, StopWatch, wait

imu = IMU(8)
watch = StopWatch()
while watch.time() < 5000:  # for five seconds
    way = imu.screen_orientation()
    if way is not None:
        print(way)
    wait(10)`},"IMU.calibrate_gyro":{k:"method",sig:["calibrate_gyro(samples: int = 500, /) -> Optional[Tuple[int, int, int]]"],doc:"You seldom need this: only after `dmp(False)`. With the robot still, it measures how much the sensor turns by mistake and takes that off from then on. `samples` is how many measurements it uses, 1 to 65535. Without `dmp(False)` the sensor does this by itself, and the answer is `None`.",ex:`from evn import IMU

imu = IMU(8)
imu.dmp(False)
print("keep still")
print(imu.calibrate_gyro(500))`},"IMU.ranges":{k:"method",sig:["ranges() -> Tuple[int, int]","ranges(*, gyro: Optional[int] = None, accel: Optional[int] = None) -> None"],doc:"The most that the sensor can measure: turning in degrees a second, and push in times the Earth's pull. It starts at 2000 and 2. `dmp(False)` makes them 2000 and 16, and only after it can you choose: 250, 500, 1000 or 2000 for `gyro`, and 2, 4, 8 or 16 for `accel`. You seldom need this.",u:{gyro:"deg/s",accel:"g"},ex:`from evn import IMU

imu = IMU(8)
imu.dmp(False)
imu.ranges(gyro=500, accel=4)
print(imu.ranges())  # (500, 4)`},"IMU.filter":{k:"method",sig:["filter() -> Tuple[int, int]","filter(*, gyro: Optional[int] = None, accel: Optional[int] = None) -> None"],doc:"How much the sensor smooths its readings. It leaves out what shakes faster than this many times a second: 184 at the start, and a smaller number is smoother but later. `gyro` takes 184, 92, 41, 20, 10 or 5; `accel` takes those and 460. You seldom need this.",u:{gyro:"Hz",accel:"Hz"},ex:`from evn import IMU

imu = IMU(8)
imu.filter(gyro=92, accel=41)
print(imu.filter())  # (92, 41)`},"IMU.sample_rate":{k:"method",sig:["sample_rate() -> int","sample_rate(hz: int, /) -> None"],doc:"How many times a second the sensor measures. It starts at 200 and takes 12 to 200. After `dmp(False)` it starts at 1000 and takes 4 to 1000; there a smaller number leaves the program more time. You seldom need to change it.",u:{hz:"Hz"},ex:`from evn import IMU

imu = IMU(8)
print(imu.sample_rate())  # 200`},"IMU.dmp":{k:"method",sig:["dmp() -> bool","dmp(enable: bool, *, rate: Optional[int] = None, tap: bool = True, orientation: bool = True, gyro_cal: bool = True) -> None"],doc:"Is the sensor's own motion processor (the DMP) on? `dmp(False)` switches it off: `heading()` then adds up the turning speed, and there is no `tilt()`.",u:{rate:"Hz"},ex:`from evn import IMU, wait

imu = IMU(8)
while not imu.ready():
    wait(10)
print(imu.dmp())  # True`},"IMU.axes":{k:"method",sig:["axes() -> Tuple[str, str]","axes(*, top: Optional[str] = None, front: Optional[str] = None) -> None"],doc:"Which of the sensor's own directions point up and forward: `'x'`, `'-x'`, `'y'` and so on, as printed on the sensor. Set them with `top=` and `front=` when it is mounted upside down, on its side or turned round: `heading()` needs the right `top`.",ex:`from evn import IMU

imu = IMU(8)
top, front = imu.axes()
print("up:", top, "forward:", front)`},"IMU.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import IMU

imu = IMU(8)
print(imu.age())`},"IMU.close":{k:"method",sig:["close() -> None"],doc:"Stop the motion sensor and free its port. The board keeps the calibration. A program seldom needs this.",ex:`from evn import IMU

imu = IMU(8)
print(imu.temperature())
imu.close()`},MatrixLED:{k:"class",sig:["MatrixLED(port: int, addr: Optional[int] = None)"],doc:"A square of 8 by 8 small lights on I2C port 1 to 16. It shows a picture, a number, or a text one letter at a time. Rows count from the top and columns from the left, both from 0 to 7.",ex:`from evn import MatrixLED, Icon

matrix = MatrixLED(9)
matrix.icon(Icon.HAPPY)`,init:"`addr=None` uses the EVN matrix's 0x71."},"MatrixLED.brightness":{k:"method",sig:["brightness() -> int","brightness(level: int, /) -> None"],doc:"How bright the whole matrix is, from 1 to 16. It starts at 16, the brightest. With nothing in the brackets it gives the number now.",ex:`from evn import MatrixLED, Icon

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)
matrix.brightness(4)
print(matrix.brightness())  # 4`},"MatrixLED.blink":{k:"method",sig:["blink() -> float","blink(hz: float, /) -> None"],doc:"Let the whole picture blink by itself: 2, 1 or 0.5 times a second. 0 ends it. With nothing in the brackets it gives the number that is set.",u:{hz:"Hz"},ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)
matrix.blink(2)
wait(3000)
matrix.blink(0)`},"MatrixLED.on":{k:"method",sig:["on(enable: bool = True, /) -> None"],doc:"Switch the matrix on again after `off()`. The picture comes back, with what you drew in the meantime.",ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)
matrix.off()
wait(1000)
matrix.on()`},"MatrixLED.off":{k:"method",sig:["off() -> None"],doc:"Make the matrix dark but keep its picture: `on()` shows it again. To wipe the picture, use `clear()`.",ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)
wait(1000)
matrix.off()`},"MatrixLED.clear":{k:"method",sig:["clear() -> None"],doc:"Wipe the picture: every light goes off.",ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)
wait(1000)
matrix.clear()`},"MatrixLED.fill":{k:"method",sig:["fill() -> None"],doc:"Light every light of the matrix.",ex:`from evn import MatrixLED, wait

matrix = MatrixLED(9)
matrix.fill()
wait(1000)
matrix.clear()`},"MatrixLED.show":{k:"method",sig:["show() -> None"],doc:"Send the picture to the matrix now, and wait until it is there. You seldom need this: what you draw appears by itself, a moment later.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.pixel(3, 4)
matrix.show()`},"MatrixLED.raw":{k:"method",sig:["raw() -> bytes","raw(frame: bytes, /) -> None","raw(led: int, on: bool, /) -> None"],doc:"You seldom need this: the lights as the matrix's chip numbers them, 0 to 127, whichever edge is up. `raw(5, True)` lights number 5, `raw()` gives all of them as 16 bytes, and `raw(frame)` sets them all. For a light in a row and a column, use `pixel()`.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.raw(5, True)
print(len(matrix.raw()))  # 16`},"MatrixLED.keys":{k:"method",sig:["keys() -> bytes","keys(enable: bool, /) -> None"],doc:"You seldom need this: the matrix's chip can also read push buttons, but the EVN matrix has none, so all 6 bytes are 0. For a board with buttons, call `keys(True)` first, and `keys()` a moment later.",ex:`from evn import MatrixLED, wait

matrix = MatrixLED(9)
matrix.keys(True)
wait(100)
print(matrix.keys())`},"MatrixLED.pixel":{k:"method",sig:["pixel(row: int, column: int, brightness: Union[int, float, bool] = 100) -> None"],doc:"Light one light: `row` is 0 to 7 from the top, `column` 0 to 7 from the left. A `brightness` of 0 switches it off. Every other number lights it fully: only the whole matrix can be dimmed, with `brightness()`.",ex:`from evn import MatrixLED, wait

matrix = MatrixLED(9)
matrix.pixel(0, 7)  # the top right corner
wait(1000)
matrix.pixel(0, 7, 0)`},"MatrixLED.get":{k:"method",sig:["get(row: int, column: int, /) -> bool"],doc:"`True` when the light in this row and column of your picture is on. Both count from 0 to 7, the row from the top and the column from the left.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.pixel(2, 5)
print(matrix.get(2, 5))  # True
print(matrix.get(5, 2))  # False`},"MatrixLED.hline":{k:"method",sig:["hline(row: int, col0: int, col1: int, on: bool = True, /) -> None"],doc:"Draw a line across: in row `row`, from column `col0` to column `col1`, all from 0 to 7. `False` at the end switches those lights off.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.hline(3, 0, 7)  # row 3, from edge to edge`},"MatrixLED.vline":{k:"method",sig:["vline(column: int, row0: int, row1: int, on: bool = True, /) -> None"],doc:"Draw a line down: in column `column`, from row `row0` to row `row1`, all from 0 to 7. `False` at the end switches those lights off.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.vline(0, 2, 7)  # column 0, a bar 6 lights high`},"MatrixLED.rect":{k:"method",sig:["rect(row0: int, col0: int, row1: int, col1: int, on: bool = True, /) -> None"],doc:"Light a filled rectangle, from the corner in row `row0` and column `col0` to the corner in row `row1` and column `col1`, all from 0 to 7. `False` at the end switches those lights off.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.rect(1, 1, 6, 6)
matrix.rect(3, 3, 4, 4, False)  # a hole in the middle`},"MatrixLED.bitmap":{k:"method",sig:["bitmap(rows: Union[bytes, Sequence[int], Sequence[Sequence[int]]], /) -> None"],doc:"Show your own picture: 8 rows from the top, each with 8 digits from the left. Write a row as `0b` and its digits: 1 is a light that is on, 0 one that is off.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.bitmap([0b00111100,
               0b01000010,
               0b10100101,
               0b10000001,
               0b10100101,
               0b10011001,
               0b01000010,
               0b00111100])`},"MatrixLED.image":{k:"method",sig:["image(matrix: Union[bytes, Sequence[int], Sequence[Sequence[int]]], /) -> None"],doc:"Show your own picture. It does the same as `bitmap()`: 8 rows from the top, each written as `0b` and 8 digits, 1 for a light that is on.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
stripes = [0b11111111, 0b00000000] * 4
matrix.image(stripes)`},"MatrixLED.icon":{k:"method",sig:["icon(icon: bytes, /) -> None"],doc:"Show a picture from `Icon`, such as a heart, a face or an arrow. It replaces what was there.",ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)
wait(1000)
matrix.icon(Icon.ARROW_UP)`},"MatrixLED.char":{k:"method",sig:["char(char: str, /) -> None"],doc:"Show one letter, digit or sign. For a whole word, use `text()`.",ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.char("A")`},"MatrixLED.number":{k:"method",sig:["number(number: int, /) -> None"],doc:"Show a whole number from -99 to 99. Below 0 a small dash stands before one digit, and a single light at the left edge before two.",ex:`from evn import MatrixLED, wait

matrix = MatrixLED(9)
for number in range(3, -1, -1):
    matrix.number(number)
    wait(1000)`},"MatrixLED.text":{k:"method",sig:["text(text: str, on: int = 500, off: int = 50, *, wait: bool = True) -> None"],doc:"Show a text of up to 63 characters, one character at a time. Each is lit for `on` milliseconds (ms), with `off` ms of dark after it. The program waits for the end; with `wait=False` it goes on at once.",u:{on:"ms",off:"ms"},ex:`from evn import MatrixLED

matrix = MatrixLED(9)
matrix.text("GO")
matrix.text("EVN", on=300, off=100)`},"MatrixLED.animate":{k:"method",sig:["animate(matrices: Sequence[Union[bytes, Sequence[int], Sequence[Sequence[int]]]], interval: int, /) -> None"],doc:"Show up to 32 pictures in turn, over and over, each for `interval` milliseconds (ms). The program goes on at once. The next thing you draw ends it, and so does `stop()`.",u:{interval:"ms"},ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.animate([Icon.HAPPY, Icon.SAD], 500)
wait(3000)
matrix.clear()`},"MatrixLED.animating":{k:"method",sig:["animating() -> bool"],doc:"`True` while `animate()` or a `text()` with `wait=False` is still running.",ex:`from evn import MatrixLED, wait

matrix = MatrixLED(9)
matrix.text("EVN", wait=False)
while matrix.animating():
    wait(10)
print("done")`},"MatrixLED.stop":{k:"method",sig:["stop() -> None"],doc:"End `animate()` or a running `text()`. The picture that shows at that moment stays.",ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.animate([Icon.HAPPY, Icon.SAD], 500)
wait(3000)
matrix.stop()`},"MatrixLED.orientation":{k:"method",sig:["orientation() -> Union[int, Tuple[bool, bool, bool]]","orientation(up: int, /) -> None","orientation(*, invert_x: bool = False, invert_y: bool = False, swap_xy: bool = False) -> None"],doc:"Say which edge of the matrix is up on your robot: `Side.TOP`, `Side.RIGHT`, `Side.BOTTOM` or `Side.LEFT`. What you draw after it stands upright. With nothing in the brackets it gives the edge that is set.",ex:`from evn import MatrixLED, Icon, Side

matrix = MatrixLED(9)
matrix.orientation(Side.RIGHT)
matrix.icon(Icon.HAPPY)`},"MatrixLED.close":{k:"method",sig:["close() -> None"],doc:"Switch the matrix off and free its port, so that another `MatrixLED` can use the port.",ex:`from evn import MatrixLED, Icon, wait

matrix = MatrixLED(9)
matrix.icon(Icon.HEART)
wait(1000)
matrix.close()`},SevenSegmentLED:{k:"class",sig:["SevenSegmentLED(port: int, addr: Optional[int] = None)"],doc:"Four large digits on I2C port 1 to 16, like those of a digital clock: for a number, a time or a short word. The places count from 0 at the left to 3 at the right.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.number(2027)`,init:"`addr=None` uses the EVN seven-segment board's 0x74."},"SevenSegmentLED.brightness":{k:"method",sig:["brightness() -> int","brightness(level: int, /) -> None"],doc:"How bright all the digits are, from 1 to 16. They start at 16, the brightest. With nothing in the brackets it gives the number now.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.number(10)
digits.brightness(4)`},"SevenSegmentLED.blink":{k:"method",sig:["blink() -> float","blink(hz: float, /) -> None"],doc:"Let all the digits blink by themselves: 2, 1 or 0.5 times a second. 0 ends it. With nothing in the brackets it gives the number that is set.",u:{hz:"Hz"},ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.number(0)
digits.blink(2)
wait(3000)
digits.blink(0)`},"SevenSegmentLED.on":{k:"method",sig:["on(enable: bool = True, /) -> None"],doc:"Switch the digits on again after `off()`. What they showed comes back, with what you changed in the meantime.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.number(10)
digits.off()
wait(1000)
digits.on()`},"SevenSegmentLED.off":{k:"method",sig:["off() -> None"],doc:"Make the digits dark but keep what they show: `on()` shows it again. To wipe it, use `clear()`.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.number(10)
wait(1000)
digits.off()`},"SevenSegmentLED.clear":{k:"method",sig:["clear() -> None"],doc:"Wipe everything: the digits, the points and the colon go off.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.number(10)
wait(1000)
digits.clear()`},"SevenSegmentLED.fill":{k:"method",sig:["fill() -> None"],doc:"Light everything: all four digits as 8, the points and the colon.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.fill()
wait(1000)
digits.clear()`},"SevenSegmentLED.show":{k:"method",sig:["show() -> None"],doc:"Send the digits to the display now, and wait until they are there. You seldom need this: what you change appears by itself, a moment later.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.number(10)
digits.show()`},"SevenSegmentLED.raw":{k:"method",sig:["raw() -> bytes","raw(frame: bytes, /) -> None","raw(led: int, on: bool, /) -> None"],doc:"You seldom need this: the bars as the chip of the digits numbers them, 0 to 127. `raw(5, True)` lights number 5, `raw()` gives all of them as 16 bytes, and `raw(frame)` sets them all. For the bars of one digit, use `segments()`.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.raw(5, True)
print(digits.raw())`},"SevenSegmentLED.keys":{k:"method",sig:["keys() -> bytes","keys(enable: bool, /) -> None"],doc:"You seldom need this: the chip of the digits can also read push buttons, but the EVN display has none, so all 6 bytes are 0. For a board with buttons, call `keys(True)` first, and `keys()` a moment later.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.keys(True)
wait(100)
print(digits.keys())`},"SevenSegmentLED.digit":{k:"method",sig:["digit(position: int, value: int, /) -> None"],doc:"Show one digit, 0 to 9, at one place: `position` 0 is the left one and 3 the right one. The other places stay as they are.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.digit(0, 7)
digits.digit(3, 2)`},"SevenSegmentLED.char":{k:"method",sig:["char(position: int, letter: str, /) -> None"],doc:"Show one letter, digit, `-` or `_` at one place: `position` 0 is the left one and 3 the right one. The letters I, K, M, Q, S, V, W, X and Z have no shape here: they stop the program with an error.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.char(0, "P")
digits.digit(3, 1)`},"SevenSegmentLED.text":{k:"method",sig:["text(text: str, /) -> None"],doc:"Show up to 4 characters, from the left. A `.` lights the point of the character before it. The letters I, K, M, Q, S, V, W, X and Z have no shape here: they stop the program with an error.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.text("GO")
wait(1000)
digits.text("12.5")`},"SevenSegmentLED.number":{k:"method",sig:["number(value: Union[int, float], /) -> None"],doc:"Show a number. A whole number from -999 to 9999 stands at the right. One with a point fills all four places: 12.5 shows as 12.50, and digits that do not fit are cut off, not rounded.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.number(42)
wait(1000)
digits.number(3.14159)  # shows 3.141`},"SevenSegmentLED.integer":{k:"method",sig:["integer(value: int, /) -> None"],doc:"Show a whole number from -999 to 9999, at the right. `number()` does the same with a whole number, and takes one with a point too.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.integer(-42)`},"SevenSegmentLED.point":{k:"method",sig:["point(position: int, on: bool = True, /) -> None"],doc:"Light the point after one digit: `position` 0 is the left one and 3 the right one. `False` at the end switches it off. `number()` sets the points itself.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.integer(125)
digits.point(2)  # shows 12.5`},"SevenSegmentLED.colon":{k:"method",sig:["colon(on: bool = True, /) -> None"],doc:"Light the colon in the middle, for a time such as 12:34. `False` switches it off. Call it after `number()`, which switches it off too.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.number(1234)
digits.colon()  # shows 12:34`},"SevenSegmentLED.segments":{k:"method",sig:["segments(position: int, mask: int, /) -> None"],doc:"Light the bars of one digit as you like, for a sign of your own. Add up their numbers: top 1, upper right 2, lower right 4, bottom 8, lower left 16, upper left 32, middle 64, point 128. `position` is 0 (left) to 3.",ex:`from evn import SevenSegmentLED

digits = SevenSegmentLED(14)
digits.segments(0, 1 + 8 + 64)  # three bars across`},"SevenSegmentLED.clear_position":{k:"method",sig:["clear_position(position: int, clear_point: bool = True, /) -> None"],doc:"Wipe one digit and its point: `position` 0 is the left one and 3 the right one. With `False` at the end its point stays. The other digits stay as they are.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.number(1234)
wait(1000)
digits.clear_position(0)`},"SevenSegmentLED.close":{k:"method",sig:["close() -> None"],doc:"Switch the digits off and free their port, so that another `SevenSegmentLED` can use the port.",ex:`from evn import SevenSegmentLED, wait

digits = SevenSegmentLED(14)
digits.number(10)
wait(1000)
digits.close()`},Display:{k:"class",sig:["Display(port: int, addr: int = 0x3C, *, flip: bool = False)"],doc:"A small screen on I2C port 1 to 16: 128 pixels wide and 64 high. It holds 8 rows of 16 characters, and it draws lines, boxes and circles too. The EVN sign shows until your program draws something.",ex:`from evn import Display

screen = Display(11)
screen.write(0, "Hello")`},"Display.write":{k:"method",sig:["write(row: int, text: object, /) -> None"],doc:"Write `text`, or a number, on row `row`: 0 is the top row and 7 the bottom one. It replaces the whole row, and 16 characters fit.",ex:`from evn import Display, battery

screen = Display(11)
screen.write(0, "Battery in mV:")
screen.write(1, battery.voltage())`},"Display.label":{k:"method",sig:["label(row: int, text: object, /) -> None"],doc:'Write a name at the start of row `row` (0 to 7), such as "Angle: ". `data()` then writes its value after the name, as often as you like. `write()` on that row takes the label away.',ex:`from evn import Display

screen = Display(11)
screen.label(0, "Laps: ")
for lap in range(1, 4):
    screen.data(0, lap)`},"Display.data":{k:"method",sig:["data(row: int, value: object, /) -> None"],doc:"Write a value after the label of row `row` (0 to 7), and wipe what was left of the old value. In a loop only the value changes, and the label stays. `label()` writes the label.",ex:`from evn import Display, Motor

arm = Motor(3)
screen = Display(11)
screen.label(1, "Angle: ")
arm.run_angle(200, 90)
screen.data(1, arm.angle())`},"Display.text":{k:"method",sig:["text(col: int, row: int, text: object, invert: bool = False) -> int"],doc:"Write `text` from column `col` (0 to 15) of row `row` (0 to 7), and leave the rest of the row as it is. With `invert=True` the letters are dark on a lit ground. It gives how many characters it wrote.",ex:`from evn import Display

screen = Display(11)
screen.text(0, 2, "Lap")
screen.text(5, 2, 3, invert=True)`},"Display.clear":{k:"method",sig:["clear() -> None"],doc:"Wipe the whole screen, its labels too. The next `print()` of the screen starts at the top left again.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Ready")
wait(1000)
screen.clear()`},"Display.clear_row":{k:"method",sig:["clear_row(row: int, /) -> None"],doc:"Wipe one row, 0 (the top) to 7, and its label. The other rows stay.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Score")
screen.write(1, "Goal")
wait(1000)
screen.clear_row(1)`},"Display.pixel":{k:"method",sig:["pixel(x: int, y: int, /) -> bool","pixel(x: int, y: int, on: bool, /) -> None"],doc:"Light one pixel with `True`, or make it dark with `False`. `x` is 0 to 127 from the left, `y` 0 to 63 from the top. Without the last value it answers: `True` when that pixel is lit.",ex:`from evn import Display

screen = Display(11)
screen.pixel(64, 32, True)
print(screen.pixel(64, 32))`},"Display.line":{k:"method",sig:["line(x0: int, y0: int, x1: int, y1: int, on: bool = True, /) -> None"],doc:"Draw a thin line from (`x0`, `y0`) to (`x1`, `y1`), in pixels: x is 0 to 127 from the left, y 0 to 63 from the top. `False` at the end rubs the line out.",ex:`from evn import Display

screen = Display(11)
screen.line(0, 0, 127, 63)
screen.line(0, 63, 127, 0)`},"Display.rect":{k:"method",sig:["rect(x0: int, y0: int, x1: int, y1: int, on: bool = True, *, fill: bool = False) -> None"],doc:"Draw a rectangle from corner (`x0`, `y0`) to corner (`x1`, `y1`), in pixels: x is 0 to 127 from the left, y 0 to 63 from the top. `fill=True` fills it, and `on=False` rubs it out.",ex:`from evn import Display

screen = Display(11)
screen.rect(0, 0, 127, 63)
screen.rect(20, 20, 60, 40, fill=True)`},"Display.width":{k:"attribute",t:"int",doc:"How wide the screen is: 128 pixels. `x` goes from 0 to 127.",ex:`from evn import Display

screen = Display(11)
middle = screen.width // 2
screen.draw_circle(middle, 32, 20)`},"Display.height":{k:"attribute",t:"int",doc:"How high the screen is: 64 pixels. `y` goes from 0 at the top to 63 at the bottom.",ex:`from evn import Display

screen = Display(11)
middle = screen.height // 2
screen.draw_circle(64, middle, 20)`},"Display.draw_pixel":{k:"method",sig:["draw_pixel(x: int, y: int, color: Union[Color, bool] = True) -> None"],doc:"Light the pixel at `x` from the left and `y` from the top. `color=False` makes it dark. A place that is not on the screen is left out, without an error: `pixel()` stops the program there.",ex:`from evn import Display

screen = Display(11)
for x in range(0, 128, 4):
    screen.draw_pixel(x, 32)`},"Display.draw_line":{k:"method",sig:["draw_line(x1: int, y1: int, x2: int, y2: int, width: int = 1, color: Union[Color, bool] = True) -> None"],doc:"Draw a line from (`x1`, `y1`) to (`x2`, `y2`), in pixels from the top left. `width` is how thick it is, 1 to 64 pixels. `color=False` rubs it out. What lies off the screen is left out.",ex:`from evn import Display

screen = Display(11)
screen.draw_line(10, 50, 117, 50, width=4)`},"Display.draw_box":{k:"method",sig:["draw_box(x1: int, y1: int, x2: int, y2: int, r: int = 0, fill: bool = False, color: Union[Color, bool] = True) -> None"],doc:"Draw a box from corner (`x1`, `y1`) to corner (`x2`, `y2`), in pixels from the top left of the screen. `r` makes the corners round, by that many pixels. `fill=True` fills the box, and `color=False` rubs it out.",ex:`from evn import Display

screen = Display(11)
screen.draw_box(10, 10, 60, 40, r=5)
screen.draw_box(70, 10, 120, 40, fill=True)`},"Display.draw_circle":{k:"method",sig:["draw_circle(x: int, y: int, r: int, fill: bool = False, color: Union[Color, bool] = True) -> None"],doc:"Draw a circle around (`x`, `y`), in pixels from the top left. `r` is its radius, 0 to 255 pixels. `fill=True` fills it, and `color=False` rubs it out.",ex:`from evn import Display

screen = Display(11)
screen.draw_circle(64, 32, 30)
screen.draw_circle(64, 32, 10, fill=True)`},"Display.draw_text":{k:"method",sig:["draw_text(x: int, y: int, text: object, text_color: Union[Color, bool] = True, background_color: Union[Color, bool, None] = None) -> None"],doc:"Write `text` at any pixel: the first letter's top left corner is at (`x`, `y`). `set_font()` chooses the size of the letters. For text in rows, `write()` is easier.",ex:`from evn import Display

screen = Display(11)
screen.draw_box(0, 0, 127, 63)
screen.draw_text(44, 28, "Hello")`},"Display.set_font":{k:"method",sig:["set_font(font: str, /) -> None"],doc:"Choose the letters of `draw_text()`: `'normal'`, 8 pixels wide, or `'small'`, 4 pixels wide, so that twice as many fit on a line. Everything else that writes, such as `write()`, stays normal.",ex:`from evn import Display

screen = Display(11)
screen.set_font("small")
screen.draw_text(0, 0, "Small letters: 32 fit on a line")`},"Display.print":{k:"method",sig:['print(*args: object, sep: str = " ", end: str = "\\n") -> None'],doc:"Print on the screen as `print()` does on the computer: each call starts a new line. A long line goes on in the next row, and when the screen is full, everything moves up.",ex:`from evn import Display

screen = Display(11)
for number in range(1, 11):
    screen.print("Line", number)`},"Display.mirror":{k:"method",sig:["mirror() -> bool","mirror(enable: bool, /) -> None"],doc:"`True` shows everything that the program prints on the screen too, error messages included: useful when the robot drives without its cable. `False` ends it. With nothing in the brackets it tells whether it is on.",ex:`from evn import Display

screen = Display(11)
screen.mirror(True)
print("You can read this on the robot")`},"Display.ports":{k:"method",sig:["ports() -> bool","ports(enable: bool, /) -> None"],doc:"`True` turns the screen into a map of the 16 I2C ports: a number in a lit box has something plugged in, with its name or its newest measurement beside it. Use it to find a loose cable or a wrong port. `False` ends it. With nothing in the brackets it tells whether the map is on.",ex:`from evn import Display, wait

screen = Display(11)
screen.ports(True)
wait(10000)
screen.ports(False)`},"Display.frame":{k:"method",sig:["frame() -> bytes","frame(data: bytes, /) -> None"],doc:"You seldom need this: the whole picture at once, as 1024 bytes. With nothing in the brackets it gives the picture, and with a picture it shows that one. So a program can keep a picture and put it back.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Menu")
menu = screen.frame()
screen.clear()
wait(1000)
screen.frame(menu)`},"Display.splash":{k:"method",sig:["splash() -> None"],doc:"Show the EVN sign again, as when the program made the screen. The next thing you draw wipes it.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "The end")
wait(1000)
screen.splash()`},"Display.show":{k:"method",sig:["show() -> None"],doc:"Send the picture to the screen now, and wait until it is there. You seldom need this: what you draw appears by itself, a moment later.",ex:`from evn import Display

screen = Display(11)
screen.write(0, "Start")
screen.show()`},"Display.contrast":{k:"method",sig:["contrast() -> int","contrast(value: int, /) -> None"],doc:"How bright the lit pixels are, from 1 to 255. It starts at 207. With nothing in the brackets it gives the number now.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Hello")
wait(1000)
screen.contrast(20)`},"Display.flip":{k:"method",sig:["flip() -> bool","flip(enable: bool, /) -> None"],doc:"`True` turns the picture upside down, for a screen that is mounted the other way up. `False` turns it back. With nothing in the brackets it tells which one it is.",ex:`from evn import Display

screen = Display(11)
screen.flip(True)
screen.write(0, "Upside down")`},"Display.invert":{k:"method",sig:["invert() -> bool","invert(enable: bool, /) -> None"],doc:"`True` swaps light and dark on the whole screen: dark letters on a lit ground. `False` swaps them back. With nothing in the brackets it tells which one it is.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Look here")
screen.invert(True)
wait(500)
screen.invert(False)`},"Display.on":{k:"method",sig:["on(enable: bool = True, /) -> None"],doc:"Switch the screen on again after `off()`. The picture comes back, with what you drew in the meantime.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Hello")
screen.off()
wait(1000)
screen.on()`},"Display.off":{k:"method",sig:["off() -> None"],doc:"Make the screen dark but keep its picture: `on()` shows it again. To wipe the picture, use `clear()`.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Hello")
wait(1000)
screen.off()`},"Display.scroll":{k:"method",sig:["scroll(left: bool = False, rows: Optional[Tuple[int, int]] = None, speed: int = 0, vertical: int = 0) -> None"],doc:"Let the picture slide to the right, round and round, or to the left with `left=True`. `rows=(0, 1)` moves only rows 0 to 1. `speed` is a code from 0 to 7, not a rate: try which one you like. The next thing you draw ends it.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Hello")
screen.scroll(rows=(0, 1))
wait(3000)
screen.scroll_stop()`},"Display.scroll_stop":{k:"method",sig:["scroll_stop() -> None"],doc:"End `scroll()`. The picture goes back to its place.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Hello")
screen.scroll(left=True)
wait(3000)
screen.scroll_stop()`},"Display.fade":{k:"method",sig:["fade(mode: str, interval: int = 0, /) -> None"],doc:"Let the screen itself dim the picture: `'fade'` until it is dark, `'blink'` down and up again and again. `'off'` ends it. `interval` is how slowly, a code from 0 to 15: 15 is the slowest.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Look here")
screen.fade("blink")
wait(5000)
screen.fade("off")`},"Display.zoom":{k:"method",sig:["zoom(enable: bool = True, /) -> None"],doc:"Show everything twice as high, so that only half of the picture fits. `False` ends it.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(2, "Goal")
screen.zoom()
wait(2000)
screen.zoom(False)`},"Display.all_on":{k:"method",sig:["all_on(enable: bool = True, /) -> None"],doc:"Light every pixel, to see whether one is broken. `False` shows your picture again.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Hello")
screen.all_on()
wait(2000)
screen.all_on(False)`},"Display.command":{k:"method",sig:["command(data: bytes, /) -> None"],doc:"You seldom need this: it sends 1 to 32 bytes straight to the chip of the screen, for a setting that has no name here. The chip's datasheet lists them.",ex:`from evn import Display

screen = Display(11)
screen.command(bytes([0xA7]))  # light and dark swapped`},"Display.close":{k:"method",sig:["close() -> None"],doc:"Switch the screen off and free its port, so that another `Display` can use the port.",ex:`from evn import Display, wait

screen = Display(11)
screen.write(0, "Bye")
wait(1000)
screen.close()`},RGBLED:{k:"class",sig:["RGBLED(port: int, count: int = 8, *, invert: bool = False)"],doc:"A row of colour lights on servo port 1 to 4: 8 on the EVN module, or give `count`, up to 64. Each light can have its own colour, and they count from 0. While the lights use a servo port, no servo can.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.on(Color.GREEN)
wait(1000)
lights.off()`,init:"`invert` is keyword-only."},"RGBLED.set":{k:"method",sig:["set(led: int, r: int, g: int, b: int, /) -> None","set(led: int, color: Union[Color, Tuple[int, int, int]], /) -> None"],doc:"Give one light its colour: a `Color`, or how much red, green and blue, each from 0 to 255. `led` counts from 0, so the last of 8 lights is 7.",ex:`from evn import RGBLED, Color

lights = RGBLED(2)
lights.set(0, Color.RED)
lights.set(7, 0, 255, 0)  # green`},"RGBLED.fill":{k:"method",sig:["fill(r: int, g: int, b: int, /) -> None","fill(color: Union[Color, Tuple[int, int, int]], /) -> None"],doc:"Give every light the same colour: a `Color`, or how much red, green and blue, each from 0 to 255.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.fill(Color.YELLOW)
wait(1000)
lights.fill(0, 0, 255)  # blue`},"RGBLED.range":{k:"method",sig:["range(first: int, last: int, r: int, g: int, b: int, /) -> None","range(first: int, last: int, color: Union[Color, Tuple[int, int, int]], /) -> None"],doc:"Give the lights `first` to `last` the same colour, both of them included: a `Color`, or how much red, green and blue, each from 0 to 255. The other lights stay as they are.",ex:`from evn import RGBLED, Color

lights = RGBLED(2)
lights.range(0, 3, Color.RED)
lights.range(4, 7, Color.GREEN)`},"RGBLED.clear":{k:"method",sig:["clear() -> None"],doc:"Switch every light off: it does the same as `off()`.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.fill(Color.RED)
wait(1000)
lights.clear()`},"RGBLED.get":{k:"method",sig:["get(led: int, /) -> Tuple[int, int, int]"],doc:"The colour that one light was given, as (red, green, blue), each from 0 to 255. `brightness()` does not change these numbers. `led` counts from 0.",ex:`from evn import RGBLED

lights = RGBLED(2)
lights.set(0, 255, 0, 0)
print(lights.get(0))  # (255, 0, 0)`},"RGBLED.brightness":{k:"method",sig:["brightness() -> int","brightness(value: int, /) -> None"],doc:"How bright all the lights are, from 0 (dark) to 255. They start at 255, which is very bright: 40 is plenty in a room. With nothing in the brackets it gives the number now.",ex:`from evn import RGBLED, Color

lights = RGBLED(2)
lights.brightness(40)
lights.on(Color.WHITE)
print(lights.brightness())  # 40`},"RGBLED.count":{k:"method",sig:["count() -> int","count(n: int, /) -> None"],doc:"How many lights there are, from 1 to 64. Give the number for a longer or shorter strip than the 8 lights of the EVN module, here or as `RGBLED(2, count=30)`.",ex:`from evn import RGBLED

lights = RGBLED(2)
print(lights.count())  # 8`},"RGBLED.invert":{k:"method",sig:["invert() -> bool","invert(enable: bool, /) -> None"],doc:"`True` counts the lights from the other end, for a module that is mounted the other way round: light 0 is then the one farthest from the plug. With nothing in the brackets it tells which one it is.",ex:`from evn import RGBLED, Color

lights = RGBLED(2)
lights.invert(True)
lights.set(0, Color.RED)`},"RGBLED.show":{k:"method",sig:["show() -> None"],doc:"Send the colours to the lights now. You seldom need this: what you change appears by itself, about a millisecond (ms) later.",ex:`from evn import RGBLED, Color

lights = RGBLED(2)
lights.set(3, Color.RED)
lights.show()`},"RGBLED.hsv":{k:"method",sig:["hsv(h: int, s: int, v: int, /) -> Tuple[int, int, int]"],doc:"Work out the red, green and blue of a colour, each from 0 to 255. `h` is its place on the colour wheel in degrees: 0 is red, 120 green, 240 blue. `s` is how strong and `v` how bright it is, both 0 to 100 %. It changes no light.",u:{h:"deg",s:"%",v:"%"},ex:`from evn import RGBLED

lights = RGBLED(2)
for led in range(8):
    red, green, blue = lights.hsv(led * 45, 100, 50)
    lights.set(led, red, green, blue)  # a rainbow`},"RGBLED.on":{k:"method",sig:["on(color: Union[Color, Tuple[int, int, int], Sequence[Union[Color, Tuple[int, int, int], None]], None], /) -> None"],doc:"Give every light this colour. With a list, each light gets its own, from light 0 on; `None` in the list leaves that light dark, and lights after the end of the list stay as they are. `on(None)` switches them all off.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.on(Color.BLUE)
wait(1000)
lights.on([Color.RED, None, Color.GREEN])`},"RGBLED.off":{k:"method",sig:["off() -> None"],doc:"Switch every light off. It also ends `blink()` and `animate()`.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.on(Color.RED)
wait(1000)
lights.off()`},"RGBLED.blink":{k:"method",sig:["blink(color: Union[Color, Tuple[int, int, int]], durations: Sequence[int], /) -> None"],doc:"Let all the lights blink in one colour, over and over, while the program goes on. The list says for how many milliseconds (ms) they are on, then off: `[500, 500]`, or `[200, 200, 200, 800]` for a double blink. The next colour you set ends it.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.blink(Color.YELLOW, [500, 500])
wait(4000)
lights.off()`},"RGBLED.animate":{k:"method",sig:["animate(colors: Sequence[Union[Color, Tuple[int, int, int], None]], interval: int, /) -> None"],doc:"Show up to 16 colours in turn on all the lights, over and over, each for `interval` milliseconds (ms). The program goes on at once. The next colour you set ends it.",u:{interval:"ms"},ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.animate([Color.RED, Color.GREEN, Color.BLUE], 500)
wait(4000)
lights.off()`},"RGBLED.pattern":{k:"method",sig:["pattern() -> Optional[str]"],doc:"What the lights do by themselves now: `'blink'`, `'animate'`, or `None` when neither is running.",ex:`from evn import RGBLED, Color

lights = RGBLED(2)
lights.blink(Color.RED, [500, 500])
print(lights.pattern())
lights.off()`},"RGBLED.stop":{k:"method",sig:["stop() -> None"],doc:"End `blink()` or `animate()`. The lights stay as they are at that moment, on or off.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.animate([Color.RED, Color.BLUE], 500)
wait(3000)
lights.stop()`},"RGBLED.close":{k:"method",sig:["close() -> None"],doc:"Switch the lights off and free their servo port, so that a `Servo` or another `RGBLED` can use the port.",ex:`from evn import RGBLED, Color, wait

lights = RGBLED(2)
lights.on(Color.BLUE)
wait(1000)
lights.close()`},Bluetooth:{k:"class",sig:["Bluetooth(port: int, baud: Optional[int] = None, name: Optional[str] = None, mode: Optional[str] = None, addr: Optional[str] = None, *, stay_in_command: bool = False, wait: bool = True, rxbuf: Optional[int] = None)"],doc:"The EVN Bluetooth module on serial port 1 or 2. Once a computer, or another robot's module, has connected to it, the two send each other text without a cable.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
phone.write(b"hello\\n")
print(phone.readline())`,init:"`port` is the serial port, 1 or 2: often all that you need. `baud` always counts: the speed that the module was set to, 230400 without it. These count only when you hold the module's button while you switch the board on: `name` is what a computer sees, `mode` `'remote'` (it waits) or `'host'` (it connects to `addr`)."},"Bluetooth.write":{k:"method",sig:["write(data: bytes, /) -> int"],doc:"Send bytes to the other side: a text with `b` before its quotes. End a line with `\\n`, so that the other side knows where it stops. With nobody connected they are lost. It gives how many bytes it sent.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
phone.write(b"hello\\n")
phone.write(b"%d degrees\\n" % 90)`},"Bluetooth.read":{k:"method",sig:["read(n: int = -1, timeout: Optional[int] = 0) -> bytes"],doc:'Give what has come in, as bytes: all of it, or at most `n` bytes. It does not wait, and gives `b""` when nothing came. With a `timeout` it waits up to that many milliseconds (ms) for `n` bytes, and `None` waits as long as it takes.',u:{timeout:"ms: 1000 ms is 1 second"},ex:`from evn import Bluetooth, wait

phone = Bluetooth(2)
wait(2000)
print(phone.read())
print(phone.read(1, timeout=3000))`},"Bluetooth.readline":{k:"method",sig:["readline(timeout: int = 5000) -> Optional[bytes]"],doc:"Wait for the next line from the other side and give it as bytes, without its line end. `None` means that no whole line came within `timeout` milliseconds (ms): 5000 when you name none. With `timeout=0` it does not wait.",u:{timeout:"ms: 1000 ms is 1 second"},ex:`from evn import Bluetooth

phone = Bluetooth(2)
line = phone.readline(timeout=10000)
if line is not None:
    print("got", line.decode())`},"Bluetooth.read_all":{k:"method",sig:["read_all() -> bytes"],doc:'Give everything that has come in, as bytes, without waiting: `b""` when nothing came.',ex:`from evn import Bluetooth, wait

phone = Bluetooth(2)
wait(2000)
print(phone.read_all())`},"Bluetooth.any":{k:"method",sig:["any() -> int"],doc:"How many bytes have come in that your program has not read yet. 0 means that there is nothing to read.",ex:`from evn import Bluetooth, wait

phone = Bluetooth(2)
wait(2000)
if phone.any() > 0:
    print(phone.read())`},"Bluetooth.waiting":{k:"method",sig:["waiting() -> int"],doc:"How many bytes have come in that your program has not read yet: it does the same as `any()`.",ex:`from evn import Bluetooth, wait

phone = Bluetooth(2)
wait(2000)
print(phone.waiting())`},"Bluetooth.overflow":{k:"method",sig:["overflow() -> int"],doc:"How many bytes were lost since you last asked, because your program did not read them soon enough. 0 is good. If it is more, read more often, or make more room with `Bluetooth(2, rxbuf=1024)`.",ex:`from evn import Bluetooth, wait

phone = Bluetooth(2)
wait(5000)
print(phone.read())
print("lost:", phone.overflow())`},"Bluetooth.clear":{k:"method",sig:["clear() -> None"],doc:"Throw away everything that has come in and was not read yet, so that the next `readline()` gives a new line.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
phone.clear()
phone.write(b"Ready?\\n")
print(phone.readline())`},"Bluetooth.wait_until":{k:"method",sig:["wait_until(pattern: bytes, timeout: Optional[int] = None) -> bool"],doc:"Wait until these bytes come in, and throw away everything up to them. It gives `True` when they came, or `False` after `timeout` milliseconds (ms). Without a `timeout` it waits as long as it takes.",u:{timeout:"ms: 1000 ms is 1 second"},ex:`from evn import Bluetooth, Motor

arm = Motor(3)
phone = Bluetooth(2)
if phone.wait_until(b"go", timeout=20000):
    arm.run_angle(200, 90)`},"Bluetooth.set_baudrate":{k:"method",sig:["set_baudrate(baud: int, /) -> None"],doc:"You seldom need this: the speed at which the board talks to the module, in bits a second, from 1200 to 1382400. It must be the speed that the module was set up with, and it does not change the module.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
phone.set_baudrate(230400)
phone.write(b"hello\\n")`},"Bluetooth.state":{k:"method",sig:["state() -> str"],doc:"You seldom need this: what the module is doing, as a word. `'data'` is the usual one: it passes on what you send. `'command'` means that it waits for settings, and `'absent'` that no module is plugged in.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
print(phone.state())`},"Bluetooth.ready":{k:"method",sig:["ready() -> bool"],doc:"`True` when the module can be used. It does not say that somebody is connected: the board cannot know that. You need it only after `wait=False`, as `Bluetooth(2)` waits for the module by itself.",ex:`from evn import Bluetooth, wait

phone = Bluetooth(2, wait=False)
while not phone.ready() and phone.state() != "absent":
    wait(10)
print(phone.state())`},"Bluetooth.repl":{k:"method",sig:["repl() -> bool","repl(enable: bool, /) -> None"],doc:"`True` lets a computer work with the board over Bluetooth as it does over the USB cable: start and stop programs, and see what they print. `read()` then gets nothing. It stays on until `False`, `close()`, or until the board starts again. With nothing in the brackets it tells whether it is on.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
phone.repl(True)
print("You can read this over Bluetooth")`},"Bluetooth.config_errors":{k:"method",sig:["config_errors() -> Tuple[str, ...]"],doc:"Which settings the module refused when it was set up with its button held, and its last answer. `()` means that it refused none, or that it was not set up this time.",ex:`from evn import Bluetooth

phone = Bluetooth(2, name="Robot 7")
print(phone.config_errors())`},"Bluetooth.configured":{k:"method",sig:["configured() -> bool"],doc:"`True` when this program set the module up: it was switched on with its button held, and it took every setting. `False` is usual on every other day, as the module keeps its settings.",ex:`from evn import Bluetooth

phone = Bluetooth(2, name="Robot 7")
if phone.configured():
    print("The module has its new name")`},"Bluetooth.in_command_mode":{k:"method",sig:["in_command_mode() -> bool"],doc:"`True` while the module waits for settings instead of passing on what you send. For that, hold its button while you switch the board on, and make the `Bluetooth` with `stay_in_command=True`. That also sets its name back to \"EVN Bluetooth\" and its mode to `'remote'`, unless you give others.",ex:`from evn import Bluetooth

phone = Bluetooth(2, stay_in_command=True)
print(phone.in_command_mode())`},"Bluetooth.command":{k:"method",sig:["command(cmd: str, /) -> Tuple[bool, str]"],doc:"You seldom need this: send the module one of its own commands, which its manual lists. It gives two things: `True` when the module said OK, and its answer as text. The module must be waiting for settings: see `in_command_mode()`.",ex:`from evn import Bluetooth

phone = Bluetooth(2, stay_in_command=True)
if phone.in_command_mode():
    ok, answer = phone.command("AT+NAME?")
    print(ok, answer)`},"Bluetooth.address":{k:"method",sig:["address() -> Optional[str]"],doc:"The module's own Bluetooth address, as text, or `None` when it answers with an error. Another robot's module needs it as `addr` to connect to this one. The module must be waiting for settings: see `in_command_mode()`.",ex:`from evn import Bluetooth

phone = Bluetooth(2, stay_in_command=True)
if phone.in_command_mode():
    print(phone.address())`},"Bluetooth.version":{k:"method",sig:["version() -> Optional[str]"],doc:"You seldom need this: the version of the module's own program, as text, or `None` when it answers with an error. The module must be waiting for settings: see `in_command_mode()`.",ex:`from evn import Bluetooth

phone = Bluetooth(2, stay_in_command=True)
if phone.in_command_mode():
    print(phone.version())`},"Bluetooth.exit_command_mode":{k:"method",sig:["exit_command_mode() -> bool"],doc:"Start the module again, so that it passes on what you send instead of waiting for settings. It gives `True` when the module agreed. It is ready about a second later: ask `ready()`.",ex:`from evn import Bluetooth, wait

phone = Bluetooth(2, stay_in_command=True)
phone.exit_command_mode()
while not phone.ready():
    wait(10)
phone.write(b"hello\\n")`},"Bluetooth.factory_reset":{k:"method",sig:["factory_reset() -> bool"],doc:"For a repair: give the module the settings back that it left its factory with, its speed too. Afterwards switch the board off, hold the module's button while you switch it on, and run a program with `Bluetooth(2)`: that sets the module up again.",ex:`from evn import Bluetooth

phone = Bluetooth(2, stay_in_command=True)
if phone.in_command_mode():
    print(phone.factory_reset())`},"Bluetooth.startup_time":{k:"method",sig:["startup_time() -> int"],doc:"You seldom need this: how many milliseconds (ms) passed from making the `Bluetooth` until the module could be used.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
print(phone.startup_time(), "ms")`},"Bluetooth.close":{k:"method",sig:["close() -> None"],doc:"Stop using the module and free its serial port, so that another `Bluetooth` or a `UART` can use the port.",ex:`from evn import Bluetooth

phone = Bluetooth(2)
phone.write(b"bye\\n")
phone.close()`},UART:{k:"class",sig:["UART(id: int, /, baudrate: int = 115200, bits: int = 8, parity: Optional[int] = None, stop: int = 1, *, timeout: int = 0, timeout_char: int = 0, invert: int = 0, txbuf: int = 1023, rxbuf: int = 255)"],doc:"A cable to another computer: serial port 1 or 2 sends and receives bytes. `baudrate` is how many bits go in a second, and both ends need the same one.",ex:`from evn import UART

port = UART(1, 115200)
port.write("hello\\n")`,u:{timeout:"ms",timeout_char:"ms"}},"UART.INV_TX":{k:"constant",t:"int",doc:"= 1 invert the TX line (it idles low)"},"UART.INV_RX":{k:"constant",t:"int",doc:"= 2 invert the RX line (it idles low; the pad is pulled down)"},"UART.init":{k:"method",sig:["init(baudrate: int = ..., bits: int = ..., parity: Optional[int] = ..., stop: int = ..., *, timeout: int = ..., timeout_char: int = ..., invert: int = ..., txbuf: int = ..., rxbuf: int = ...) -> None"],doc:"Change the port's settings while it is open: `baudrate` is how many bits go in a second, `timeout` how long a read waits for its first byte, in milliseconds. What you leave out stays as it is. What you wrote before is sent first.",u:{timeout:"ms",timeout_char:"ms"},ex:`from evn import UART

link = UART(1)
link.init(baudrate=9600, timeout=100)
link.write("hello\\n")`},"UART.deinit":{k:"method",sig:["deinit() -> None"],doc:"Let go of the serial port, so that another `UART` or a `Bluetooth` can use it. What you wrote before is still sent. It is the same as `close()`.",ex:`from evn import UART

link = UART(1)
link.write("hello\\n")
link.deinit()`},"UART.close":{k:"method",sig:["close() -> None"],doc:"Let go of the serial port, so that another `UART` or a `Bluetooth` can use it. What you wrote before is still sent. It is the same as `deinit()`.",ex:`from evn import UART

link = UART(1)
link.write("hello\\n")
link.close()`},"UART.write":{k:"method",sig:["write(buf: Union[bytes, bytearray, memoryview, str], /) -> int"],doc:"Send text or bytes. It sends every one, and gives how many there were.",ex:`from evn import UART

port = UART(1, 115200)
port.write("hello\\n")`},"UART.read":{k:"method",sig:["read(nbytes: Optional[int] = None, /) -> Optional[bytes]"],doc:"The bytes that have come, at most `nbytes` of them, or `None` when nothing came. They are bytes, not text: `.decode()` makes text of them.",ex:`from evn import UART

port = UART(1, 115200)
data = port.read()
if data:
    print(data.decode())`},"UART.readinto":{k:"method",sig:["readinto(buf: Union[bytearray, memoryview], nbytes: int = ..., /) -> Optional[int]"],doc:"Put the bytes that have come into `buf`, a `bytearray` that you made before: as many as fit in it, or at most `nbytes`. It gives how many came, or `None` when nothing came. `read()` is easier; this one needs no new memory each time.",ex:`from evn import UART

link = UART(1)
buf = bytearray(8)
count = link.readinto(buf)
if count is not None:
    print(buf[:count])`},"UART.readline":{k:"method",sig:["readline(size: int = -1, *, timeout: Optional[int] = None) -> Optional[bytes]"],doc:'The next line that has come, with its `b"\\n"` at the end, or `None` when nothing came. When the rest of a line comes too late you get the part that came, with no `b"\\n"`. `timeout=` is how long to wait for each byte, in ms.',u:{timeout:"ms"},ex:`from evn import UART

port = UART(1, 115200)
line = port.readline(timeout=100)
if line and line.endswith(b"\\n"):  # a whole one
    print(line.decode().strip())`},"UART.flush":{k:"method",sig:["flush() -> None"],doc:"Wait until everything that you wrote has been sent.",ex:`from evn import UART

link = UART(1)
link.write("hello\\n")
link.flush()
print("sent")`},"UART.txdone":{k:"method",sig:["txdone() -> bool"],doc:"`True` when everything that you wrote has been sent. It does not wait, as `flush()` does.",ex:`from evn import UART, wait

link = UART(1)
link.write("hello\\n")
while not link.txdone():
    wait(1)
print("sent")`},"UART.sendbreak":{k:"method",sig:["sendbreak() -> None"],doc:'You seldom need this: send a break, a signal longer than any byte, which some devices take as "start again". What you wrote before is sent first.',ex:`from evn import UART

link = UART(1, 9600)
link.sendbreak()
link.write("hello\\n")`},"UART.any":{k:"method",sig:["any() -> int"],doc:"How many bytes have come and wait to be read: 0 when there are none. Ask it before `read()`.",ex:`from evn import UART, wait

link = UART(1)
wait(1000)
if link.any() > 0:
    print(link.read())`},"UART.overflow":{k:"method",sig:["overflow() -> int"],doc:"How many bytes were lost since you last asked, because the program did not read them in time. 0 is good.",ex:`from evn import UART

port = UART(1, 115200)
print(port.overflow())`},"UART.flush_rx":{k:"method",sig:["flush_rx() -> None"],doc:"Throw away everything that has come and was not read yet.",ex:`from evn import UART

port = UART(1, 115200)
port.flush_rx()`},"UART.repl":{k:"method",sig:["repl() -> bool","repl(enable: bool, /) -> None"],doc:"With `True` you can type Python to the board through this serial port, as you can over USB. `False` ends that. With no value it says whether it is on.",ex:`from evn import UART

link = UART(1)
link.repl(True)
print(link.repl())
link.repl(False)`},Flash:{k:"class",sig:["Flash()"],doc:"You seldom need this: the memory where the board keeps your files, for programs that work on it directly. To read or write a file use `open()`. The board writes no file while a motor drives: stop the motors first.",ex:`from evn import Flash

flash = Flash()
print(flash)`},HiTechnicColorSensor:{k:"class",sig:["HiTechnicColorSensor(port: int, /)"],doc:"HiTechnic's colour sensor for the NXT, version 1 or 2, on I2C port 1 to 16 with an adapter for its cable. It shines light on what is in front of it, and measures the red, the green and the blue that come back.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.color())
print(sensor.reflection())`},"HiTechnicColorSensor.version":{k:"method",sig:["version() -> int"],doc:"Which HiTechnic colour sensor it is: 1 for the older one, 2 for the newer. Version 1 has no `ambient()`, `ambient_raw()`, `raw()`, `color_index()`, `normalized_rgb()` or `mains()`.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.version())`},"HiTechnicColorSensor.firmware":{k:"method",sig:["firmware() -> str"],doc:"The version of the program inside the sensor, as text: for example `'V1.5'`. You seldom need this.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.firmware())`},"HiTechnicColorSensor.calibrate_black":{k:"method",sig:["calibrate_black() -> None"],doc:"Take what the sensor sees now as black: have nothing in front of it, or something black, where it will read colours. `hsv()` and `color()` then count from there. The board keeps it for this port, after power-off too, so stop the motors first. Do `calibrate_white()` as well.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
sensor.calibrate_black()
print(sensor.black_reference())`},"HiTechnicColorSensor.calibrate_white":{k:"method",sig:["calibrate_white() -> None"],doc:"Take what the sensor sees now as white: put white paper in front, where it will read colours. `hsv()` and `color()` then use it. The board keeps it for this port, after power-off too, so stop the motors first.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
sensor.calibrate_white()
print(sensor.white_reference())`},"HiTechnicColorSensor.exposure":{k:"method",sig:["exposure() -> dict"],doc:'Does the light suit the sensor? It gives the answer in named parts: `"levels"` (red, green, blue, in % of the most that it can measure) and `"saturated"`, which is `True` when the light is too bright. This sensor sets itself, so `"gain"` and `"integration_time"` are `None`.',ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.exposure())`},"HiTechnicColorSensor.black_reference":{k:"method",sig:["black_reference() -> Optional[Tuple[float, float, float]]","black_reference(value: None, /) -> None"],doc:"The black that `calibrate_black()` took: (red, green, blue), each from 0 to 255. `None` when there is none. `black_reference(None)` forgets it, on the board too.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
if sensor.black_reference() is None:
    print("calibrate the black first")`},"HiTechnicColorSensor.white_reference":{k:"method",sig:["white_reference() -> Optional[Tuple[float, float, float]]","white_reference(value: None, /) -> None"],doc:"The white that `calibrate_white()` took: (red, green, blue), each from 0 to 255. `None` when there is none. `white_reference(None)` forgets it, on the board too.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
if sensor.white_reference() is None:
    print("calibrate the white first")`},"HiTechnicColorSensor.stored_calibration":{k:"method",sig:["stored_calibration() -> dict"],doc:'What the board has kept for this port, each with its name. `"calibrated"` is `True` when there is a black or a white, `"black"` and `"white"` are the two, and `"chip"` is the kind of sensor that took them: a port keeps them for one sensor only. `"error"` says why the last one was not kept.',ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.stored_calibration())`},"HiTechnicColorSensor.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Forget the black and the white of this port. Stop the motors first. It gives `True` when the board has nothing of them left, and `False` when a motor still drives: then call `stored_calibration()` after it has stopped.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.clear_calibration())`},"HiTechnicColorSensor.color":{k:"method",sig:["color() -> Optional[Color]"],doc:"The colour that comes nearest to what the sensor sees, one of `detectable_colors()`. Compare it with `==`. Calibrate the sensor once first.",ex:`from evn import HiTechnicColorSensor, Color

sensor = HiTechnicColorSensor(13)
if sensor.color() == Color.RED:
    print("red")`},"HiTechnicColorSensor.color_match":{k:"method",sig:["color_match() -> Tuple[Optional[Color], float]"],doc:"The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.color_match())`},"HiTechnicColorSensor.detectable_colors":{k:"method",sig:["detectable_colors() -> Sequence[Color]","detectable_colors(colors: Sequence[Color], /) -> None"],doc:"The colours that `color()` chooses from. With none given it shows them; give a list and it chooses from those alone.",ex:`from evn import HiTechnicColorSensor, Color

sensor = HiTechnicColorSensor(13)
sensor.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
print(sensor.color())`},"HiTechnicColorSensor.color_number":{k:"method",sig:["color_number() -> int"],doc:"The number that the sensor itself gives to the colour, from 0 to 17: 0 is black and 17 is white. It does not use your calibration; `color()` does, and gives you a name.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.color_number())`},"HiTechnicColorSensor.color_index":{k:"method",sig:["color_index() -> int"],doc:"The colour as one number from 0 to 63. Red, green and blue each get a level from 0 to 3, and the number is 16 times the red, 4 times the green and the blue together. Only a version 2 has this.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
index = sensor.color_index()
print("red level:", index // 16)`},"HiTechnicColorSensor.rgb":{k:"method",sig:["rgb() -> Tuple[int, int, int]"],doc:"The red, the green and the blue that come back from what is in front, each from 0 to 255. A bright thing gives bigger numbers than a dark one. They do not use your calibration.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
red, green, blue = sensor.rgb()
if red > green and red > blue:
    print("mostly red")`},"HiTechnicColorSensor.normalized_rgb":{k:"method",sig:["normalized_rgb() -> Tuple[int, int, int]"],doc:"The red, the green and the blue, with the strongest of them made 255 and the others in proportion. So they say which colour it is, and not how bright. Only a version 2 has this.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.normalized_rgb())`},"HiTechnicColorSensor.hsv":{k:"method",sig:["hsv() -> Color"],doc:"What the sensor sees as hue, saturation and value: `.h` is which colour (0 to 359 degrees), `.s` how strong it is (0 to 100 %) and `.v` how bright (0 to 100 %).",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.hsv())`},"HiTechnicColorSensor.reflection":{k:"method",sig:["reflection() -> float"],doc:"How much of its own light comes back to the sensor, from 0 to 100 %. White paper gives a big number and a black line a small one. It does not use your calibration.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.reflection())`},"HiTechnicColorSensor.ambient":{k:"method",sig:["ambient() -> int"],doc:"How much light there is around the sensor, with its own lamp off: 0 to 65535, and bigger is brighter. The lamp needs a moment to go off and on again, so do not mix this with `color()` in a fast loop. Only a version 2 has this.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.ambient())`},"HiTechnicColorSensor.ambient_raw":{k:"method",sig:["ambient_raw() -> Tuple[int, int, int, int]"],doc:"The light around the sensor, with its own lamp off: (red, green, blue, white), each from 0 to 65535. It says which colour the light of the room has. Only a version 2 has this.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
red, green, blue, white = sensor.ambient_raw()
print(white)`},"HiTechnicColorSensor.raw":{k:"method",sig:["raw() -> Tuple[int, int, int, int]"],doc:"The measurement as the sensor counts it, with its lamp on and the light of the room still in it: (red, green, blue, white), each from 0 to 65535. For testing: `rgb()` takes the light of the room away. Only a version 2 has this.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
red, green, blue, white = sensor.raw()
print(white)`},"HiTechnicColorSensor.mains":{k:"method",sig:["mains(hz: int, /) -> None"],doc:"Tell the sensor how often the lamps of your country flicker, so that it can leave that out: `hz` is 50 or 60 times a second, as your mains electricity. The sensor keeps it, so do it once. Only a version 2 has this.",u:{hz:"Hz"},ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
sensor.mains(50)`},"HiTechnicColorSensor.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.age())`},"HiTechnicColorSensor.close":{k:"method",sig:["close() -> None"],doc:"Let go of the sensor and free its port, so that another sensor can use the port. The light of a version 2 goes out.",ex:`from evn import HiTechnicColorSensor

sensor = HiTechnicColorSensor(13)
print(sensor.color())
sensor.close()`},HiTechnicCompass:{k:"class",sig:["HiTechnicCompass(port: int, /)"],doc:"The HiTechnic compass for the NXT, on I2C port 1 to 16: it tells which way the robot faces, in whole degrees from north. Magnets and iron disturb it, so mount it level and away from the motors.",ex:`from evn import HiTechnicCompass

compass = HiTechnicCompass(12)
print(compass.heading())`},"HiTechnicCompass.heading":{k:"method",sig:["heading() -> float"],doc:"Which way the robot faces, in degrees from 0 up to 360: 0 is north, 90 east, 180 south. After `north()`, 0 is the way that you chose. Keep the compass level.",ex:`from evn import HiTechnicCompass

compass = HiTechnicCompass(12)
print(compass.heading())`},"HiTechnicCompass.north":{k:"method",sig:["north(heading: float = 0, /) -> None"],doc:"Make the way that the robot faces now read 0, or the `heading` you give, in degrees. From then on `heading()` counts from there, until `close()`.",u:{heading:"deg"},ex:`from evn import HiTechnicCompass

compass = HiTechnicCompass(12)
compass.north()
print(compass.heading())`},"HiTechnicCompass.calibrate":{k:"method",sig:["calibrate() -> None"],doc:"Start measuring the iron and the magnets of the robot, so that the compass can leave them out. Then turn the robot a little more than once round on a level floor, in 20 seconds or more, and call `calibrate_stop()`. Until then there is no heading.",ex:`from evn import HiTechnicCompass, Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.settings(turn_rate=15)  # slowly
compass = HiTechnicCompass(12)
compass.calibrate()
robot.turn(400)
print(compass.calibrate_stop())`},"HiTechnicCompass.calibrate_stop":{k:"method",sig:["calibrate_stop() -> bool"],doc:"End the calibration. `True` says that it worked: the sensor itself keeps the result, not the board. `False` says that it did not: calibrate again.",ex:`from evn import HiTechnicCompass, Motor, DriveBase, Direction

left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178)
robot.settings(turn_rate=15)  # slowly
compass = HiTechnicCompass(12)
compass.calibrate()
robot.turn(400)
if not compass.calibrate_stop():
    print("calibrate again")`},"HiTechnicCompass.calibrating":{k:"method",sig:["calibrating() -> bool"],doc:"`True` from `calibrate()` until `calibrate_stop()`. Meanwhile the compass gives no heading.",ex:`from evn import HiTechnicCompass

compass = HiTechnicCompass(12)
if compass.calibrating():
    compass.calibrate_stop()
print(compass.heading())`},"HiTechnicCompass.firmware":{k:"method",sig:["firmware() -> str"],doc:"Which version of its own program the sensor has, as text. You seldom need this: it helps when you ask somebody about a sensor that does not work.",ex:`from evn import HiTechnicCompass

compass = HiTechnicCompass(12)
print(compass.firmware())`},"HiTechnicCompass.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import HiTechnicCompass

compass = HiTechnicCompass(12)
print(compass.age())`},"HiTechnicCompass.close":{k:"method",sig:["close() -> None"],doc:"Stop the compass and free its port. It forgets what you gave `north()`; the sensor keeps its calibration. A program seldom needs this.",ex:`from evn import HiTechnicCompass

compass = HiTechnicCompass(12)
print(compass.heading())
compass.close()`},HuskyLens:{k:"class",sig:["HuskyLens(port: int, /)"],doc:"A camera on I2C port 1 to 16 that finds faces, things, lines, colours or tags by itself, and says where they are in its picture. First set its Protocol Type to I2C, in the camera's own menu.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
camera.algorithm(HuskyLens.COLOR_RECOGNITION)
print(camera.blocks())`},"HuskyLens.FACE_RECOGNITION":{k:"constant",t:"int",doc:"find faces, and know the ones it has learned"},"HuskyLens.OBJECT_TRACKING":{k:"constant",t:"int",doc:"follow one thing that the camera has learned"},"HuskyLens.OBJECT_RECOGNITION":{k:"constant",t:"int",doc:"find things of the kinds that the camera knows"},"HuskyLens.LINE_TRACKING":{k:"constant",t:"int",doc:"follow a line on the floor: `arrows()` says where it goes"},"HuskyLens.COLOR_RECOGNITION":{k:"constant",t:"int",doc:"find patches of a colour that it has learned"},"HuskyLens.TAG_RECOGNITION":{k:"constant",t:"int",doc:"find printed tags: square black and white patterns"},"HuskyLens.OBJECT_CLASSIFICATION":{k:"constant",t:"int",doc:"tell apart whole pictures that it has learned"},"HuskyLens.algorithm":{k:"method",sig:["algorithm() -> Optional[int]","algorithm(n: int, /) -> None"],doc:"Choose what the camera looks for, such as `HuskyLens.LINE_TRACKING` or `HuskyLens.FACE_RECOGNITION`. With nothing in the brackets it gives the number of the last one chosen on this port, also by the program before if it left the camera open, or `None` when none was: the camera cannot tell.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
camera.algorithm(HuskyLens.OBJECT_TRACKING)`},"HuskyLens.blocks":{k:"method",sig:["blocks(id: Optional[int] = None, /) -> List[Tuple[int, int, int, int, int]]"],doc:"The things that the camera sees, as a list of (x, y, width, height, id). `x` and `y` are the middle of the thing, in pixels from the top left of a picture 320 wide and 240 high. `id` is the number it was learned as, 0 for one not learned. `blocks(1)` gives only number 1.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
for x, y, width, height, id in camera.blocks():
    if x < 160:
        print("number", id, "is on the left")`},"HuskyLens.arrows":{k:"method",sig:["arrows(id: Optional[int] = None, /) -> List[Tuple[int, int, int, int, int]]"],doc:"The lines that the camera sees with `LINE_TRACKING`, as a list of (x start, y start, x end, y end, id), in pixels from the top left of a picture 320 wide and 240 high. `arrows(1)` gives only the line learned as number 1.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
camera.algorithm(HuskyLens.LINE_TRACKING)
for x0, y0, x1, y1, id in camera.arrows():
    print("the line goes from", x0, "to", x1)`},"HuskyLens.count":{k:"method",sig:["count() -> int"],doc:"How many things the camera sees in its newest picture. 0 means that it found nothing.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
if camera.count() > 0:
    print("I can see something")`},"HuskyLens.learned":{k:"method",sig:["learned() -> int"],doc:"How many different things the camera has learned for what it is looking for now.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
camera.algorithm(HuskyLens.FACE_RECOGNITION)
print(camera.learned(), "faces learned")`},"HuskyLens.frame":{k:"method",sig:["frame() -> int"],doc:"The number of the camera's newest picture. When it has changed, the camera has looked again. After 65535 it starts again at 0.",ex:`from evn import HuskyLens, wait

camera = HuskyLens(11)
before = camera.frame()
wait(100)
if camera.frame() != before:
    print("a new picture")`},"HuskyLens.learn":{k:"method",sig:["learn(id: int = 1, /) -> None"],doc:"Let the camera learn what it has in view now, and give it the number `id`, from 1 on. `blocks()` and `arrows()` then name it by that number. The camera keeps it after your program ends.",ex:`from evn import HuskyLens, wait

camera = HuskyLens(11)
camera.algorithm(HuskyLens.COLOR_RECOGNITION)
print("Hold the red ball in front of the camera")
wait(5000)
camera.learn(1)`},"HuskyLens.forget":{k:"method",sig:["forget() -> None"],doc:"Let the camera forget everything that it learned for what it is looking for now. What it learned for the others stays.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
camera.algorithm(HuskyLens.COLOR_RECOGNITION)
camera.forget()`},"HuskyLens.age":{k:"method",sig:["age() -> int"],doc:"How old the last result of the camera is, in milliseconds.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
print(camera.age())`},"HuskyLens.close":{k:"method",sig:["close() -> None"],doc:"Free the camera's port, so that another part can use the port. The camera keeps what it has learned.",ex:`from evn import HuskyLens

camera = HuskyLens(11)
print(camera.count())
camera.close()`},VL53L1X:{k:"class",sig:["VL53L1X(port: int, /)"],doc:"A distance sensor that sees far, on I2C port 1 to 16. It sends out light that you cannot see and measures, in mm, how far away the thing in front of it is: up to about 4 m in the dark, less in bright light.",ex:`from evn import VL53L1X

far = VL53L1X(15)
print(far.distance())`},"VL53L1X.distance":{k:"method",sig:["distance() -> Optional[int]"],doc:"How far away the thing in front is, in mm, or `None` when the sensor has no good measurement; `status()` says why. `None` does not promise that the way is free. Ask for `None` first: Python cannot compare it with a number.",ex:`from evn import VL53L1X

far = VL53L1X(15)
gap = far.distance()
if gap is not None and gap < 1000:
    print("closer than 1 m")`},"VL53L1X.status":{k:"method",sig:["status() -> str"],doc:"Was the last measurement good? `'valid'` says yes. Every other word says why there is no distance: `'signal fail'`, for example, that too little light came back, and `'not detected'` that the thing is not where `distance_threshold()` looks.",ex:`from evn import VL53L1X

far = VL53L1X(15)
if far.status() != "valid":
    print("no distance:", far.status())`},"VL53L1X.raw":{k:"method",sig:["raw() -> Tuple[int, int, int, int]"],doc:"The newest measurement as the sensor gives it, good or not: the distance in mm, the number of its status (0 is good), how much light came back and how much other light there was. It is for a test of the sensor; use `distance()` in your programs.",ex:`from evn import VL53L1X

far = VL53L1X(15)
gap, status, light, other = far.raw()
print(gap, status, light, other)`},"VL53L1X.distance_mode":{k:"method",sig:["distance_mode() -> str","distance_mode(mode: str, /) -> None"],doc:"How far the sensor looks. `'long'`, as it starts, sees up to about 4 m in the dark; `'short'` sees up to about 1.3 m, and does better in bright light.",ex:`from evn import VL53L1X

far = VL53L1X(15)
far.distance_mode("short")
print(far.distance())`},"VL53L1X.timing_budget":{k:"method",sig:["timing_budget() -> int","timing_budget(ms: int, /) -> None"],doc:'How long one measurement takes, in ms: 33 as the sensor starts, and you can choose 20, 33, 50, 100, 200 or 500, or 15 after `distance_mode("short")`. Longer is more exact and sees farther, but gives fewer measurements.',u:{ms:"ms"},ex:`from evn import VL53L1X

far = VL53L1X(15)
far.timing_budget(200)  # slow and exact
print(far.distance())`},"VL53L1X.inter_measurement":{k:"method",sig:["inter_measurement() -> int","inter_measurement(ms: int, /) -> None"],doc:"The time from the start of one measurement to the start of the next, in ms. 0, as the sensor starts, measures without a pause; otherwise choose from the `timing_budget()` up to 60000. With 100 it measures 10 times a second. You seldom need this.",u:{ms:"ms"},ex:`from evn import VL53L1X

far = VL53L1X(15)
far.inter_measurement(100)  # 10 times a second
print(far.distance())`},"VL53L1X.roi":{k:"method",sig:["roi() -> Tuple[int, int, int]","roi(width: int, height: int, center: Optional[int] = None, /) -> None"],doc:"How wide the sensor looks. It has 16 rows of 16 light cells; `width` and `height` say how many of them measure, 4 to 16 each. All of them see about 27 degrees; fewer see a narrower part, but get less light. `center` is the number of the cell in the middle, 0 to 255: you seldom need it.",ex:`from evn import VL53L1X

far = VL53L1X(15)
far.roi(8, 8)  # look at a narrower part
print(far.distance())`},"VL53L1X.signal_threshold":{k:"method",sig:["signal_threshold() -> int","signal_threshold(kcps: int, /) -> None"],doc:"How much light must come back before a distance counts, in thousand counts a second: 1024 as the sensor starts, and you can choose 0 to 65535. With a smaller number it sees dark and far things better, but gives more wrong distances. You seldom need this.",ex:`from evn import VL53L1X

far = VL53L1X(15)
far.signal_threshold(512)
print(far.distance())`},"VL53L1X.sigma_threshold":{k:"method",sig:["sigma_threshold() -> int","sigma_threshold(mm: int, /) -> None"],doc:"How unsure a distance may be and still count, in mm: 90 as the sensor starts, and you can choose 0 to 16383. With a smaller number only the surer distances count, and you get `None` more often. You seldom need this.",u:{mm:"mm"},ex:`from evn import VL53L1X

far = VL53L1X(15)
far.sigma_threshold(30)
print(far.distance())`},"VL53L1X.distance_threshold":{k:"method",sig:["distance_threshold() -> Optional[Tuple[Union[str, int], ...]]","distance_threshold(window: None, /) -> None","distance_threshold(window: str, distance: int, /) -> None","distance_threshold(window: str, low: int, high: int, /) -> None"],doc:"Let the sensor look only for things at the distance you name, in mm: `'below'` or `'above'` one distance, `'inside'` or `'outside'` two (`low`, then `high`). Then `detected()` says whether there is one, and `distance()` is `None` for all others. `None` ends it.",u:{distance:"mm",low:"mm",high:"mm"},ex:`from evn import VL53L1X, wait

far = VL53L1X(15)
far.distance_threshold("below", 200)
while not far.detected():
    wait(10)
print("something is closer than 20 cm")
far.distance_threshold(None)`},"VL53L1X.detected":{k:"method",sig:["detected() -> bool"],doc:"`True` when there is something at the distance that `distance_threshold()` names; call that first. With nothing in front of the sensor it stays `False`, also for `'above'`.",ex:`from evn import VL53L1X

far = VL53L1X(15)
far.distance_threshold("inside", 300, 500)
if far.detected():
    print("something is 30 to 50 cm away")`},"VL53L1X.calibrate_offset":{k:"method",sig:["calibrate_offset(target_mm: int, /) -> int"],doc:"Measure how many mm the sensor is wrong, and put it right. Hold a flat grey or white card straight in front of it, exactly `target_mm` away (100 mm is good), with nothing else in view. It takes about 2 seconds. The board keeps the result for this port and gives it to you, in mm.",u:{target_mm:"mm"},ex:`from evn import VL53L1X

far = VL53L1X(15)
print("hold a card 100 mm in front of the sensor")
print("mm put right:", far.calibrate_offset(100))`},"VL53L1X.calibrate_crosstalk":{k:"method",sig:["calibrate_crosstalk(target_mm: int, /) -> int"],doc:"You seldom need this: only when the sensor looks through a window and then measures too short. Call `calibrate_offset()` first. Then hold a grey card `target_mm` away, in mm: the distance where it begins to measure too short. The board keeps the result for this port.",u:{target_mm:"mm"},ex:`from evn import VL53L1X

far = VL53L1X(15)
print("hold a grey card 600 mm in front of the sensor")
print(far.calibrate_crosstalk(600))`},"VL53L1X.offset":{k:"method",sig:["offset() -> Optional[int]","offset(mm: Optional[int], /) -> None"],doc:"How many mm the calibration adds to each distance, or `None` when the sensor goes by the one from its factory. You can also set it, from -1023 to 1023 mm, and the board keeps it for this port; `None` puts the factory's back. `calibrate_offset()` finds the right number for you.",u:{mm:"mm"},ex:`from evn import VL53L1X

far = VL53L1X(15)
print(far.offset())`},"VL53L1X.crosstalk":{k:"method",sig:["crosstalk() -> Optional[int]","crosstalk(cps: Optional[int], /) -> None"],doc:"You seldom need this: only when the sensor looks through a window, which sends some light straight back. It is how much of that light it takes off, in counts a second for each light cell: 0 to 127999, or `None` for what the factory set. `calibrate_crosstalk()` finds the number for you.",ex:`from evn import VL53L1X

far = VL53L1X(15)
print(far.crosstalk())`},"VL53L1X.stored_calibration":{k:"method",sig:["stored_calibration() -> dict"],doc:'The calibration that the board keeps for this port, as a dictionary. `"calibrated"` is `True` when there is one, `"offset"` is what it adds to each distance, in mm, and `"stored"` says whether it stays without power.',ex:`from evn import VL53L1X

far = VL53L1X(15)
print(far.stored_calibration())`},"VL53L1X.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Forget the calibration of this port, on the board too. The sensor then goes by the one from its factory. `True` says that it is gone; `False` that the board still has to erase it, because a motor is running.",ex:`from evn import VL53L1X

far = VL53L1X(15)
print(far.clear_calibration())`},"VL53L1X.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import VL53L1X

far = VL53L1X(15)
print(far.age())`},"VL53L1X.close":{k:"method",sig:["close() -> None"],doc:"Stop the sensor and free its port. The board keeps the calibration. A program seldom needs this.",ex:`from evn import VL53L1X

far = VL53L1X(15)
print(far.distance())
far.close()`},TCS3430:{k:"class",sig:["TCS3430(port: int, /)"],doc:"A colour sensor on I2C port 1 to 16 that measures light much as your eye does, and infrared as well: light that you cannot see. Calibrate it once on its port, with `calibrate_black()` and `calibrate_white()`; before that, white paper looks yellow to it.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.color())
print(sensor.hsv())`},"TCS3430.calibrate_black":{k:"method",sig:["calibrate_black() -> None"],doc:"Take what the sensor sees now as black: have nothing in front of it, or something black, where it will read colours. `hsv()` and `color()` then count from there. The board keeps it for this port, after power-off too, so stop the motors first. Do `calibrate_white()` as well.",ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.calibrate_black()
print(sensor.black_reference())`},"TCS3430.calibrate_white":{k:"method",sig:["calibrate_white(auto: Union[None, bool, str] = None, *, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> Optional[dict]"],doc:"Take what the sensor sees now as white: put white paper in front, where it will read colours. `hsv()` and `color()` then use it. The board keeps it for this port, after power-off too, so stop the motors first. With `auto=True` it finds the best gain first and keeps that too.",u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.calibrate_white()
print(sensor.white_reference())`},"TCS3430.exposure":{k:"method",sig:["exposure(mode: Optional[str] = None, target: Optional[float] = None, min_rate: float = 100, flicker: int = 0) -> dict"],doc:'Does the light suit the sensor? It gives the answer in named parts: `"gain"`, `"integration_time"` in ms, `"levels"` (X, Y, Z, in % of the most that it can measure) and `"saturated"`, which is `True` when the light is too bright. It changes nothing.',u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.exposure())`},"TCS3430.auto_exposure":{k:"method",sig:['auto_exposure(mode: str = "shutter", target: Optional[float] = None, min_rate: float = 100, flicker: int = 0, samples: int = 16) -> dict'],doc:"Find the best gain for the light that there is. Hold something white in front: it takes the highest gain at which white is not too bright. This ends with the program: `store_exposure()` keeps it.",u:{target:"%",min_rate:"samples/s",flicker:"Hz"},ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.auto_exposure()
print(sensor.gain())`},"TCS3430.store_exposure":{k:"method",sig:["store_exposure() -> None","store_exposure(forget: None, /) -> None"],doc:"Keep the gain and the `integration_time()` that are set now: every later program starts with them on this port, after power-off too. Stop the motors first. `store_exposure(None)` forgets them.",ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.gain(4)
sensor.store_exposure()`},"TCS3430.calibrate_gains":{k:"method",sig:["calibrate_gains(samples: int = 8) -> Tuple[float, ...]"],doc:"Measure how many times each gain really strengthens the light, and keep that for this port. Hold something black still in front of the sensor. You seldom need this: with it, white still reads as white after your program changes the gain.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.calibrate_gains())`},"TCS3430.black_reference":{k:"method",sig:["black_reference() -> Optional[Tuple[float, float, float]]","black_reference(value: None, /) -> None"],doc:"The black that `calibrate_black()` took: (X, Y, Z), as at gain 1, so smaller than in `raw()`. `None` when there is none. `black_reference(None)` forgets it, on the board too.",ex:`from evn import TCS3430

sensor = TCS3430(16)
if sensor.black_reference() is None:
    print("calibrate the black first")`},"TCS3430.white_reference":{k:"method",sig:["white_reference() -> Optional[Tuple[float, float, float]]","white_reference(value: None, /) -> None"],doc:"The white that `calibrate_white()` took: (X, Y, Z), as at gain 1, so smaller than in `raw()` and without the black. `None` when there is none. `white_reference(None)` forgets it, on the board too.",ex:`from evn import TCS3430

sensor = TCS3430(16)
if sensor.white_reference() is None:
    print("calibrate the white first")`},"TCS3430.stored_calibration":{k:"method",sig:["stored_calibration() -> dict"],doc:'What the board has kept for this port, each with its name. `"calibrated"` is `True` when there is a black or a white, `"black"` and `"white"` are the two, and `"chip"` is the kind of sensor that took them: a port keeps them for one sensor only. `"error"` says why the last one was not kept.',ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.stored_calibration())`},"TCS3430.clear_calibration":{k:"method",sig:["clear_calibration() -> bool"],doc:"Forget the black and the white of this port, and the gain settings kept with them. Stop the motors first. It gives `True` when the board has nothing of them left, and `False` when a motor still drives: then call `stored_calibration()` after it has stopped.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.clear_calibration())`},"TCS3430.color":{k:"method",sig:["color() -> Optional[Color]"],doc:"The colour that comes nearest to what the sensor sees, one of `detectable_colors()`. Compare it with `==`. Calibrate the sensor once first.",ex:`from evn import TCS3430, Color

sensor = TCS3430(16)
if sensor.color() == Color.RED:
    print("red")`},"TCS3430.color_match":{k:"method",sig:["color_match() -> Tuple[Optional[Color], float]"],doc:"The nearest colour, and how sure that is: 1 is right on it, 0 is half way between two colours.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.color_match())`},"TCS3430.detectable_colors":{k:"method",sig:["detectable_colors() -> Sequence[Color]","detectable_colors(colors: Sequence[Color], /) -> None"],doc:"The colours that `color()` chooses from. With none given it shows them; give a list and it chooses from those alone.",ex:`from evn import TCS3430, Color

sensor = TCS3430(16)
sensor.detectable_colors([Color.RED, Color.GREEN, Color.NONE])
print(sensor.color())`},"TCS3430.hsv":{k:"method",sig:["hsv() -> Color"],doc:"What the sensor sees as hue, saturation and value: `.h` is which colour (0 to 359 degrees), `.s` how strong it is (0 to 100 %) and `.v` how bright (0 to 100 %).",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.hsv())`},"TCS3430.xyz":{k:"method",sig:["xyz() -> Tuple[int, int, int]"],doc:"The newest measurement as the sensor counts it: (X, Y, Z). X is mostly the red light, Y mostly the green and Z the blue. `raw()` gives the infrared too.",ex:`from evn import TCS3430

sensor = TCS3430(16)
x, y, z = sensor.xyz()
print(y)`},"TCS3430.raw":{k:"method",sig:["raw() -> Tuple[int, int, int, int]"],doc:"The newest measurement as the sensor counts it: (X, Y, Z, infrared). X is mostly the red light, Y mostly the green and Z the blue. More light gives a bigger number: up to 1023 as the sensor starts, and more with a longer `integration_time()`.",ex:`from evn import TCS3430

sensor = TCS3430(16)
x, y, z, infrared = sensor.raw()
print(y)`},"TCS3430.ir":{k:"method",sig:["ir() -> int"],doc:"How much infrared the sensor sees, as it counts it: light that lies next to red, which you cannot see. A bigger number is more.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.ir())`},"TCS3430.ir2":{k:"method",sig:["ir2() -> int"],doc:"How much of a second kind of infrared the sensor sees, further away from red than that of `ir()`. A bigger number is more. It measures when you ask, so it takes longer than the others.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.ir2())`},"TCS3430.xy":{k:"method",sig:["xy() -> Optional[Tuple[float, float]]"],doc:"Which colour the light has, without how bright it is: the x and the y of the colour chart that scientists use, each from 0 to 1. `None` in the dark. It does not use your calibration, so take it for comparing only.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.xy())`},"TCS3430.saturated":{k:"method",sig:["saturated() -> bool"],doc:"`True` when the light was too bright for the last measurement, so that its numbers are wrong. Use a lower `gain()`.",ex:`from evn import TCS3430

sensor = TCS3430(16)
if sensor.saturated():
    sensor.gain(16)
print(sensor.color())`},"TCS3430.gain":{k:"method",sig:["gain() -> int","gain(n: int, /) -> None"],doc:"How many times the sensor strengthens the light it measures: 1, 4, 16, 64 or 128. With no number it gives the gain now, 64 if you never stored another. More helps in the dark; too much, and `saturated()` is `True`.",ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.gain(16)  # for a bright floor
print(sensor.raw())`},"TCS3430.integration_time":{k:"method",sig:["integration_time() -> float","integration_time(ms: float, /) -> float"],doc:"How long one measurement takes, in milliseconds: 2.78 to 711.7, and 2.78 if you never stored another. Longer gives finer numbers, but fewer of them a second. It gives the time that is set, in steps of 2.78.",u:{ms:"ms"},ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.integration_time(100))`},"TCS3430.wait_time":{k:"method",sig:["wait_time() -> float","wait_time(ms: float, /) -> float"],doc:"A pause after each measurement, in milliseconds: 0 (none, as the sensor starts) to 8540. It gives the pause that is set. You seldom need this: it saves a little power, and new measurements come less often.",u:{ms:"ms"},ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.wait_time(100))`},"TCS3430.autozero":{k:"method",sig:["autozero() -> Tuple[int, int]","autozero(nth: int, mode: int = 0, /) -> None"],doc:"How often the sensor measures its own zero again. `nth` is 127 for once at the start (as it comes), 1 to 126 for once in so many measurements, 0 for never. With no number it shows the setting. You seldom need this.",ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.autozero(100)
print(sensor.autozero())`},"TCS3430.thresholds":{k:"method",sig:["thresholds() -> Tuple[int, int, int]","thresholds(low: int, high: int, persistence: int = 1, /) -> None"],doc:"Give the sensor a range for its blue light, the Z of `raw()`: `interrupt()` turns `True` when it is below `low` or above `high` (0 to 65535), for `persistence` measurements in a row (1 if you do not say). You seldom need this: an `if` does the same.",ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.thresholds(100, 900)
print(sensor.thresholds())`},"TCS3430.interrupt":{k:"method",sig:["interrupt() -> bool"],doc:"`True` once the blue light has left the range of `thresholds()`, even if it came back since. It stays `True` until `clear_interrupt()`. Set `thresholds()` first: before that it is `True` in any light.",ex:`from evn import TCS3430, wait

sensor = TCS3430(16)
sensor.thresholds(100, 900)
wait(1000)
print(sensor.interrupt())`},"TCS3430.clear_interrupt":{k:"method",sig:["clear_interrupt() -> None"],doc:"Make `interrupt()` read `False` again, until the blue light next leaves the range of `thresholds()`.",ex:`from evn import TCS3430

sensor = TCS3430(16)
sensor.thresholds(100, 900)
sensor.clear_interrupt()`},"TCS3430.age":{k:"method",sig:["age() -> int"],doc:"How old the last measurement is, in milliseconds.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.age())`},"TCS3430.close":{k:"method",sig:["close() -> None"],doc:"Let go of the sensor and free its port, so that another sensor can use the port.",ex:`from evn import TCS3430

sensor = TCS3430(16)
print(sensor.color())
sensor.close()`},core1_status:{k:"function",sig:["core1_status() -> Optional[Tuple[int, int, int, int, int, int]]"],doc:"You seldom need this: does the board keep time for the motors? It gives six whole numbers, or `None` when the motors' control does not run. The last two count the steps that were missed and those that came late: both should stay 0 while a motor runs.",ex:`import evn

status = evn.core1_status()
if status is not None:
    print("missed:", status[4], "late:", status[5])`},stop_all:{k:"function",sig:["stop_all() -> None"],doc:"Let every motor go at once: they roll to a stop. A good last line for a program.",ex:`from evn import Motor, wait, stop_all

arm = Motor(3)
arm.run(200)
wait(1000)
stop_all()`},set_stop_button:{k:"function",sig:["set_stop_button(button: Union[Type[button], Tuple[Type[button], ...], List[Type[button]], Set[Type[button]], None], /) -> None"],doc:"`None`: a press of the board's button no longer stops the program, so your program can use it. `evn.button`: a press stops it again, as at every program's start.",ex:`import evn

evn.set_stop_button(None)
print(evn.button.pressed())`},configure_motor:{k:"function",sig:["configure_motor(port: int, model: Optional[str], *, counts_per_rev: Optional[float] = None, rated_voltage: int = 0, no_load_speed: Optional[float] = None) -> None"],doc:'Tell the board which motor is on `port` (1 to 4). It keeps that, so later programs need only `Motor(port)`. `model` is a name such as `"EV3 Large"`, `"EV3 Medium"` or `"NXT"`. For `"custom"` add `counts_per_rev`, and if you know them `rated_voltage` (mV) and `no_load_speed` (degrees a second). Calibrate a new motor afterwards. No `Motor` may use the port now.',u:{rated_voltage:"mV",no_load_speed:"deg/s"},ex:`import evn

evn.configure_motor(3, "EV3 Medium")
print(evn.motor_config(3)["model"])`},motor_config:{k:"function",sig:["motor_config(port: int, /) -> dict"],doc:'What the board has set for the motor on `port` (1 to 4), each with its name: `"model"` is the motor\'s name, and `"stored"` is `True` when the board keeps it after the power is off.',ex:`import evn

config = evn.motor_config(3)
print(config["model"])`},compass_calibration:{k:"function",sig:["compass_calibration(port: int, /) -> dict"],doc:'What the board keeps from calibrating the compass on I2C port 1 to 16, each with its name. `"calibrated"` is `True` once that was done. Your program need not make the `Compass` for it.',ex:`import evn

print(evn.compass_calibration(10)["calibrated"])`},color_calibration:{k:"function",sig:["color_calibration(port: int, /) -> dict"],doc:'What the board keeps from calibrating the colour sensor on I2C port 1 to 16, each with its name. `"calibrated"` is `True` once black or white was measured. Your program need not make the `ColorSensor` for it.',ex:`import evn

print(evn.color_calibration(1)["calibrated"])`},imu_calibration:{k:"function",sig:["imu_calibration(port: int, /) -> dict"],doc:'What the board keeps from calibrating the motion sensor on I2C port 1 to 16, each with its name. `"calibrated"` is `True` once that was done. Your program need not make the `IMU` for it.',ex:`import evn

print(evn.imu_calibration(8)["calibrated"])`},vl53l1x_calibration:{k:"function",sig:["vl53l1x_calibration(port: int, /) -> dict"],doc:'What the board keeps from calibrating the `VL53L1X` distance sensor on I2C port 1 to 16, each with its name. `"calibrated"` is `True` once that was done. Your program need not make the `VL53L1X` for it.',ex:`import evn

print(evn.vl53l1x_calibration(15)["calibrated"])`},calibration:{k:"function",sig:["calibration(port: int, /) -> dict"],doc:'What the board measured when it calibrated the motor on `port`, each with its name. `"calibrated"` is `True` once that was done.',ex:`import evn

print(evn.calibration(3)["calibrated"])`},clock:{k:"function",sig:["clock(seconds: Optional[int] = None, /) -> int"],doc:"The date and the time as one number: the seconds since the start of 1970, in world time (UTC). It is 0 until a computer has set it, because the board forgets the time when it is switched off. With a number you set it.",u:{seconds:"s"},ex:`import evn

seconds = evn.clock()
if seconds == 0:
    print("the clock is not set")
else:
    print(seconds)`},clear_calibration:{k:"function",sig:["clear_calibration(port: int, /) -> None"],doc:"Make the board forget what it measured when it calibrated the motor on `port` (1 to 4). Use it before you put another motor on that port, then calibrate the new one. Nothing turns. The port must be free: no `Motor` may use it.",ex:`import evn

evn.clear_calibration(3)`},reset_cause:{k:"function",sig:["reset_cause() -> str"],doc:"Why the board started last: `'watchdog'` when it hung and started itself again, `'normal'` for every other start.",ex:`import evn

if evn.reset_cause() == "watchdog":
    print("the board hung and started again")`},bootloader:{k:"function",sig:["bootloader() -> None"],doc:"Let the motors go and restart the board so that it takes new firmware: it then shows up on your computer as a drive, `RPI-RP2`. Your program ends there. To get back without new firmware, switch the board off and on.",ex:`import evn

evn.bootloader()`},reset:{k:"function",sig:["reset(*, start: bool = False) -> None"],doc:"Let the motors go and start the board again, as if you switched it off and on. Then `main.py` waits for a press of the button; with `start=True` it runs at once.",ex:`import evn

evn.reset()`},autostart:{k:"function",sig:["autostart(on: Optional[bool] = None, /) -> bool"],doc:"With `True`, `main.py` runs as soon as the board is switched on, without a press of the button. The board does not keep it: write it in the file `boot.py`, which runs at every start. It gives what is set now.",ex:`import evn

evn.autostart(True)`},wait:{k:"function",sig:["wait(time: float) -> None"],doc:"Wait for `time` milliseconds before the next line: 1000 is one second. The motors go on with what they were told.",u:{time:"ms: 1000 ms is 1 second"},ex:`from evn import Motor, wait

arm = Motor(3)
arm.run(200)
wait(1000)  # it turns for one second
arm.stop()`},StopWatch:{k:"class",sig:["StopWatch()"],doc:"A stopwatch that counts milliseconds. It starts when you make it: 1000 is one second.",ex:`from evn import StopWatch, wait

watch = StopWatch()
wait(500)
print(watch.time())  # about 500`},"StopWatch.time":{k:"method",sig:["time() -> int"],doc:"How long the stopwatch has run, in milliseconds: 1000 is one second.",ex:`from evn import StopWatch, wait

watch = StopWatch()
while watch.time() < 2000:  # for two seconds
    wait(10)`},"StopWatch.pause":{k:"method",sig:["pause() -> None"],doc:"Stop the stopwatch for a while: `time()` stays the same until `resume()`.",ex:`from evn import StopWatch, wait

watch = StopWatch()
wait(500)
watch.pause()
wait(1000)  # this second does not count
print(watch.time())  # about 500`},"StopWatch.resume":{k:"method",sig:["resume() -> None"],doc:"Let the stopwatch go on after `pause()`, from the time where it stopped.",ex:`from evn import StopWatch, wait

watch = StopWatch()
wait(500)
watch.pause()
wait(1000)  # this second does not count
watch.resume()
wait(500)
print(watch.time())  # about 1000`},"StopWatch.reset":{k:"method",sig:["reset() -> None"],doc:"Set the stopwatch back to 0. It goes on running (one that you paused stays paused).",ex:`from evn import StopWatch, wait

watch = StopWatch()
wait(500)
watch.reset()
print(watch.time())  # about 0`},Pose:{k:"class",sig:["Pose(left: Optional[int] = None, right: Optional[int] = None, wheel_diameter: Union[None, float, Tuple[float, float]] = None, axle_track: Optional[float] = None, *, gear_ratio: float = 1.0, imu: Optional[int] = None, compass: Optional[int] = None, reverse_left: bool = False, reverse_right: bool = False, declination: float = 0.0, imu_offset: Optional[Tuple[float, float]] = None)"],doc:"Works out where the robot is on the floor, from its two wheels, and from an `IMU` and a `Compass` when you give their ports. Give the ports of the left and the right motor, then `wheel_diameter` and `axle_track` in mm. `reverse_left=True`: the left motor is built in the other way round. A `DriveBase` with `imu=` has one already: `robot.pose`.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
print(pose.position())
print(pose.heading())`,u:{wheel_diameter:"mm: across one wheel",axle_track:"mm: between the two wheels, middle to middle",declination:"deg"}},"Pose.position":{k:"method",sig:["position() -> Tuple[float, float]"],doc:"Where the robot is, in mm from where it started: (x, y). `y` is how far forward and `x` how far to the right, as the robot stood at the start. With a compass `y` is north and `x` east.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
x, y = pose.position()
print(x, y)`},"Pose.heading":{k:"method",sig:["heading() -> float"],doc:"Which way the robot faces, in degrees from 0 to 360. 0 is how it stood at the start, and 90 is a quarter turn to the right of that; after a full turn it is 0 again. With a compass 0 is north.",ex:`from evn import Motor, DriveBase, Direction, IMU

imu = IMU(8)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
robot.turn(90)
print(robot.pose.heading())  # about 90`},"Pose.velocity":{k:"method",sig:["velocity() -> Tuple[float, float]"],doc:"How fast the robot moves: forward in mm a second, and turning in degrees a second (above 0: to the right).",ex:`from evn import Motor, DriveBase, Direction, IMU, wait

imu = IMU(8)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
robot.drive(100, 0)
wait(1000)
print(robot.pose.velocity())
robot.stop()`},"Pose.state":{k:"method",sig:["state() -> Tuple[float, float, float, float, float]"],doc:"Five numbers at once: `x` and `y` in mm, which way the robot faces in degrees, how fast it drives in mm a second, and how fast it turns in degrees a second (above 0: to the right).",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
x, y, heading, speed, turning = pose.state()
print(x, y, heading)`},"Pose.covariance":{k:"method",sig:["covariance() -> Tuple[float, float, float]"],doc:"How unsure the place is: in x (mm), in y (mm) and in which way it faces (degrees). The numbers grow while it drives.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
sx, sy, turned = pose.covariance()
print(sx, sy)`},"Pose.parameters":{k:"method",sig:["parameters() -> Tuple[float, float, float]"],doc:"The sizes that the pose works with now, in mm: half the width of the left wheel, half that of the right wheel, and the distance between the wheels. They are the ones you gave; with a compass and no motion sensor the pose makes them better while the robot drives.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
print(pose.parameters())`},"Pose.settings":{k:"method",sig:["settings() -> Tuple[float, float]","settings(*, wheel_diameter: Union[None, float, Tuple[float, float]] = None, axle_track: Optional[float] = None, gyro_noise: Optional[float] = None, compass_noise: Optional[float] = None, accel_noise: Optional[float] = None, lateral_noise: Optional[float] = None, gyro_bias_walk: Optional[float] = None, accel_bias_walk: Optional[float] = None) -> None"],doc:"With no numbers it gives `wheel_diameter` and `axle_track` in mm. With names it sets them, until the program ends: only for a pose without a `DriveBase`, which has its own sizes. The other names are for experts: how far the pose trusts each sensor, as `noise()` shows them.",u:{wheel_diameter:"mm",axle_track:"mm",gyro_noise:"deg/s",compass_noise:"deg",accel_noise:"mm/s^2",lateral_noise:"mm/s^2"},ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
pose.settings(axle_track=180)
print(pose.settings())`},"Pose.noise":{k:"method",sig:["noise() -> Tuple[float, float, float, float, float, float]"],doc:"How much error the pose expects of each sensor, as six numbers: they decide which one it believes more.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
print(pose.noise())`},"Pose.bounded":{k:"method",sig:["bounded() -> bool"],doc:"`False` when what it has cannot hold a place, as with an IMU alone: the place then runs away.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
print(pose.bounded())  # True: it has the wheels`},"Pose.sources":{k:"method",sig:["sources() -> Tuple[str, ...]"],doc:"What the place is worked out from now: `'wheels'`, `'imu'`, `'compass'`, those that are there.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
print(pose.sources())  # ('wheels',)`},"Pose.configured":{k:"method",sig:["configured() -> Tuple[str, ...]"],doc:"What the pose was made with: `'wheels'`, `'imu'`, `'compass'`, those that you gave it. `sources()` says which of them it uses now.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
print(pose.configured())`},"Pose.reset":{k:"method",sig:["reset(x: float = 0, y: float = 0, heading: float = 0) -> None"],doc:"Say where the robot is now: `x` and `y` in mm, and `heading` in degrees. What you leave out becomes 0. The robot does not move.",u:{x:"mm",y:"mm",heading:"deg"},ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
pose.reset(x=100, y=200, heading=90)
print(pose.position())`},"Pose.correct":{k:"method",sig:["correct(x: Optional[float] = None, y: Optional[float] = None, heading: Optional[float] = None, *, position_error: float = 1.0, heading_error: float = 0.5, at: Optional[int] = None, point: Optional[Tuple[float, float]] = None) -> None"],doc:"Tell the pose what you know better: the robot is at `x` or `y` (mm) or faces `heading` (degrees), because it stands at a wall or a line. What you leave out you did not measure. The robot does not jump there: only the pose changes, and `use_gyro(True)` then steers it back to its path.",u:{x:"mm",y:"mm",heading:"deg",position_error:"mm",heading_error:"deg"},ex:`from evn import Motor, DriveBase, Direction, IMU

imu = IMU(8)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
robot.straight(300)
robot.pose.correct(y=305)  # measured on the floor: 305 mm
print(robot.pose.position())`},"Pose.correct_line":{k:"method",sig:['correct_line(eye: ColorSensor, /, *, x: Optional[float] = None, y: Optional[float] = None, point: Tuple[float, float], level: float = 50, edge: str = "dark") -> Optional[float]'],doc:"Put the pose right when a calibrated colour sensor crosses the edge of a line. Give the edge's place, `x=` or `y=`, and `point`, where the sensor is: how far ahead of the axle's middle and how far to its left, all in mm. It gives `None` until the edge has passed, then how sure it is (mm).",u:{x:"mm",y:"mm",point:"mm: forward, left",level:"%: 0 is black, 100 is white"},ex:`from evn import Motor, DriveBase, Direction, IMU, ColorSensor

imu = IMU(8)
sensor = ColorSensor(1)
left = Motor(1, Direction.COUNTERCLOCKWISE)
right = Motor(2)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178,
                  imu=8)
if robot.straight(400, until=(sensor, 50)):  # stop at the line
    print(robot.pose.correct_line(sensor, y=300, point=(60, 0)))`},"Pose.correct_wall":{k:"method",sig:["correct_wall(sonic: DistanceSensor, /, *, x: Optional[float] = None, y: Optional[float] = None, point: Tuple[float, float], facing: float = 0, position_error: Optional[float] = None) -> Optional[float]"],doc:"Put the pose right by the distance to a wall. Give the wall's place, `x=` or `y=`, and `point`, how far the sensor is ahead of the axle's middle and to its left, all in mm. `facing=90` (degrees) when it looks to the right. It gives how sure it is, in mm, or `None` with nothing new to measure.",u:{x:"mm",y:"mm",point:"mm: forward, left",facing:"deg: 0: ahead, 90: to the right",position_error:"mm"},ex:`from evn import Pose, DistanceSensor

front = DistanceSensor(5)
pose = Pose(1, 2, 62.4, 178, reverse_left=True)
front.read()
print(pose.correct_wall(front, y=800, point=(60, 0)))
print(pose.position())`},"Pose.close":{k:"method",sig:["close() -> None"],doc:"End the pose, so that your program can make another one. It takes no more questions after that.",ex:`from evn import Pose

pose = Pose(1, 2, 62.4, 178, reverse_left=True)
print(pose.position())
pose.close()`},DataLog:{k:"class",sig:["DataLog(*headers: str, name: str = 'log', timestamp: bool = True, extension: str = 'csv', append: bool = False, size: int = 32768, autosave: bool = True, on_full: str = 'halve')"],doc:"Keeps measurements while the robot runs and writes them to a file afterwards. `add()` says what to measure, then `start()`, `stop()` and `save()`. A program's own numbers go in with `log()`.",ex:`from evn import Motor, DataLog, wait

arm = Motor(3)
log = DataLog()
log.add(arm, "angle")
log.start()
arm.run_angle(200, 360)
arm.stop()
log.stop()
print(log.save())`},"DataLog.add":{k:"method",sig:["add(source: Union[Motor, Type[battery], Type[button], ColorSensor, DistanceSensor, GestureSensor, EnvSensor, Compass, IMU, TouchArray, ADC, TCS3430, HiTechnicColorSensor, HiTechnicCompass, VL53L1X], quantity: str, rate: float = 0, *, input: Optional[int] = None) -> int"],doc:"Say what to measure, before `start()`: the part, and the name of its method. `rate` is how many times a second; without it, every new measurement.",u:{rate:"samples/s"},ex:`from evn import Motor, DataLog

arm = Motor(3)
log = DataLog()
log.add(arm, "angle", rate=50)`},"DataLog.quantities":{k:"method",sig:["quantities(source: Union[Motor, Type[battery], Type[button], ColorSensor, DistanceSensor, GestureSensor, EnvSensor, Compass, IMU, TouchArray, ADC, TCS3430, HiTechnicColorSensor, HiTechnicCompass, VL53L1X], /) -> Tuple[str, ...]"],doc:"What the log can measure of a part: the names that `add()` takes for it. Call it on `DataLog` itself, before you make a log.",ex:`from evn import Motor, DataLog

arm = Motor(3)
print(DataLog.quantities(arm))`},"DataLog.start":{k:"method",sig:["start() -> Optional[float]"],doc:"Begin a new recording. The one before it is gone, so save that first. It gives the seconds that fit before the log keeps only every second sample.",ex:`from evn import Motor, DataLog, wait

arm = Motor(3)
log = DataLog()
log.add(arm, "angle")
log.start()
arm.run_angle(200, 360)
log.stop()`},"DataLog.stop":{k:"method",sig:["stop() -> None"],doc:"End the recording. `save()` then writes it to a file; when you leave that out, the program's end does it.",ex:`from evn import Motor, DataLog, wait

arm = Motor(3)
log = DataLog()
log.add(arm, "angle")
log.start()
arm.run_angle(200, 360)
log.stop()`},"DataLog.running":{k:"method",sig:["running() -> bool"],doc:"`True` while the log records: from `start()` to `stop()`.",ex:`from evn import Motor, DataLog

arm = Motor(3)
log = DataLog()
log.add(arm, "angle")
log.start()
arm.run_angle(200, 90)
print(log.running())  # True
log.stop()`},"DataLog.log":{k:"method",sig:["log(*values: Union[float, bool, None]) -> None"],doc:"Write one row of your own numbers: one for each name you gave to `DataLog()`. It starts the log if you have not.",ex:`from evn import DataLog

log = DataLog("try", "speed")
for n in range(3):
    log.log(n, n * 100)
log.stop()
print(log.save())`},"DataLog.info":{k:"method",sig:["info() -> dict"],doc:'What the log holds, each with its name: `"running"`, the `"seconds"` recorded, and the `"channels"`, with how many samples each has.',ex:`from evn import Motor, DataLog, wait

arm = Motor(3)
log = DataLog()
log.add(arm, "angle")
log.start()
wait(500)
log.stop()
print(log.info()["seconds"])`},"DataLog.save":{k:"method",sig:["save(path: Optional[str] = None, /) -> str"],doc:"Write the recording to a file, and give the file's name. Stop the log and the motors first.",ex:`from evn import Motor, DataLog, wait

arm = Motor(3)
log = DataLog()
log.add(arm, "angle")
log.start()
arm.run_angle(200, 360)
arm.stop()
log.stop()
print(log.save())`},"DataLog.close":{k:"method",sig:["close() -> None"],doc:"End the log and free its memory. It does not save: call `save()` first, or the recording is gone.",ex:`from evn import Motor, DataLog

arm = Motor(3)
log = DataLog()
log.add(arm, "angle")
log.start()
arm.run_angle(200, 90)
arm.stop()
log.stop()
print(log.save())
log.close()`}}};var u=s(async()=>"","evnApiReady"),f=s(()=>a,"evnApi");
