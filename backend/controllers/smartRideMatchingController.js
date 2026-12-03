const Ride = require("../models/Ride");
const {
    calculateDistance
} = require("../utils/geoUtils");

const {
    getDrivingRoute,
    calculateRouteSimilarity
} = require("../utils/routeUtils");

// =====================================
// SMART MATCH CONFIGURATION
// =====================================

const SMART_MATCH_WEIGHTS = {
    pickup: 0.25,
    destination: 0.20,
    time: 0.20,
    road: 0.20,
    fare: 0.10,
    seats: 0.05
};

const MAX_PICKUP_DISTANCE_KM = 10;
const MAX_DESTINATION_DISTANCE_KM = 20;
const MAX_TIME_DIFFERENCE_MINUTES = 60;

// Limit expensive OSRM requests to the best preliminary candidates.
const MAX_ROUTE_ANALYSIS_CANDIDATES = 10;

// =====================================
// VALIDATE COORDINATES
// =====================================

const isValidCoordinate = (latitude, longitude) => {
    const lat = Number(latitude);
    const lon = Number(longitude);

    return (
        latitude !== null &&
        latitude !== undefined &&
        longitude !== null &&
        longitude !== undefined &&
        Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        lat >= -90 &&
        lat <= 90 &&
        lon >= -180 &&
        lon <= 180
    );
};

// =====================================
// LIMIT CONCURRENT ROUTE REQUESTS
// =====================================

const runWithLimit = async (items, limit, callback) => {
    const results = new Array(items.length);
    let currentIndex = 0;

    const workers = Array.from(
        {
            length: Math.min(limit, items.length)
        },
        async () => {
            while (currentIndex < items.length) {
                const index = currentIndex++;

                try {
                    results[index] = await callback(items[index]);
                } catch (error) {
                    results[index] = null;
                }
            }
        }
    );

    await Promise.all(workers);

    return results;
};

// =====================================
// PICKUP PROXIMITY SCORE
// =====================================

const calculatePickupScore = (distanceKm) => {
    if (
        !Number.isFinite(distanceKm) ||
        distanceKm < 0 ||
        distanceKm > MAX_PICKUP_DISTANCE_KM
    ) {
        return 0;
    }

    return Number(
        (
            100 *
            (1 - distanceKm / MAX_PICKUP_DISTANCE_KM)
        ).toFixed(2)
    );
};

// =====================================
// DESTINATION PROXIMITY SCORE
// =====================================

const calculateDestinationScore = (distanceKm) => {
    if (
        !Number.isFinite(distanceKm) ||
        distanceKm < 0 ||
        distanceKm > MAX_DESTINATION_DISTANCE_KM
    ) {
        return 0;
    }

    return Number(
        (
            100 *
            (1 - distanceKm / MAX_DESTINATION_DISTANCE_KM)
        ).toFixed(2)
    );
};

// =====================================
// DEPARTURE TIME SCORE
// =====================================

const calculateTimeScore = (differenceMinutes) => {
    if (
        !Number.isFinite(differenceMinutes) ||
        differenceMinutes < 0 ||
        differenceMinutes > MAX_TIME_DIFFERENCE_MINUTES
    ) {
        return 0;
    }

    return Number(
        (
            100 *
            (
                1 -
                differenceMinutes / MAX_TIME_DIFFERENCE_MINUTES
            )
        ).toFixed(2)
    );
};

// =====================================
// FARE SUITABILITY SCORE
// =====================================

const calculateFareScore = (fare, maxFare) => {
    if (
        !Number.isFinite(Number(fare)) ||
        Number(fare) < 0
    ) {
        return 0;
    }

    // If the passenger provides a maximum budget,
    // score the ride against that budget.
    if (Number.isFinite(maxFare) && maxFare > 0) {
        if (fare > maxFare) {
            return 0;
        }

        return Number(
            (
                100 *
                (1 - fare / maxFare)
            ).toFixed(2)
        );
    }

    // Without a passenger budget, use a neutral score.
    return 70;
};

// =====================================
// AVAILABLE SEAT SCORE
// =====================================

