export const paymentSuccess = true;

export function processPayment(amount) {
  if (paymentSuccess) {
    return { status: 'PAID', amount };
  }
  return { status: 'FAILED', amount };
}