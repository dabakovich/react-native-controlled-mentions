import React from 'react';
import { NativeSyntheticEvent, TextInputSelectionChangeEventData } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useMentions } from '../src/hooks/use-mentions';
import { UseMentionsConfig } from '../src/types';
import { defaultTriggerTextStyle } from '../src/utils';

jest.mock('react-native', () => ({ Text: 'Text' }), { virtual: true });

const triggersConfig = { mention: { trigger: '@' } };

type Config = UseMentionsConfig<'mention'>;

const useTestMentions = (config: Config) => useMentions(config);

function renderHook(config: Config) {
  let result: ReturnType<typeof useTestMentions>;
  const TestComponent = (props: Config) => {
    result = useMentions(props);
    return null;
  };
  let renderer: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(React.createElement(TestComponent, config));
  });
  return {
    current: () => result,
    rerender: (props: Config) => act(() => renderer.update(React.createElement(TestComponent, props))),
  };
}

const selectionEvent = (start: number, end = start) =>
  ({ nativeEvent: { selection: { start, end } } } as NativeSyntheticEvent<TextInputSelectionChangeEventData>);

describe('useMentions', () => {
  it('parses and renders plain text and styled mentions, and updates when value changes', () => {
    const onChange = jest.fn();
    const hook = renderHook({ value: 'Hello {@}[David](1)!', onChange, triggersConfig });

    expect(hook.current().mentionState.plainText).toBe('Hello @David!');
    const children = hook.current().textInputProps.children.props.children as React.ReactElement[];
    expect(children.map((child: React.ReactElement) => child.props.children)).toEqual([
      'Hello ', '@David', '!',
    ]);
    expect(children[1].props.style).toEqual(defaultTriggerTextStyle);
    expect(children[0].props.style).toBeUndefined();

    hook.rerender({ value: 'Updated', onChange, triggersConfig });
    expect(hook.current().mentionState.plainText).toBe('Updated');
  });

  it('converts text edits back to a controlled value preserving mentions', () => {
    const onChange = jest.fn();
    const hook = renderHook({ value: 'Hello {@}[David](1)', onChange, triggersConfig });

    act(() => hook.current().textInputProps.onChangeText('Hello @David!'));
    expect(onChange).toHaveBeenCalledWith('Hello {@}[David](1)!');
    expect(hook.current().mentionState.plainText).toBe('Hello @David');
  });

  it('updates keywords on selection and inserts a selected suggestion', () => {
    const onChange = jest.fn();
    const onSelectionChange = jest.fn();
    const hook = renderHook({ value: 'Hi @Da', onChange, triggersConfig, onSelectionChange });

    expect(hook.current().triggers.mention.keyword).toBeUndefined();
    act(() => hook.current().textInputProps.onSelectionChange(selectionEvent(6)));
    expect(onSelectionChange).toHaveBeenCalledWith({ start: 6, end: 6 });
    expect(hook.current().triggers.mention.keyword).toBe('Da');

    act(() => hook.current().triggers.mention.onSelect({ id: '1', name: 'David' }));
    expect(onChange).toHaveBeenCalledWith('Hi {@}[David](1)');

    act(() => hook.current().textInputProps.onSelectionChange(selectionEvent(0)));
    expect(hook.current().triggers.mention.keyword).toBeUndefined();
  });

  it('works without optional configs or a selection callback', () => {
    const hook = renderHook({ value: 'plain', onChange: jest.fn() });
    expect(hook.current().triggers).toEqual({});
    expect(hook.current().mentionState.plainText).toBe('plain');
    act(() => hook.current().textInputProps.onSelectionChange(selectionEvent(2)));
  });
});
