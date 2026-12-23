Pod::Spec.new do |s|
  s.name           = 'CaptureButtons'
  s.version        = '1.0.0'
  s.summary        = 'Hardware capture buttons for Cuecard'
  s.description    = 'Volume buttons and Bluetooth remotes start and stop recording.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4',
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
