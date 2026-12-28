Pod::Spec.new do |s|
  s.name = 'OceanOcr'
  s.version = '1.0.0'
  s.summary = 'Local image reading for Ocean Finance'
  s.author = 'Ocean Finance'
  s.homepage = 'https://expo.dev'
  s.license = { :type => 'Proprietary' }
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Vision'
  s.source_files = '**/*.swift'
  s.swift_version = '5.9'
end
