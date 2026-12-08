import { prisma } from "./src/config/database.js";

try {
  const batches = await prisma.productBatch.findMany({
    orderBy: [{ productId: "asc" }, { receivedAt: "asc" }],
    select: {
      id: true,
      productId: true,
      batchNumber: true,
      status: true,
      quantityReceived: true,
      remainingQuantity: true,
      purchasePrice: true,
      stockReceiptItemId: true,
      stockMovements: {
        select: {
          id: true,
          movementType: true,
          quantityDelta: true,
        },
      },
    },
  });

  console.log(JSON.stringify(batches, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}