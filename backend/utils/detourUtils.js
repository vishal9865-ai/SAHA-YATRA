const { getDrivingRoute } = require("./routeUtils");

const MAX_DRIVER_DETOUR_KM = 10;

// =====================================
// CALCULATE DRIVER DETOUR
// =====================================

const calculateDriverDetour = async (
    driverPickup,
    driverDestination,
    passengerPickup,
    passengerDestination
) => {
    // Original driver's route
    const originalRoute = await getDrivingRoute(
        driverPickup,
        driverDestination
    );

    const originalDistanceKm = originalRoute.distanceKm;

    // =====================================
    // OPTION A:
    // Driver pickup
    // Passenger pickup
    // Passenger destination
    // Driver destination
    // =====================================

    const optionA1 = await getDrivingRoute(
        driverPickup,
        passengerPickup
    );

    const optionA2 = await getDrivingRoute(
        passengerPickup,
        passengerDestination
    );

    const optionA3 = await getDrivingRoute(
        passengerDestination,
        driverDestination
    );

    const optionADistance =
        optionA1.distanceKm +
        optionA2.distanceKm +
        optionA3.distanceKm;

    // =====================================
    // OPTION B:
    // Driver pickup
    // Passenger pickup
    // Driver destination
    // Passenger destination
    // =====================================

    const optionB1 = await getDrivingRoute(
        driverPickup,
        passengerPickup
    );

    const optionB2 = await getDrivingRoute(
        passengerPickup,
        driverDestination
    );

    const optionB3 = await getDrivingRoute(
        driverDestination,
        passengerDestination
    );

    const optionBDistance =
        optionB1.distanceKm +
        optionB2.distanceKm +
        optionB3.distanceKm;

    // =====================================
    // SELECT SHORTEST ROUTE
    // =====================================

    const sharedDistanceKm = Math.min(
        optionADistance,
        optionBDistance
    );

    const additionalDistanceKm = Math.max(
        0,
        sharedDistanceKm - originalDistanceKm
    );

    const detourPercentage =
        originalDistanceKm > 0
            ? (additionalDistanceKm / originalDistanceKm) * 100
            : 0;

    const isWithinMaximumDetour =
        additionalDistanceKm <= MAX_DRIVER_DETOUR_KM;

    return {
        originalDistanceKm: Number(
            originalDistanceKm.toFixed(2)
        ),

        sharedDistanceKm: Number(
            sharedDistanceKm.toFixed(2)
        ),

        additionalDistanceKm: Number(
            additionalDistanceKm.toFixed(2)
        ),

        detourPercentage: Number(
            detourPercentage.toFixed(2)
        ),

        selectedRoute:
            optionADistance <= optionBDistance
                ? "Option A"
                : "Option B",

        isWithinMaximumDetour
    };
};

// =====================================
// EXPORT FUNCTIONS
// =====================================

module.exports = {
    MAX_DRIVER_DETOUR_KM,
    calculateDriverDetour
};