const adminMiddleware = (req, res, next) => {

    // Check whether user is authenticated
    if (!req.user) {
        return res.status(401).json({
            message: "Authentication required."
        });
    }

    // Check whether logged-in user is an admin
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin privileges required."
        });
    }

    // Allow admin to continue
    next();

};

module.exports = adminMiddleware;