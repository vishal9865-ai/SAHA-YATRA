const Ride = require("../models/Ride");

const {
    filterRidesByPickupProximity,
    filterRidesByTimeCompatibility,
    rankMatchingRides,
    isValidCoordinate
} = require("../utils/rideMatchingUtils");

const {
    getDrivingRoute,
    calculateRouteSimilarity
} = require("../utils/routeUtils");

const {
    calculateDriverDetour
} = require("../utils/detourUtils");

// =====================================
// HGTC-RM RIDE MATCHING CONTROLLER
// =====================================

const findMatchingRides = async (req, res) => {
    try {
        const {
            pickupLatitude,
            pickupLongitude,
            destinationLatitude,
            destinationLongitude,
            departureTime
        } = req.body;

        // =====================================
        // 1. VALIDATE PASSENGER INPUT
        // =====================================

        if (
            !isValidCoordinate(
                pickupLatitude,
                pickupLongitude
            ) ||
            !isValidCoordinate(
                destinationLatitude,
                destinationLongitude
            )
        ) {
            return res.status(400).json({
                message: "Valid pickup and destination coordinates are required."
            });
        }

        if (!departureTime || !Number.isFinite(new Date(departureTime).getTime())) {
            return res.status(400).json({
                message: "A valid departure time is required."
            });
        }

        const passengerPickup = {
            latitude: Number(pickupLatitude),
            longitude: Number(pickupLongitude)
        };

        const passengerDestination = {
            latitude: Number(destinationLatitude),
            longitude: Number(destinationLongitude)
        };

        // =====================================
        // 2. FETCH AVAILABLE RIDES
        // =====================================

        const rides = await Ride.find({
            status: "available",
            availableSeats: { $gt: 0 },
            departureDate: { $gt: new Date() }
        }).populate(
            "driver",
            "fullName email phone"
        );

        if (!rides.length) {
            return res.status(200).json({
                message: "No available rides found.",
                count: 0,
                matches: []
            });
        }

        // =====================================
        // 3. GEO FILTER
        // =====================================

        const nearbyRides = filterRidesByPickupProximity(
            rides,
            passengerPickup.latitude,
            passengerPickup.longitude
        );

        // =====================================
        // 4. TIME FILTER
        // =====================================

        const timeCompatibleRides =
            filterRidesByTimeCompatibility(
                nearbyRides,
                departureTime
            );

        if (!timeCompatibleRides.length) {
            return res.status(200).json({
                message: "No rides match your pickup location and departure time.",
                count: 0,
                matches: []
            });
        }

        // =====================================
        // 5. PASSENGER ROUTE ANALYSIS
        // =====================================

        const passengerRoute = await getDrivingRoute(
            passengerPickup,
            passengerDestination
        );

        const passengerRouteCoordinates =
            passengerRoute.geometry.coordinates;

        // =====================================
        // 6. ANALYZE EACH DRIVER ROUTE
        // =====================================

        const analyzedRides = [];

        for (const ride of timeCompatibleRides) {
            try {
                const driverPickup = {
                    latitude: Number(ride.pickupLatitude),
                    longitude: Number(ride.pickupLongitude)
                };

                const driverDestination = {
                    latitude: Number(ride.destinationLatitude),
                    longitude: Number(ride.destinationLongitude)
                };

                if (
                    !isValidCoordinate(
                        driverPickup.latitude,
                        driverPickup.longitude
                    ) ||
                    !isValidCoordinate(
                        driverDestination.latitude,
                        driverDestination.longitude
                    )
                ) {
                    continue;
                }

                // Get driver's original route
                const driverRoute = await getDrivingRoute(
                    driverPickup,
                    driverDestination
                );

                const driverRouteCoordinates =
                    driverRoute.geometry.coordinates;

                // Compare passenger and driver routes
                const routeSimilarity =
                    calculateRouteSimilarity(
                        passengerRouteCoordinates,
                        driverRouteCoordinates
                    );

                // Calculate additional driver detour
                const detourResult =
                    await calculateDriverDetour(
                        driverPickup,
                        driverDestination,
                        passengerPickup,
                        passengerDestination
                    );

                if (
                    !Number.isFinite(
                        Number(detourResult.additionalDistanceKm)
                    )
                ) {
                    continue;
                }

                analyzedRides.push({
                    ...ride.toObject(),

                    pickupDistanceKm: ride.pickupDistanceKm,

                    timeDifferenceMinutes:
                        ride.timeDifferenceMinutes,

                    routeSimilarity: Number(
                        routeSimilarity.toFixed(2)
                    ),

                    additionalDistanceKm: Number(
                        detourResult.additionalDistanceKm.toFixed(2)
                    ),

                    detourPercentage:
                        detourResult.detourPercentage
                });

            } catch (routeError) {
                console.error(
                    `Route analysis failed for ride ${ride._id}:`,
                    routeError.message
                );
            }
        }

        // =====================================
        // 7. VALIDATE AND RANK MATCHES
        // =====================================

        const rankedMatches = rankMatchingRides(
            analyzedRides
        );

        // =====================================
        // 8. SEND MATCHING RESULTS
        // =====================================

        return res.status(200).json({
            message: rankedMatches.length
                ? "Matching rides found successfully."
                : "No suitable matching rides found.",

            count: rankedMatches.length,

            matchingFactors: {
                pickup: "25%",
                road: "30%",
                time: "20%",
                seats: "10%",
                detour: "15%"
            },

            matches: rankedMatches
        });

    } catch (error) {
        console.error(
            "HGTC-RM Matching Error:",
            error
        );

        return res.status(500).json({
            message: "Unable to find matching rides.",
            error: error.message
        });
    }
};

module.exports = {
    findMatchingRides
};