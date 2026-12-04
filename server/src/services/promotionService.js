export function calculateOrderPromotionDiscount(promotion, subtotal) {
  const value = Number(promotion.value) || 0;
  const maxDiscount = Number(promotion.maxDiscountAmount);
  let discountAmount = 0;

  switch (promotion.type) {
    case 'percentage':
    case 'bundle':
      discountAmount = Math.round((subtotal * value) / 100 * 100) / 100;
      break;
    case 'fixed':
      discountAmount = Math.min(value, subtotal);
      break;
    case 'bogo':
      discountAmount = Math.round((subtotal / ((value || 1) + 1)) * 100) / 100;
      break;
    case 'free_pickup':
    default:
      discountAmount = 0;
  }

  if (Number.isFinite(maxDiscount) && maxDiscount > 0) {
    discountAmount = Math.min(discountAmount, maxDiscount);
  }
  return Math.min(Math.max(0, discountAmount), subtotal);
}
