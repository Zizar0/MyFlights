# Mes vols

Suivi de vols personnel, installable sur téléphone et utilisable hors connexion : globe, compte à rebours, passeport de voyage et cartes à partager.

Les vols sont enregistrés uniquement sur l'appareil. Ce dépôt n'en contient aucun.

## Installer

- iPhone : ouvrir le site dans Safari, Partager, Sur l'écran d'accueil.
- Android : ouvrir le site dans Chrome, menu, Installer l'application.

## Modifier

Site statique, sans étape de compilation. Après un changement, lancer `python3 tools/build_sw.py` pour que les téléphones reçoivent la nouvelle version.

## Données

Aéroports : OurAirports (domaine public). Compagnies : OpenFlights (ODbL). Cartes : Natural Earth via world-atlas.

## Logos

`logos.json` contient les logos des compagnies aériennes, issus de [Soaring Symbols](https://github.com/soaring-symbols/soaring-symbols). Ils appartiennent à leurs compagnies respectives, ne sont couverts par aucune licence de ce dépôt et servent uniquement à identifier les vols. Aucun lien ni partenariat avec ces compagnies.

`pays.json` vient de [world-countries](https://github.com/mledoze/countries) (licence ODbL).
