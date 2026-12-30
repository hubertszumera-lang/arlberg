#!/bin/bash
# Kopiuje aplikację webową do projektu iOS i tworzy projekt Xcode.
set -e; cd "$(dirname "$0")"; rm -rf web; mkdir web
cp -R ../index.html ../css ../js ../vendor ../data web/
sed -i.bak -e '/rel="manifest"/d' -e '/rel="apple-touch-icon"/d' -e '/rel="icon"/d' web/index.html; rm web/index.html.bak
xcodegen generate
