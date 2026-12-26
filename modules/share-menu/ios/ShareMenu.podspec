Pod::Spec.new do |s|
  s.name           = 'ShareMenu'
  s.version        = '1.0.0'
  s.summary        = 'The share menu for Cuecard'
  s.description    = 'Hands saved videos to another app through the share menu.'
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
