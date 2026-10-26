Pod::Spec.new do |s|
  s.name           = 'BearbellEngine'
  s.version        = '1.0.0'
  s.summary        = 'Shake-to-ring bear bell engine for bearbell'
  s.description    = 'Detects phone shakes with CoreMotion and rings a bear bell synthesized in real time (clapper physics + modal synthesis) through AVAudioEngine, staying alive in the background via the audio background mode.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.frameworks = 'AVFoundation', 'CoreMotion', 'StoreKit'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
