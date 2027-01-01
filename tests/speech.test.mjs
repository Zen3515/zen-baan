import assert from 'node:assert/strict';
import test from 'node:test';
import { transcribe } from '../frontend/speech.js';

const audio = {
  sampleRate: 16000,
  getChannelData: () => Float32Array.of(-1, 0, 0.5, 1),
};

function pipeline() {
  const frames = [];
  const connection = {
    frames,
    socket: { send: (frame) => frames.push([...frame]) },
    async subscribeMessage(receive, command) {
      connection.receive = receive;
      connection.command = command;
      return () => {
        connection.closed = true;
      };
    },
  };
  return connection;
}

test('voice runs only the selected Assist speech stage and ends the audio stream', async () => {
  const connection = pipeline();
  const transcript = transcribe(connection, 'local', audio, new AbortController().signal);
  assert.deepEqual(connection.command, {
    type: 'assist_pipeline/run',
    pipeline: 'local',
    start_stage: 'stt',
    end_stage: 'stt',
    input: { sample_rate: 16000 },
    timeout: 25,
  });
  connection.receive({ type: 'run-start', data: { runner_data: { stt_binary_handler_id: 7 } } });
  connection.receive({ type: 'stt-end', data: { stt_output: { text: '  Show the kitchen ' } } });
  assert.equal(await transcript, 'Show the kitchen');
  assert.deepEqual(connection.frames, [[7, 0, 128, 0, 0, 0, 64, 255, 127], [7]]);
  assert.ok(connection.closed);
});

test('closing Assist before speech starts discards late audio requests', async () => {
  const connection = pipeline();
  const controller = new AbortController();
  const transcript = transcribe(connection, 'local', audio, controller.signal);
  controller.abort();
  connection.receive({ type: 'run-start', data: { runner_data: { stt_binary_handler_id: 7 } } });
  await assert.rejects(transcript, { name: 'AbortError' });
  assert.ok(connection.closed);
  assert.deepEqual(connection.frames, []);
});

test('local voice never selects a cloud provider or starts a pack download by itself', async (t) => {
  const { localSource } = await import('../frontend/local-voice.js');
  const installed = [];
  class Stub {
    get processLocally() {
      return true;
    }
    static async available(options) {
      assert.deepEqual(options, { langs: ['en-US'], processLocally: true });
      return 'downloadable';
    }
    static async install(options) {
      installed.push(options);
      return true;
    }
  }
  const previous = globalThis.window;
  globalThis.window = { isSecureContext: true, SpeechRecognition: Stub };
  t.after(() => {
    if (previous) globalThis.window = previous;
    else delete globalThis.window;
  });
  const ha = { language: 'en', entities: { 'stt.whisper': { platform: 'cloud' } } };
  const source = await localSource(ha, { stt_engine: 'stt.whisper' });
  assert.equal(source.listen, undefined);
  assert.deepEqual(installed, []);
  assert.equal(await source.install(), true);
  assert.deepEqual(installed, [{ langs: ['en-US'], processLocally: true }]);
  globalThis.window.SpeechRecognition = class {};
  const unsupported = await localSource(ha, { stt_engine: 'stt.whisper' });
  assert.equal(unsupported.listen, undefined);
  assert.match(unsupported.problem, /Wyoming/);
});

test('WebView and Companion markers take priority over Chrome compatibility strings', async () => {
  const { embeddedSpeechHost } = await import('../frontend/local-voice.js');
  const chrome = {
    userAgent: 'Mozilla/5.0 (Linux; Android 16) Chrome/145.0 Mobile Safari/537.36',
    userAgentData: { platform: 'Android', brands: [{ brand: 'Google Chrome' }] },
  };
  assert.equal(embeddedSpeechHost({}, chrome), false);
  assert.equal(embeddedSpeechHost({}, { userAgent: 'Chrome/145.0' }), false);
  assert.equal(embeddedSpeechHost({ externalAuth: {} }, chrome), true);
  assert.equal(
    embeddedSpeechHost({}, { ...chrome, userAgent: chrome.userAgent + ' Home Assistant/2026' }),
    true,
  );
  assert.equal(
    embeddedSpeechHost(
      {},
      { ...chrome, userAgent: 'Mozilla/5.0 (Linux; Android 16; wv) Chrome/145.0' },
    ),
    true,
  );
  assert.equal(embeddedSpeechHost({}, { userAgent: chrome.userAgent }), true);
  assert.equal(
    embeddedSpeechHost({}, { userAgentData: { brands: [{ brand: 'Android WebView' }] } }),
    true,
  );
});

