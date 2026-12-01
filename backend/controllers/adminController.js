const User = require("../models/User");
const Ride = require("../models/Ride");
const Booking = require("../models/Booking");

// ==========================================
// ADMIN DASHBOARD STATISTICS
// ==========================================

exports.getDashboardStats = async (req, res) => {
    try {

        const [
            totalUsers,
            totalStudents,
            totalFaculty,
            totalRides,
            activeRides,
            availableRides,
            totalBookings,
            confirmedBookings,
            completedBookings,
            pendingPayments,
            paidRevenue
        ] = await Promise.all([

            // Total registered users
            User.countDocuments(),

            // Total students
            User.countDocuments({
                role: "student"
            }),

            // Total faculty
            User.countDocuments({
                role: "faculty"
            }),

            // Total rides
            Ride.countDocuments(),

            // Currently live rides
            Ride.countDocuments({
                liveStatus: "live",
                status: {
                    $nin: ["completed", "cancelled"]
                }
            }),

            // Available rides
            Ride.countDocuments({
                status: "available"
            }),

            // Total bookings
            Booking.countDocuments(),

            // Confirmed bookings
            Booking.countDocuments({
                status: "confirmed"
            }),

            // Completed bookings
            Booking.countDocuments({
                status: "completed"
            }),

            // Pending payments
            Booking.countDocuments({
                paymentStatus: "pending"
            }),

            // Total successful payment amount
            Booking.aggregate([
                {
                    $match: {
                        paymentStatus: "paid"
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: {
                            $sum: "$paymentAmount"
                        }
                    }
                }
            ])

        ]);

        const totalRevenue =
            paidRevenue.length > 0
                ? paidRevenue[0].total
                : 0;

        return res.status(200).json({

            success: true,

            message: "Admin dashboard statistics fetched successfully",

            stats: {
                users: {
                    total: totalUsers,
                    students: totalStudents,
                    faculty: totalFaculty
                },

                rides: {
                    total: totalRides,
                    active: activeRides,
                    available: availableRides
                },

                bookings: {
                    total: totalBookings,
                    confirmed: confirmedBookings,
                    completed: completedBookings
                },

                payments: {
                    pending: pendingPayments,
                    totalRevenue: totalRevenue
                }
            }

        });

    } catch (error) {

        console.error("Admin Dashboard Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch admin dashboard statistics"
        });

    }
};