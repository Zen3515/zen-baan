// Run only the speech-to-text stage. The caller decides how to use the transcript.
export async function transcribe(connection, pipeline, buffer, signal) {
  signal.throwIfAborted();
  const samples = buffer.getChannelData(0);
  let finish, fail;
  const result = new Promise((resolve, reject) => {
    finish = resolve;
    fail = reject;
  });
  const cancelled = () => fail(signal.reason);
  const receive = ({ type, data }) => {
    if (signal.aborted) return;
    if (type === 'run-start') {
      const handler = data.runner_data?.stt_binary_handler_id;
      if (!Number.isInteger(handler)) return fail(new Error('No audio handler'));
      try {
        // One binary handler byte, followed by signed mono PCM16LE.
        for (let offset = 0; offset < samples.length; offset += 8192) {
          const part = samples.subarray(offset, offset + 8192);
          const frame = new Uint8Array(1 + part.length * 2);
          frame[0] = handler;
          const bytes = new DataView(frame.buffer);
          part.forEach((v, i) =>
            bytes.setInt16(1 + 2 * i, Math.min(32767, Math.max(-32768, v * 32768)), true),
          );
          connection.socket.send(frame);
        }
        connection.socket.send(Uint8Array.of(handler));
      } catch (err) {
        fail(err);
      }
    } else if (type === 'stt-end' && data.stt_output?.text?.trim()) {
      finish(data.stt_output.text.trim());
    } else if (type === 'error' || type === 'run-end') {
      fail(new Error('No speech recognized'));
    }
  };
  const subscription = connection.subscribeMessage(
    receive,
    {
      type: 'assist_pipeline/run',
      pipeline,
      start_stage: 'stt',
      end_stage: 'stt',
      input: { sample_rate: buffer.sampleRate },
      timeout: 25,
    },
    { resubscribe: false },
  );
  subscription.catch(fail);
  signal.addEventListener('abort', cancelled, { once: true });
  const timer = setTimeout(() => fail(new Error('Transcription timed out')), 30000);
  try {
    return await result;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancelled);
    subscription.then((unsubscribe) => unsubscribe()).catch(() => {});
  }
}

export async function listen(connection, pipeline, signal, recording, allowAudio) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
  let data;
  try {
    signal.throwIfAborted();
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    const stop = () => {
      if (recorder.state === 'recording') recorder.stop();
    };
    signal.addEventListener('abort', stop, { once: true });
    const timer = setTimeout(stop, 12000);
    try {
      data = await new Promise((resolve, reject) => {
        recorder.ondataavailable = (event) => chunks.push(event.data);
        recorder.onerror = reject;
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }));
        recorder.start();
        recording(stop);
      });
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
    }
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
  signal.throwIfAborted();
  recording(null);
  const audio = new OfflineAudioContext(1, 1, 16000);
  const buffer = await audio.decodeAudioData(await data.arrayBuffer());
  signal.throwIfAborted();
  if (allowAudio && !(await allowAudio())) throw new Error('Speech provider changed');
  return transcribe(connection, pipeline, buffer, signal);
}
