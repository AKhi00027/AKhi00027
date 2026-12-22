// Only static descriptions and line numbers enter the report.
const rules = {
  'ios-build-target': {
    confidence: 'high',
    assessment: 'The attempted simulator install and the inspected iOS device build have different targets.',
    next: 'Confirm the inspected executable belongs to the app being installed. Request a simulator .app or rebuild for the simulator.',
    verify: 'Check that the selected build reports IOSSIMULATOR, then retry installation on the same simulator.',
  },
  'android-backend': {
    confidence: 'high',
    assessment: 'The Android automation backend reported that instrumentation stopped. The reason is still unknown.',
    next: 'Check the first instrumentation failure in the device logs and confirm the device is still connected.',
    verify: 'Start a fresh session and check that a simple element lookup reaches the device.',
  },
  'android-sync': {
    confidence: 'medium',
    assessment: 'A stale element preceded a visibility timeout. The screen may have changed during the wait.',
    next: 'Compare the locator with the failure screenshot. If the view was rebuilt, wait for screen readiness and locate the element again.',
    verify: 'Repeat the same transition on the same build with the original timeout. Record failures across runs.',
  },
  'port-conflict': {
    confidence: 'high',
    assessment: 'A listener could not bind an address already in use. The log does not identify which service should own it.',
    next: 'Check which process owns the port locally. Select an unused port and update both ends of the connection.',
    verify: 'Retry startup and confirm the intended service responds on the selected port.',
  },
};

export async function analyze(lines) {
  const findings = new Map();
  let line = 0;
  let simulator, inspect, device, android, stale;

  function record(id, evidence) {
    if (!findings.has(id)) {
      findings.set(id, { id, ...rules[id], evidence: evidence.sort((a, b) => a.line - b.line) });
    }
  }

  for await (const raw of lines) {
    line++;
    const text = raw.replace(/\x1b\[[0-9;]*m/g, ''); // Ignore terminal colour codes.
    const signal = label => ({ line, label });

    if (/\bsimctl\s+install\b/i.test(text)) simulator = signal('Simulator install attempted');
    if (/\bvtool\b.*-show-build\b/.test(text)) {
      inspect = signal('Executable build information requested');
      device = undefined;
    }
    if (inspect && line - inspect.line <= 12 && /^\s*platform\s+IOS\s*$/i.test(text)) {
      device = signal('Device platform in build metadata');
    }
    if (simulator && device) record('ios-build-target', [simulator, inspect, device]);

    if (/\bUiAutomator2\b|\bplatformName["']?\s*[:=]\s*["']?Android\b/i.test(text)) {
      android ??= signal('Android driver or platform');
    }
    if (android && /\binstrumentation process is not running\b/i.test(text)) {
      record('android-backend', [android, signal('Instrumentation reported as stopped')]);
    }
    if (android && /\bstale element reference\b|\bStaleElementReferenceException\b/i.test(text)) {
      stale = signal('Stale element reference');
    }
    if (stale && line > stale.line && line - stale.line <= 30 &&
        /\bstill not displayed after \d+\s*ms\b|\btimed out waiting for .*visib/i.test(text)) {
      record('android-sync', [android, stale, signal('Visibility wait timed out')]);
    }
    if (/\blisten EADDRINUSE\b/i.test(text)) {
      record('port-conflict', [signal('Listener reported EADDRINUSE')]);
    }
  }
  return { findings: [...findings.values()] };
}
