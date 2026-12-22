import Foundation

/// 앱 원본의 출력을 JSON 기준 벡터로 쓴다. GenerateFixtures.sh 가 원본 소스와 함께 묶어 실행한다.
struct Sample {
  let t: Double
  let x: Double
  let y: Double
  let z: Double

  /// JS 가 똑같은 입력을 읽도록 소수 자릿수를 줄인 값을 모델에도 넣는다.
  init(t: Double, x: Double, y: Double, z: Double) {
    self.t = Sample.round(t)
    self.x = Sample.round(x)
    self.y = Sample.round(y)
    self.z = Sample.round(z)
  }

  static func round(_ value: Double) -> Double {
    return (value * 1e5).rounded() / 1e5
  }
}

struct ModelCase {
  let name: String
  let samples: [Sample]
}

struct TimedStrike {
  let block: Int
  let loudness: Double
  let brightness: Double
}

@main
enum GenerateFixtures {
  static let sensitivities: [ShakeSensitivity] = [.high, .mid, .low]
  static let blockFrames = 128
  static let synthBlocks = 40
  static let maxSilenceBlocks = 8000

  static let strikes = [
    TimedStrike(block: 0, loudness: 0.12, brightness: 0),
    TimedStrike(block: 6, loudness: 0.9, brightness: 0.85),
    // 타격 잡음(4ms)이 끝나기 전에 다시 친다
    TimedStrike(block: 7, loudness: 0.5, brightness: 0.3),
    // 리미터가 걸릴 만큼 겹친다
    TimedStrike(block: 20, loudness: 1, brightness: 1),
    TimedStrike(block: 20, loudness: 1, brightness: 1),
    TimedStrike(block: 21, loudness: 1, brightness: 1),
  ]

  static func pulse(_ t: Double, start: Double, duration: Double) -> Double {
    let u = (t - start) / duration

    return u >= 0 && u <= 1 ? sin(Double.pi * u) : 0
  }

  static func walkingAcceleration(_ t: Double) -> (Double, Double, Double) {
    let phase = t.truncatingRemainder(dividingBy: 0.55)
    let step = pulse(phase, start: 0.1, duration: 0.08)

    return (0.25 * sin(2 * Double.pi * 0.9 * t) + 0.5 * step, 0.1 * cos(2 * Double.pi * 1.8 * t), 1 + 1.6 * step)
  }

  static func shakingAcceleration(_ t: Double) -> (Double, Double, Double) {
    let gate = t >= 0.3 ? 1.0 : 0

    return (2.2 * sin(2 * Double.pi * 3.5 * t) * gate, 0.4 * sin(2 * Double.pi * 7 * t) * gate, 1)
  }

  /// 충돌 간격이 최소 타격 간격(20ms = 하위 스텝 8개)의 위아래를 오가도록 15Hz 에서 40Hz 로 올라간다.
  static func rapidAcceleration(_ t: Double) -> (Double, Double, Double) {
    return (14 * sin(2 * Double.pi * (15 * t + 2.5 * t * t)), 0, 1)
  }

  static func makeSamples(
    times: [Double],
    _ acceleration: (Double) -> (Double, Double, Double)
  ) -> [Sample] {
    return times.map { t in
      let a = acceleration(t)

      return Sample(t: t, x: a.0, y: a.1, z: a.2)
    }
  }

  static func regularTimes(rate: Double, duration: Double) -> [Double] {
    return (0..<Int(duration * rate)).map { Double($0) / rate }
  }

  /// 들쭉날쭉한 간격, 잘리는 간격(0.05초 초과), 중복·역행 시각, 재초기화(0.5초 초과)를 모두 지난다.
  static func irregularTimes() -> [Double] {
    let steps = [0.01, 0.017, 0.008, 0.033, 0.012, 0.07, 0.01, 0, 0.02, -0.004, 0.015]
    var times: [Double] = []
    var t = 100.0

    for index in 0..<400 {
      t += index == 200 ? 0.8 : index == 300 ? -5 : steps[index % steps.count]
      times.append(t)
    }

    return times
  }

