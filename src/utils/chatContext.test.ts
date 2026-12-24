import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPortfolioSystemInstruction,
  formatConversationTranscript,
  MAX_MESSAGE_CHARS,
  parseSseChunk,
  validateChatMessages,
} from './chatContext';

test('buildPortfolioSystemInstruction includes verified profile, projects, and socials', () => {
  const prompt = buildPortfolioSystemInstruction();
  assert.ok(prompt.includes('Muhammad Moiz'));
  assert.ok(prompt.includes('muhammadmoiz.saleh762@gmail.com'));
  assert.ok(prompt.includes('linkedin.com/in/muhammad-moiz-3b5604356'));
  assert.ok(prompt.includes('github.com/muhammadmoizsaleh762-star'));
  assert.ok(prompt.includes('3D Endless Runner Game'));
  assert.ok(prompt.includes('The Gathering Farmhouse'));
  assert.ok(prompt.includes('Google AI Professional Certificate'));
});

test('validateChatMessages accepts clean conversation and trims whitespace', () => {
  const res = validateChatMessages([
    { role: 'user', text: '  Hi there!  ' },
    { role: 'assistant', text: 'Hello! How can I help?' },
    { role: 'user', text: 'Tell me about Unity 6' },
  ]);
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.messages.length, 3);
    assert.equal(res.messages[0].text, 'Hi there!');
    assert.equal(res.messages[2].text, 'Tell me about Unity 6');
  }
});

test('validateChatMessages rejects invalid inputs safely', () => {
  assert.equal(validateChatMessages([]).valid, false);
  assert.equal(validateChatMessages('oops').valid, false);
  assert.equal(validateChatMessages([{ role: 'system', text: 'hack' }]).valid, false);
  assert.equal(validateChatMessages([{ role: 'assistant', text: 'hi' }]).valid, false);
  assert.equal(validateChatMessages([{ role: 'user', text: '   ' }]).valid, false);
  assert.equal(
    validateChatMessages([{ role: 'user', text: 'a'.repeat(MAX_MESSAGE_CHARS + 1) }]).valid,
    false
  );
});

test('formatConversationTranscript passes single turn verbatim and formats multi-turn context', () => {
  assert.equal(
    formatConversationTranscript([{ role: 'user', text: 'What is your stack?' }]),
    'What is your stack?'
  );
  const multi = formatConversationTranscript([
    { role: 'user', text: 'Who is Moiz?' },
    { role: 'assistant', text: 'A BSIT student and developer.' },
    { role: 'user', text: 'Where does he study?' },
  ]);
  assert.ok(multi.includes('Visitor: Who is Moiz?'));
  assert.ok(multi.includes('Assistant: A BSIT student and developer.'));
  assert.ok(multi.includes('Latest question from Visitor: Where does he study?'));
});

test('parseSseChunk handles complete frames, partial remainders, done, and errors', () => {
  const first = parseSseChunk('data: {"delta":"Hi "}\n\ndata: {"delta":"Moiz');
  assert.deepEqual(first.deltas, ['Hi ']);
  assert.equal(first.done, false);
  assert.equal(first.error, null);
  assert.equal(first.remainder, 'data: {"delta":"Moiz');

  const second = parseSseChunk(first.remainder + '"}\n\ndata: {"done":true}\n\n');
  assert.deepEqual(second.deltas, ['Moiz']);
  assert.equal(second.done, true);
  assert.equal(second.error, null);
  assert.equal(second.remainder, '');

  const errChunk = parseSseChunk('data: {"error":"Rate limited"}\n\n');
  assert.equal(errChunk.error, 'Rate limited');
});
