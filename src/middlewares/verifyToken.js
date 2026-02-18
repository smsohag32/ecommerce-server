const jwt = require("jsonwebtoken");
const responseDto = require("../handllers/responseDto");

const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    console.log("Headers:", req.headers);
    console.log("Auth Header:", authHeader);

    if (authHeader) {
        const token = authHeader.split(" ")[1];

        jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
            if (err) {
                return res.status(403).json(responseDto(false, "Token is not valid!"));
            }
            req.user = user;
            next();
        });
    } else {
        return res.status(401).json(responseDto(false, "You are not authenticated!"));
    }
};

const verifyTokenAndAuthorization = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.id === req.params.id || req.user.role === "admin") {
            next();
        } else {
            res.status(403).json(responseDto(false, "You are not allowed to do that!"));
        }
    });
};

const isAdmin = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.role === "admin") {
            next();
        } else {
            res.status(403).json(responseDto(false, "You are not allowed to do that!"));
        }
    });
};

module.exports = {
    verifyToken,
    verifyTokenAndAuthorization,
    isAdmin,
};
