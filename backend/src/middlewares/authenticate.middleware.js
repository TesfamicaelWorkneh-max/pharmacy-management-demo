
import jwt from "jsonwebtoken";
import * as authRepository from "../modules/auth/auth.repository.js";
import AppError from "../utils/appError.js";

 const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError("Authentication required", 401));
  }

  const accessToken = authHeader.split(" ")[1];

  let decoded;

  try {
    decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
  } catch (error) {
    return next(new AppError("Invalid or expired access token", 401));
  }

  if (
    typeof decoded === "string" ||
    !decoded.userId ||
    !decoded.sessionId
  ) {
    return next(new AppError("Invalid access token", 401));
  }

  const session = await authRepository.findSessionById(
    decoded.sessionId
  );

  if (
    !session ||
    session.userId !== decoded.userId ||
    session.revokedAt ||
    session.expiresAt <= new Date()
  ) {
    return next(new AppError("Session is invalid or expired", 401));
  }

  if (!session.user.isActive) {
    return next(new AppError("Your account is inactive", 403));
  }

  req.user = {
    id: session.user.id,
    username: session.user.username,
    role: session.user.role,
    sessionId: session.id,
  };

  next();
};

export default authenticate;
