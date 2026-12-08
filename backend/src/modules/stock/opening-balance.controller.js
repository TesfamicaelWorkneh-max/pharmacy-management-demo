
import * as openingBalanceService from "./opening-balance.service.js";

// --------------------------------------------------
// INITIALIZE OPENING BALANCES
// --------------------------------------------------

export const initializeOpeningBalances = async (req, res, next) => {
  try {
    const result =
      await openingBalanceService.initializeOpeningBalances(
        req.user.id
      );

    return res.status(200).json({
      status: "success",
      message: "Opening balance initialization completed.",
      data: {
        result,
      },
    });
  } catch (error) {
    next(error);
  }
};
