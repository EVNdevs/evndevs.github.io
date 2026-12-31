"""Pose: the whole API

Every Pose method once: what it is built from and what is live, the position, heading, speeds and
the filter's own uncertainty while the robot drives, the wheel geometry, re-framing with reset(),
and a second Pose from the IMU alone. The robot drives a 30 cm square-ish loop and ends where it
started.

Frames: x East / y North in mm, heading in degrees clockwise from north (0..360), speed mm/s,
yaw rate deg/s clockwise. Without a compass "north" is simply the way the robot faced at reset():
forward is +y and its right is +x.

Needs: a robot: left wheel motor on port 1 (mounted mirrored), right on port 2, 62.4 mm wheels
178 mm apart, an EVN IMU on I2C port 3 fixed flat to the chassis, and 40 cm of clear floor ahead
and to the right. A compass on I2C port 14, calibrated on the robot (Compass.calibrate()), is
used when it is there; so are a colour sensor on port 5 (black and white calibrated) and a distance
sensor on port 2, both looking from the robot's front. Keep the robot still while the program starts: the IMU calibrates its
gyro 8 to 25 s into stillness.
"""
from evn import Motor, Direction, DriveBase, IMU, Compass, Pose, ColorSensor, DistanceSensor, StopWatch, wait, stop_all

left = Motor(1, Direction.COUNTERCLOCKWISE)      # the mirrored motor: forward is counterclockwise
right = Motor(2)

# --- the sources ----------------------------------------------------------------------------------
# The IMU and the compass objects must exist before the Pose names their ports. A module that is
# not mounted flat and upright gets its silkscreen axes first, e.g. imu.axes(top="-z").
imu = IMU(3)
try:
    compass = Compass(14)                        # optional: an absolute heading
except OSError:
    compass = None
    print("no compass on port 14: the pose runs on the wheels and the IMU")

# A robot with a DriveBase gets its pose from the base: imu= / compass= make the base build an
# evn.Pose from its own ports, wheel, track and the mirrored motor's direction, and robot.pose is
# that Pose. declination= (degrees) is added to the compass heading: true north instead of
# magnetic north; it goes with compass=. (A Pose without a base - pushed by hand - is built on its
# own: Pose(1, 2, wheel_diameter=62.4, axle_track=178, reverse_left=True, imu=3); a base can also
# adopt a Pose the program built, DriveBase(..., pose=pose), which is what the Pose blocks generate:
# see pose_minimal.py.)
robot = DriveBase(left, right, wheel_diameter=62.4, axle_track=178, imu=3,
                  compass=14 if compass else None, declination=0 if compass else None)
pose = robot.pose
assert pose is not None                          # imu= above made the base build one (None without)
print("built from", pose.configured())

print("keep the robot still until the IMU is ready ...")
watch = StopWatch()
while not imu.ready() and watch.time() < 35000:
    wait(100)
# sources() is what contributes right now: the compass only once it has a calibration and while
# its field looks like the Earth's (a motor's magnets or a steel table drop it out).
print("live now", pose.sources(), "- position bounded:", pose.bounded())

# --- re-framing -----------------------------------------------------------------------------------
# reset(x, y, heading) says where the robot is; nothing moves. With a live compass the heading
# starts as the compass's (clockwise from its north): keep it, as here, and only move the origin -
# or give your own (reset(0, 0, 0): "north" is where the robot faces now) and the compass then
# holds the heading to that frame instead of drifting.
if "compass" in pose.sources():
    pose.reset(0, 0, pose.heading())
else:
    pose.reset(0, 0, 0)
start_heading = pose.heading()

# --- reading it while the robot drives ------------------------------------------------------------
robot.straight(300, wait=False)                  # drive and watch at the same time
while not robot.done():
    speed, yaw_rate = pose.velocity()            # mm/s forward, deg/s clockwise
    print("speed %4.0f mm/s  yaw rate %5.1f deg/s" % (speed, yaw_rate))
    wait(250)
x, y = pose.position()
print("after 30 cm: x %.1f mm, y %.1f mm, heading %.2f degrees" % (x, y, pose.heading()))

robot.turn(90)
robot.straight(200)
robot.turn(90)
x, y, heading, speed, yaw_rate = pose.state()    # the five in one call
print("state: (%.1f, %.1f) mm, heading %.2f, %.0f mm/s, %.1f deg/s"
      % (x, y, heading, speed, yaw_rate))
robot.straight(300)
robot.turn(90)
robot.straight(200)
robot.turn(90)                                   # back where it started, facing the same way

x, y = pose.position()
print("back at (%.1f, %.1f) mm, heading %.2f (started at %.2f)"
      % (x, y, pose.heading(), start_heading))
