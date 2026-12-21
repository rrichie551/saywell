import React from 'react';
import { act, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useDictation } from '../src/components/useDictation';
import { speech, type SpeechHandlers } from '../src/platform/speech';

jest.mock('../src/platform/speech', () => {
  const h: { current: SpeechHandlers | null } = { current: null };
  return {
    __handlers: h,
    speech: {
      hasPermission: jest.fn(async () => true),
      requestPermission: jest.fn(async () => true),
      where: jest.fn(async () => 'device'),
      start: jest.fn(async (_o: unknown, handlers: SpeechHandlers) => { h.current = handlers; handlers.onStart(); }),
      stop: jest.fn(() => { const x = h.current; h.current = null; x?.onEnd(); }),
      abort: jest.fn(),
    },
  };
});
const H = (jest.requireMock('../src/platform/speech') as { __handlers: { current: SpeechHandlers | null } }).__handlers;

function Harness({ hook, onDone }: { hook: (h: ReturnType<typeof useDictation>) => void; onDone: (d: { text: string; hitLimit: boolean }) => void }) {
  const d = useDictation(onDone);
  hook(d);
  return <Text>{d.text}</Text>;
}

describe('useDictation', () => {
  beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
  afterEach(() => jest.useRealTimers());

  it('adds new words after the existing note and saves on stop', async () => {
    let d!: ReturnType<typeof useDictation>;
    const done = jest.fn();
    await render(<Harness hook={(x) => { d = x; }} onDone={done} />);
    await act(async () => { await d.start('Dear Ann.', { lang: 'en-US', onDeviceOnly: false, maxSeconds: 120 }); });
    await act(async () => { H.current!.onResult('see you on', false); });
    expect(d.text).toBe('Dear Ann. See you on');
    await act(async () => { H.current!.onResult('see you on Sunday', true); });
    await act(async () => { d.stop(); });
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ text: 'Dear Ann. See you on Sunday', hitLimit: false }));
  });

  it('restarts quietly when the phone stops listening by itself', async () => {
    let d!: ReturnType<typeof useDictation>;
    const done = jest.fn();
    await render(<Harness hook={(x) => { d = x; }} onDone={done} />);
    await act(async () => { await d.start('', { lang: 'en-US', onDeviceOnly: false, maxSeconds: 120 }); });
    await act(async () => { H.current!.onResult('first bit', false); const h = H.current!; H.current = null; h.onEnd(); });
    expect(speech.start).toHaveBeenCalledTimes(2);
    expect(done).not.toHaveBeenCalled();
    await act(async () => { H.current!.onResult('second bit', true); });
    await act(async () => { d.stop(); });
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ text: 'First bit second bit' }));
  });

  it('stops at the time limit', async () => {
    let d!: ReturnType<typeof useDictation>;
    const done = jest.fn();
    await render(<Harness hook={(x) => { d = x; }} onDone={done} />);
    await act(async () => { await d.start('', { lang: 'en-US', onDeviceOnly: false, maxSeconds: 3 }); });
    await act(async () => { H.current!.onResult('hello', false); });
    await act(async () => { jest.advanceTimersByTime(3500); });
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ text: 'Hello', hitLimit: true }));
  });

  it('reports a refused microphone', async () => {
    (speech.hasPermission as jest.Mock).mockResolvedValueOnce(false);
    (speech.requestPermission as jest.Mock).mockResolvedValueOnce(false);
    let d!: ReturnType<typeof useDictation>;
    await render(<Harness hook={(x) => { d = x; }} onDone={jest.fn()} />);
    let r = '';
    await act(async () => { r = await d.start('', { lang: 'en-US', onDeviceOnly: false, maxSeconds: 3 }); });
    expect(r).toBe('denied');
    expect(speech.start).not.toHaveBeenCalled();
  });
});
