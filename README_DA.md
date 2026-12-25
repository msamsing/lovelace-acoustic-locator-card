# Acoustic Locator Card

Et selvstændigt Lovelace-kort til Home Assistant, der viser akustiske hændelser fra entiteter, som brugeren selv vælger i kortets visuelle editor. Kortet understøtter eget kortbillede, live-retning og afstand, kameramarkører, hændelseslog og heatmap.

**Dette GitHub-repository indeholder kun det generiske Lovelace-kort.** Det indeholder ikke en Home Assistant-integration, serveradresse, MQTT-login, entity IDs, kameraoplysninger, kortbillede eller installationsspecifik konfiguration.

## Installation med HACS

1. Åbn **HACS** i Home Assistant.
2. Åbn menuen og vælg **Custom repositories**.
3. Indsæt URL'en til dette offentlige GitHub-repository, og vælg kategorien **Dashboard**.
4. Installér **Acoustic Locator Card**.
5. Genindlæs browseren. HACS registrerer normalt ressourcen automatisk.

Hvis ressourcen skal tilføjes manuelt:

- URL: `/hacsfiles/lovelace-acoustic-locator-card/acoustic-locator-card.js`
- Type: **JavaScript Module**

## Konfiguration i brugerfladen

Tilføj kortet via dashboardets **Add card** og vælg **Acoustic Locator Card**. Brug den visuelle editor til at vælge Home Assistant-entiteter til MQTT-data og til at uploade dit eget kortbillede.

Billedet komprimeres lokalt i browseren og gemmes i kortets Home Assistant-dashboardkonfiguration. Det sendes **ikke** til GitHub og er ikke del af repository eller HACS-installationen. Entity IDs og øvrige kortindstillinger bliver ligeledes i dit eget dashboard.

Klik på kortforhåndsvisningen i editoren for at placere H (huset). Angiv derefter målestok i meter pr. billedpixel. Kamerapositioner og heatmap-punkter bruger meterkoordinater relativt til H, hvor X er øst og Y er nord.

## MQTT-/Home Assistant-entiteter

Vælg de relevante entiteter i editoren. Typiske felter er:

- Lyd registreret
- Retning og azimut
- Afstand og usikkerhed
- AI-lydtype og modelscore
- Beregningsmetode og referencekamera
- MQTT- og AI-status
- JSON-entitet med seneste hændelse (valgfri)
- JSON-entitet med hændelseshistorik (valgfri)
- JSON-entitet med heatmap-celler (valgfri)
- JSON-entitet med kameraernes positioner (valgfri)

### Forventet JSON-format

Hændelseshistorik kan ligge som JSON-array i entitetens state eller i attributten `events` (kan ændres i editoren). Arrayet kan eksempelvis indeholde objekter med `epoch`, `time`, `label` eller `sound`, `category`, `direction`, `distance` og `estimate`.

Heatmap-data kan ligge som array i state eller i attributten `cells`. Hver celle skal mindst indeholde `x` og `y` i meter relativt til H; `count` og `category` er valgfrie. Et alternativt objekt kan indeholde `cells`, `points` eller et `periods`-objekt med perioderne `1h`, `6h`, `24h`, `7d`, `30d` og `365d`.

Kamera-entiteten kan indeholde en array med objekter som `{"name":"Camera 1","position":[2.0,4.0,2.5]}`. X er øst, Y er nord, og Z er højden.

## Vigtig begrænsning ved MQTT

Et MQTT-sensorfelt med den seneste hændelse er ikke automatisk en fuld hændelseslog. Kortet kan søge i alle hændelser, som den valgte historik-entitet faktisk leverer, men kan ikke hente ældre hændelser, der ikke findes i entiteten. Tilsvarende kræver heatmap-visning, at en valgt entitet publicerer heatmap-celler.

Den nuværende standard-publicering fra Acoustic Locator kan levere livefelter som retning, afstand, azimut, lydtype, AI-score og status. Den publicerer ikke nødvendigvis en komplet hændelseshistorik eller heatmap som MQTT-entiteter. Disse funktioner kræver derfor yderligere MQTT-publicering eller egne Home Assistant-entiteter med de beskrevne JSON-data.

## Privatliv

Repositoryet indeholder ingen personlige identitetsoplysninger, ejerprofil, kontaktoplysninger, privat IP-adresse, MQTT-brokeradresse, brugernavn, adgangskode, RTSP-adresse, kameraidentifikator eller kortbillede. Konfiguration oprettes i brugerens egen Home Assistant-dashboardeditor og sendes ikke til repositoryet.
