import React from 'react';
import { NativeSyntheticEvent, TextInputSelectionChangeEventData } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useMentions } from '../dist/hooks/use-mentions';
import { UseMentionsConfig } from '../src/types';

jest.mock('react-native', () => ({ Text: 'Text' }), { virtual: true });

const triggersConfig = { mention: { trigger: '@' } };
type Config = UseMentionsConfig<'mention'>;
const useTestMentions = (config: Config) => useMentions(config);

function renderHook(config: Config) {
  let result: ReturnType<typeof useTestMentions>;
  const TestComponent = (props: Config) => {
    result = useTestMentions(props);
    return null;
  };
  act(() => {
    TestRenderer.create(React.createElement(TestComponent, config));
  });
  return () => result;
}

describe('built useMentions', () => {
  test('parses mentions and preserves their markup when text changes', () => {
    const onChange = jest.fn();
    const current = renderHook({ value: 'Hello {@}[David](1)', onChange, triggersConfig });

    expect(current().mentionState.plainText).toBe('Hello @David');
    const children = current().textInputProps.children.props.children as React.ReactElement[];
    expect(children.map((child) => child.props.children)).toEqual(['Hello ', '@David']);
    act(() => current().textInputProps.onChangeText('Hello @David!'));
    expect(onChange).toHaveBeenCalledWith('Hello {@}[David](1)!');
  });

  test('updates the keyword on selection and inserts a suggestion', () => {
    const onChange = jest.fn();
    const onSelectionChange = jest.fn();
    const current = renderHook({ value: 'Hi @Da', onChange, onSelectionChange, triggersConfig });
    const event = {
      nativeEvent: { selection: { start: 6, end: 6 } },
    } as NativeSyntheticEvent<TextInputSelectionChangeEventData>;

    expect(current().triggers.mention.keyword).toBeUndefined();
    act(() => current().textInputProps.onSelectionChange(event));
    expect(onSelectionChange).toHaveBeenCalledWith({ start: 6, end: 6 });
    expect(current().triggers.mention.keyword).toBe('Da');
    act(() => current().triggers.mention.onSelect({ id: '1', name: 'David' }));
    expect(onChange).toHaveBeenCalledWith('Hi {@}[David](1)');
  });
});
