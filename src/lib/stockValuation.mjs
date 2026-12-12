function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/**
 * Estimates on-hand value using each product's configured purchase_price.
 * Quantities for products with no positive reference cost are reported separately.
 * This is deliberately not presented as FIFO or lot-level accounting valuation.
 */
export function estimateStockValue(products, balances) {
  const productById = new Map(
    (Array.isArray(products) ? products : [])
      .filter((product) => product?.id)
      .map((product) => [product.id, product]),
  );
  const quantityByProduct = new Map();
  let totalQuantity = 0;

  for (const balance of Array.isArray(balances) ? balances : []) {
    const quantity = finiteNumber(balance?.quantity_on_hand);
    totalQuantity += quantity;
    if (!balance?.product_id) continue;
    quantityByProduct.set(
      balance.product_id,
      (quantityByProduct.get(balance.product_id) || 0) + quantity,
    );
  }

  let value = 0;
  let unpricedQuantity = 0;
  let unpricedProducts = 0;

  for (const [productId, quantity] of quantityByProduct) {
    if (quantity <= 0) continue;
    const product = productById.get(productId);
    const unitCost = finiteNumber(product?.purchase_price);

    if (!product || unitCost <= 0) {
      unpricedQuantity += quantity;
      unpricedProducts += 1;
      continue;
    }

    value += quantity * unitCost;
  }

  return { value, totalQuantity, unpricedQuantity, unpricedProducts };
}
