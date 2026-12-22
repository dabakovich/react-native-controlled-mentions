// Exercise the generated CommonJS modules rather than the TypeScript source.
import {
  generateValueFromMentionStateAndChangedText,
  getTriggerValue,
  parseValue,
  replaceTriggerValues,
} from '../dist/utils';

const mentionConfig = { trigger: '@' };

describe('built utils', () => {
  test('generates and parses a mention value', () => {
    const value = getTriggerValue(mentionConfig, { id: '1', name: 'David' });
    expect(value).toBe('{@}[David](1)');

    const state = parseValue(`Hello ${value}!`, [mentionConfig]);
    expect(state.plainText).toBe('Hello @David!');
    expect(state.parts.map((part) => part.text)).toEqual(['Hello ', '@David', '!']);
    expect(state.parts[1].data).toMatchObject({ id: '1', name: 'David', trigger: '@' });
  });

  test('preserves mention markup when surrounding text changes', () => {
    const state = parseValue('Hello {@}[David](1)', [mentionConfig]);
    expect(generateValueFromMentionStateAndChangedText(state, 'Hello @David!')).toBe(
      'Hello {@}[David](1)!',
    );
  });

  test('replaces multiple mention values using their parsed data', () => {
    expect(
      replaceTriggerValues('{@}[David](1) and {@}[Mary](2)', ({ id }) => `@${id}`),
    ).toBe('@1 and @2');
  });

  test('leaves plain text unchanged when there are no configs', () => {
    const state = parseValue('Hello world', []);
    expect(state.plainText).toBe('Hello world');
    expect(state.parts.map((part) => part.text)).toEqual(['Hello world']);
  });
});
