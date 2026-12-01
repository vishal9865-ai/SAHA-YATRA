import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, allowedRoles }) {
    const { user, token } = useAuth();

    console.log("AUTH CHECK:", {
        userExists: Boolean(user),
        contextTokenExists: Boolean(token),
        storageTokenExists: Boolean(localStorage.getItem("token")),
        currentPath: window.location.pathname
    });

    // Check authentication
    if (!user || !token) {
        return <Navigate to="/login" replace />;
    }

    // Check user role if specific roles are required
    if (
        allowedRoles &&
        !allowedRoles.includes(user.role)
    ) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}

export default ProtectedRoute;