test('Companion never touches native recognition and only offers a local service on hold', async (t) => {
  const { localSource } = await import('../frontend/local-voice.js');
  const previous = globalThis.window;
  const devices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
  t.after(() => {
    if (previous) globalThis.window = previous;
    else delete globalThis.window;
    if (devices) Object.defineProperty(navigator, 'mediaDevices', devices);
    else delete navigator.mediaDevices;
  });
  globalThis.window = {
    externalApp: {},
    isSecureContext: true,
    get SpeechRecognition() {
      assert.fail('unsafe WebView speech lookup');
    },
    get webkitSpeechRecognition() {
      assert.fail('unsafe prefixed WebView speech lookup');
    },
    MediaRecorder: class {},
    OfflineAudioContext: class {},
  };
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia() {
        assert.fail('opening chat must not start recording');
      },
    },
  });
  const ha = { language: 'en', entities: { 'stt.example': { platform: 'cloud' } } };
  const pipeline = { id: 'test', stt_engine: 'stt.example' };
  const guide = await localSource(ha, pipeline);
  assert.equal(guide.listen, undefined);
  assert.equal(guide.install, undefined);
  assert.match(guide.problem, /Wyoming/);
  ha.entities['stt.example'].platform = 'wyoming';
  const local = await localSource(ha, pipeline);
  assert.equal(typeof local.listen, 'function');
  assert.match(local.label, /Wyoming/);
});

test('on-device recognition requires a final result and abort discards late responses', async () => {
  const { recognize } = await import('../frontend/local-voice.js');
  let rec;
  class Native {
    start() {
      rec = this;
      this.onstart();
    }
    stop() {
      this.onresult({
        resultIndex: 0,
        results: [{ 0: { transcript: 'second floor' }, isFinal: true }],
      });
      this.onend();
    }
    abort() {
      this.cancelled = true;
      this.onend();
    }
  }
  const signal = new AbortController();
  const text = await recognize(Native, 'en-US', signal.signal, (stop) => stop());
  assert.equal(rec.processLocally, true);
  assert.equal(text, 'second floor');
  let stop;
  const pending = recognize(Native, 'en-US', signal.signal, (s) => {
    stop = s;
  });
  signal.abort();
  assert.ok(rec.cancelled);
  stop();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('a held mic consumes the click and cancelled presses cannot start recording', async (t) => {
  const { bindTalk } = await import('../frontend/local-voice.js');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const events = [];
  const button = { isConnected: true, onclick: () => events.push('chat'), setPointerCapture() {} };
  const event = { pointerId: 1, clientX: 10, clientY: 10, isPrimary: true, button: 0, detail: 1 };
  const reset = bindTalk(
    button,
    () => events.push('hold'),
    () => events.push('release'),
    () => events.push('cancel'),
  );
  button.onpointerdown(event);
  t.mock.timers.tick(80);
  button.onpointerup(event);
  button.onclick(event);
  button.onpointerdown(event);
  t.mock.timers.tick(380);
  button.onpointerup(event);
  button.onclick(event);
  button.onpointerdown(event);
  t.mock.timers.tick(380);
  button.onpointermove({ ...event, clientX: 99 });
  button.onpointerup(event);
  button.onclick(event);
  button.onpointerdown(event);
  reset();
  t.mock.timers.tick(1000);
  assert.deepEqual(events, ['chat', 'hold', 'release', 'hold', 'cancel']);
});
