import client from './client';

export async function getPackageTypes() {
  const { data } = await client.get('/package-types');
  return data.data?.packageTypes || data.data || [];
}

export async function getPackages(subjectId) {
  const params = {};
  if (subjectId) params.subject_id = subjectId;
  const { data } = await client.get('/packages', { params });
  return data.data;
}

export async function getPackageById(packageId) {
  const { data } = await client.get(`/packages/${packageId}`);
  return data.data;
}

export async function createPackagePaymentSession(packageId, billingAddress, tierIndex, couponCode) {
  const { data } = await client.post('/payments/create-order', {
    package_id: packageId,
    billing_address: billingAddress,
    tier_index: tierIndex,
    coupon_code: couponCode || undefined,
  });
  return data.data;
}

export async function verifyPackagePayment(paymentSessionId, paymentId, signature) {
  const { data } = await client.post('/payments/verify', {
    payment_session_id: paymentSessionId,
    payment_id: paymentId,
    signature,
  });
  return data.data;
}
