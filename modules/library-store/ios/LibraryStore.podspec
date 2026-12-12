Pod::Spec.new do |s|
  s.name = 'LibraryStore'
  s.version = '1.0.0'
  s.summary = 'Apple StoreKit access for the Colombian Spanish library'
  s.author = 'Colibri Code LLC'
  s.homepage = 'https://colibricodellc.com'
  s.license = { :type => 'Proprietary' }
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.source_files = '*.swift'
  s.frameworks = 'StoreKit'
  s.dependency 'ExpoModulesCore'
end
