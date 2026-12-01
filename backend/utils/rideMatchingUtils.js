const { calculateDistance } = require("./geoUtils");

// =====================================
// HGTC-RM CONFIGURATION
// =====================================

const MAX_PICKUP_DISTANCE_KM = 10;
const MAX_TIME_DIFFERENCE_MINUTES = 60;
const MAX_DRIVER_DETOUR_KM = 10;

const MATCHING_WEIGHTS = {
    pickup: 0.25,
    road: 0.30,
    time: 0.20,
    seats: 0.10,
    detour: 0.15
};

// =====================================
// VALIDATE GPS COORDINATES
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
// CONVERT MONGOOSE DOCUMENT
// =====================================

const toPlainObject = (ride) => {
    return typeof ride.toObject === "function"
        ? ride.toObject()
        : { ...ride };
};

// =====================================
// 1. PICKUP PROXIMITY FILTER
// =====================================

const filterRidesByPickupProximity = (
    rides,
    passengerLatitude,
    passengerLongitude,
    maxDistanceKm = MAX_PICKUP_DISTANCE_KM
) => {
    if (
        !isValidCoordinate(
            passengerLatitude,
            passengerLongitude
        )
    ) {
        throw new Error("Valid passenger pickup coordinates are required.");
    }

    if (
        !Number.isFinite(Number(maxDistanceKm)) ||
        Number(maxDistanceKm) <= 0
    ) {
        throw new Error("Pickup distance must be greater than zero.");
    }

    return rides
        .filter((ride) => {
            if (
                !isValidCoordinate(
                    ride.pickupLatitude,
                    ride.pickupLongitude
                )
            ) {
                return false;
            }

            const distance = calculateDistance(
                passengerLatitude,
                passengerLongitude,
                ride.pickupLatitude,
                ride.pickupLongitude
            );

            return distance <= Number(maxDistanceKm);
        })
        .map((ride) => {
            const distance = calculateDistance(
                passengerLatitude,
                passengerLongitude,
                ride.pickupLatitude,
                ride.pickupLongitude
            );

            return {
                ...toPlainObject(ride),
                pickupDistanceKm: Number(distance.toFixed(2))
            };
        })
        .sort(
            (a, b) =>
                a.pickupDistanceKm - b.pickupDistanceKm
        );
};

// =====================================
// 2. TIME COMPATIBILITY FILTER
// =====================================

const filterRidesByTimeCompatibility = (
    rides,
    passengerDepartureTime,
    maxDifferenceMinutes = MAX_TIME_DIFFERENCE_MINUTES
) => {
    const passengerTime = new Date(
        passengerDepartureTime
    ).getTime();

    if (!Number.isFinite(passengerTime)) {
        throw new Error("A valid passenger departure time is required.");
    }

    if (
        !Number.isFinite(Number(maxDifferenceMinutes)) ||
        Number(maxDifferenceMinutes) < 0
    ) {
        throw new Error("Maximum time difference must be zero or greater.");
    }

    return rides
        .filter((ride) => {
            const rideTime = new Date(
                ride.departureDate
            ).getTime();

            if (!Number.isFinite(rideTime)) {
                return false;
            }

            const differenceMinutes =
                Math.abs(rideTime - passengerTime) / 60000;

            return differenceMinutes <= Number(maxDifferenceMinutes);
        })
        .map((ride) => {
            const rideTime = new Date(
                ride.departureDate
            ).getTime();

            const differenceMinutes =
                Math.abs(rideTime - passengerTime) / 60000;

            return {
                ...ride,
                timeDifferenceMinutes: Number(
                    differenceMinutes.toFixed(2)
                )
            };
        })
        .sort(
            (a, b) =>
                a.timeDifferenceMinutes - b.timeDifferenceMinutes
        );
};

// =====================================
// 3. CALCULATE INDIVIDUAL FACTOR SCORES
// =====================================

const calculatePickupScore = (
    pickupDistanceKm,
    maxDistanceKm = MAX_PICKUP_DISTANCE_KM
) => {
    if (
        !Number.isFinite(Number(pickupDistanceKm)) ||
        Number(pickupDistanceKm) < 0
    ) {
        return 0;
    }

    if (Number(pickupDistanceKm) > maxDistanceKm) {
        return 0;
    }

    return Number(
        (
            100 *
            (1 - Number(pickupDistanceKm) / maxDistanceKm)
        ).toFixed(2)
    );
};

const calculateRoadScore = (similarityPercentage) => {
    const score = Number(similarityPercentage);

    if (
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100
    ) {
        return 0;
    }

    return score;
};

