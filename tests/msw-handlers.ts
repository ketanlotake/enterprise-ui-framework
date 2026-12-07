import { http, HttpResponse } from 'msw';
export const handlers = [http.get('/api/:tenant/:product/customers', ({ params }) => HttpResponse.json([{ id: 'sample', name: `${params.tenant} mock customer`, email: 'mock@example.test' }])), http.post('/api/:tenant/:product/applications', () => HttpResponse.json({ id: 'mock-receipt' }, { status: 201 }))];
