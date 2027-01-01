import { listen } from './speech.js';

// Some Android WebViews expose the Web Speech API but terminate the
// renderer when available() is invoked. JS cannot catch a native crash.
// Check the host before even reading either speech constructor.
export function embeddedSpeechHost(host = window, browser = navigator) {
  const ua = browser.userAgent || '';
  const hints = browser.userAgentData;
  if (host.externalApp || host.externalAuth || /Home ?Assistant|\bwv\b|WebView/i.test(ua))
    return true;
  if (hints?.brands?.some(({ brand }) => /WebView/i.test(brand))) return true;
  // Some WebViews replace their default UA and omit the "wv" marker.
  if (/Android/i.test(ua) || hints?.platform === 'Android')
    return !hints?.brands?.some(({ brand }) => brand === 'Google Chrome');
  return false;
}

// Never fall back to the browser's default (potentially networked) recognizer.
// A Wyoming engine is identified by the entity registry, not by its name.
export async function localSource(ha, pipeline) {
  const embedded = embeddedSpeechHost();
  const Recognition = !embedded && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const language = (
    pipeline?.stt_language ||
    pipeline?.language ||
    ha.language ||
    navigator.language
  ).replace('_', '-');
  let tag;
  try {
    const locale = new Intl.Locale(language).maximize();
    tag = locale.language + '-' + locale.region;
  } catch {
    tag = navigator.language;
  }
  const options = { langs: [tag], processLocally: true };
  let availability;
  if (Recognition?.available && 'processLocally' in Recognition.prototype) {
    try {
      availability = await Recognition.available(options);
      if (availability === 'available') {
        return {
          label: 'on-device navigation',
          listen: (signal, ready) => recognize(Recognition, tag, signal, ready),
        };
      }
    } catch {
      // WebViews and Permissions Policy can disable local recognition.
    }
  }
  const engine = pipeline?.stt_engine;
  if (
    engine &&
    ha.entities?.[engine]?.platform === 'wyoming' &&
    navigator.mediaDevices?.getUserMedia &&
    window.MediaRecorder &&
    window.OfflineAudioContext
  ) {
    return {
      label: 'navigation via Wyoming',
      listen: (signal, ready) =>
        listen(ha.connection, pipeline.id, signal, ready, async () => {
          // A pipeline may have been edited while the user was speaking.
          const { pipelines } = await ha.callWS({ type: 'assist_pipeline/pipeline/list' });
          return pipelines.some((p) => p.id === pipeline.id && p.stt_engine === engine);
        }),
    };
  }
  if (availability === 'downloadable' && Recognition.install) {
    return { label: tag, install: () => Recognition.install(options) };
  }
  return {
    problem: !window.isSecureContext
      ? 'Open Home Assistant over HTTPS to use the microphone.'
      : availability === 'downloading'
        ? 'The local speech pack is downloading. Try again shortly.'
        : embedded
          ? 'For local voice in the app, choose an assistant with Wyoming speech-to-text, such as Whisper. You can still type in chat.'
          : 'For local voice, select an assistant with Wyoming speech-to-text or use a browser with on-device speech.',
  };
}

export function recognize(Recognition, lang, signal, ready) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const mic = new Recognition();
    mic.processLocally = true;
    if (mic.processLocally !== true) throw new Error('Local speech is unavailable');
    mic.lang = lang;
    mic.continuous = false;
    mic.interimResults = false;
    let transcript = '';
    const cancel = () => {
      reject(signal.reason);
      mic.abort();
    };
    signal.addEventListener('abort', cancel, { once: true });
    mic.onstart = () => {
      if (!signal.aborted) ready(() => mic.stop());
    };
    mic.onresult = (event) => {
      const result = event.results[event.resultIndex];
      if (result?.isFinal) transcript = result[0].transcript.trim();
    };
    mic.onerror = ({ error }) =>
      reject(new DOMException(error, error === 'not-allowed' ? 'NotAllowedError' : 'SpeechError'));
    mic.onend = () => {
      signal.removeEventListener('abort', cancel);
      if (transcript) resolve(transcript);
      else reject(new Error('No speech'));
    };
    mic.start();
  });
}

// Use pointer capture so a release outside the button still ends recording.
// The native click after a hold must never also open the chat dialog.
export function bindTalk(button, start, release, cancel, enabled = () => true) {
  let press,
    suppress = false;
  const reset = () => {
    clearTimeout(press?.timer);
    press = null;
  };
  const begin = (id, x, y) => {
    if (press || button.disabled) return;
    suppress = false;
    press = {
      id,
      x,
      y,
      timer: setTimeout(() => {
        suppress = true;
        if (button.isConnected && !button.hidden && !button.disabled) start();
      }, 350),
    };
  };
  const end = (id, cancelled) => {
    if (id !== press?.id) return;
    reset();
    if (cancelled) {
      suppress = true;
      cancel();
    } else if (suppress) release();
    else if (id === 'space') button.click();
  };
  const tap = button.onclick;
  button.onclick = (event) => {
    if (!suppress || event.detail === 0) tap();
    suppress = false;
  };
  button.oncontextmenu = (event) => event.preventDefault();
  button.onpointerdown = (event) => {
    if (!enabled() || !event.isPrimary || event.button !== 0 || press) return;
    button.setPointerCapture(event.pointerId);
    begin(event.pointerId, event.clientX, event.clientY);
  };
  button.onpointermove = (event) => {
    if (
      event.pointerId === press?.id &&
      Math.hypot(event.clientX - press.x, event.clientY - press.y) > (suppress ? 68 : 18)
    )
      end(event.pointerId, true);
  };
  button.onpointerup = (event) => end(event.pointerId, false);
  button.onlostpointercapture = button.onpointercancel = (event) => end(event.pointerId, true);
  button.onkeydown = (event) => {
    if (enabled() && event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) begin('space');
    }
  };
  button.onkeyup = (event) => {
    if (press?.id === 'space' && event.key === ' ') {
      event.preventDefault();
      end('space', false);
    }
  };
  button.onblur = () => end('space', true);
  return () => {
    if (press) suppress = true;
    reset();
  };
}
