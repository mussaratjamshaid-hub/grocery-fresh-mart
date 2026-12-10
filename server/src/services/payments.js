// Payment provider registry.
//
// Only Cash on Delivery is live. The "card" provider is the integration point for a real
// gateway (e.g. JazzCash, Easypaisa, Stripe, PayFast). It is deliberately disabled until a
// gateway is configured – no card payment is ever simulated or marked as paid.

const providers = {
  cod: {
    method: 'cod',
    provider: 'cash',
    label: 'Cash on Delivery',
    enabled: true,
    /** Called inside the order transaction. COD is collected by the rider, so it starts Pending. */
    async createPayment(client, order) {
      await client.query(
        `INSERT INTO payments (order_id, method, provider, amount, status) VALUES ($1,'cod','cash',$2,'Pending')`,
        [order.id, order.total],
      );
      return { status: 'Pending', redirectUrl: null };
    },
  },
  card: {
    method: 'card',
    provider: process.env.PAYMENT_PROVIDER || 'not-configured',
    label: 'Credit / Debit Card',
    enabled: process.env.CARD_PAYMENTS_ENABLED === 'true',
    async createPayment() {
      // Implement: create a checkout session with your gateway, store transaction_ref,
      // return { status: 'Pending', redirectUrl } and confirm via the gateway's webhook.
      throw Object.assign(new Error('Card payments are not available yet'), { status: 400 });
    },
  },
};

export function getProvider(method) {
  const p = providers[method];
  if (!p || !p.enabled) {
    const err = new Error(method === 'card'
      ? 'Online card payment is not available yet. Please choose Cash on Delivery.'
      : 'Unsupported payment method');
    err.status = 400;
    throw err;
  }
  return p;
}

export const listPaymentMethods = () =>
  Object.values(providers).map(({ method, label, enabled }) => ({ method, label, enabled }));
