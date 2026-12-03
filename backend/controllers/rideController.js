const Ride = require("../models/Ride");
const Booking = require("../models/Booking");
const Notification = require("../models/Notification");

// ==========================================
// CONSTANTS
// ==========================================

const COST_PER_KM = 11;

// ==========================================
// HELPER: CREATE AND SEND NOTIFICATION
// ==========================================

const createAndEmitNotification = async (req, notificationData) => {
  try {
    const notification = await Notification.create(notificationData);

    const io = req.app.get("io");

    if (io) {
      io.to(`user-${notificationData.recipient}`).emit(
        "new-notification",
        notification,
      );
    }

    return notification;
  } catch (error) {
    console.error("Notification Error:", error.message);
    return null;
  }
};

// ==========================================
// HELPER: VALIDATE GPS COORDINATES
// ==========================================

const isValidCoordinate = (value, min, max) => {
  if (value === undefined || value === null || value === "") {
    return false;
  }

  const coordinate = Number(value);

  return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max;
};

// ==========================================
// HELPER: CALCULATE DISTANCE USING HAVERSINE
// ==========================================

const calculateDistance = (latitude1, longitude1, latitude2, longitude2) => {
  const toRadians = (degrees) => {
    return degrees * (Math.PI / 180);
  };

  const earthRadius = 6371;

  const latDifference = toRadians(latitude2 - latitude1);
  const lonDifference = toRadians(longitude2 - longitude1);

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(toRadians(latitude1)) *
      Math.cos(toRadians(latitude2)) *
      Math.sin(lonDifference / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Number((earthRadius * c).toFixed(2));
};

// ==========================================
// 1. PUBLISH A NEW RIDE
// ==========================================

exports.publishRide = async (req, res) => {
  try {
    const {
      pickup,
      destination,
      departureDate,
      availableSeats,
      vehicle,
      description,
      pickupLatitude,
      pickupLongitude,
      destinationLatitude,
      destinationLongitude,
    } = req.body;

    // Validate required fields
    if (
      !pickup?.trim() ||
      !destination?.trim() ||
      !departureDate ||
      availableSeats === undefined ||
      !vehicle?.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    // Validate pickup coordinates
    if (
      !isValidCoordinate(pickupLatitude, -90, 90) ||
      !isValidCoordinate(pickupLongitude, -180, 180)
    ) {
      return res.status(400).json({
        message: "Please provide valid pickup coordinates",
      });
    }

    // Validate destination coordinates
    if (
      !isValidCoordinate(destinationLatitude, -90, 90) ||
      !isValidCoordinate(destinationLongitude, -180, 180)
    ) {
      return res.status(400).json({
        message: "Please provide valid destination coordinates",
      });
    }

    // Validate departure date
    const rideDate = new Date(departureDate);

    if (Number.isNaN(rideDate.getTime()) || rideDate <= new Date()) {
      return res.status(400).json({
        message: "Departure date must be in the future",
      });
    }

    // Validate available seats
    const seats = Number(availableSeats);

    if (!Number.isInteger(seats) || seats < 1 || seats > 7) {
      return res.status(400).json({
        message: "Available seats must be between 1 and 7",
      });
    }

    // Convert coordinates into numbers
    const pickupLat = Number(pickupLatitude);
    const pickupLng = Number(pickupLongitude);

    const destinationLat = Number(destinationLatitude);
    const destinationLng = Number(destinationLongitude);

    // Calculate distance in kilometres
    const distanceKm = calculateDistance(
      pickupLat,
      pickupLng,
      destinationLat,
      destinationLng,
    );

    if (distanceKm <= 0) {
      return res.status(400).json({
        message: "Pickup and destination must be different locations",
      });
    }

    // ==========================================
    // AUTOMATIC COST CALCULATION
    // ==========================================

    // Total cost based on distance
    const totalTravelCost = Number((distanceKm * COST_PER_KM).toFixed(2));

    // Cost per available seat
    const farePerSeat = Number((totalTravelCost / seats).toFixed(2));

    // ==========================================
    // SAVE RIDE
    // ==========================================

    const ride = await Ride.create({
      driver: req.user.id,

      pickup: pickup.trim(),
      destination: destination.trim(),

      pickupLatitude: pickupLat,
      pickupLongitude: pickupLng,

      destinationLatitude: destinationLat,
      destinationLongitude: destinationLng,

      departureDate: rideDate,
      availableSeats: seats,

      vehicle: vehicle.trim(),

      // Automatically calculated distance and fares
      distanceKm: distanceKm,
      farePerSeat: farePerSeat,
      individualTravelCost: totalTravelCost,

      description: description || "",

      status: "available",
    });

    return res.status(201).json({
      message: "Ride published successfully",

      ride,

      costCalculation: {
        distanceKm: distanceKm,
        costPerKm: COST_PER_KM,
        totalTravelCost: totalTravelCost,
        availableSeats: seats,
        farePerSeat: farePerSeat,
      },
    });
  } catch (error) {
    console.error("Publish Ride Error:", error);

    return res.status(500).json({
      message: "Failed to publish ride",
    });
  }
};

// ==========================================
// 2. GET ALL AVAILABLE RIDES
// ==========================================

exports.getAllRides = async (req, res) => {
  try {
    const rides = await Ride.find({
      status: "available",
      availableSeats: { $gt: 0 },
      departureDate: { $gt: new Date() },
    })
      .populate("driver", "fullName email phone role")
      .sort({ departureDate: 1 });

    return res.status(200).json({
      count: rides.length,
      rides,
    });
  } catch (error) {
    console.error("Get All Rides Error:", error);

    return res.status(500).json({
      message: "Failed to fetch available rides",
    });
  }
};

// ==========================================
// 3. GET MY PUBLISHED RIDES
// ==========================================

exports.getMyRides = async (req, res) => {
  try {
    const rides = await Ride.find({
      driver: req.user.id,
    })
      .populate("driver", "fullName email phone role")
      .sort({ departureDate: 1 });

    return res.status(200).json({
      count: rides.length,
      rides,
    });
  } catch (error) {
    console.error("Get My Rides Error:", error);

    return res.status(500).json({
      message: "Failed to fetch your published rides",
    });
  }
};

// ==========================================
// 4. CANCEL A PUBLISHED RIDE
// ==========================================

exports.cancelRide = async (req, res) => {
  try {
    const { rideId } = req.params;

    // Get confirmed passengers before cancelling bookings
    const confirmedBookings = await Booking.find({
      ride: rideId,
      status: "confirmed",
    }).select("passenger");

    const ride = await Ride.findOneAndUpdate(
      {
        _id: rideId,
        driver: req.user.id,
        status: { $in: ["available", "full"] },
        departureDate: { $gt: new Date() },
      },
      {
        $set: {
          status: "cancelled",
          liveStatus: "ended",
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!ride) {
      return res.status(404).json({
        message: "Ride not found, already cancelled, or cannot be cancelled",
      });
    }

    const bookingResult = await Booking.updateMany(
      {
        ride: ride._id,
        status: "confirmed",
      },
      {
        $set: { status: "cancelled" },
      },
    );

    // Notify every confirmed passenger
    await Promise.all(
      confirmedBookings.map((booking) =>
        createAndEmitNotification(req, {
          recipient: booking.passenger,
          sender: req.user.id,
          type: "ride_cancelled",
          title: "Ride Cancelled",
          message: `Your ride from ${ride.pickup} to ${ride.destination} has been cancelled by the driver.`,
          ride: ride._id,
          booking: null,
        }),
      ),
    );

    return res.status(200).json({
      message: "Ride cancelled successfully",
      ride,
      cancelledBookings: bookingResult.modifiedCount,
    });
  } catch (error) {
    console.error("Cancel Ride Error:", error);

    return res.status(500).json({
      message: "Failed to cancel ride",
    });
  }
};

// ==========================================
// 5. COMPLETE A RIDE
// ==========================================

exports.completeRide = async (req, res) => {
  try {
    const { rideId } = req.params;

    // Get confirmed passengers before completing bookings
    const confirmedBookings = await Booking.find({
      ride: rideId,
      status: "confirmed",
    }).select("passenger");

    const ride = await Ride.findOneAndUpdate(
      {
        _id: rideId,
        driver: req.user.id,
        status: { $in: ["available", "full"] },
        departureDate: { $lte: new Date() },
      },
      {
        $set: {
          status: "completed",
          liveStatus: "ended",
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!ride) {
      return res.status(400).json({
        message:
          "Ride cannot be completed. Check ride ownership, departure time, and ride status.",
      });
    }

    const bookingResult = await Booking.updateMany(
      {
        ride: ride._id,
        status: "confirmed",
      },
      {
        $set: {
          status: "completed",
        },
      },
    );

    // Notify every confirmed passenger
    await Promise.all(
      confirmedBookings.map((booking) =>
        createAndEmitNotification(req, {
          recipient: booking.passenger,
          sender: req.user.id,
          type: "ride_completed",
          title: "Ride Completed",
          message: `Your ride from ${ride.pickup} to ${ride.destination} has been marked as completed.`,
          ride: ride._id,
          booking: null,
        }),
      ),
    );

    return res.status(200).json({
      message: "Ride completed successfully",
      ride,
      completedBookings: bookingResult.modifiedCount,
    });
  } catch (error) {
    console.error("Complete Ride Error:", error);

    return res.status(500).json({
      message: "Failed to complete ride",
    });
  }
};