const calculateSeatScore = (availableSeats) => {
    const seats = Number(availableSeats);

    if (!Number.isFinite(seats) || seats <= 0) {
        return 0;
    }

    return Math.min(100, seats * 25);
};

// =====================================
// GENERATE MATCH REASONS
// =====================================

const generateMatchReasons = (
    scores,
    ride,
    pickupDistanceKm,
    destinationDistanceKm,
    timeDifferenceMinutes
) => {
    const reasons = [];

    if (pickupDistanceKm <= 2) {
        reasons.push("Pickup location is very close to your location.");
    } else if (pickupDistanceKm <= 5) {
        reasons.push("Pickup location is conveniently nearby.");
    } else {
        reasons.push("Pickup location is within the matching distance.");
    }

    if (destinationDistanceKm <= 3) {
        reasons.push("Destination is very close to your requested destination.");
    } else if (destinationDistanceKm <= 10) {
        reasons.push("Destination is reasonably close to your requested destination.");
    }

    if (timeDifferenceMinutes <= 15) {
        reasons.push("Departure time closely matches your preference.");
    } else if (timeDifferenceMinutes <= 30) {
        reasons.push("Departure time is compatible with your preference.");
    }

    if (scores.road >= 80) {
        reasons.push("The driving routes have strong road-route similarity.");
    } else if (scores.road >= 50) {
        reasons.push("The driving routes have some road-route overlap.");
    }

    if (scores.fare >= 80) {
        reasons.push("The ride fare is suitable for your budget.");
    }

    if (Number(ride.availableSeats) >= 2) {
        reasons.push("Multiple seats are available.");
    } else if (Number(ride.availableSeats) === 1) {
        reasons.push("One seat is available.");
    }

    return reasons;
};

// =====================================
// RECOMMENDATION CATEGORY
// =====================================

const getRecommendationLevel = (score) => {
    if (score >= 80) {
        return "Excellent";
    }

    if (score >= 60) {
        return "Good";
    }

    return "Fair";
};

// =====================================
// CALCULATE OVERALL MATCH SCORE
// =====================================

const calculateSmartMatchScore = (scores) => {
    const totalScore =
        scores.pickup * SMART_MATCH_WEIGHTS.pickup +
        scores.destination * SMART_MATCH_WEIGHTS.destination +
        scores.time * SMART_MATCH_WEIGHTS.time +
        scores.road * SMART_MATCH_WEIGHTS.road +
        scores.fare * SMART_MATCH_WEIGHTS.fare +
        scores.seats * SMART_MATCH_WEIGHTS.seats;

    return Number(totalScore.toFixed(2));
};

// =====================================
// SMART RIDE MATCHING CONTROLLER
// =====================================