  static func makeModelCases() -> [ModelCase] {
    let regular = regularTimes(rate: 100, duration: 5)

    return [
      ModelCase(name: "still", samples: makeSamples(times: regular) { _ in (0.3, -0.5, 0.81) }),
      ModelCase(name: "walking", samples: makeSamples(times: regular, walkingAcceleration)),
      ModelCase(name: "shaking", samples: makeSamples(times: regular, shakingAcceleration)),
      ModelCase(name: "shaking60Hz", samples: makeSamples(times: regularTimes(rate: 60, duration: 4), shakingAcceleration)),
      ModelCase(name: "irregular", samples: makeSamples(times: irregularTimes(), shakingAcceleration)),
      ModelCase(name: "rapid", samples: makeSamples(times: regular, rapidAcceleration)),
    ]
  }

  static func runModel(_ samples: [Sample], _ sensitivity: ShakeSensitivity) -> String {
    let model = ClapperModel(sensitivity: sensitivity)
    var rows: [String] = []

    for sample in samples {
      for strike in model.process(x: sample.x, y: sample.y, z: sample.z, timestamp: sample.t) {
        let level = ClapperModel.loudness(velocity: strike.velocity, sensitivity: sensitivity)

        rows.append("[\(strike.timestamp),\(strike.velocity),\(level.loudness),\(level.brightness)]")
      }
    }

    return "[\(rows.joined(separator: ","))]"
  }

  /// 중력을 이미 뺀 입력(m/s²)의 기준 결과. 원본에는 이 입구가 없으므로, 원본이 중력을 뺀 뒤 정확히 이 값이 남는
  /// 가속도계 값을 거꾸로 만들어 원본에 넣는다: a = g + lin / (G · (1 − α)).
  static func makeLinearJson() -> String {
    let samples = regularTimes(rate: 60, duration: 3).map { t in
      Sample(t: t, x: 18 * sin(2 * Double.pi * 3.5 * t), y: 5 * cos(2 * Double.pi * 2 * t), z: -4 * sin(2 * Double.pi * 5 * t))
    }

    let results = sensitivities.map { sensitivity -> String in
      let model = ClapperModel(sensitivity: sensitivity)
      var gravity = (x: 0.0, y: 0.0, z: 1.0)
      var last = samples[0].t
      var rows: [String] = []

      _ = model.process(x: gravity.x, y: gravity.y, z: gravity.z, timestamp: last)

      for sample in samples.dropFirst() {
        let alpha = 1 - exp(-(sample.t - last) / ClapperModel.gravityTimeConstant)
        let scale = 1 / (ClapperModel.standardGravity * (1 - alpha))
        let raw = (x: gravity.x + sample.x * scale, y: gravity.y + sample.y * scale, z: gravity.z + sample.z * scale)

        for strike in model.process(x: raw.x, y: raw.y, z: raw.z, timestamp: sample.t) {
          rows.append("[\(strike.timestamp),\(strike.velocity)]")
        }

        gravity.x += (raw.x - gravity.x) * alpha
        gravity.y += (raw.y - gravity.y) * alpha
        gravity.z += (raw.z - gravity.z) * alpha
        last = sample.t
      }

      return "\"\(sensitivity.rawValue)\":[\(rows.joined(separator: ","))]"
    }

    let rows = samples.map { "[\($0.t),\($0.x),\($0.y),\($0.z)]" }.joined(separator: ",")

    return "{\"samples\":[\(rows)],\n\"strikes\":{\(results.joined(separator: ",\n"))}}"
  }

