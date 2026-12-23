[Русский](README.md) · [English](README.en.md) · **Deutsch**

# Hitachi MAC-14 und MAC-12D

Firmware-Dumps der Steuergeräte Hitachi MAC-14 und MAC-12D und ihre kommentierten Disassembler-Listings.

| Datei | Steuergerät | Motor | EPROM | SHA-256 |
|---|---|---|---|---|
| `src/MAC-14.BIN` | MAC-14, 447905383L | MC (1988–1991) | MBM27128, 16 KB, $C000–$FFFF | `a229f12c5f0fadd0214c420c67368cab571f0e1736263b6ccc484de028713d29` |
| `src/MAC-12D.BIN` | MAC-12D, 857905383 | 1B/2B (1988–1990) | MBM2764, 8 KB, $E000–$FFFF | `407089b4111323564130cfe3333cd1fb94f1ae7f2ad20de5ac04ee586765375e` |

Beide Steuergeräte verwenden den Prozessor HD63B03XP.

## Herkunft der Dumps

Beide EPROMs sind original aus den Steuergeräten und wurden mit einem XGecu T48 in Xgpro ausgelesen.

![EPROMs MAC-12D und MAC-14](img/eproms.jpg)

| Steuergerät | Aufkleber | Baustein | Datumscode |
|---|---|---|---|
| MAC-12D | MAC-12 D | Fujitsu 2764-30-X GT | 8745 (1987, KW 45) |
| MAC-14 | MAC-14 G1 | Fujitsu 27128-23-X GT | 8815 (1988, KW 15) |

## Inhalt

- `docs/asm/de/MAC-14.lst` — Listing des MAC-14 mit deutschen Kommentaren.
- `docs/asm/de/MAC-14.notes` — Annotationsdatei, aus der das deutsche Listing erzeugt wird.
- `docs/asm/*.lst`, `docs/asm/*.notes` — Listings und Annotationen auf Russisch, auch für das MAC-12D. Das Format der Annotationen ist in `docs/asm/NOTES_FORMAT.md` beschrieben (Russisch).
- `src/*_pinout.md` — Pinbelegungen der Steuergeräte, des Prozessors und der EPROMs (Russisch).
- `tools/lst6303.py` — Disassembler für den HD6303.
- `tools/match6303.py` — sucht gleiche Codeabschnitte in zwei Firmware-Abbildern.

Erzeugen des deutschen Listings:

```
python3 -I tools/lst6303.py src/MAC-14.BIN docs/asm/de/MAC-14.notes --lang=de > docs/asm/de/MAC-14.lst
```

`--cov` zeigt, wie viel des Codes kommentiert ist, `--todo` listet die nicht kommentierten Abschnitte.

## Maßeinheiten

Ungeprüfte Umrechnungen sind in den Listings mit `[Vermutung]` gekennzeichnet, Unbekanntes mit `[?]`.

| Größe | Wert | Wie ermittelt |
|---|---|---|
| Takt E | MAC-14 1,500 MHz, MAC-12D 1,000 MHz | Gemessen an Pin 64 des Prozessors |
| Tick | 10,0–10,4 ms | Gemessen an Pin 32: Rechteck 48–50 Hz, Tastverhältnis 50 % |
| Drehzahl, MAC-14 | 1 Einheit ≈ 25,3 U/min | Zählfenster 8,783 ms, 270 G28-Halbzähne pro Umdrehung. Durch die Messung an N115 bestätigt, siehe unten |
| Drehzahl, MAC-12D | 1 Einheit ≈ 25,5 U/min | Gleiches Fenster, Zählwert × 254/256 im Code |
| Saugrohrdruck | 128 Einheiten = 1,00 bar abs. | Code und Ladedruckanzeige |
| PWM N7, MAC-14 | 70,1 Hz | Code und Messung 70–71 Hz |
| Zündwinkel | 1° KW pro Einheit, größer ist später | Code, nicht mit Stroboskop geprüft |
| Temperaturen | °C | Geschätzte Sensorkennlinie; Ersatzwerte bei Unterbrechung stimmen mit dem SSP überein |

G28-Frequenz = U/min × 135 / 60.

Der Typ des externen Bausteins an $0100/$0101 ist unbekannt.

### Messung des Drehzahlmaßstabs über N115

Das MAC-14 schaltet das Ventil N115 ein, wenn die Drehzahl eine im Programm in Drehzahleinheiten
abgelegte Schwelle erreicht. Die G28-Frequenz in diesem Moment ergibt U/min pro Einheit.

Eine Prüflampe lag zwischen J88-Pin 33 (Dauerplus) und Pin 23 (Ausgang zu N115), das Oszilloskop
an Pin 11 (G28-Signal). Bei warmem Motor wurde die Drehzahl langsam erhöht, bis die Lampe aufleuchtete,
und in diesem Moment die G28-Frequenz notiert.

Zwei Versuche ergaben 2890 und 2990 Hz, im Mittel ≈ 2940 Hz, also ≈ 1307 U/min. Im Code liegt die
Einschaltschwelle bei kalter Ansaugluft bei 52 Einheiten; bei 25,3 U/min pro Einheit sind das
≈ 1316 U/min bzw. ≈ 2960 Hz.

Die englischen und deutschen Kommentare sind aus dem russischen Original übersetzt; maßgeblich sind die russischen Dateien.

## Lizenzen

`tools/` — MIT, Listings und Annotationen — CC BY 4.0. Für die Firmware-Dateien gelten diese Lizenzen nicht.
