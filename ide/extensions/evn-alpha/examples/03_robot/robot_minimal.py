"""Robot: minimal

The robot drives 30 cm forward, turns around, drives back and turns around again, so it ends
where it started, facing the same way.

The Python of robot_minimal.evnblocks: the blocks and this file are the same program (open the
blocks file under Examples to see it as blocks).

Needs: a robot: left wheel motor on port 1 (mounted mirrored), right on port 2, 62.4 mm wheels 178 mm apart, and 40 cm of clear floor ahead
"""
from evn import Motor, Direction, DriveBase

# Set up all devices.
motor_1 = Motor(1, positive_direction=Direction.COUNTERCLOCKWISE)
motor_2 = Motor(2)

drive_base = DriveBase(motor_1, motor_2, wheel_diameter=62.4, axle_track=178)


# The main program starts here.
drive_base.straight(300)
drive_base.turn(180)
drive_base.straight(300)
drive_base.turn(180)
print('degrees turned: ' + str(drive_base.angle()))
drive_base.stop()
