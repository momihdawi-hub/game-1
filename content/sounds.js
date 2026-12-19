// A pocket ensemble of plucked strings, glass notes and a felt bass.
export function create(ac, out) {
  function bus(level, target = out) {
    const gain = ac.createGain();
    gain.gain.value = level;
    gain.connect(target);
    return gain;
  }

  const effects = bus(0.68);
  const score = bus(0);
  const motor = bus(0);
  const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

  function note(target, time, hz, length, volume, wave = 'sine', end = hz) {
    const source = ac.createOscillator();
    source.type = wave;
    source.frequency.setValueAtTime(hz, time);
    source.frequency.exponentialRampToValueAtTime(end, time + length);
    const env = bus(0, target);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, time + length);
    source.connect(env);
    source.onended = () => env.disconnect();
    source.start(time);
    source.stop(time + length + 0.01);
  }

  const chimes = {
    ring: [76, 83], pickup: [67, 74, 79], drop: [79, 74, 71],
    star: [81, 88], win: [67, 71, 74, 79, 81, 86],
    'land-soft': [55, 62, 71, 76],
  };
  function play(name) {
    const now = ac.currentTime;
    if (Object.hasOwn(chimes, name)) {
      chimes[name].forEach((key, i) => {
        const onset = now + i * (name === 'win' ? 0.13 : 0.075);
        note(effects, onset, frequency(key), 0.65, 0.19);
        note(effects, onset, frequency(key + 12), 0.17, 0.04);
      });
      return;
    }
    switch (name) {
      case 'tap': note(effects, now, 610, 0.085, 0.15, 'sine', 425); break;
      case 'takeoff':
        note(effects, now, 150, 0.85, 0.18, 'triangle', 670);
        note(effects, now + 0.18, 300, 0.55, 0.08, 'sine', 1120);
        break;
      case 'bump': note(effects, now, 235, 0.21, 0.28, 'triangle', 73); break;
      case 'land-hard':
        note(effects, now, 165, 0.37, 0.46, 'triangle', 46);
        note(effects, now + 0.115, 116, 0.28, 0.21, 'triangle', 55);
        break;
      case 'scoop':
      case 'splash':
        for (let i = 0; i < 13; i++) {
          const hz = 260 + ((i * 79) % 185) + 32 * (name === 'scoop' ? i : 12 - i);
          note(effects, now + i * 0.027, hz, 0.14, 0.115, 'sine', hz * 1.75);
        }
        break;
    }
  }

  // Continuous voices preserve phase as the pilot feathers the throttle.
  const voices = [1, 2.012].map((ratio, i) => {
    const osc = ac.createOscillator();
    osc.type = i ? 'sine' : 'triangle';
    osc.connect(bus(i ? 0.22 : 1, motor));
    osc.start();
    return { osc, ratio };
  });
  function engine(power, speed) {
    const throttle = Math.min(1, Math.max(0, power));
    const hz = 53 + 42 * throttle + Math.min(24, Math.abs(speed)) * 1.5;
    for (const { osc, ratio } of voices) {
      osc.frequency.setTargetAtTime(hz * ratio, ac.currentTime, 0.09);
    }
    motor.gain.setTargetAtTime(0.044 * throttle, ac.currentTime, 0.08);
  }

  const roots = [48, 45, 41, 43, 48, 40, 41, 43];
  const phrases = [[16, 19, 21, 19], [12, 16, 19, 23], [19, 16, 14, 12], [16, 14, 12, 7]];
  const beat = 60 / 104;
  let tick = 0, next = 0, timer = null;
  function schedule() {
    if (next < ac.currentTime) next = ac.currentTime;
    while (next < ac.currentTime + 0.22) {
      const bar = Math.floor(tick / 8);
      const step = tick % 8;
      const root = roots[bar % roots.length];
      if (step === 0 || step === 4) {
        note(score, next, frequency(root + (step ? 7 : 0)), 0.88, 0.21, 'triangle');
      }
      const phrase = phrases[(bar + Math.floor(bar / 8)) % phrases.length];
      if (step % 2 === 0 && (step !== 6 || bar % 3 === 1)) {
        const key = root + phrase[step / 2] - ([45, 40].includes(root) && phrase[step / 2] === 16 ? 1 : 0);
        note(score, next, frequency(key), 0.75, 0.14);
      }
      if (step === 3 || step === 7) note(score, next, frequency(root + 19), 0.21, 0.07, 'triangle');
      next += beat / 2;
      tick++;
    }
  }
  function music(on) {
    if (Boolean(on) === (timer !== null)) return;
    score.gain.setTargetAtTime(on ? 0.31 : 0, ac.currentTime, 0.07);
    if (on) {
      next = ac.currentTime;
      schedule();
      timer = setInterval(schedule, 80);
    } else {
      clearInterval(timer);
      timer = null;
    }
  }
  return { play, engine, music };
}
