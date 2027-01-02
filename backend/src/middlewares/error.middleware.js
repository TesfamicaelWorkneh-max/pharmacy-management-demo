
const handlePrismaError = (err) => {
  switch (err.code) {
    case "P2002":
      return {
        statusCode: 409,
        message: "A record with this value already exists.",
      };

    case "P2003":
      return {
        statusCode: 409,
        message: "This operation conflicts with an existing relationship.",
      };

    case "P2025":
      return {
        statusCode: 404,
        message: "The requested record was not found.",
      };

    case "P2000":
      return {
        statusCode: 400,
        message: "One or more values exceed the allowed length.",
      };

    case "P2011":
      return {
        statusCode: 400,
        message: "A required field cannot be empty.",
      };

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
  if (res.headersSent) {
    return next(err);
  }

  // --------------------------------------------------
  // MULTER UPLOAD ERRORS
  // --------------------------------------------------

  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        status: "fail",
        message: "The uploaded file exceeds the 10 MB limit.",
      });
    }

    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        status: "fail",
        message: "Only one document can be uploaded at a time.",
      });
    }

    return res.status(400).json({
      status: "fail",
      message: "The uploaded document could not be processed.",
    });
  }

  // --------------------------------------------------
  // REQUEST BODY ERRORS
  // --------------------------------------------------

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      status: "fail",
      message: "Invalid JSON request body.",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      status: "fail",
      message: "Request body is too large.",
    });
  }

  // --------------------------------------------------
  // PRISMA ERRORS
  // --------------------------------------------------

  const prismaError = handlePrismaError(err);

  if (prismaError) {
    return res.status(prismaError.statusCode).json({
      status: "fail",
      message: prismaError.message,
    });
  }

  // --------------------------------------------------
  // OPERATIONAL APPLICATION ERRORS
  // --------------------------------------------------

  if (err.isOperational) {
    return res.status(err.statusCode || 400).json({
      status: "fail",
      message: err.message,
    });
  }

  // --------------------------------------------------
  // UNEXPECTED ERRORS
  // --------------------------------------------------

  console.error("UNEXPECTED ERROR:", err);

  return res.status(500).json({
    status: "error",
    message: "Something went wrong!",
  });
};

export default globalErrorHandler;
