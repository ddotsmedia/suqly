const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface RequestOptions extends RequestInit {
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiCall(
  endpoint: string,
  options: RequestOptions = {}
): Promise<any> {
  const url = `${API_URL}${endpoint}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Add auth token if available (only in browser)
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    // Pass the server's own message for 4xx errors (validation, permissions) so callers can show it.
    let message = `API Error: ${response.status} ${response.statusText}`;
    if (response.status < 500) {
      const body = await response.json().catch(() => null);
      const m = body?.error ?? body?.message;
      if (typeof m === 'string' && m) message = m;
      else if (Array.isArray(m) && m.length) message = String(m[0]);
    }
    throw new ApiError(message, response.status);
  }

  return response.json();
}

export async function getListings(
  page = 1,
  limit = 20,
  filters: {
    category?: string;
    emirate?: string;
    priceMin?: string;
    priceMax?: string;
    q?: string;
    sort?: string;
    condition?: string;
    postedWithin?: string;
    hasPhotos?: string;
  } = {},
) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  return apiCall(`/listings?${params.toString()}`);
}

export async function getListing(id: number) {
  return apiCall(`/listings/${id}`);
}

export async function getCategories() {
  return apiCall('/categories');
}

export async function login(phone: string) {
  return apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function verifyOTP(phone: string, otp: string) {
  return apiCall('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, code: otp }),
  });
}

export async function createSavedSearch(name: string, query: Record<string, any>, filters: Record<string, any>, emailAlert: boolean, frequency: string) {
  return apiCall('/listings/saved-searches', {
    method: 'POST',
    body: JSON.stringify({ name, query, filters, emailAlert, frequency }),
  });
}

export async function getSavedSearches(limit = 10, offset = 0) {
  return apiCall(`/listings/saved-searches?limit=${limit}&offset=${offset}`);
}

export async function getSavedSearch(id: number) {
  return apiCall(`/listings/saved-searches/${id}`);
}

export async function updateSavedSearch(id: number, name: string, query: Record<string, any>, filters: Record<string, any>, emailAlert: boolean, frequency: string) {
  return apiCall(`/listings/saved-searches/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name, query, filters, emailAlert, frequency }),
  });
}

export async function deleteSavedSearch(id: number) {
  return apiCall(`/listings/saved-searches/${id}`, {
    method: 'DELETE',
  });
}

export async function getSavedSearchResults(id: number) {
  return apiCall(`/listings/saved-searches/${id}/results`);
}

export async function addToWishlist(listingId: number): Promise<void> {
  return apiCall(`/listings/${listingId}/wishlist`, {
    method: 'POST',
  });
}

export async function removeFromWishlist(listingId: number): Promise<void> {
  return apiCall(`/listings/${listingId}/wishlist`, {
    method: 'DELETE',
  });
}

export async function getWishlist(limit = 20, offset = 0) {
  return apiCall(`/wishlist?limit=${limit}&offset=${offset}`);
}

export async function getPublicWishlist(shareToken: string) {
  return apiCall(`/wishlist/share/${shareToken}`);
}

export async function createWishlistShareLink() {
  return apiCall('/wishlist/share/create', {
    method: 'POST',
  });
}

export async function deleteWishlistShareLink() {
  return apiCall('/wishlist/share', {
    method: 'DELETE',
  });
}

export async function checkIsInWishlist(listingId: number) {
  return apiCall(`/wishlist/check/${listingId}`);
}

export async function exportWishlistCSV() {
  const response = await fetch(`${API_URL}/wishlist/export`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('auth_token') : ''}`,
    },
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  return response.blob();
}

export async function getFeaturedListings(limit = 10) {
  return apiCall(`/listings/featured?limit=${limit}`);
}

export async function featureListingFree(listingId: number) {
  return apiCall(`/listings/${listingId}/feature/free`, {
    method: 'POST',
  });
}

export async function featureListingPremium(listingId: number, paymentId: string) {
  return apiCall(`/listings/${listingId}/feature/premium`, {
    method: 'POST',
    body: JSON.stringify({ paymentId }),
  });
}

export async function unfeatureListing(listingId: number) {
  return apiCall(`/listings/${listingId}/featured`, {
    method: 'DELETE',
  });
}

export async function getListingFeaturedStatus(listingId: number) {
  return apiCall(`/listings/${listingId}/featured/status`);
}

export async function getAdminFeaturedListings(limit = 20, offset = 0) {
  return apiCall(`/admin/featured-listings?limit=${limit}&offset=${offset}`);
}

export async function renewFeaturedPremium(listingId: number, paymentId: string) {
  return apiCall(`/admin/featured-listings/${listingId}/renew`, {
    method: 'POST',
    body: JSON.stringify({ paymentId }),
  });
}

export async function getNearbyListings(lat: number, lng: number, radius = 5, limit = 20) {
  return apiCall(`/listings/nearby?lat=${lat}&lng=${lng}&radius=${radius}&limit=${limit}`);
}

export async function getListingCoordinates(listingId: number) {
  return apiCall(`/listings/${listingId}/coordinates`);
}

export async function geocodeAddress(address: string) {
  return apiCall('/listings/geocode', {
    method: 'POST',
    body: JSON.stringify({ address }),
  });
}

export function getDirectionsUrl(fromLat: number, fromLng: number, toLat: number, toLng: number): string {
  return `https://www.google.com/maps/dir/${fromLat},${fromLng}/${toLat},${toLng}`;
}

export async function getContactLink(listingId: number, contactMethod: 'whatsapp') {
  return apiCall('/messaging/contact-link', {
    method: 'POST',
    body: JSON.stringify({ listingId, contactMethod }),
  });
}

export async function getListingContactMethods(listingId: number) {
  return apiCall(`/listings/${listingId}/contact-methods`);
}

export async function updateContactInfo(phoneNumber?: string) {
  return apiCall('/users/contact-info', {
    method: 'POST',
    body: JSON.stringify({ phoneNumber }),
  });
}

export async function getPublicContactInfo(userId: number) {
  return apiCall(`/users/${userId}/contact-info`);
}

export async function uploadImages(files: File[]): Promise<{ images: Array<{ id: string; filename: string; sizeBytes: number; uploadedAt: string }> }> {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });

  const url = `${API_URL}/listings/upload/images`;
  const headers: Record<string, string> = {};

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.statusText}`);
  }

  return response.json();
}

export async function getCsvTemplate(): Promise<Blob> {
  const url = `${API_URL}/listings/import/csv/template`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to download template: ${response.statusText}`);
  }

  return response.blob();
}

export async function importCsv(
  file: File,
  fieldMapping: Record<string, string>,
  imageIds?: number[],
): Promise<{ created: number; failed: number; errors: Array<{ row: number; field: string; error: string }>; listings: number[] }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('fieldMapping', JSON.stringify(fieldMapping));
  if (imageIds && imageIds.length > 0) {
    formData.append('imageIds', imageIds.join(','));
  }

  const url = `${API_URL}/listings/import/csv`;
  const headers: Record<string, string> = {};

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`CSV import failed: ${response.statusText}`);
  }

  return response.json();
}
