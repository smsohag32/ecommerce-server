/**
 * Permission Middleware
 * Checks if user has required permission(s) to access a route
 * Also blocks "customer" role from all admin routes
 */

const checkPermission = (requiredPermissions) => {
    return (req, res, next) => {
        try {
            // Get user from request (set by auth middleware)
            const user = req.user;

            if (!user) {
                return res.status(401).json({
                    error: "Unauthorized",
                    message: "Authentication required"
                });
            }

            // Block customer role entirely from admin portal
            if (user.role === "customer") {
                return res.status(403).json({
                    error: "Forbidden",
                    message: "Customers are not allowed to access the admin portal"
                });
            }

            // If no specific permissions required, just check role is not customer
            if (!requiredPermissions || requiredPermissions.length === 0) {
                return next();
            }

            // Get user permissions from JWT token
            const userPermissions = user.permissions || [];

            // Convert to array if single permission string provided
            const permissionsToCheck = Array.isArray(requiredPermissions)
                ? requiredPermissions
                : [requiredPermissions];

            // Check if user has at least one of the required permissions
            const hasPermission = permissionsToCheck.some(permission =>
                userPermissions.includes(permission)
            );

            if (!hasPermission) {
                return res.status(403).json({
                    error: "Forbidden",
                    message: "You do not have permission to access this resource",
                    required: permissionsToCheck,
                    userHas: userPermissions
                });
            }

            // User has permission, proceed
            next();
        } catch (error) {
            console.error("Permission check error:", error);
            return res.status(500).json({
                error: "Internal server error",
                message: "Error checking permissions"
            });
        }
    };
};

module.exports = { checkPermission };
