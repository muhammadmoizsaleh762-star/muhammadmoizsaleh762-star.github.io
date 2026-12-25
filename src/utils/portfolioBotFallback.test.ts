import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateLocalPortfolioReply,
  shouldUseStaticBotFallback,
} from './portfolioBotFallback';

test('generateLocalPortfolioReply answers project, stack, education, and contact queries from verified data', () => {
  const runner = generateLocalPortfolioReply('Tell me about his Unity 6 runner');
  assert.ok(runner.includes('3D Endless Runner Game'));
  assert.ok(runner.includes('Mixamo'));

  const projects = generateLocalPortfolioReply('What projects has Moiz built?');
  assert.ok(projects.includes('The Gathering Farmhouse'));
  assert.ok(projects.includes('QR-ORDER Web Application'));
  assert.ok(projects.includes('Digital Logic & Hardware Prototypes'));

  const stack = generateLocalPortfolioReply('What is his tech stack?');
  assert.ok(stack.includes('Unity 6'));
  assert.ok(stack.includes('React Three Fiber'));
  assert.ok(stack.includes('C++'));

  const contact = generateLocalPortfolioReply('How can I hire or contact him?');
  assert.ok(contact.includes('muhammadmoiz.saleh762@gmail.com'));
  assert.ok(contact.includes('+92 317 1312886'));

  const edu = generateLocalPortfolioReply('Where does he study?');
  assert.ok(edu.includes('University of Sindh'));
  assert.ok(edu.includes('2K25/IT/95'));

  const cert = generateLocalPortfolioReply('Does he have any certifications?');
  assert.ok(cert.includes('Google AI Professional Certificate'));

  const fallback = generateLocalPortfolioReply('Write me a poem about bananas');
  assert.ok(fallback.includes('portfolio'));
});

test('shouldUseStaticBotFallback detects static-host 404/405/503 and HTML responses', () => {
  assert.equal(shouldUseStaticBotFallback(405, 'text/html'), true);
  assert.equal(shouldUseStaticBotFallback(404, 'text/plain'), true);
  assert.equal(shouldUseStaticBotFallback(503, 'application/json'), true);
  assert.equal(shouldUseStaticBotFallback(200, 'text/html; charset=utf-8'), true);
  assert.equal(shouldUseStaticBotFallback(200, 'text/event-stream'), false);
  assert.equal(shouldUseStaticBotFallback(429, 'application/json'), false);
});
