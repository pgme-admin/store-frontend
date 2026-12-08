import client from './client';

export async function getEbooks(subjectId) {
  const params = { ebook: true };
  if (subjectId) params.subject_id = subjectId;
  const { data } = await client.get('/books', { params });
  return data.data;
}

export async function getEbookById(bookId) {
  const { data } = await client.get(`/books/${bookId}`);
  return data.data;
}

export async function createEbookPaymentSession(bookId, billingAddress, couponCode) {
  const { data } = await client.post('/ebook-orders/create-order', {
    book_id: bookId,
    billing_address: billingAddress,
    coupon_code: couponCode || undefined,
  });
  return data.data;
}

export async function verifyEbookPayment(paymentSessionId, paymentId, signature, termsAccepted) {
  const { data } = await client.post('/ebook-orders/verify-payment', {
    payment_session_id: paymentSessionId,
    payment_id: paymentId,
    signature,
    terms_accepted: termsAccepted,
  });
  return data.data;
}

/** Free e-book: adds it to the student's library, no payment (29 Nov 2026). */
export async function getFreeEbook(bookId) {
  const { data } = await client.post('/ebook-orders/claim-free', { book_id: bookId });
  return data.data;
}

/** Short-lived link to the free sample file. No login or purchase needed. */
export async function getEbookSample(bookId) {
  const { data } = await client.get(`/books/${bookId}/sample`);
  return data.data;
}

/** One page of the free sample, already sanitised by the server. */
export async function getEbookSamplePreview(bookId, page = 1) {
  const { data } = await client.get(`/books/${bookId}/sample/preview`, { params: { page } });
  return data.data;
}
