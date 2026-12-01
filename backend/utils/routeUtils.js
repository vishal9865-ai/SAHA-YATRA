const { calculateDistance } = require("./geoUtils");

// OSRM public demo routing service
const OSRM_BASE_URL = "https://router.project-osrm.org/route/v1/driving";

// Maximum distance between route points to consider them similar
const ROUTE_MATCH_DISTANCE_KM = 2;

// Validate GPS coordinates
const isValidRouteCoordinate = (latitude, longitude) => {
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

// Fetch driving route geometry from OSRM
const getDrivingRoute = async (start, end) => {
    if (
        !isValidRouteCoordinate(start?.latitude, start?.longitude) ||
        !isValidRouteCoordinate(end?.latitude, end?.longitude)
    ) {
        throw new Error("Valid start and destination coordinates are required.");
    }

    // OSRM expects longitude,latitude
    const coordinates =
        `${Number(start.longitude)},${Number(start.latitude)};` +
        `${Number(end.longitude)},${Number(end.latitude)}`;

    const url =
        `${OSRM_BASE_URL}/${coordinates}` +
        "?overview=full&geometries=geojson&steps=false";

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 15000);

    try {
        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error("OSRM routing service is unavailable.");
        }

        const data = await response.json();

        if (
            data.code !== "Ok" ||
            !data.routes ||
            !data.routes.length ||
            !data.routes[0].geometry?.coordinates?.length
        ) {
            throw new Error("No driving route could be found.");
        }

        return {
            geometry: data.routes[0].geometry,
            distanceKm: Number(
                (data.routes[0].distance / 1000).toFixed(2)
            ),
            durationMinutes: Number(
                (data.routes[0].duration / 60).toFixed(2)
            )
        };

    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error("OSRM routing request timed out.");
        }

        throw error;

    } finally {
        clearTimeout(timeout);
    }
};

// Calculate the percentage of route points near another route
const calculateRouteCoverage = (
    sourceCoordinates,
    targetCoordinates,
    thresholdKm
) => {
    if (
        !Array.isArray(sourceCoordinates) ||
        !Array.isArray(targetCoordinates) ||
        sourceCoordinates.length === 0 ||
        targetCoordinates.length === 0
    ) {
        return 0;
    }

    let matchingPoints = 0;

    for (const sourcePoint of sourceCoordinates) {
        let minimumDistance = Infinity;

        for (const targetPoint of targetCoordinates) {
            const distance = calculateDistance(
                sourcePoint[1],
                sourcePoint[0],
                targetPoint[1],
                targetPoint[0]
            );

            minimumDistance = Math.min(
                minimumDistance,
                distance
            );
        }

        if (minimumDistance <= thresholdKm) {
            matchingPoints++;
        }
    }

    return (matchingPoints / sourceCoordinates.length) * 100;
};

// Calculate symmetric road-route similarity
const calculateRouteSimilarity = (
    firstRoute,
    secondRoute,
    thresholdKm = ROUTE_MATCH_DISTANCE_KM
) => {
    const firstCoordinates =
        firstRoute?.geometry?.coordinates;

    const secondCoordinates =
        secondRoute?.geometry?.coordinates;

    if (
        !Array.isArray(firstCoordinates) ||
        !Array.isArray(secondCoordinates) ||
        firstCoordinates.length === 0 ||
        secondCoordinates.length === 0
    ) {
        throw new Error("Valid route geometries are required.");
    }

    if (
        !Number.isFinite(Number(thresholdKm)) ||
        Number(thresholdKm) <= 0
    ) {
        throw new Error("Route matching distance must be greater than zero.");
    }

    const firstCoverage = calculateRouteCoverage(
        firstCoordinates,
        secondCoordinates,
        Number(thresholdKm)
    );

    const secondCoverage = calculateRouteCoverage(
        secondCoordinates,
        firstCoordinates,
        Number(thresholdKm)
    );

    const similarity = (firstCoverage + secondCoverage) / 2;

    return Number(similarity.toFixed(2));
};

module.exports = {
    ROUTE_MATCH_DISTANCE_KM,
    getDrivingRoute,
    calculateRouteSimilarity
};