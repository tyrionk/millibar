# Makes the one-file version that opens straight from a phone: python3 build.py
h=open('index.html').read();j=open('app.js').read()
assert '</script' not in j
h=h.replace('<script type="module" src="app.js"></script>','<script type="module">\n'+j+'</script>').replace('<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-192.png">\n','')
open('millibar-weather.html','w').write(h)