# the filter's own uncertainty: (sigma x mm, sigma y mm, sigma heading degrees)
print("uncertainty:", pose.covariance())
# --- a fix from outside -----------------------------------------------------------------------------
# Say a mark on the floor shows the robot is back on its start, to about 5 mm and 1 degree. correct()
# weighs that against the filter's own uncertainty (position_error and heading_error are the fix's
# 1-sigma, mm and degrees). It is not a re-framing: a DriveBase following the gyro drives the
# difference out. A sensor's reading passes at=time.ticks_us() taken when it was read (None: now).
pose.correct(0, 0, start_heading, position_error=5, heading_error=1)
x, y = pose.position()
print("after the fix: x %.1f mm, y %.1f mm, heading %.2f" % (x, y, pose.heading()))

# --- a line and a wall whose places are known -------------------------------------------------------
# straight(until=) stops at a line; correct_line() then puts the line's place into the pose and gives how
# sure the fix is, in mm. correct_wall() does the same from the distance to a wall. point= is where the
# sensor is: mm forward and left of the axle's middle. Here a line at y = 150 and a wall at y = 900, so
# the robot must face north (heading 0); without a sensor, the line or the wall nothing is corrected.
# correct_line() needs a sensor that measures every 20 ms or faster: a board can keep a slower setting.
def sensor(kind, port):
    try:
        return kind(port)
    except OSError:
        print("no %s on port %d" % (kind.__name__, port))

eye, sonic = sensor(ColorSensor, 5), sensor(DistanceSensor, 2)
north = abs((pose.heading() + 180) % 360 - 180) < 10
if (eye and eye.black_reference() is not None and eye.white_reference() is not None
        and eye.integration_time() + eye.wait_time() <= 20):
    if robot.straight(250, until=(eye, 50)) and north:
        print("the line:", pose.correct_line(eye, y=150, point=(60, 20)))
if sonic and north and (sonic.distance() or 2000) < 1000:
    print("the wall:", pose.correct_wall(sonic, y=900, point=(60, 0)))
for used in (eye, sonic):
    if used:
        used.close()

# the wheel radii and the track the filter runs on: with an IMU in the set they are the base's
# geometry as given (a compass can nudge them only after a stall or while the IMU is silent)
print("r_left, r_right, track (mm):", pose.parameters())

# --- the wheel geometry ---------------------------------------------------------------------------
# settings() -> (wheel_diameter, axle_track). The track that matters is the one between the two
# contact patches: turn the robot a commanded 360 degrees against a floor mark, then
# track_measured = track * (degrees it really turned) / 360. The geometry has one home, the base:
# on a robot with a DriveBase the measured track goes into DriveBase(..., axle_track=track_measured,
# imu=3) (rebuild the base; it builds its Pose from it). pose.settings(axle_track=...) is for a Pose
# without a base: on the base's Pose, use_gyro(True) refuses it (ValueError), and with use_gyro
# already on the next maneuver raises OSError and turns use_gyro off. This program never calls
# use_gyro, so the call below (the same numbers) is harmless. Not stored: set it at start-up.
wheel, track = pose.settings()
print("geometry: wheel %.1f mm, track %.1f mm" % (wheel, track))
pose.settings(wheel_diameter=wheel, axle_track=track)   # the same numbers, but it still re-seeds the wheel estimates (it forgets what it learned)

# --- the filter's noise figures -------------------------------------------------------------------
# noise() -> (gyro_noise deg/s, compass_noise deg, accel_noise, lateral_noise mm/s^2, gyro_bias_walk,
# accel_bias_walk); settings(gyro_noise=...) and the rest change one live (not stored). The defaults
# suit most robots; a noisier gyro or compass than the defaults assume is the reason to raise one.
print("noise figures:", pose.noise())

# --- one Pose per robot ---------------------------------------------------------------------------
# A second Pose on other sources raises OSError while this one is open (one on the same sources takes
# it over, and this one then raises 'replaced'); close() hands the estimator back (the base keeps
# driving on its wheels alone).
pose.close()

# A Pose from the IMU alone: a heading, but a position it cannot bound (from the accelerometer
# alone it drifts), so bounded() is False. imu_offset= is where the IMU sits, mm forward and left
# of the axle mid-point (a tape-measure value; (0, 0) = right over it). "with" closes the Pose at
# the end of the block.
with Pose(imu=3, imu_offset=(0, 0)) as heading_only:
    print("IMU alone:", heading_only.configured(), "bounded:", heading_only.bounded(),
          "heading %.1f" % heading_only.heading())

# --- the end: everything coasts, and the objects let go of their ports ----------------------------
robot.stop()
robot.close()
stop_all()
imu.close()
if compass:
    compass.close()
left.close()
right.close()
