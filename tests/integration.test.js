const request = require('supertest');

const baseUrl = process.env.TEST_BASE_URL || 'http://localhost:3000';

describe('TimeTravel API - integration tests', () => {
  let timelineId;

  test('GET /health -> ok', async () => {
    const res = await request(baseUrl).get('/health');
    expect(res.statusCode).toBe(200);


    const bodyText = typeof res.text === 'string' ? res.text : '';
    if (bodyText) {
      expect(bodyText.toLowerCase()).toContain('ok');
    } else {
      expect(res.body).toBeTruthy();
    }
  });

  test('POST /api/v1/timelines -> create timeline', async () => {
    const res = await request(baseUrl)
      .post('/api/v1/timelines')
      .send({
        name: 'Test Timeline Jest',
        startYear: 1900,
        endYear: 1950,
        era: 'Contemporain',
        isActive: true
      });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('_id');
    timelineId = res.body._id;
  });

  test('POST /api/v1/characters -> paradox should fail', async () => {
    const res = await request(baseUrl)
      .post('/api/v1/characters')
      .send({
        name: 'Perso Paradoxe',
        birthYear: 100,
        deathYear: 50,
        timeline: timelineId,
        role: 'artiste',
        importanceScore: 20
      });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});
