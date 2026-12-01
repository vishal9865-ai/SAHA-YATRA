// Calculate distance between two GPS coordinates using Haversine formula

const calculateDistance = (
    latitude1,
    longitude1,
    latitude2,
    longitude2
) => {
    const toRadians = (degrees) => degrees * (Math.PI / 180);

    const earthRadiusKm = 6371;

    const lat1 = toRadians(Number(latitude1));
    const lon1 = toRadians(Number(longitude1));
    const lat2 = toRadians(Number(latitude2));
    const lon2 = toRadians(Number(longitude2));

    const latitudeDifference = lat2 - lat1;
    const longitudeDifference = lon2 - lon1;

    const a =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(longitudeDifference / 2) ** 2;

    const centralAngle =
        2 * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        );

    return earthRadiusKm * centralAngle;
};

module.exports = {
    calculateDistance
};