const findSmartMatchingRides = async (req, res) => {
    try {
        const {
            pickupLatitude,
            pickupLongitude,
            destinationLatitude,
            destinationLongitude,
            departureTime,
            maxFarePerSeat
        } = req.body;

        // =====================================
        // 1. VALIDATE PASSENGER INPUT
        // =====================================

        if (
            !isValidCoordinate(
                pickupLatitude,
                pickupLongitude
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid pickup coordinates are required."
            });
        }

        if (
            !isValidCoordinate(
                destinationLatitude,
                destinationLongitude
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid destination coordinates are required."
            });
        }

        const passengerDepartureTime = new Date(departureTime);

        if (
            !departureTime ||
            !Number.isFinite(passengerDepartureTime.getTime()) ||
            passengerDepartureTime.getTime() <= Date.now()
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid future departure time is required."
            });
        }

        if (
            maxFarePerSeat !== undefined &&
            (
                !Number.isFinite(Number(maxFarePerSeat)) ||
                Number(maxFarePerSeat) <= 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Maximum fare must be greater than zero."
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

        const passengerMaxFare =
            maxFarePerSeat !== undefined
                ? Number(maxFarePerSeat)
                : null;

        // =====================================
        // 2. FETCH AVAILABLE RIDES
        // =====================================

        const rides = await Ride.find({
            status: "available",
            availableSeats: {
                $gt: 0
            },
            departureDate: {
                $gte: new Date()
            }
        })
            .populate(
                "driver",
                "fullName email phone role profilePicture"
            )
            .lean();

        if (!rides.length) {
            return res.status(200).json({
                success: true,
                message: "No available rides found.",
                totalMatches: 0,
                matches: [],
                matchingWeights: SMART_MATCH_WEIGHTS
            });
        }

        // =====================================
        // 3. CALCULATE LOCATION AND TIME SCORES
        // =====================================

        const evaluatedRides = [];

        for (const ride of rides) {
            // Skip rides without valid pickup coordinates.
            if (
                !isValidCoordinate(
                    ride.pickupLatitude,
                    ride.pickupLongitude
                )
            ) {
                continue;
            }

            // Skip rides without valid destination coordinates.
            if (
                !isValidCoordinate(
                    ride.destinationLatitude,
                    ride.destinationLongitude
                )
            ) {
                continue;
            }

            const pickupDistanceKm = calculateDistance(
                passengerPickup.latitude,
                passengerPickup.longitude,
                ride.pickupLatitude,
                ride.pickupLongitude
            );

            const destinationDistanceKm = calculateDistance(
                passengerDestination.latitude,
                passengerDestination.longitude,
                ride.destinationLatitude,
                ride.destinationLongitude
            );

            // Hard location limits.
            if (
                pickupDistanceKm > MAX_PICKUP_DISTANCE_KM ||
                destinationDistanceKm > MAX_DESTINATION_DISTANCE_KM
            ) {
                continue;
            }

            const rideTime = new Date(
                ride.departureDate
            ).getTime();

            const differenceMinutes = Math.abs(
                rideTime - passengerDepartureTime.getTime()
            ) / 60000;

            // Hard departure-time limit.
            if (
                differenceMinutes >
                MAX_TIME_DIFFERENCE_MINUTES
            ) {
                continue;
            }

            const pickupScore = calculatePickupScore(
                pickupDistanceKm
            );

            const destinationScore = calculateDestinationScore(
                destinationDistanceKm
            );

            const timeScore = calculateTimeScore(
                differenceMinutes
            );

            const fareScore = calculateFareScore(
                Number(ride.farePerSeat),
                passengerMaxFare
            );

            const seatScore = calculateSeatScore(
                ride.availableSeats
            );

            evaluatedRides.push({
                ...ride,

                pickupDistanceKm: Number(
                    pickupDistanceKm.toFixed(2)
                ),

                destinationDistanceKm: Number(
                    destinationDistanceKm.toFixed(2)
                ),

                timeDifferenceMinutes: Number(
                    differenceMinutes.toFixed(2)
                ),

                scores: {
                    pickup: pickupScore,
                    destination: destinationScore,
                    time: timeScore,
                    road: 0,
                    fare: fareScore,
                    seats: seatScore
                },

                routeAnalysisAvailable: false
            });
        }

        if (!evaluatedRides.length) {
            return res.status(200).json({
                success: true,
                message: "No rides matched your pickup, destination, and departure time.",
                totalMatches: 0,
                matches: [],
                matchingWeights: SMART_MATCH_WEIGHTS
            });
        }

        // =====================================
        // 4. PRELIMINARY RANKING
        // =====================================

        evaluatedRides.sort((a, b) => {
            const scoreA =
                a.scores.pickup * SMART_MATCH_WEIGHTS.pickup +
                a.scores.destination * SMART_MATCH_WEIGHTS.destination +
                a.scores.time * SMART_MATCH_WEIGHTS.time +
                a.scores.fare * SMART_MATCH_WEIGHTS.fare +
                a.scores.seats * SMART_MATCH_WEIGHTS.seats;

            const scoreB =
                b.scores.pickup * SMART_MATCH_WEIGHTS.pickup +
                b.scores.destination * SMART_MATCH_WEIGHTS.destination +
                b.scores.time * SMART_MATCH_WEIGHTS.time +
                b.scores.fare * SMART_MATCH_WEIGHTS.fare +
                b.scores.seats * SMART_MATCH_WEIGHTS.seats;

            return scoreB - scoreA;
        });

        // =====================================
        // 5. ANALYZE ACTUAL DRIVING ROUTES
        // =====================================

        const passengerRoute = await getDrivingRoute(
            passengerPickup,
            passengerDestination
        ).catch(() => null);

        const routeCandidates = evaluatedRides.slice(
            0,
            MAX_ROUTE_ANALYSIS_CANDIDATES
        );

        if (passengerRoute) {
            await runWithLimit(
                routeCandidates,
                2,
                async (ride) => {
                    const driverRoute = await getDrivingRoute(
                        {
                            latitude: ride.pickupLatitude,
                            longitude: ride.pickupLongitude
                        },
                        {
                            latitude: ride.destinationLatitude,
                            longitude: ride.destinationLongitude
                        }
                    );

                    const similarity = calculateRouteSimilarity(
                        passengerRoute,
                        driverRoute
                    );

                    ride.scores.road = similarity;
                    ride.routeAnalysisAvailable = true;

                    ride.routeDistanceKm = driverRoute.distanceKm;
                    ride.routeDurationMinutes =
                        driverRoute.durationMinutes;
                }
            );
        }

        // Rides without route analysis receive a neutral road score.
        // The response clearly indicates that route analysis was unavailable.
        evaluatedRides.forEach((ride) => {
            if (!ride.routeAnalysisAvailable) {
                ride.scores.road = 50;
            }
        });

        // =====================================
        // 6. CALCULATE FINAL MATCH SCORES
        // =====================================

        const matches = evaluatedRides.map((ride) => {
            const matchScore = calculateSmartMatchScore(
                ride.scores
            );

            const reasons = generateMatchReasons(
                ride.scores,
                ride,
                ride.pickupDistanceKm,
                ride.destinationDistanceKm,
                ride.timeDifferenceMinutes
            );

            const {
                _id,
                driver,
                pickup,
                destination,
                pickupLatitude: ridePickupLatitude,
                pickupLongitude: ridePickupLongitude,
                destinationLatitude: rideDestinationLatitude,
                destinationLongitude: rideDestinationLongitude,
                departureDate,
                availableSeats,
                vehicle,
                farePerSeat,
                individualTravelCost,
                description,
                status,
                liveStatus
            } = ride;

            return {
                _id,
                driver,

                pickup,
                destination,

                pickupLatitude: ridePickupLatitude,
                pickupLongitude: ridePickupLongitude,

                destinationLatitude: rideDestinationLatitude,
                destinationLongitude: rideDestinationLongitude,

                departureDate,
                availableSeats,
                vehicle,
                farePerSeat,
                individualTravelCost,
                description,
                status,
                liveStatus,

                pickupDistanceKm: ride.pickupDistanceKm,
                destinationDistanceKm:
                    ride.destinationDistanceKm,

                timeDifferenceMinutes:
                    ride.timeDifferenceMinutes,

                routeDistanceKm: ride.routeDistanceKm || null,

                routeDurationMinutes:
                    ride.routeDurationMinutes || null,

                routeAnalysisAvailable:
                    ride.routeAnalysisAvailable,

                matchScore,

                matchPercentage: matchScore,

                recommendation: getRecommendationLevel(
                    matchScore
                ),

                factorScores: ride.scores,

                matchingReasons: reasons
            };
        });

        // =====================================
        // 7. FINAL RANKING
        // =====================================

        matches.sort(
            (a, b) => b.matchScore - a.matchScore
        );

        // =====================================
        // 8. SEND RESPONSE
        // =====================================

        return res.status(200).json({
            success: true,

            message: "Smart ride matching completed successfully.",

            totalMatches: matches.length,

            matchingWeights: {
                pickup: 25,
                destination: 20,
                time: 20,
                road: 20,
                fare: 10,
                seats: 5
            },

            matches
        });

    } catch (error) {
        console.error(
            "SMART RIDE MATCHING ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to find smart ride matches.",
            error: error.message
        });
    }
};

// =====================================
// EXPORT CONTROLLER
// =====================================

module.exports = {
    findSmartMatchingRides
};