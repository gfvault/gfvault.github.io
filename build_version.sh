#!/bin/sh
# Stamps style.css / app.js links in index.html (and calc.js / portal.html links in app.js) with a content hash so browsers never mix a new page with old cached files.
cd "$(dirname "$0")"
k=$(md5sum calc.js | cut -c1-8); sed -i -E "s#calc\.js\?v=[0-9a-f]+#calc.js?v=$k#" app.js
p=$(md5sum portal.html | cut -c1-8); sed -i -E "s#portal\.html\?v=[0-9a-f]+#portal.html?v=$p#" app.js
c=$(md5sum style.css | cut -c1-8); j=$(md5sum app.js | cut -c1-8)
sed -i -E "s#href=\"style\.css(\?v=[0-9a-f]+)?\"#href=\"style.css?v=$c\"#; s#src=\"app\.js(\?v=[0-9a-f]+)?\"#src=\"app.js?v=$j\"#" index.html
grep -o 'style.css?v=[0-9a-f]*\|app.js?v=[0-9a-f]*' index.html
