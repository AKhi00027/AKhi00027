# Appium log triage

A small local CLI to narrow down a failed mobile test before changing selectors, adding retries or rebuilding the app. It points to the lines that triggered each finding, suggests the next check and explains how to verify a fix.

## Try the two cases

Use Node.js 22 or later. Run from this directory. The examples are synthetic and need no Appium installation, device or network connection.

```sh
node triage.mjs examples/ios-simulator.txt
node triage.mjs examples/android-sync.txt
node triage.mjs --json - < examples/android-sync.txt
node --test
```

The [iOS transcript](examples/ios-simulator.txt) includes a simulator install attempt and an executable inspection. The build metadata points to an iOS device. Both devices and simulators can use arm64, so the architecture alone cannot resolve the mismatch.

The [Android transcript](examples/android-sync.txt) produces this excerpt.

```text
android-sync (medium confidence)
A stale element preceded a visibility timeout. The screen may have changed during the wait.
  Line 1 | Android driver or platform
  Line 3 | Stale element reference
  Line 5 | Visibility wait timed out
```

Compare the screenshot with the expected screen before changing the test. If the button never appeared because checkout failed, investigate that failure first. If the button was recreated during rendering, locate it again after the view settles and rerun with the original timeout.

## How the rules work

| Finding | Evidence required | What remains uncertain |
| --- | --- | --- |
| `ios-build-target` | A `simctl install` line and a standalone `platform IOS` line within 12 lines of `vtool -show-build` | Whether the inspected executable is the same one being installed |
| `android-sync` | Android context, a stale element, then a visibility timeout within 30 lines | Whether both events involve the same element or a screen transition |
| `android-backend` | Android context and a report that instrumentation is no longer running | Why the process stopped |
| `port-conflict` | A listener reports `EADDRINUSE` | Which process owns the address |

Confidence describes the strength of the observed pattern. It is a qualitative judgment. The line windows are heuristics. The [analyzer](analyze.mjs) records the first occurrence of each finding. The [tests](triage.test.mjs) include negative cases, repeated errors and checks for accidental disclosure.

## Using your own input

Give the [CLI](triage.mjs) a UTF-8 text file or pass `-` to read standard input. Use one failure from one session. Include the corresponding build inspection for the iOS case. The tool reads existing text and never runs commands found in it.

The optional `--json` flag emits a `findings` array with one-based evidence line numbers. An empty array means no supported pattern matched. Exit code 0 means analysis completed, 1 indicates an input or processing failure and 2 indicates a usage error. A successful analysis says nothing about whether the app passed its tests.

Reports use predefined text and line numbers. The tool omits raw log lines, file paths and identifiers, writes no files and makes no network requests. Keep original logs private and review any report before sharing. Mixed sessions, localized error messages and changed driver wording can cause missed or misleading findings. The samples demonstrate parser behavior only. Verification on a real device remains a separate step.
