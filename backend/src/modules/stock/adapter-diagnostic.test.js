import test from "node:test";
import { prisma } from "../../config/database.js";

test("diagnostic: relation loading outside transaction", async () => {
  await prisma.stockReceipt.findFirst({
    include: {
      items: {
        include: {
          purchaseUnit: true,
          unitPrices: {
            include: {
              productUnit: true,
            },
          },
          productBatch: true,
        },
      },
      createdBy: true,
      postedBy: true,
    },
  });
});