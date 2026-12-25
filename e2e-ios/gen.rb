# Writes the UI-test Xcode project into the folder given (e2e-ios/build). It is generated, not committed,
# and it is separate from the app's generated ios/ project: the tests drive the installed app by bundle ID.
# Uses the xcodeproj gem that CocoaPods already ships (scripts/e2e-ios.sh sets GEM_HOME).
require 'xcodeproj'

out = ARGV.fetch(0)
src = File.expand_path('CuecardUITests', __dir__)
proj = Xcodeproj::Project.new(File.join(out, 'CuecardUITests.xcodeproj'))
target = proj.new_target(:ui_test_bundle, 'CuecardUITests', :ios, '16.0')
group = proj.main_group.new_group('CuecardUITests', src)
files = Dir[File.join(src, '*.swift')].sort.map { |f| group.new_file(f) }
target.add_file_references(files)
target.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'io.github.jasherjoshuachan.cuecard.uitests'
  s['GENERATE_INFOPLIST_FILE'] = 'YES'
  s['SWIFT_VERSION'] = '5.0'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['TARGETED_DEVICE_FAMILY'] = '1'
end
proj.save
scheme = Xcodeproj::XCScheme.new
scheme.add_test_target(target)
# Xcode films the phone's screen during a run by default. On an iPhone XR, taps went missing with it on while the back
# camera was in use (TapLossProbe.swift), and it records whatever is on the screen. CUECARD_VIDEO=1 turns it back on.
scheme.test_action.xml_element.attributes['preferredScreenCaptureFormat'] = 'screenshots' unless ENV['CUECARD_VIDEO']
scheme.save_as(proj.path, 'CuecardUITests', true)
