import { dimensionProblem, photoProblem, stepProblem, SellDraft } from '@/lib/sell-validation';

const draft = (over: Partial<SellDraft> = {}): SellDraft => ({
  title: 'iPhone 14 Pro 256GB',
  category: 'goods',
  price: '3200',
  description: 'Good condition',
  emirate: 'dubai',
  ...over,
});

describe('photo checks (mirror the backend limits)', () => {
  it('accepts JPEG, PNG and WebP up to 5 MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(photoProblem({ type, size: 5 * 1024 * 1024, name: 'a' })).toBeNull();
    }
  });
  it('rejects other types and large files', () => {
    expect(photoProblem({ type: 'image/gif', size: 1000, name: 'a.gif' })).toMatch(/JPEG, PNG, WebP/);
    // iPhone photos are accepted and converted to JPEG in the browser before upload.
    expect(photoProblem({ type: 'image/heic', size: 1000, name: 'a.heic' })).toBeNull();
    // Large phone photos are shrunk before upload, so only very large files are refused.
    expect(photoProblem({ type: 'image/jpeg', size: 12 * 1024 * 1024, name: 'big.jpg' })).toBeNull();
    expect(photoProblem({ type: 'image/jpeg', size: 31 * 1024 * 1024, name: 'huge.jpg' })).toMatch(/30 MB/);
  });
  it('requires at least 400×300', () => {
    expect(dimensionProblem('a', 400, 300)).toBeNull();
    expect(dimensionProblem('a', 399, 300)).toMatch(/400×300/);
    expect(dimensionProblem('a', 1200, 299)).toMatch(/400×300/);
    expect(dimensionProblem('a', 0, 0)).toMatch(/could not be opened/);
  });
});

describe('wizard step checks', () => {
  it('step 1 needs a category and a 5-200 character title', () => {
    expect(stepProblem(1, draft())).toBeNull();
    expect(stepProblem(1, draft({ category: '' }))).toMatch(/category/);
    expect(stepProblem(1, draft({ title: '  abc ' }))).toMatch(/at least 5/);
    expect(stepProblem(1, draft({ title: 'x'.repeat(201) }))).toMatch(/under 200/);
  });
  it('step 2 needs a non-negative price', () => {
    expect(stepProblem(2, draft())).toBeNull();
    expect(stepProblem(2, draft({ price: '0' }))).toBeNull();
    expect(stepProblem(2, draft({ price: '' }))).toMatch(/Add a price/);
    expect(stepProblem(2, draft({ price: '-5' }))).toMatch(/0 or more/);
    expect(stepProblem(2, draft({ price: 'abc' }))).toMatch(/0 or more/);
    expect(stepProblem(2, draft({ description: 'x'.repeat(5001) }))).toMatch(/under 5000/);
  });
  it('step 3 needs an emirate', () => {
    expect(stepProblem(3, draft())).toBeNull();
    expect(stepProblem(3, draft({ emirate: '' }))).toMatch(/emirate/);
  });
});
