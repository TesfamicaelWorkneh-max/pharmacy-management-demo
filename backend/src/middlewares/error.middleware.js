
const handlePrismaError = (err) => {
  switch (err.code) {
    // Unique constraint violation.
    case "P2002":
      return {
        statusCode: 409,
        message: "A record with this value already exists.",
      };

    // Foreign key constraint violation.
    case "P2003":
      return {
        statusCode: 409,
        message: "This operation conflicts with an existing relationship.",
      };

    // Required record not found.
    case "P2025":
      return {
        statusCode: 404,
        message: "The requested record was not found.",
      };

    // Value exceeds the database column's supported length.
    case "P2000":
      return {
        statusCode: 400,
        message: "One or more values exceed the allowed length.",
      };

    // Null constraint violation.
    case "P2011":
      return {
        statusCode: 400,
        message: "A required field cannot be empty.",
      };

    // Required relation violation.
    case "P2014":
      return {
        statusCode: 409,
        message: "This operation would violate a required relationship.",
      };

    default:
      return null;
  }
};

const globalErrorHandler = (err, req, res, next) => {
  // Delegate if the response has already started.
  if (res.headersSent) {
    return next(err);
  }

  // Handle malformed JSON request bodies.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      status: "fail",
      message: "Invalid JSON request body.",
    });
  }

  // Handle request bodies exceeding the configured size limit.
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      status: "fail",
      message: "Request body is too large.",
    });
  }

  // Handle known Prisma database errors.
  const prismaError = handlePrismaError(err);

  if (prismaError) {
    return res.status(prismaError.statusCode).json({
      status: "fail",
      message: prismaError.message,
    });
  }

  // Handle operational application errors.
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  }

  // Log unexpected errors for debugging.
console.error("UNEXPECTED ERROR:", err);

  return res.status(500).json({
    status: "error",
    message: "Something went wrong!",
  });
};

export default globalErrorHandler;
