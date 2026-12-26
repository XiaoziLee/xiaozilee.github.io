source "https://rubygems.org"

gem "jekyll", "~> 4.3.2"
# Ruby 3.4 no longer bundles all of Jekyll's standard library dependencies.
gem "base64"
gem "bigdecimal"
gem "csv"
gem "logger"

platforms :mingw, :x64_mingw, :mswin, :jruby do
  gem "tzinfo", ">= 1", "< 3"
  gem "tzinfo-data"
end
gem "wdm", "~> 0.1.1", :platforms => [:mingw, :x64_mingw, :mswin]
gem "http_parser.rb", "~> 0.6.0", :platforms => [:jruby]
