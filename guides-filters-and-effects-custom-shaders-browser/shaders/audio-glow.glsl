// Original audio-reactive glow: five luminous lines ride a travelling wave. Each column lifts or
// drops them by the waveform, and each line scales that motion by one spectrum band.
// The engine analyses the audio at the time of each frame, so preview, seeking and export show the
// same frame.
const int LINE_COUNT = 5;

// The waveform at x from 0 to 1. Its 64 points span the width, so a Catmull-Rom curve through them keeps the lines
// smooth; the nearest point alone draws steps, and straight segments draw kinks.
float waveformAt(float x) {
  float position = clamp(x, 0.0, 1.0) * 63.0;
  int i = int(floor(position));
  float t = position - float(i);
  float p0 = iAudioWaveform[max(i - 1, 0)];
  float p1 = iAudioWaveform[i];
  float p2 = iAudioWaveform[min(i + 1, 63)];
  float p3 = iAudioWaveform[min(i + 2, 63)];
  return p1 + 0.5 * t * (p2 - p0 + t * (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3 + t * (3.0 * (p1 - p2) + p3 - p0)));
}

void mainImage(out vec4 color, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.xy;
  float time = max(iLocalTime, 0.0);
  float waveform = 0.5 * waveformAt(uv.x);
  // Each channel drifts on its own slow cycle, so the hue wanders through the track.
  vec3 tint = 0.665 + 0.334 * cos(time * vec3(0.1308, 0.2292, 0.1897) + vec3(4.659, 1.609, -3.119));
  float glow = 0.02;
  for (int i = 0; i < LINE_COUNT; ++i) {
    float lane = float(i);
    // Line 0 follows the bass; higher lines follow bands further up the spectrum.
    float level = iAudioSpectrum[i * 7];
    float center = 0.5 + 0.0974 * (lane + 1.043) * cos(2.0 * uv.x - 0.6 * time + 0.572 + 0.0715 * lane) -
                   0.5 * waveform * level;
    // A brightness pulse passes through the lines every two seconds, offset per line.
    float pulse = exp(0.86 * cos(3.14159265 * time + 2.356 * lane + 2.89 * uv.x + 0.128));
    // Vertical distance only: where the audio moves a line sharply, its glow forms streaks.
    glow += 0.0089 * pulse / pow(abs(uv.y - center) + 0.0026, 1.1);
  }
  color = vec4(tint * glow, 1.0);
}
