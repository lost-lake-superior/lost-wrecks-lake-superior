// "ready" must refuse a story without two sources and a note on where they disagree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { problems } from '../scripts/story-tools.mjs';
const story = (how, text) => `---\ntitle: T\nseries: Road trip\nhowWeKnow:\n${how.map(([l, t]) => `  - label: "${l}"\n    text: "${t}"`).join('\n')}\ncarousel: []\n---\n\n${text ?? 'word '.repeat(120)}`;
const a = ['One', '[A](https://a.example/1)'], b = ['Two', '[B](https://b.example/2)'], d = ['Where sources disagree', 'They differ on the date.'];
test('accepts two sources and a disagreement note', () => assert.deepEqual(problems(story([a, b, d])), []));
test('refuses one source', () => assert.match(problems(story([a, d])).join(), /two sources/));
test('refuses the same source twice', () => assert.match(problems(story([a, a, d])).join(), /two sources/));
test('refuses a missing disagreement note', () => assert.match(problems(story([a, b])).join(), /disagree/));
test('refuses anything still marked TODO', () => assert.match(problems(story([a, b, ['Where sources disagree', 'TODO']])).join(), /TODO/));
test('refuses a short social post', () => assert.match(problems(story([a, b, d], 'Just a line for Facebook.')).join(), /Short social posts stay off/));
test('refuses a series that does not exist', () => assert.match(problems(story([a, b, d]).replace('Road trip', 'Gossip')).join(), /series/));
