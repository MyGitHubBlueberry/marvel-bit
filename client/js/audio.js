let _audioCtx = null;
let _clickBuffer = null;
let _bgBuffer = null;
let _bgSource = null;
let _bgGain = null;

const _BG_VOLUME = 0.20;
const _BG_FADE = 2;

let _bgMusicEnabled = localStorage.getItem('bgMusicEnabled') !== 'false';

async function _getAudioCtx() {
    if (_audioCtx) return _audioCtx;
    _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return _audioCtx;
}

async function _initBgMusic() {
    await _getAudioCtx();

    if (_bgBuffer) return;

    const res = await fetch('/public/static/sounds/background_1.mp3', { cache: 'force-cache' });
    const original = await _audioCtx.decodeAudioData(await res.arrayBuffer());

    const fadeSamples = Math.floor(original.sampleRate * 3);

    const channels = original.numberOfChannels;
    const len = original.length;
    const loopBuffer = _audioCtx.createBuffer(channels, len, original.sampleRate);

    for (let c = 0; c < channels; c++) {
        const src = original.getChannelData(c);
        const dst = loopBuffer.getChannelData(c);
        dst.set(src);
        for (let i = 0; i < fadeSamples; i++) {
            const t = i / fadeSamples;
            dst[i] *= t;
            dst[len - fadeSamples + i] *= (1 - t);
        }
    }

    _bgBuffer = loopBuffer;
}

async function _startBgMusic() {
    if (!_bgMusicEnabled) return;

    await _initBgMusic();

    if (_bgSource) return;

    if (_audioCtx.state === 'suspended') await _audioCtx.resume();

    const bufferDuration = _bgBuffer.duration;
    let offset = 0;
    let isContinuation = false;
    const savedAt = sessionStorage.getItem('bgMusicStartedAt');

    if (savedAt) {
        const elapsed = (Date.now() - Number(savedAt)) / 1000;
        offset = elapsed % bufferDuration;
        isContinuation = true;
    } else {
        sessionStorage.setItem('bgMusicStartedAt', Date.now());
    }

    _bgGain = _audioCtx.createGain();
    if (isContinuation) {
        _bgGain.gain.setValueAtTime(_BG_VOLUME, _audioCtx.currentTime);
    } else {
        _bgGain.gain.setValueAtTime(0, _audioCtx.currentTime);
        _bgGain.gain.linearRampToValueAtTime(_BG_VOLUME, _audioCtx.currentTime + _BG_FADE);
    }
    _bgGain.connect(_audioCtx.destination);

    _bgSource = _audioCtx.createBufferSource();
    _bgSource.buffer = _bgBuffer;
    _bgSource.loop = true;
    _bgSource.connect(_bgGain);
    _bgSource.start(0, offset);
}

function _stopBgMusic() {
    if (!_bgSource || !_bgGain) return;

    const stopAt = _audioCtx.currentTime + _BG_FADE;
    _bgGain.gain.setValueAtTime(_bgGain.gain.value, _audioCtx.currentTime);
    _bgGain.gain.linearRampToValueAtTime(0, stopAt);
    _bgSource.stop(stopAt);
    _bgSource = null;
    _bgGain = null;
    sessionStorage.removeItem('bgMusicStartedAt');
}

async function _initClickSound() {
    await _getAudioCtx();
    if (_clickBuffer) return;
    const res = await fetch('/public/static/sounds/buttonClick.wav');
    _clickBuffer = await _audioCtx.decodeAudioData(await res.arrayBuffer());
}

function playClick() {
    if (!_audioCtx) {
        _initClickSound().then(() => playClick());
        return;
    }
    if (!_clickBuffer) return;
    const source = _audioCtx.createBufferSource();
    source.buffer = _clickBuffer;
    source.connect(_audioCtx.destination);
    source.start(0);
}

let _laughBuffer = null;

async function _initLaughSound() {
    await _getAudioCtx();
    if (_laughBuffer) return;
    const res = await fetch('/public/static/sounds/HEHEHEHA_shorts_V1.mp3');
    _laughBuffer = await _audioCtx.decodeAudioData(await res.arrayBuffer());
}

function playLaugh() {
    if (!_audioCtx || !_laughBuffer) {
        _initLaughSound().then(() => playLaugh());
        return;
    }
    const source = _audioCtx.createBufferSource();
    source.buffer = _laughBuffer;
    source.connect(_audioCtx.destination);
    if (_audioCtx.state === 'suspended') {
        _audioCtx.resume().then(() => source.start(0));
    } else {
        source.start(0);
    }
}

function _onFirstInteraction() {
    document.removeEventListener('click', _onFirstInteraction);
    document.removeEventListener('keydown', _onFirstInteraction);

    _getAudioCtx().then(ctx => {
        if (ctx.state === 'suspended') ctx.resume();
        _initLaughSound().catch(() => {});
        if (!_bgSource) _startBgMusic();
    });
}

function setBgMusicEnabled(value) {
    _bgMusicEnabled = value;
    localStorage.setItem('bgMusicEnabled', value);
    if (value) {
        _startBgMusic();
    } else {
        _stopBgMusic();
    }
}

document.addEventListener('click', _onFirstInteraction);
document.addEventListener('keydown', _onFirstInteraction);

_startBgMusic().catch(() => {});