const calculateTimeScore = (
    timeDifferenceMinutes,
    maxDifferenceMinutes = MAX_TIME_DIFFERENCE_MINUTES
) => {
    const difference = Number(timeDifferenceMinutes);

    if (
        !Number.isFinite(difference) ||
        difference < 0 ||
        difference > maxDifferenceMinutes
    ) {
        return 0;
    }

    if (maxDifferenceMinutes === 0) {
        return 100;
    }

    return Number(
        (
            100 *
            (1 - difference / maxDifferenceMinutes)
        ).toFixed(2)
    );
};

const calculateSeatScore = (availableSeats) => {
    const seats = Number(availableSeats);

    if (!Number.isFinite(seats) || seats <= 0) {
        return 0;
    }

    return 100;
};

const calculateDetourScore = (
    additionalDistanceKm,
    maxDetourKm = MAX_DRIVER_DETOUR_KM
) => {
    const detour = Number(additionalDistanceKm);

    if (
        !Number.isFinite(detour) ||
        detour < 0 ||
        detour > maxDetourKm
    ) {
        return 0;
    }

    if (maxDetourKm === 0) {
        return detour === 0 ? 100 : 0;
    }

    return Number(
        (
            100 *
            (1 - detour / maxDetourKm)
        ).toFixed(2)
    );
};

// =====================================
// 4. HARD REJECTION RULES
// =====================================

const validateRideForMatching = (ride) => {
    if (!ride) {
        return {
            accepted: false,
            reason: "Invalid ride."
        };
    }

    if (
        !Number.isFinite(Number(ride.availableSeats)) ||
        Number(ride.availableSeats) <= 0
    ) {
        return {
            accepted: false,
            reason: "No available seats."
        };
    }

    if (
        !Number.isFinite(Number(ride.timeDifferenceMinutes)) ||
        Number(ride.timeDifferenceMinutes) >
            MAX_TIME_DIFFERENCE_MINUTES
    ) {
        return {
            accepted: false,
            reason: "Departure time difference exceeds the limit."
        };
    }

    if (
        !Number.isFinite(Number(ride.additionalDistanceKm)) ||
        Number(ride.additionalDistanceKm) < 0 ||
        Number(ride.additionalDistanceKm) >
            MAX_DRIVER_DETOUR_KM
    ) {
        return {
            accepted: false,
            reason: "Driver detour exceeds the maximum limit."
        };
    }

    if (
        !Number.isFinite(Number(ride.routeSimilarity)) ||
        Number(ride.routeSimilarity) < 0 ||
        Number(ride.routeSimilarity) > 100
    ) {
        return {
            accepted: false,
            reason: "Valid route similarity data is required."
        };
    }

    return {
        accepted: true,
        reason: null
    };
};

// =====================================
// 5. CALCULATE HGTC-RM MATCHING SCORE
// =====================================

const calculateMatchingScore = (ride) => {
    const validation = validateRideForMatching(ride);

    if (!validation.accepted) {
        return {
            accepted: false,
            reason: validation.reason,
            score: 0
        };
    }

    const scores = {
        pickup: calculatePickupScore(
            ride.pickupDistanceKm
        ),

        road: calculateRoadScore(
            ride.routeSimilarity
        ),

        time: calculateTimeScore(
            ride.timeDifferenceMinutes
        ),

        seats: calculateSeatScore(
            ride.availableSeats
        ),

        detour: calculateDetourScore(
            ride.additionalDistanceKm
        )
    };

    const totalScore =
        scores.pickup * MATCHING_WEIGHTS.pickup +
        scores.road * MATCHING_WEIGHTS.road +
        scores.time * MATCHING_WEIGHTS.time +
        scores.seats * MATCHING_WEIGHTS.seats +
        scores.detour * MATCHING_WEIGHTS.detour;

    return {
        accepted: true,
        reason: null,
        score: Number(totalScore.toFixed(2)),
        factorScores: scores
    };
};

// =====================================
// 6. RANK MATCHING RIDES
// =====================================

const rankMatchingRides = (rides) => {
    const rankedRides = [];

    rides.forEach((ride) => {
        const result = calculateMatchingScore(ride);

        if (result.accepted) {
            rankedRides.push({
                ...ride,

                // Frontend matching score
                matchScore: result.score,

                // Preserve existing backend property
                matchingScore: result.score,

                // Individual factor scores
                factorScores: result.factorScores
            });
        }
    });

    return rankedRides.sort(
        (a, b) => b.matchScore - a.matchScore
    );
};

// =====================================
// EXPORT FUNCTIONS
// =====================================

module.exports = {
    MAX_PICKUP_DISTANCE_KM,
    MAX_TIME_DIFFERENCE_MINUTES,
    MAX_DRIVER_DETOUR_KM,
    MATCHING_WEIGHTS,

    isValidCoordinate,

    filterRidesByPickupProximity,
    filterRidesByTimeCompatibility,

    calculatePickupScore,
    calculateRoadScore,
    calculateTimeScore,
    calculateSeatScore,
    calculateDetourScore,

    validateRideForMatching,
    calculateMatchingScore,
    rankMatchingRides
};