  /// 추가 움직이는 도중에 울림 정도를 바꾼다.
  static func makeLevelChangeJson() -> String {
    let samples = makeSamples(times: regularTimes(rate: 100, duration: 4), shakingAcceleration)
    let changes: [(index: Int, sensitivity: ShakeSensitivity)] = [(0, .low), (93, .high), (187, .mid), (251, .low), (322, .high)]
    let model = ClapperModel()
    var rows: [String] = []

    for (index, sample) in samples.enumerated() {
      for change in changes where change.index == index {
        model.sensitivity = change.sensitivity
      }

      for strike in model.process(x: sample.x, y: sample.y, z: sample.z, timestamp: sample.t) {
        rows.append("[\(strike.timestamp),\(strike.velocity)]")
      }
    }

    let sampleRows = samples.map { "[\($0.t),\($0.x),\($0.y),\($0.z)]" }.joined(separator: ",")
    let changeRows = changes.map { "[\($0.index),\"\($0.sensitivity.rawValue)\"]" }.joined(separator: ",")

    return "{\"samples\":[\(sampleRows)],\n\"changes\":[\(changeRows)],\n\"strikes\":[\(rows.joined(separator: ","))]}"
  }

  static func makeClapperJson() -> String {
    let cases = makeModelCases().map { item -> String in
      let samples = item.samples.map { "[\($0.t),\($0.x),\($0.y),\($0.z)]" }.joined(separator: ",")
      let results = sensitivities.map { "\"\($0.rawValue)\":\(runModel(item.samples, $0))" }.joined(separator: ",\n")

      return "{\"name\":\"\(item.name)\",\n\"samples\":[\(samples)],\n\"strikes\":{\(results)}}"
    }

    return "{\"cases\":[\n\(cases.joined(separator: ",\n"))\n],\n\"linear\":\(makeLinearJson()),\n\"levelChange\":\(makeLevelChangeJson())}\n"
  }

  /// 대기열(64개)보다 많은 타격. 하나하나 세기가 달라 무엇이 버려졌는지 소리로 드러난다.
  static let overflowStrikes = (0..<70).map { TimedStrike(block: 0, loudness: 0.002 + 0.0002 * Double($0), brightness: 0.5) }

  static func runSynth(sampleRate: Double, strikes: [TimedStrike], synthBlocks: Int) -> String {
    let synth = ModalBellSynth(sampleRate: sampleRate)
    let buffer = UnsafeMutablePointer<Float>.allocate(capacity: blockFrames)

    defer { buffer.deallocate() }

    var samples: [String] = []
    var block = 0
    var silentBlock = -1

    while block < maxSilenceBlocks && silentBlock < 0 {
      for strike in strikes where strike.block == block {
        synth.strike(loudness: strike.loudness, brightness: strike.brightness)
      }

      synth.render(into: buffer, frameCount: blockFrames)

      if block < synthBlocks {
        samples += (0..<blockFrames).map { "\(buffer[$0])" }
      }

      if synth.isSilent {
        silentBlock = block
      }

      block += 1
    }

    let rows = strikes.map { "[\($0.block),\($0.loudness),\($0.brightness)]" }.joined(separator: ",")

    return "{\"strikes\":[\(rows)],\n\"sampleRate\":\(Int(sampleRate)),\"silentBlock\":\(silentBlock),\n\"samples\":[\(samples.joined(separator: ","))]}"
  }

  static func makeSynthJson() -> String {
    let runs = [
      runSynth(sampleRate: 48_000, strikes: strikes, synthBlocks: synthBlocks),
      runSynth(sampleRate: 44_100, strikes: strikes, synthBlocks: synthBlocks),
    ].joined(separator: ",\n")

    let overflow = runSynth(sampleRate: 48_000, strikes: overflowStrikes, synthBlocks: 8)

    return "{\"blockFrames\":\(blockFrames),\n\"runs\":[\(runs)],\n\"overflow\":\(overflow)}\n"
  }

  static func main() throws {
    let directory = URL(fileURLWithPath: CommandLine.arguments[1])

    try makeClapperJson().write(to: directory.appendingPathComponent("ClapperVectors.json"), atomically: true, encoding: .utf8)
    try makeSynthJson().write(to: directory.appendingPathComponent("SynthVectors.json"), atomically: true, encoding: .utf8)
  }
}
