import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/health/route';
import { HealthResponseSchema } from '@/lib/schemas';

describe('GET /api/health', () => {
  it('returns status ok matching HealthResponseSchema', async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const body = await response.json();
    const parsed = HealthResponseSchema.safeParse(body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe('ok');
      expect(parsed.data.service).toBe('borderless');
    }
  });
});
