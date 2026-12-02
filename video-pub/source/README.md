# Pub magasin 60 s : configurateur Forestar

Montage Remotion (`src/Pub.tsx`) et musique synthétisée (`audio.py`), calés sur la même feuille de temps (`timeline.json`, 30 i/s, 120 BPM).

Le dossier `public/` n'est pas versionné. Il contient :
- `fonts/` : polices Roboto Condensed et Montserrat, copiées depuis `configurateur/node_modules/@fontsource-variable/*/files/`
- `img/` : logos Forestar (`configurateur/public/brand/`) et photos Herco (`configurateur/uploads/medias/produits/herco-*/photo-1.jpg`)
- `spin/` : vues 360° (`configurateur/uploads/medias/360/`)
- `site/` : captures du configurateur
- `musique.wav` : généré par `python3 audio.py`

Rendu :

    npm install
    python3 audio.py
    npx remotion render src/index.ts Pub60 forestar-configurateur-pub-60s.mp4 --codec=h264 --audio-codec=aac --crf=18
